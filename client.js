window.__ModuleLoader__.load({
  id: 'dsh-shell',
  factory: (require) => {
    const React = require('react')
    const h = React.createElement
    // Official atoms only: the save control must look and behave like every
    // other DSH button. A host without the primitives module falls back to a
    // native button so the page still renders.
    let primitives
    try { primitives = require('@deepseek-ai/dsh-client-ui-primitives') } catch { primitives = undefined }
    const Button = primitives?.Button ?? 'button'
    const namespace = 'dsh-shell'
    const entryId = 'dsh-shell'
    const STYLE_ID = 'dsh-shell-shell-settings-style'

    const en = {
      title: 'Shell environment',
      description: 'Picks the shell for agent commands and the persistent terminal. Auto applies runtime shell changes; other modes use the startup selection.',
      shell: 'Shell',
      distribution: 'WSL distribution',
      modeAuto: 'Auto keeps the shipped preset modules and injects runtime configuration, then enables runtime POSIX shell switching for the one-shot tool and new terminals.',
      modeDefault: 'Default runs DSH native Bash / PowerShell with official jobs and terminals; no startup scripts or login-shell inheritance.',
      modeManual: 'Manual keeps the selected startup shell and injects it into the shipped terminal module.',
      liveShell: 'Current shell',
      liveHint: 'Applies to the next one-shot command and new terminals. Existing persistent terminals keep their shell.',
      liveApply: 'Apply',
      liveSaving: 'Applying…',
      liveSaved: 'The next command uses the selected shell.',
      liveFailed: 'The current shell could not be changed.',
      liveUnavailable: 'Runtime shell switching is unavailable in this runtime.',
      distributionHint: 'WSL requires danger-full-access; confined modes fail explicitly.',
      restart: 'Changing the startup mode takes a full DSH restart and a new session; Auto applies current shell changes without one.',
      loading: 'Loading available shells…',
      unavailable: 'Shell settings are unavailable.',
      noChoices: 'The host did not provide shell choices.',
      readOnly: 'This profile is read-only.',
      showAll: 'Show all shells',
      showCommon: 'Common shells only',
      legacySelected: 'current value (legacy)',
      save: 'Save',
      saving: 'Saving…',
      saved: 'Saved. Restart DSH and start a new session to use this shell.',
      reloaded: 'The selection was rejected. Settings were reloaded; select again and retry.',
      failed: 'The selection could not be saved. Check the current profile and try again.',
      updateTitle: 'GitHub version',
      updateDesc: 'Checks GitHub main and hot-reloads through the DSH plugin manager.',
      updateBadgeLatest: 'Up to date',
      updateBadgeAvailable: 'Update available',
      updateBadgeChecking: 'Checking',
      updateBadgeUpdating: 'Updating',
      updateBadgeFailed: 'Check failed',
      updateCurrent: 'Installed',
      updateLatest: 'Latest on main',
      updateSynced: 'Installed · Synced with GitHub main',
      updateCheckingHint: 'Checking latest commit on GitHub main…',
      updateCommit: 'Latest commit',
      updateCheck: 'Check for updates',
      updateChecking: 'Checking…',
      updateNow: 'Update now',
      updateConfirmTitle: 'Update to {version}?',
      updateConfirm: 'Confirm update',
      updateCancel: 'Cancel',
      updateBusy: 'Updating…',
      updateBusyHint: 'Installing update…',
      updateUpToDate: 'Already up to date',
      updateAvailable: 'A newer version is available on GitHub main.',
      updateConfirmHint: 'The DSH plugin manager will replace the installed copy from GitHub main and briefly reload the plugin. Client UI changes may require a page refresh.',
      updateApplied: 'Update installed and hot-reloaded.',
      updateRestart: 'Update installed; restart DSH to use it.',
      updateDone: 'Update installed.',
      updateFailed: 'Update failed.',
      updateUnknown: 'Unknown',
      updateUnavailable: 'Cannot reach the host to check GitHub.',
      updateCheckedAt: 'Checked {time}',
      updateJustNow: 'Just now',
      updateMinsAgo: '{n}m ago',
      updateHoursAgo: '{n}h ago',
      updateDaysAgo: '{n}d ago',
      updateRepoLink: 'Open GitHub repository',
      updateCommitLink: 'View commit on GitHub',
    }
    const zh = {
      title: 'Shell 环境',
      description: '选择 Agent 命令与持久终端使用的 Shell。Auto 会应用运行时切换；其他模式使用启动时的选择。',
      shell: 'Shell',
      distribution: 'WSL 发行版',
      modeAuto: 'Auto 保留官方预设模块并注入运行时配置，同时为一次性工具与新终端启用 POSIX Shell 运行时切换。',
      modeDefault: 'Default 使用 DSH 原生 Bash / PowerShell 与官方 Job、终端，不加载初始化脚本，不通过登录 Shell 采集环境。',
      modeManual: '手动选择保留启动时的 Shell，并把它注入官方终端模块。',
      liveShell: '当前 Shell',
      liveHint: '作用于下一条一次性命令和新终端；已有持久终端保持原 Shell。',
      liveApply: '切换',
      liveSaving: '切换中…',
      liveSaved: '后续命令已使用新的 Shell。',
      liveFailed: '无法切换当前 Shell。',
      liveUnavailable: '当前运行时不可切换 Shell。',
      distributionHint: 'WSL 需要 danger-full-access；受限模式会明确失败。',
      restart: '切换启动模式需要完整重启 DSH 并新建会话；Auto 会直接应用当前 Shell 切换。',
      loading: '正在读取本机可用的 Shell…',
      unavailable: 'Shell 配置暂不可用。',
      noChoices: 'Host 未提供可用的 Shell 选项。',
      readOnly: '当前 profile 为只读。',
      showAll: '显示全部 Shell',
      showCommon: '只显示常用 Shell',
      legacySelected: '当前配置（兼容旧值）',
      save: '保存',
      saving: '保存中…',
      saved: '已保存。重启 DSH 并新建会话后使用所选 Shell。',
      reloaded: '保存未被接受，已重新读取配置。请重新选择后重试。',
      failed: '未能保存选择。请检查当前 profile 后重试。',
      updateTitle: 'GitHub 版本',
      updateDesc: '从 GitHub main 检查版本并由 DSH 插件管理器安全热更新。',
      updateBadgeLatest: '已是最新',
      updateBadgeAvailable: '有新版本',
      updateBadgeChecking: '检查中',
      updateBadgeUpdating: '更新中',
      updateBadgeFailed: '检查失败',
      updateCurrent: '当前安装',
      updateLatest: 'GitHub main 最新',
      updateSynced: '当前安装 · 已与 GitHub main 同步',
      updateCheckingHint: '正在读取 GitHub main 最新提交…',
      updateCommit: '最新提交',
      updateCheck: '检查更新',
      updateChecking: '检查中…',
      updateNow: '立即更新',
      updateConfirmTitle: '确认更新到 {version}？',
      updateConfirm: '确认更新',
      updateCancel: '取消',
      updateBusy: '更新中…',
      updateBusyHint: '正在热更新，请稍候…',
      updateUpToDate: '已是最新版本',
      updateAvailable: 'GitHub main 有更新的版本。',
      updateConfirmHint: 'DSH 插件管理器将从 GitHub main 替换当前安装副本并短暂重载插件；客户端界面变化可能需要刷新页面。',
      updateApplied: '更新已安装并热重载。',
      updateRestart: '更新已安装；重启 DSH 后生效。',
      updateDone: '更新已安装。',
      updateFailed: '更新失败。',
      updateUnknown: '未知',
      updateUnavailable: '无法连接宿主检查更新。',
      updateCheckedAt: '上次检查 {time}',
      updateJustNow: '刚刚',
      updateMinsAgo: '{n} 分钟前',
      updateHoursAgo: '{n} 小时前',
      updateDaysAgo: '{n} 天前',
      updateRepoLink: '查看 GitHub 仓库',
      updateCommitLink: '在 GitHub 查看此提交',
    }

    // Dimensions and colors follow the official settings card
    // (`SettingsForm` / `fields.module.css` / `ConfigField.module.css`): a 14/500
    // title, 13 secondary description, a panel on `bg-module-platform` split by
    // hairlines, and 12 tertiary hints. Native controls do not inherit type, so
    // the section resets their font to the same CJK stack as the labels.
    const CSS = `
.ts-section {
	--ts-font: "PingFang SC", "MiSans", "MiSans VF", "Microsoft YaHei", "Noto Sans SC", "Source Han Sans SC", system-ui, -apple-system, sans-serif;
	display: flex;
	flex-direction: column;
	font-family: var(--ts-font);
	-webkit-font-smoothing: antialiased;
}
.ts-section button,
.ts-section select,
.ts-section input {
	font-family: inherit;
	letter-spacing: inherit;
}
.ts-title { margin: 0; font-size: 14px; font-weight: 500; line-height: 20px; color: var(--dsw-alias-label-primary); }
.ts-desc { margin: 8px 0 0; font-size: 13px; line-height: 1.5; color: var(--dsw-alias-label-secondary); }
.ts-panel {
	display: flex;
	flex-direction: column;
	margin-top: 16px;
	padding: 0 16px;
	border-radius: var(--dsw-radius-md);
	background: var(--dsw-alias-bg-module-platform);
}
.ts-field { display: flex; flex-direction: column; gap: 6px; padding: 12px 0; }
.ts-panel > * + .ts-field { border-top: 0.5px solid var(--dsw-alias-border-l2); }
.ts-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.ts-label { font-size: 13px; font-weight: 500; line-height: 1.5; color: var(--dsw-alias-label-primary); }
.ts-value { font-size: 12px; line-height: 1.5; color: var(--dsw-alias-label-tertiary); }
.ts-select {
	height: 34px;
	padding: 0 10px;
	border: 0.5px solid var(--dsw-alias-border-l4);
	border-radius: var(--dsw-radius-md);
	background: var(--dsw-alias-bg-layer-3);
	color: var(--dsw-alias-label-primary);
	font-size: 13px;
	line-height: 1.5;
}
.ts-select:focus-visible { outline: none; border-color: var(--dsw-alias-state-business-primary); }
.ts-select:disabled { color: var(--dsw-alias-label-tertiary); cursor: default; }
.ts-hint { margin: 0; font-size: 12px; line-height: 1.5; color: var(--dsw-alias-label-tertiary); }
.ts-actions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin-top: 16px; }
.ts-actions .ts-status { margin-left: auto; }
.ts-status { font-size: 12px; line-height: 1.5; }
.ts-live-actions { display: flex; align-items: center; gap: 8px; margin-top: 8px; }
.ts-status[data-tone="ok"] { color: var(--dsw-alias-label-secondary); }
.ts-status[data-tone="error"] { color: var(--dsw-alias-label-error, var(--dsw-alias-state-error-primary)); }
.ts-status[data-tone="muted"] { color: var(--dsw-alias-label-tertiary); }
.ts-footnote { margin: 12px 0 0; font-size: 12px; line-height: 1.5; color: var(--dsw-alias-label-tertiary); }
.ts-ghu-header { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
.ts-ghu-title-group { display: flex; align-items: center; gap: 8px; min-width: 0; }
.ts-ghu-badge {
	display: inline-flex;
	align-items: center;
	gap: 5px;
	height: 20px;
	padding: 0 8px;
	border-radius: 999px;
	font-size: 11px;
	font-weight: 500;
	line-height: 1;
	white-space: nowrap;
	background: var(--dsw-alias-bg-layer-3, rgba(127, 127, 127, 0.12));
	color: var(--dsw-alias-label-secondary);
}
.ts-ghu-badge-dot { width: 6px; height: 6px; border-radius: 50%; background: currentColor; flex-shrink: 0; }
.ts-ghu-spinner {
	width: 10px;
	height: 10px;
	border-radius: 50%;
	border: 1.5px solid currentColor;
	border-top-color: transparent;
	flex-shrink: 0;
	animation: ts-ghu-spin 0.8s linear infinite;
}
.ts-ghu-badge[data-state="ok"] {
	color: var(--dsw-alias-state-success-primary, var(--dsw-static-green-500, #16a34a));
	background: rgba(22, 163, 74, 0.12);
	background: color-mix(in srgb, var(--dsw-alias-state-success-primary, #16a34a) 12%, transparent);
}
.ts-ghu-badge[data-state="available"] {
	color: var(--dsw-alias-state-business-primary, var(--dsw-static-blue-500, #3b82f6));
	background: rgba(59, 130, 246, 0.12);
	background: color-mix(in srgb, var(--dsw-alias-state-business-primary, #3b82f6) 13%, transparent);
}
.ts-ghu-badge[data-state="busy"] {
	color: var(--dsw-alias-label-secondary);
	background: var(--dsw-alias-bg-layer-3, rgba(127, 127, 127, 0.12));
}
.ts-ghu-badge[data-state="error"] {
	color: var(--dsw-alias-state-error-primary, var(--dsw-alias-label-error, #dc2626));
	background: rgba(220, 38, 38, 0.10);
	background: color-mix(in srgb, var(--dsw-alias-state-error-primary, #dc2626) 11%, transparent);
}
.ts-ghu-repo {
	display: inline-flex;
	align-items: center;
	gap: 4px;
	font-size: 12px;
	line-height: 1.4;
	color: var(--dsw-alias-label-tertiary);
	text-decoration: none;
	transition: color 0.15s ease;
}
.ts-ghu-repo:hover { color: var(--dsw-alias-label-primary); }
.ts-section[data-section="github-update"] .ts-panel {
	border: 0.5px solid var(--dsw-alias-border-l2);
	padding: 0 16px;
}
.ts-ghu-hero {
	display: flex;
	align-items: flex-start;
	justify-content: space-between;
	gap: 12px 16px;
	flex-wrap: wrap;
	padding: 14px 0;
}
.ts-ghu-versions { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
.ts-ghu-ver-line { display: flex; align-items: baseline; gap: 8px; flex-wrap: wrap; }
.ts-ghu-mono {
	font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
	font-variant-numeric: tabular-nums;
}
.ts-ghu-ver-current { font-size: 18px; font-weight: 600; line-height: 1.25; color: var(--dsw-alias-label-primary); letter-spacing: -0.01em; }
.ts-ghu-ver-old { font-size: 14px; font-weight: 500; line-height: 1.3; color: var(--dsw-alias-label-tertiary); }
.ts-ghu-ver-arrow { display: inline-flex; align-items: center; align-self: center; color: var(--dsw-alias-state-business-primary, var(--dsw-static-blue-500, #3b82f6)); }
.ts-ghu-ver-new { font-size: 18px; font-weight: 600; line-height: 1.25; color: var(--dsw-alias-state-business-primary, var(--dsw-static-blue-500, #3b82f6)); letter-spacing: -0.01em; }
.ts-ghu-ver-sub { font-size: 12px; line-height: 1.45; color: var(--dsw-alias-label-tertiary); }
.ts-ghu-meta-col { display: flex; flex-direction: column; align-items: flex-end; gap: 4px; flex-shrink: 0; }
.ts-ghu-commit-chip {
	display: inline-flex;
	align-items: center;
	gap: 5px;
	height: 24px;
	padding: 0 8px;
	border-radius: var(--dsw-radius-sm, 6px);
	border: 0.5px solid var(--dsw-alias-border-l3, var(--dsw-alias-border-l2));
	background: var(--dsw-alias-bg-layer-2, var(--dsw-alias-bg-layer-3, transparent));
	color: var(--dsw-alias-label-secondary);
	font-size: 12px;
	line-height: 1;
	text-decoration: none;
	transition: background-color 0.15s ease, color 0.15s ease, border-color 0.15s ease;
}
.ts-ghu-commit-chip:hover {
	background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.1));
	color: var(--dsw-alias-label-primary);
	border-color: var(--dsw-alias-border-l4, var(--dsw-alias-border-l3));
}
.ts-ghu-time { font-size: 11px; line-height: 1.4; color: var(--dsw-alias-label-tertiary); font-variant-numeric: tabular-nums; }
.ts-ghu-commit-row {
	display: flex;
	align-items: center;
	gap: 10px;
	padding: 10px 0;
	border-top: 0.5px solid var(--dsw-alias-border-l2);
	min-width: 0;
}
.ts-ghu-commit-label { font-size: 12px; font-weight: 500; line-height: 1.4; color: var(--dsw-alias-label-tertiary); flex-shrink: 0; }
.ts-ghu-commit-msg {
	font-size: 12px;
	line-height: 1.45;
	color: var(--dsw-alias-label-secondary);
	white-space: nowrap;
	overflow: hidden;
	text-overflow: ellipsis;
	min-width: 0;
	flex: 1;
}
.ts-ghu-confirm {
	margin: 2px 0 14px;
	padding: 12px 14px;
	border-radius: var(--dsw-radius-sm, 6px);
	border: 0.5px solid rgba(59, 130, 246, 0.28);
	border-color: color-mix(in srgb, var(--dsw-alias-state-business-primary, #3b82f6) 28%, var(--dsw-alias-border-l2));
	background: rgba(59, 130, 246, 0.06);
	background: color-mix(in srgb, var(--dsw-alias-state-business-primary, #3b82f6) 6%, var(--dsw-alias-bg-layer-2, transparent));
	display: flex;
	flex-direction: column;
	gap: 6px;
}
.ts-ghu-confirm-head { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.ts-ghu-confirm-title { margin: 0; font-size: 13px; font-weight: 500; line-height: 1.4; color: var(--dsw-alias-label-primary); }
.ts-ghu-confirm-desc { margin: 0; font-size: 12px; line-height: 1.5; color: var(--dsw-alias-label-secondary); }
.ts-ghu-confirm-actions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin-top: 6px; }
.ts-ghu-banner {
	display: flex;
	align-items: flex-start;
	gap: 8px;
	margin: 2px 0 14px;
	padding: 10px 12px;
	border-radius: var(--dsw-radius-sm, 6px);
	font-size: 12px;
	line-height: 1.5;
	word-break: break-word;
}
.ts-ghu-banner-icon { flex-shrink: 0; margin-top: 2px; display: inline-flex; }
.ts-ghu-banner[data-tone="ok"] {
	color: var(--dsw-alias-state-success-primary, var(--dsw-static-green-500, #16a34a));
	background: rgba(22, 163, 74, 0.10);
	background: color-mix(in srgb, var(--dsw-alias-state-success-primary, #16a34a) 10%, transparent);
}
.ts-ghu-banner[data-tone="warn"] {
	color: var(--dsw-alias-state-warn-label, var(--dsw-static-yellow-500, #d97706));
	background: rgba(217, 119, 6, 0.10);
	background: color-mix(in srgb, var(--dsw-alias-state-warn-label, #d97706) 10%, transparent);
}
.ts-ghu-banner[data-tone="error"] {
	color: var(--dsw-alias-state-error-primary, var(--dsw-alias-label-error, #dc2626));
	background: rgba(220, 38, 38, 0.09);
	background: color-mix(in srgb, var(--dsw-alias-state-error-primary, #dc2626) 9%, transparent);
}
.ts-ghu-foot-meta {
	margin-left: auto;
	display: inline-flex;
	align-items: center;
	gap: 5px;
	font-size: 12px;
	line-height: 1.5;
	color: var(--dsw-alias-label-tertiary);
	font-variant-numeric: tabular-nums;
	white-space: nowrap;
}
.ts-ghu-foot-meta[data-tone="ok"] { color: var(--dsw-alias-state-success-primary, var(--dsw-static-green-500, #16a34a)); }
.ts-ghu-skeleton {
	height: 20px;
	width: 96px;
	border-radius: var(--dsw-radius-sm, 6px);
	background: var(--dsw-alias-bg-layer-3, rgba(127, 127, 127, 0.14));
	animation: ts-ghu-pulse 1.4s ease-in-out infinite;
}
.ts-ghu-skeleton-sm { height: 22px; width: 76px; }
@keyframes ts-ghu-spin { to { transform: rotate(360deg); } }
@keyframes ts-ghu-pulse { 0%, 100% { opacity: 0.5; } 50% { opacity: 1; } }
@media (prefers-reduced-motion: reduce) {
	.ts-ghu-spinner, .ts-ghu-skeleton { animation: none; }
}
`

    function ensureStyles() {
      if (typeof document === 'undefined') return () => {}
      let style = document.getElementById(STYLE_ID)
      if (style !== null) {
        style.textContent = CSS
        return () => { style.remove() }
      }
      style = document.createElement('style')
      style.id = STYLE_ID
      style.textContent = CSS
      document.head.appendChild(style)
      return () => { style.remove() }
    }

    function options(schema, field) {
      const refs = schema?.refs
      const root = refs?.[schema.uid]
      const union = refs?.[root?.dict?.[field]]
      if (union?.type !== 'union') return []
      return union.list.flatMap((id) => {
        const option = refs[id]
        if (option?.type !== 'const' || typeof option.value !== 'string') return []
        const description = option.meta?.description
        const label = typeof description === 'string' ? description : description?.en ?? option.value
        return [{ value: option.value, label }]
      })
    }

    function choices(schema, field) {
      return options(schema, field).map(option => option.value)
    }

    // Family aliases such as `zsh` or `bash` remain in the Config union so a
    // profile that saved one still loads, but they only name "the first
    // installation" of a family the list already shows by path. Hide them
    // unless the saved value is one of them, which keeps that row visible.
    const MODE_VALUES = new Set(['auto', 'default', 'wsl', 'pwsh7', 'powershell'])
    const LEGACY_MODE_VALUES = new Set(['live'])
    function isAutoMode(value) {
      return value === 'auto' || value === 'live'
    }
    function isFamilyAlias(value) {
      return typeof value === 'string' && !value.includes(':') && !MODE_VALUES.has(value) && !LEGACY_MODE_VALUES.has(value)
    }
    // An installation id names its family, so the list can tell which alias a
    // row already covers: `posix-zsh:<hash>` and `git-bash:<hash>` stand for the
    // `zsh` and `bash` aliases. An alias with no installation row stays visible.
    function familyOf(value) {
      const colon = value.indexOf(':')
      if (colon < 0) return undefined
      const prefix = value.slice(0, colon)
      if (prefix.startsWith('posix-')) return prefix.slice('posix-'.length)
      if (prefix === 'git-bash' || prefix === 'msys2' || prefix === 'cygwin') return 'bash'
      return undefined
    }
    // Every macOS and most Linux hosts ship dash, ksh, csh and tcsh, so a list
    // built from "what runs here" is long before the person chooses anything.
    // Start from the shells people actually pick; the rest stay one toggle away
    // and always appear when they are the saved value.
    const COMMON_FAMILIES = new Set(['bash', 'zsh', 'fish'])
    const COMMON_IDS = new Set(['auto', 'default', 'pwsh7', 'powershell', 'wsl'])
    function isCommonShell(value) {
      if (COMMON_IDS.has(value)) return true
      const family = isFamilyAlias(value) ? value : familyOf(value)
      return family !== undefined && COMMON_FAMILIES.has(family)
    }

    function operations(base, draft, shellOptions, distributions) {
      if (!shellOptions.includes(draft.shell)) throw new Error('Selected shell is unavailable')
      if (draft.shell === 'wsl' && !distributions.includes(draft.wslDistribution)) {
        throw new Error('Selected WSL distribution is unavailable')
      }
      const next = {
        shell: draft.shell,
        shellPath: draft.shell !== 'default' && draft.shell === base.shell
          ? base.shellPath ?? null : null,
        wslDistribution: draft.shell === 'wsl' ? draft.wslDistribution : null,
      }
      return Object.entries(next).flatMap(([field, value]) =>
        (base[field] ?? (field === 'shell' ? 'auto' : null)) === value
          ? [] : [{ op: 'set', path: [field], value }])
    }

    // 顶层只声明核心配置页依赖；remote.pluginManager 走可选注入，避免在未挂载
    // pluginManager 的裁剪/自定义 profile 上阻塞整个 Shell 设置页。
    const inject = ['slots', 'configForms', 'locale']

    // Cordis 4.2.2+（DSH 0.4.0-alpha.1+）将关联服务分隔符由 `.` 改为 `:`；
    // 旧版（0.2.x/0.3.x）仍使用 `.`。通过已注册属性探测宿主代际，确保新旧版本
    // 及未来移除 P19 兼容层后均能正确注入。
    function pluginManagerServiceKey(ctx) {
      const props = ctx?.reflect?.props
      if (props && Object.keys(props).some((key) =>
        key.startsWith('remote:') || key.startsWith('connection:') || key.startsWith('uiSession:'))) {
        return 'remote:pluginManager'
      }
      return 'remote.pluginManager'
    }

    /** 版本号比较：核心数字段优先，稳定版高于同号预发布版。 */
    function compareVersions(a, b) {
      const parse = (value) => {
        const [core, pre] = String(value).split('-', 2)
        return { core: core.split('.').map((part) => Number.parseInt(part, 10) || 0), pre }
      }
      const left = parse(a)
      const right = parse(b)
      for (let index = 0; index < 3; index += 1) {
        const x = left.core[index] ?? 0
        const y = right.core[index] ?? 0
        if (x !== y) return x > y ? 1 : -1
      }
      if (left.pre === right.pre) return 0
      if (left.pre === undefined) return 1
      if (right.pre === undefined) return -1
      return left.pre > right.pre ? 1 : -1
    }

    function formatVersion(value) {
      if (typeof value !== 'string' || value.trim() === '') return null
      return value.startsWith('v') ? value : `v${value}`
    }

    function formatClockTime(iso) {
      if (typeof iso !== 'string') return null
      const date = new Date(iso)
      if (Number.isNaN(date.getTime())) return null
      const pad = (n) => String(n).padStart(2, '0')
      return `${pad(date.getHours())}:${pad(date.getMinutes())}`
    }

    function formatCommitTime(iso, t) {
      if (typeof iso !== 'string') return null
      const date = new Date(iso)
      if (Number.isNaN(date.getTime())) return null
      const diffMs = Date.now() - date.getTime()
      const pad = (n) => String(n).padStart(2, '0')
      const full = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`
      if (diffMs < 0 || diffMs >= 7 * 86_400_000) return { label: `${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`, title: full }
      const mins = Math.floor(diffMs / 60_000)
      if (mins < 1) return { label: t('updateJustNow'), title: full }
      if (mins < 60) return { label: t('updateMinsAgo').replace('{n}', String(mins)), title: full }
      const hours = Math.floor(mins / 60)
      if (hours < 24) return { label: t('updateHoursAgo').replace('{n}', String(hours)), title: full }
      return { label: t('updateDaysAgo').replace('{n}', String(Math.floor(hours / 24))), title: full }
    }

    function svgIcon(size, paths) {
      return h('svg', {
        width: size,
        height: size,
        viewBox: '0 0 16 16',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 1.5,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        'aria-hidden': true,
      }, ...paths)
    }

    const iconGitCommit = () => svgIcon(12, [
      h('circle', { key: 'c', cx: 8, cy: 8, r: 2.6 }),
      h('line', { key: 'l', x1: 1.5, y1: 8, x2: 5.4, y2: 8 }),
      h('line', { key: 'r', x1: 10.6, y1: 8, x2: 14.5, y2: 8 }),
    ])
    const iconExternal = () => svgIcon(11, [
      h('path', { key: 'a', d: 'M6 3.5h6.5V10' }),
      h('path', { key: 'b', d: 'M12.5 3.5L4.5 11.5' }),
    ])
    const iconArrowRight = () => svgIcon(14, [
      h('line', { key: 'l', x1: 2.5, y1: 8, x2: 13, y2: 8 }),
      h('path', { key: 'p', d: 'M9.2 4.2L13.2 8l-4 3.8' }),
    ])
    const iconCheck = () => svgIcon(14, [
      h('circle', { key: 'c', cx: 8, cy: 8, r: 6 }),
      h('path', { key: 'p', d: 'M5.5 8.2L7.2 9.9L10.7 6.3' }),
    ])
    const iconAlert = () => svgIcon(14, [
      h('circle', { key: 'c', cx: 8, cy: 8, r: 6 }),
      h('line', { key: 'l', x1: 8, y1: 5, x2: 8, y2: 8.4 }),
      h('circle', { key: 'd', cx: 8, cy: 10.8, r: 0.6, fill: 'currentColor', stroke: 'none' }),
    ])
    const iconInfo = () => svgIcon(14, [
      h('circle', { key: 'c', cx: 8, cy: 8, r: 6 }),
      h('line', { key: 'l', x1: 8, y1: 7.4, x2: 8, y2: 11 }),
      h('circle', { key: 'd', cx: 8, cy: 5.2, r: 0.6, fill: 'currentColor', stroke: 'none' }),
    ])

    /** 插件详情页的 GitHub 版本区域；只在该 bundle 的页面渲染。 */
    function GithubUpdateSection(props) {
      const t = props.t
      const target = props.subject?.kind === 'bundle' && props.subject.pkg?.name === 'dsh-shell'
      const [state, setState] = React.useState({
        phase: 'loading', installed: undefined, latest: undefined, error: null, note: null, noteTone: 'ok', confirming: false,
      })
      const patch = (next) => setState((current) => ({ ...current, ...next }))
      // 手动检查已是最新时短暂提示 4 秒；使用 effect 管理定时器，卸载自动清理。
      const [flash, setFlash] = React.useState(null)
      React.useEffect(() => {
        if (flash === null) return undefined
        const timer = setTimeout(() => setFlash(null), 4000)
        return () => clearTimeout(timer)
      }, [flash])

      const check = React.useCallback(async (isCancelled = () => false, manual = false) => {
        if (!target) return
        patch({ phase: 'checking', error: null, note: null, confirming: false })
        setFlash(null)
        let latest
        try {
          if (typeof fetch !== 'function') throw new Error('fetch unavailable')
          const url = manual ? '/api/dsh-shell/github-update?force=1' : '/api/dsh-shell/github-update'
          const response = await fetch(url, { headers: { accept: 'application/json' } })
          let value
          try { value = await response.json() } catch { value = undefined }
          if (!response.ok) {
            const serverError = typeof value?.error === 'string' && value.error.trim() !== '' ? value.error.trim() : null
            throw Object.assign(new Error(serverError ?? ('HTTP ' + response.status)), { userMessage: serverError })
          }
          if (!value || typeof value.version !== 'string' || typeof value.spec !== 'string' || typeof value.commit !== 'string') throw new Error('invalid response')
          latest = value
        } catch (error) {
          if (isCancelled()) return
          props.log?.('github update check failed', error)
          const message = typeof error?.userMessage === 'string' ? error.userMessage.slice(0, 300) : t('updateUnavailable')
          patch({ phase: 'ready', error: message })
          return
        }
        if (isCancelled()) return
        const nextInstalled = typeof latest.installed === 'string' ? latest.installed : undefined
        patch({ phase: 'ready', installed: nextInstalled, latest, error: null })
        if (manual) {
          const newer = nextInstalled !== undefined && compareVersions(latest.version, nextInstalled) > 0
          if (!newer) setFlash(t('updateUpToDate'))
        }
      }, [props, t, target])

      React.useEffect(() => {
        if (!target) return undefined
        let cancelled = false
        void check(() => cancelled)
        return () => { cancelled = true }
      }, [target])

      if (!target) return null
      const installed = state.installed
      const latest = state.latest
      const available = installed !== undefined && latest !== undefined && compareVersions(latest.version, installed) > 0
      const upToDate = state.phase === 'ready' && state.error === null && installed !== undefined && latest !== undefined && !available
      const busy = state.phase === 'loading' || state.phase === 'checking' || state.phase === 'updating'
      const update = async () => {
        if (!available || state.confirming !== true || typeof props.applyUpdate !== 'function') return
        patch({ phase: 'updating', error: null, note: null })
        try {
          const answer = await props.applyUpdate(latest.version, latest.spec)
          if (!answer || answer.ok !== true) throw new Error(answer?.error?.message ?? 'update failed')
          // updateBundle 返回 { from, to, step, result }，application 在 result 里。
          const value = answer.value
          const application = value?.result?.application ?? value?.application
          if (application === 'failed' || application === 'cancelled' || application === undefined) {
            const failure = value?.result?.error
            throw new Error(failure?.diagnostic ?? failure?.code ?? 'update did not apply')
          }
          patch({
            phase: 'ready',
            confirming: false,
            // 已安装目标版本后不再显示“立即更新”，即使页面还没重新挂载。
            installed: latest.version,
            noteTone: application === 'restart-required' ? 'warn' : 'ok',
            note: application === 'applied' ? t('updateApplied')
              : application === 'restart-required' ? t('updateRestart') : t('updateDone'),
          })
        } catch (error) {
          props.log?.('pluginManager.update failed', error)
          // 显示宿主返回的具体原因，便于区分锁冲突、网络失败与规格拒绝。
          const detail = typeof error?.message === 'string' ? error.message.trim() : ''
          patch({ phase: 'ready', confirming: false, error: `${t('updateFailed')}${detail === '' ? '' : ' ' + detail}`.slice(0, 300) })
        }
      }

      const repoName = typeof latest?.repository === 'string' && /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(latest.repository)
        ? latest.repository : 'Luca4Don3/dsh-shell'
      const repoUrl = `https://github.com/${repoName}`
      const commitHref = typeof latest?.commitUrl === 'string' && /^https:\/\//.test(latest.commitUrl)
        ? latest.commitUrl : (latest ? `${repoUrl}/commit/${latest.commit}` : repoUrl)
      const badge = state.phase === 'updating' ? { state: 'busy', spin: true, label: t('updateBadgeUpdating') }
        : state.phase === 'loading' || state.phase === 'checking' ? { state: 'busy', spin: true, label: t('updateBadgeChecking') }
          : state.error !== null && latest === undefined ? { state: 'error', spin: false, label: t('updateBadgeFailed') }
            : available ? { state: 'available', spin: false, label: t('updateBadgeAvailable') }
              : upToDate ? { state: 'ok', spin: false, label: t('updateBadgeLatest') }
                : null

      const installedTag = formatVersion(installed)
      const latestTag = formatVersion(latest?.version)
      const commitTime = formatCommitTime(latest?.publishedAt, t)
      const checkedTime = formatClockTime(latest?.checkedAt)

      const versionBlock = state.phase === 'loading' && installedTag === null
        ? h('div', { className: 'ts-ghu-versions' },
            h('div', { className: 'ts-ghu-skeleton', 'aria-hidden': true }),
            h('span', { className: 'ts-ghu-ver-sub' }, t('updateCheckingHint')))
        : available
          ? h('div', { className: 'ts-ghu-versions' },
              h('div', { className: 'ts-ghu-ver-line' },
                h('span', { className: 'ts-ghu-mono ts-ghu-ver-old' }, installedTag),
                h('span', { className: 'ts-ghu-ver-arrow' }, iconArrowRight()),
                h('span', { className: 'ts-ghu-mono ts-ghu-ver-new' }, latestTag)),
              h('span', { className: 'ts-ghu-ver-sub' }, `${t('updateCurrent')} → ${t('updateLatest')}`))
          : h('div', { className: 'ts-ghu-versions' },
              h('div', { className: 'ts-ghu-ver-line' },
                h('span', { className: 'ts-ghu-mono ts-ghu-ver-current' }, installedTag ?? t('updateUnknown'))),
              h('span', { className: 'ts-ghu-ver-sub' },
                busy ? t('updateCheckingHint')
                  : upToDate ? t('updateSynced') : t('updateCurrent')))

      const metaCol = state.phase === 'loading' && latest === undefined
        ? h('div', { className: 'ts-ghu-meta-col' },
            h('div', { className: 'ts-ghu-skeleton ts-ghu-skeleton-sm', 'aria-hidden': true }))
        : latest === undefined ? null
          : h('div', { className: 'ts-ghu-meta-col' },
              h('a', {
                className: 'ts-ghu-commit-chip ts-ghu-mono',
                href: commitHref,
                target: '_blank',
                rel: 'noreferrer noopener',
                title: t('updateCommitLink'),
              }, iconGitCommit(), latest.commit.slice(0, 7), iconExternal()),
              commitTime === null ? null : h('span', { className: 'ts-ghu-time', title: commitTime.title }, commitTime.label))

      const commitRow = typeof latest?.commitMessage === 'string' && latest.commitMessage.trim() !== ''
        ? h('div', { className: 'ts-ghu-commit-row' },
            h('span', { className: 'ts-ghu-commit-label' }, t('updateCommit')),
            h('span', { className: 'ts-ghu-commit-msg', title: latest.commitMessage }, latest.commitMessage))
        : null

      const confirmBox = state.confirming === true && latest !== undefined
        ? h('div', { className: 'ts-ghu-confirm', role: 'region', 'aria-label': t('updateConfirm') },
            h('div', { className: 'ts-ghu-confirm-head' },
              h('p', { className: 'ts-ghu-confirm-title' }, t('updateConfirmTitle').replace('{version}', latestTag ?? latest.version)),
              h('span', { className: 'ts-ghu-mono ts-ghu-time' }, latest.commit.slice(0, 7))),
            h('p', { className: 'ts-ghu-confirm-desc' }, t('updateConfirmHint').replace('{version}', latestTag ?? latest.version)),
            h('div', { className: 'ts-ghu-confirm-actions' },
              h(Button, { variant: 'primary', disabled: busy, onClick: () => void update() },
                state.phase === 'updating' ? t('updateBusy') : t('updateConfirm')),
              h(Button, { variant: 'outline', disabled: busy, onClick: () => patch({ confirming: false }) }, t('updateCancel'))))
        : null

      const banner = state.error !== null
        ? h('div', { className: 'ts-ghu-banner', 'data-tone': 'error', role: 'alert' },
            h('span', { className: 'ts-ghu-banner-icon' }, iconAlert()),
            h('span', null, state.error))
        : state.note !== null
          ? h('div', { className: 'ts-ghu-banner', 'data-tone': state.noteTone, role: 'status' },
              h('span', { className: 'ts-ghu-banner-icon' }, state.noteTone === 'warn' ? iconInfo() : iconCheck()),
              h('span', null, state.note))
          : null

      const footMeta = flash !== null
        ? h('span', { className: 'ts-ghu-foot-meta', 'data-tone': 'ok', role: 'status' }, iconCheck(), flash)
        : state.phase === 'updating'
          ? h('span', { className: 'ts-ghu-foot-meta', role: 'status' }, t('updateBusyHint'))
          : checkedTime !== null
            ? h('span', { className: 'ts-ghu-foot-meta' }, t('updateCheckedAt').replace('{time}', checkedTime))
            : null

      const actions = state.confirming === true ? null : h('div', { className: 'ts-actions' },
        available
          ? h(Button, { variant: 'primary', disabled: busy, onClick: () => patch({ confirming: true, note: null, error: null }) }, t('updateNow'))
          : null,
        h(Button, { variant: 'outline', disabled: busy, onClick: () => void check(undefined, true) },
          state.phase === 'checking' || state.phase === 'loading' ? t('updateChecking') : t('updateCheck')),
        footMeta)

      return h('section', { className: 'ts-section', 'data-section': 'github-update' },
        h('div', { className: 'ts-ghu-header' },
          h('div', { className: 'ts-ghu-title-group' },
            h('h4', { className: 'ts-title' }, t('updateTitle')),
            badge === null ? null : h('span', { className: 'ts-ghu-badge', 'data-state': badge.state },
              h('span', { className: badge.spin ? 'ts-ghu-spinner' : 'ts-ghu-badge-dot', 'aria-hidden': true }),
              badge.label)),
          h('a', {
            className: 'ts-ghu-repo ts-ghu-mono',
            href: repoUrl,
            target: '_blank',
            rel: 'noreferrer noopener',
            title: t('updateRepoLink'),
          }, repoName, iconExternal())),
        h('p', { className: 'ts-desc' }, t('updateDesc')),
        h('div', { className: 'ts-panel' },
          h('div', { className: 'ts-ghu-hero' }, versionBlock, metaCol),
          commitRow,
          confirmBox,
          banner),
        actions)
    }

    function apply(ctx) {
      const t = ctx.locale.bind(namespace)
      ctx.effect(() => ctx.locale.register(namespace, { en, zh }))
      ctx.effect(ensureStyles)
      const form = ctx.configForms.get(entryId)
      const mirror = ctx.configForms.describe()
      const subscribeForm = (listener) => form.subscribe(listener)
      const readForm = () => form.getSnapshot()
      const subscribeMirror = (listener) => mirror.subscribe(listener)
      const readMirror = () => mirror.getSnapshot()

      function ShellConfigPage() {
        const state = React.useSyncExternalStore(subscribeForm, readForm)
        const document = React.useSyncExternalStore(subscribeMirror, readMirror)
        const schema = document.view?.namespaces.find((row) => row.ns === entryId)?.schema
        const savedShell = state.value?.shell ?? 'auto'
        const allShellItems = options(schema, 'shell')
        const installedFamilies = new Set(allShellItems.map(item => familyOf(item.value)).filter(Boolean))
        // A null draft follows the Host values, so a rejected save (or another
        // tab writing the same namespace) shows the reloaded configuration
        // without an effect that runs after the first paint.
        const [draft, setDraft] = React.useState(null)
        const [saving, setSaving] = React.useState(false)
        const [message, setMessage] = React.useState(null)
        const [showAll, setShowAll] = React.useState(false)
        const [live, setLive] = React.useState({ status: 'idle', shells: [], current: null })
        const [liveChoice, setLiveChoice] = React.useState('')
        const [liveBusy, setLiveBusy] = React.useState(false)
        React.useEffect(() => {
          if (!isAutoMode(savedShell)) {
            setLive({ status: 'idle', shells: [], current: null })
            return undefined
          }
          if (typeof fetch !== 'function') {
            setLive({ status: 'error', shells: [], current: null })
            return undefined
          }
          let cancelled = false
          setLive(previous => ({ ...previous, status: 'loading' }))
          fetch('/api/dsh-shell/live/state', {
            credentials: 'same-origin',
            headers: { accept: 'application/json' },
          })
            .then(async response => {
              const data = await response.json()
              if (!response.ok) throw new Error(data.error ?? 'request failed')
              return data
            })
            .then(data => {
              if (cancelled) return
              setLive({ status: 'ready', shells: data.shells ?? [], current: data.current ?? null })
              setLiveChoice(data.current?.id ?? data.shells?.[0]?.id ?? '')
            })
            .catch(() => {
              if (!cancelled) setLive({ status: 'error', shells: [], current: null })
            })
          return () => { cancelled = true }
        }, [savedShell])
        const withoutAliases = allShellItems.filter(item =>
          (!LEGACY_MODE_VALUES.has(item.value) && (!isFamilyAlias(item.value) || !installedFamilies.has(item.value)))
          || item.value === savedShell
          || item.value === draft?.shell)
        const shellItems = withoutAliases.filter(item => showAll || isCommonShell(item.value)
          || item.value === savedShell
          || item.value === draft?.shell)
        const hiddenCount = withoutAliases.length - shellItems.length
        const shellOptions = shellItems.map(item => item.value)
        const distributionItems = options(schema, 'wslDistribution')
        const distributions = distributionItems.map(item => item.value)

        const header = h('h4', { className: 'ts-title' }, t('title'))
        if (state.status !== 'ready') {
          return h('section', { className: 'ts-section' }, header,
            h('p', { className: 'ts-desc', role: 'status' }, t(state.status === 'loading' ? 'loading' : 'unavailable')))
        }
        if (!shellOptions.length) {
          return h('section', { className: 'ts-section' }, header,
            h('p', { className: 'ts-desc', role: 'status' }, t('noChoices')))
        }

        const current = draft ?? {
          revision: state.revision,
          base: state.value,
          shell: state.value.shell ?? 'auto',
          wslDistribution: distributions.includes(state.value.wslDistribution)
            ? state.value.wslDistribution
            : distributions[0] || '',
        }
        let edits = []
        try {
          edits = operations(current.base, current, shellOptions, distributions)
        } catch {}
        const canSave = state.writable && !saving && edits.length > 0 && shellOptions.includes(current.shell)
          && (current.shell !== 'wsl' || distributions.includes(current.wslDistribution))

        const mode = isAutoMode(current.shell) ? 'modeAuto' : current.shell === 'default' ? 'modeDefault' : 'modeManual'

        const save = async () => {
          if (!canSave) return
          setSaving(true)
          setMessage(null)
          try {
            const accepted = await form.mutate(edits, current.revision)
            if (!accepted) {
              setDraft(null)
              setMessage({ tone: 'error', text: t('reloaded') })
              return
            }
            setDraft(null)
            setMessage({ tone: 'ok', text: t('saved') })
          } catch {
            setMessage({ tone: 'error', text: t('failed') })
          } finally {
            setSaving(false)
          }
        }

        const applyLive = async () => {
          if (!liveChoice || liveBusy || saving) return
          setLiveBusy(true)
          setMessage(null)
          try {
            const response = await fetch('/api/dsh-shell/live/select', {
              method: 'POST',
              credentials: 'same-origin',
              headers: { 'content-type': 'application/json' },
              body: JSON.stringify({ shell: liveChoice }),
            })
            const data = await response.json()
            if (!response.ok) throw new Error(data.error ?? 'request failed')
            setLive({ status: 'ready', shells: data.shells ?? live.shells, current: data.current ?? null })
            setLiveChoice(data.current?.id ?? liveChoice)
            setMessage({ tone: 'ok', text: t('liveSaved') })
          } catch {
            setMessage({ tone: 'error', text: t('liveFailed') })
          } finally {
            setLiveBusy(false)
          }
        }

        return h('section', { className: 'ts-section' },
          header,
          h('p', { className: 'ts-desc' }, t('description')),
          h('div', { className: 'ts-panel' },
            h('div', { className: 'ts-field' },
              h('div', { className: 'ts-head' },
                h('label', { className: 'ts-label', htmlFor: 'dsh-shell-shell' }, t('shell'))),
              h('select', {
                id: 'dsh-shell-shell',
                className: 'ts-select',
                'aria-describedby': 'dsh-shell-shell-hint',
                value: current.shell,
                disabled: saving || !state.writable,
                onChange: (event) => {
                  const shell = event.target.value
                  const nextDistribution = distributions.includes(current.wslDistribution)
                    ? current.wslDistribution : distributions[0] || ''
                  setDraft({ ...current, shell,
                    wslDistribution: shell === 'wsl' ? nextDistribution : '' })
                  setMessage(null)
                },
              }, shellItems.map(({ value, label }) => h('option', { key: value, value },
                isFamilyAlias(value) || LEGACY_MODE_VALUES.has(value) ? value + ' · ' + t('legacySelected') : label))),
              h('p', { className: 'ts-hint', id: 'dsh-shell-shell-hint' }, t(mode))),
            current.shell === 'wsl' && distributions.length > 0 ? h('div', { className: 'ts-field' },
              h('div', { className: 'ts-head' },
                h('label', { className: 'ts-label', htmlFor: 'dsh-shell-wsl' }, t('distribution'))),
              h('select', {
                id: 'dsh-shell-wsl',
                className: 'ts-select',
                'aria-describedby': 'dsh-shell-wsl-hint',
                value: current.wslDistribution,
                disabled: saving || !state.writable,
                onChange: (event) => {
                  setDraft({ ...current, wslDistribution: event.target.value })
                  setMessage(null)
                },
              }, distributionItems.map(({ value, label }) => h('option', { key: value, value }, label))),
              h('p', { className: 'ts-hint', id: 'dsh-shell-wsl-hint' }, t('distributionHint'))) : null),
            isAutoMode(savedShell) ? h('div', { className: 'ts-field' },
              h('div', { className: 'ts-head' },
                h('span', { className: 'ts-label' }, t('liveShell')),
                h('span', { className: 'ts-value' }, live.status === 'ready'
                  ? live.current?.label ?? live.current?.shell ?? '' : '')),
              h('select', {
                className: 'ts-select',
                'aria-label': t('liveShell'),
                value: liveChoice,
                disabled: saving || liveBusy || live.status !== 'ready',
                onChange: (event) => setLiveChoice(event.target.value),
              }, (live.shells ?? []).map(item => h('option', { key: item.id, value: item.id }, item.label))),
              h('p', { className: 'ts-hint' }, live.status === 'error' ? t('liveUnavailable') : t('liveHint')),
              live.status === 'ready' ? h('div', { className: 'ts-live-actions' },
                h(Button, { variant: 'ghost', size: 'sm', disabled: saving || liveBusy || !liveChoice, onClick: applyLive },
                  liveBusy ? t('liveSaving') : t('liveApply'))) : null) : null,
          h('div', { className: 'ts-actions' },
            h(Button, { variant: 'primary', disabled: !canSave, onClick: save }, saving ? t('saving') : t('save')),
            hiddenCount > 0 || showAll
              ? h(Button, { variant: 'ghost', size: 'sm', disabled: saving, onClick: () => setShowAll(!showAll) },
                showAll ? t('showCommon') : t('showAll') + (hiddenCount > 0 ? ' (' + hiddenCount + ')' : ''))
              : null,
            !state.writable ? h('span', { className: 'ts-status', 'data-tone': 'muted' }, t('readOnly')) : null,
            message === null ? null : h('span', {
              className: 'ts-status',
              'data-tone': message.tone,
              role: message.tone === 'error' ? 'alert' : 'status',
            }, message.text)),
          h('p', { className: 'ts-footnote' }, t(isAutoMode(savedShell) ? 'liveHint' : 'restart')))
      }

      ctx.effect(() => ctx.configForms.whileServed([entryId], () =>
        ctx.slots.inject('plugins.bundle.config', () => ctx.slots.register({
          name: 'plugins.bundle.config',
          key: 'dsh-shell',
          locale: namespace,
        }, ShellConfigPage))))

      // 插件详情页的 GitHub 版本卡片；通过可选注入按需挂载，更新仍由 DSH 插件管理器执行。
      const registerGithubUpdate = (targetCtx) => {
        targetCtx.effect(() => targetCtx.slots.inject('plugins.detail.section', () => targetCtx.slots.register({
          name: 'plugins.detail.section',
          id: 'dsh-shell-github-update',
          order: 20,
          locale: namespace,
          inject: () => ({
            applyUpdate: async (version, spec) => {
              const manager = targetCtx.remote?.pluginManager
              if (manager === undefined || typeof manager.updateBundle !== 'function') throw new Error('pluginManager unavailable')
              return await manager.updateBundle('dsh-shell', version, { spec })
            },
            log: (label, error) => console.error('[dsh-shell]', label, error),
          }),
        }, GithubUpdateSection)))
      }
      if (typeof ctx.inject === 'function') {
        ctx.inject(['remote', pluginManagerServiceKey(ctx)], (pmCtx) => {
          registerGithubUpdate(pmCtx)
        })
      } else if (ctx.remote?.pluginManager !== undefined) {
        registerGithubUpdate(ctx)
      }
    }

    return { apply, inject, choices, options, operations, pluginManagerServiceKey }
  },
})
