import { Context, Service } from '@deepseek-ai/cordis'
import z from '@deepseek-ai/schemastery'
import { detectInstalledShells, listedInstallations, preferInstallations, resolveSelection } from './selection.mjs'
import { installPresetSelection } from './preset.mjs'
import { terminalStatePath, writeTerminalState } from './posix-terminal.mjs'
import { registerGithubUpdateRoute } from './github-update.mjs'
import { LIVE_SHELLS, registerLiveRoutes } from './live.mjs'
import { installAutoPermissionGuard } from './permission-guard.mjs'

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
      schema.const('live').description('live · legacy alias for Auto'),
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
    const rawShell = current(config.shell) ?? 'auto'
    const input = {
      // v0.3.23/v0.3.24 的 live 模式已在 v0.4.0 并入 auto，保留兼容映射。
      shell: rawShell === 'live' ? 'auto' : rawShell,
      shellPath: current(config.shellPath) ?? undefined,
      wslDistribution: current(config.wslDistribution) ?? undefined,
    }
    // Auto is the live entry: it keeps the DSH-default bootstrap and lets the
    // one-shot tool and new terminals follow a runtime POSIX shell choice.
    const live = input.shell === 'auto'
    const signature = JSON.stringify(input)
    // Cordis 4.2 exposes the root through a symbol. Cordis 4.1 uses ctx.root.
    const root = Context.root === undefined ? ctx.root : ctx[Context.root]
    const startup = startupSelections.get(root)
    if (startup && startup.signature !== signature) {
      throw new Error('dsh-shell: changing the startup shell requires restarting DSH; use the live selector for a running change')
    }
    super(ctx, 'shellSelection')
    const report = message => ctx.logger.warn(message)
    this.selected = startup?.selected ?? resolveSelection(input, process.platform, process.env,
      installedShells, report)
    this.available = installedShells
    this.live = live
    // 热更新保留 Auto 模式下已生效的运行时 Shell 选择，不重置回默认 bash。
    this.liveSelection = live ? startup?.liveSelection : undefined
    this.startupRecord = { signature, selected: this.selected, liveSelection: this.liveSelection }
    startupSelections.set(root, this.startupRecord)
    this.report = report
    this._listeners = new Set()
    // 官方 terminal-bash 读取一次配置中的 shellPath；状态文件让每次 spawn 的
    // 引导脚本读到当前选择，因此新终端可以在不重启、不加载预设内 dsh-shell
    // 模块的情况下跟随运行时切换。
    this.terminalStatePath = undefined
    this.terminalState = undefined
    if (this.selected.id !== 'default') {
      const path = terminalStatePath(ctx.baseUrl ?? import.meta.url)
      try {
        writeTerminalState(path, this.current())
        this.terminalStatePath = path
        this.terminalState = { statePath: path }
      } catch (error) {
        report(`dsh-shell: cannot prepare the terminal shell state (${error.message}); terminals keep the official shell`)
      }
    }
  }

  /** Configuration the preset adapter injects into the official terminal row. */
  get terminal() {
    return this.terminalState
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

  onChange(listener) {
    this._listeners.add(listener)
    return () => {
      this._listeners.delete(listener)
    }
  }

  _notifyChange() {
    for (const listener of [...this._listeners]) {
      try {
        listener(this.current())
      } catch (error) {
        this.report(`dsh-shell: selection change listener failed (${error?.message ?? error})`)
      }
    }
  }

  setLive(id) {
    if (!this.live) throw new Error('dsh-shell: live switching is not enabled')
    const choice = this.available.find(item => item.id === id)
      ?? this.available.find(item => item.shell === id)
    if (!choice || !LIVE_SHELLS.has(choice.shell)) throw new Error(`dsh-shell: live shell ${JSON.stringify(id)} is unavailable`)
    const next = resolveSelection({ shell: choice.id }, process.platform, process.env, this.available, this.report)
    if (!LIVE_SHELLS.has(next.shell)) throw new Error('dsh-shell: live switching supports bash-compatible shells only')
    this.liveSelection = next
    this.startupRecord.liveSelection = next
    if (this.terminalStatePath !== undefined) {
      try {
        writeTerminalState(this.terminalStatePath, next)
      } catch (error) {
        this.report(`dsh-shell: cannot update the terminal shell state (${error.message}); new terminals keep the previous shell`)
      }
    }
    this._notifyChange()
    return next
  }

  clearLive() {
    this.liveSelection = undefined
    this.startupRecord.liveSelection = undefined
    if (this.terminalStatePath !== undefined) {
      try {
        writeTerminalState(this.terminalStatePath, this.current())
      } catch (error) {
        this.report(`dsh-shell: cannot update the terminal shell state (${error.message}); new terminals keep the previous shell`)
      }
    }
    this._notifyChange()
  }
}

export function buildSystemPromptText(selection) {
  const { id, dialect } = selection.selected
  const currentShell = selection.current().shell ?? 'bash'
  // The shipped tool keeps its official name; say which shell actually runs so
  // the model does not write the wrong syntax.
  const guidance = selection.live
    ? `The one-shot shell tool keeps the official name bash but runs ${currentShell} at runtime; changing the current shell in Settings takes effect for the next one-shot command and new terminals. Write ${currentShell} syntax inside command. Existing persistent terminals keep the shell they started with.`
    : id === 'wsl'
    ? 'The one-shot tool runs Bash inside the selected WSL distribution. Write Bash commands and Linux paths inside command. The workdir parameter must use a Windows host path; it is converted inside the distribution.'
    : `The model-facing shell tool keeps the official name bash but runs ${selection.selected.label ?? id} (${dialect} syntax). Write ${selection.selected.shell ?? dialect} syntax inside command.`
  return `${guidance} The minimal preset also provides a persistent shell tool whose state survives calls; the one-shot tool starts a fresh shell for each call.`
}

// The selected executor and this selection service are separate Loader entries in 0.4.x.
export function apply(ctx, config) {
  installPresetSelection(ctx)
  const root = Context.root === undefined ? ctx.root : ctx[Context.root]
  // 热更新会连带卸载 auto-review，它会把 Auto 会话改写成完全权限；装回后恢复为 Auto。
  installAutoPermissionGuard(ctx, { root })
  const selection = new ShellSelection(ctx, config)
  ctx.inject(['webServer'], webCtx => {
    // 插件页的 GitHub 版本检查与启动模式无关；只有 Live 切换才额外挂载选择路由。
    webCtx.effect(() => registerGithubUpdateRoute(webCtx))
    if (selection.live) webCtx.effect(() => registerLiveRoutes(webCtx, selection))
  })
  for (const message of detectionWarnings) ctx.logger.warn(message)
  ctx.logger.info(`available agent shells: ${selection.available.map(item => item.id).join(', ')}`)
  // Native presets and tools already supply their official guidance.
  if (selection.selected.id === 'default') return
  ctx.effect(() => {
    const register = () => ctx.systemPrompt.section({
      name: 'shell:selected-runtime',
      order: 90,
      interpolate: false,
      text: buildSystemPromptText(selection),
    })
    let dispose = register()
    const unlisten = selection.onChange(() => {
      if (typeof dispose === 'function') dispose()
      dispose = register()
    })
    return () => {
      unlisten()
      if (typeof dispose === 'function') dispose()
    }
  })
}
