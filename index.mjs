import { Context, Service } from '@deepseek-ai/cordis'
import z from '@deepseek-ai/schemastery'
import { detectInstalledShells, listedInstallations, preferInstallations, resolveSelection } from './selection.mjs'
import { installPresetSelection } from './preset.mjs'

export const name = 'dsh-shell'
export const inject = ['systemPrompt']
const detectionWarnings = []
const detectedShells = detectInstalledShells(process.platform, process.env, { report: message => detectionWarnings.push(message) })
// Newest installation first per POSIX family, and one row per family in the
// chooser: a second zsh means "use the newer build", not "pick a path".
const installedShells = preferInstallations(detectedShells)
const listedShells = listedInstallations(installedShells)
const wsl = installedShells.find(item => item.id === 'wsl')
const wslDistributions = wsl?.distributionDetails ?? []
function distributionLabel(item) {
  const unverified = item.version && ![1, 2].includes(item.version) ? ' (unverified)' : ''
  return `${item.name} · WSL ${item.version ?? '?'}${unverified}${item.isDefault ? ' ★' : ''}${item.state ? ` · ${item.state}` : ''}`
}

export function createConfig(schema, shells = listedShells, distributions = wslDistributions) {
  return schema.object({
    shell: schema.union(['auto', schema.const('default').description('Default · DSH native passthrough'),
      ...shells.map(item => schema.const(item.id).description(item.label ?? item.id)),
      ...[...new Set(shells.map(item => item.shell).filter(Boolean))]
        .map(shell => schema.const(shell).description(`${shell} · default installation (legacy)`)),
    ]).default('auto').volatile(),
    shellPath: schema.string().required(false).volatile(),
    wslDistribution: (distributions.length
      ? schema.union(distributions.map(item => schema.const(item.name).description(distributionLabel(item))))
      : schema.string()).required(false).volatile(),
  })
}

export const Config = createConfig(z)

function current(value) {
  return typeof value?.get === 'function' ? value.get() : value
}

// The startup choice survives plugin disable/re-enable within this runtime.
// Volatile form edits are saved, not applied to existing Agents or terminals.
const startupSelections = globalThis[Symbol.for('dsh-shell.startupSelections')] ??= new WeakMap()
class ShellSelection extends Service {
  constructor(ctx, config) {
    const input = {
      shell: current(config.shell) ?? 'auto',
      shellPath: current(config.shellPath) ?? undefined,
      wslDistribution: current(config.wslDistribution) ?? undefined,
    }
    const signature = JSON.stringify(input)
    // Cordis 4.2 exposes the root through a symbol. Cordis 4.1 uses ctx.root.
    const root = Context.root === undefined ? ctx.root : ctx[Context.root]
    const startup = startupSelections.get(root)
    if (startup && startup.signature !== signature) {
      throw new Error('dsh-shell: changing the shell requires restarting DSH and creating a new session; live switching is not supported')
    }
    super(ctx, 'shellSelection')
    this.selected = startup?.selected ?? resolveSelection(input, process.platform, process.env,
      installedShells, message => ctx.logger.warn(message))
    startupSelections.set(root, { signature, selected: this.selected })
    this.available = installedShells
  }
}

export function apply(ctx, config) {
  installPresetSelection(ctx)
  const selection = new ShellSelection(ctx, config)
  for (const message of detectionWarnings) ctx.logger.warn(message)
  ctx.logger.info(`available agent shells: ${selection.available.map(item => item.id).join(', ')}`)
  // Native presets and tools already supply their official guidance.
  if (selection.selected.id === 'default') return
  const { id, dialect } = selection.selected
  const guidance = id === 'wsl'
    ? 'The one-shot tool runs Bash inside the selected WSL distribution. Write Bash commands and Linux paths inside command. The workdir parameter must use a Windows host path; it is converted inside the distribution.'
    : `The model-facing shell tool runs ${id === 'auto' ? 'the DSH default shell' : selection.selected.label ?? id} (${dialect} syntax).`
  ctx.effect(() => ctx.systemPrompt.section({
    name: 'shell:selected-runtime',
    order: 90,
    text: `${guidance} The minimal preset also provides a persistent shell tool whose state survives calls; the one-shot tool starts a fresh shell for each call.`,
  }))
}
