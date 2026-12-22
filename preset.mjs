import AgentPreset from '@deepseek-ai/dsh-agent-preset'
import { adaptTerminalConfig } from './posix-terminal.mjs'

function adaptEntries(entries, tool, adapter, adaptConfig) {
  const next = entries.map(entry => {
    if (entry?.name === tool) return { ...entry, name: adapter,
      ...(adaptConfig ? { config: adaptConfig(entry.config ?? {}) } : {}) }
    if (entry?.group && Array.isArray(entry.config)) {
      const config = adaptEntries(entry.config, tool, adapter, adaptConfig)
      if (config !== entry.config) return { ...entry, config }
    }
    return entry
  })
  return next.some((entry, index) => entry !== entries[index]) ? next : entries
}

// Preserve the v0.2 adapter guidance for untouched shipped minimal descriptions.
// Any different, user-authored description is retained. Native mode never enters
// this path. The exact stock literals are intentionally version-reviewed.
const stockDescriptions = [
  'Run commands in a bash shell\n* When invoking this tool, the contents of the "command" parameter does NOT need to be XML-escaped.\n* Network access depends on the task environment. Prefer configured mirrors/proxies when they are available.\n* State is persistent across command calls and discussions with the user.\n* To inspect a particular line range of a file, e.g. lines 10-25, try \'sed -n 10,25p /path/to/the/file\'.\n* Please avoid commands that may produce a very large amount of output.\n* Please run long lived commands in the background, e.g. \'sleep 10 &\' or start a server in the background.',
  'Run commands in a PowerShell shell\n* When invoking this tool, the contents of the "command" parameter does NOT need to be XML-escaped.\n* You don\'t have access to the internet via this tool.\n* State is persistent across command calls and discussions with the user.\n* Use native Windows paths (C:\\...) and $env:NAME variables; this is PowerShell, not bash.\n* Please avoid commands that may produce a very large amount of output.\n* Please run long lived commands in the background, e.g. \'Start-Job\' or start a server with Start-Process.',
]

function persistentDescription(original) {
  if (!stockDescriptions.includes(original.description)) return original
  const { description, ...rest } = original
  return rest
}

// 官方 minimal 预设的持久工具描述写的是 bash。Auto/手动模式的终端实际运行选中
// 的 Shell，因此仅在描述仍是官方原文时替换成事实描述；用户自定义描述不覆盖。
function shippedPersistentDescription(selection) {
  const shell = selection?.shell ?? 'bash'
  const syntax = selection?.dialect === 'pwsh'
    ? 'Use native Windows paths (C:\\...) and $env:NAME variables; this is PowerShell, not bash.'
    : `Write ${shell} syntax inside command.`
  return [
    `Run commands in a persistent ${shell} shell.`,
    '* The "command" parameter does NOT need to be XML-escaped.',
    `* ${syntax}`,
    '* Network access depends on the task environment. Prefer configured mirrors/proxies when they are available.',
    '* State is persistent across command calls and discussions with the user.',
    "* To inspect a particular line range of a file, e.g. lines 10-25, try 'sed -n 10,25p /path/to/the/file'.",
    '* Please avoid commands that may produce a very large amount of output.',
    "* Please run long lived commands in the background, e.g. 'sleep 10 &' or start a server in the background.",
  ].join('\n')
}

function adaptShippedPersistent(original, selection) {
  if (!stockDescriptions.includes(original.description)) return original
  return { ...original, description: shippedPersistentDescription(selection) }
}

// POSIX: keep every shipped module in place and inject configuration only. The
// preset tree is not part of the profile Loader, so a preset row that imports a
// dsh-shell module can never be replaced by HMR (unmanaged-plugin). The official
// terminal backend and persistent tool are configured to run the selected shell.
function adaptPosixPreset(plugins, selection, terminal) {
  let next = plugins
  if (terminal?.statePath) {
    next = adaptEntries(next, '@deepseek-ai/dsh-terminal-bash', '@deepseek-ai/dsh-terminal-bash',
      original => adaptTerminalConfig(original, terminal.statePath))
  }
  for (const name of ['@deepseek-ai/dsh-tool-bash-persistent', '@deepseek-ai/dsh-tool-pwsh-persistent']) {
    next = adaptEntries(next, name, name, original => adaptShippedPersistent(original, selection))
  }
  return next
}

// Windows keeps the adapter modules: WSL and non-PowerShell shells need their
// own tool implementation, and their terminal initialisation differs.
function adaptWindowsPreset(plugins, selection) {
  let next = adaptEntries(plugins, '@deepseek-ai/dsh-tool-pwsh', 'dsh-shell/tool-windows')
  if (!selection) return next
  next = adaptEntries(next, '@deepseek-ai/dsh-terminal-bash', 'dsh-shell/terminal', original => {
    // The shipped Windows dialect is selected by the adapter instead. Keep all
    // other settings, including explicit paths/args (the adapter validates them).
    if (original.shellDialect !== 'pwsh') return original
    const { shellDialect, ...rest } = original
    return rest
  })
  next = adaptEntries(next, '@deepseek-ai/dsh-tool-bash-persistent', 'dsh-shell/persistent', persistentDescription)
  next = adaptEntries(next, '@deepseek-ai/dsh-tool-pwsh-persistent', 'dsh-shell/persistent', persistentDescription)
  return next
}

export function adaptPresetConfig(config, platform = process.platform, selection, terminal) {
  if (selection?.id === 'default' || !Array.isArray(config?.plugins)) return config
  const plugins = platform === 'win32'
    ? adaptWindowsPreset(config.plugins, selection)
    : adaptPosixPreset(config.plugins, selection, terminal)
  return plugins === config.plugins ? config : { ...config, plugins }
}

const shippedEntries = new Set(['preset-standard', 'preset-ptc', 'preset-cordis', 'preset-minimal'])
export function installPresetSelection(ctx) {
  // Official EntryGroup carriers leave child expressions inert until activation.
  // Only transform their runtime copies, never entry.options.config or profile
  // files. Additional/custom carriers are opt-in via the exported preset class.
  ctx.on('internal/config', function (fiber, next) {
    const config = next()
    // 旧版将作用域绑定到 this，新版通过首参显式传入。
    const carrier = this ?? fiber
    if (carrier?.runtime?.callback !== AgentPreset
      || carrier.entry?.options.name !== '@deepseek-ai/dsh-agent-preset'
      || !shippedEntries.has(carrier.entry.options.id)) return config
    return adaptPresetConfig(config, process.platform, ctx.shellSelection.selected, ctx.shellSelection.terminal)
  }, { global: true })
}

// Preserve the official schema, injection and EntryGroup marker by inheritance.
export default class SelectedShellPreset extends AgentPreset {
  static inject = [...AgentPreset.inject, 'shellSelection']
  constructor(ctx, config) {
    super(ctx, adaptPresetConfig(config, process.platform, ctx.shellSelection.selected, ctx.shellSelection.terminal))
  }
}
