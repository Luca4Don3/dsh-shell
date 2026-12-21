import { Context, Service } from '@deepseek-ai/cordis'
import z from '@deepseek-ai/schemastery'
import { detectInstalledShells, listedInstallations, preferInstallations, resolveSelection } from './selection.mjs'
import { installPresetSelection } from './preset.mjs'
import { LIVE_SHELLS, registerLiveRoutes } from './live.mjs'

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
  const liveSupported = process.platform !== 'win32' && shells.some(item => item.shell === 'bash')
  return schema.object({
    shell: schema.union(['auto', schema.const('default').description('Default · DSH native passthrough'),
      ...(liveSupported ? [schema.const('live').description('Live · switch POSIX shells without restart')] : []),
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
    const live = input.shell === 'live'
    if (live && process.platform === 'win32') throw new Error('dsh-shell: live switching is available on POSIX hosts only')
    if (live && input.shellPath) throw new Error('dsh-shell: shellPath cannot be combined with live switching')
    const signature = JSON.stringify(input)
    // Cordis 4.2 exposes the root through a symbol. Cordis 4.1 uses ctx.root.
    const root = Context.root === undefined ? ctx.root : ctx[Context.root]
    const startup = startupSelections.get(root)
    if (startup && startup.signature !== signature) {
      throw new Error('dsh-shell: changing the startup shell requires restarting DSH; use the live selector for a running change')
    }
    super(ctx, 'shellSelection')
    const report = message => ctx.logger.warn(message)
    const baseInput = live ? { ...input, shell: 'bash' } : input
    this.selected = startup?.selected ?? resolveSelection(baseInput, process.platform, process.env,
      installedShells, report)
    startupSelections.set(root, { signature, selected: this.selected })
    this.available = installedShells
    this.live = live
    this.liveSelection = undefined
    this.report = report
  }

  current() {
    return this.liveSelection ?? this.selected
  }

  liveChoices() {
    const seen = new Set()
    const choices = []
    for (const item of this.available) {
      if (!LIVE_SHELLS.has(item.shell) || seen.has(item.shell)) continue
      seen.add(item.shell)
      choices.push({ id: item.id, shell: item.shell, label: item.label ?? item.id, path: item.path })
    }
    return choices
  }

  setLive(id) {
    if (!this.live) throw new Error('dsh-shell: live switching is not enabled')
    const choice = this.available.find(item => item.id === id)
      ?? this.available.find(item => item.shell === id)
    if (!choice || !LIVE_SHELLS.has(choice.shell)) throw new Error(`dsh-shell: live shell ${JSON.stringify(id)} is unavailable`)
    const next = resolveSelection({ shell: choice.id }, process.platform, process.env, this.available, this.report)
    if (!LIVE_SHELLS.has(next.shell)) throw new Error('dsh-shell: live switching supports bash-compatible shells only')
    this.liveSelection = next
    return next
  }

  clearLive() {
    this.liveSelection = undefined
  }
}

export function apply(ctx, config) {
  installPresetSelection(ctx)
  const selection = new ShellSelection(ctx, config)
  if (selection.live) {
    ctx.inject(['webServer'], webCtx => {
      webCtx.effect(() => registerLiveRoutes(webCtx, selection))
    })
  }
  for (const message of detectionWarnings) ctx.logger.warn(message)
  ctx.logger.info(`available agent shells: ${selection.available.map(item => item.id).join(', ')}`)
  // Native presets and tools already supply their official guidance.
  if (selection.selected.id === 'default') return
  const { id, dialect } = selection.selected
  const guidance = selection.live
    ? 'The one-shot shell tool runs the POSIX shell selected by live switching; changing it in Settings takes effect for the next command. Persistent terminals keep the shell selected at startup.'
    : id === 'wsl'
    ? 'The one-shot tool runs Bash inside the selected WSL distribution. Write Bash commands and Linux paths inside command. The workdir parameter must use a Windows host path; it is converted inside the distribution.'
    : `The model-facing shell tool runs ${id === 'auto' ? 'the DSH default shell' : selection.selected.label ?? id} (${dialect} syntax).`
  ctx.effect(() => ctx.systemPrompt.section({
    name: 'shell:selected-runtime',
    order: 90,
    text: `${guidance} The minimal preset also provides a persistent shell tool whose state survives calls; the one-shot tool starts a fresh shell for each call.`,
  }))
}
