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
    const Modal = primitives?.Modal
    const Tag = primitives?.Tag
    const StateDot = primitives?.StateDot
    const namespace = 'dsh-shell'
    const entryId = 'dsh-shell'
    const STYLE_ID = 'dsh-shell-shell-settings-style'
    const OVERLAY_ID = 'dsh-shell-update-overlay'
    const PENDING_UPDATE_KEY = Symbol.for('dsh-shell.pendingGithubUpdate')
    const PENDING_UPDATE_TTL_MS = 3 * 60_000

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
      updateTitle: 'Update dsh-shell',
      updateDesc: 'Checks GitHub main and hot-reloads through the DSH plugin manager.',
      updateBadgeLatest: 'Up to date',
      updateBadgeAvailable: 'Update available',
      updateBadgeChecking: 'Checking',
      updateBadgeUpdating: 'Updating',
      updateBadgeFailed: 'Check failed',
      updateCurrent: 'Installed',
      updateLatest: 'Latest on main',
      updateSource: 'Source',
      updateSynced: 'Installed · Synced with GitHub main',
      updateCheckingHint: 'Checking latest commit on GitHub main…',
      updateCommit: 'Latest commit',
      updateCheck: 'Check for updates',
      updateChecking: 'Checking…',
      updateNow: 'Upgrade to {version}',
      updateConfirmTitle: 'Update to {version}?',
      updateConfirm: 'Update',
      updateCancel: 'Cancel',
      updateClose: 'Close',
      updateFinish: 'Done',
      updateRetry: 'Retry',
      updateBusy: 'Updating…',
      updateBusyHint: 'Installing {version} from GitHub main… The plugin temporarily unloads during HMR; do not close or restart DSH.',
      updateUpToDate: 'Up to date',
      updateAvailable: 'A newer version is available on GitHub main.',
      updateConfirmHint: 'Will update from {from} to {to} from GitHub main. With HMR enabled, the plugin temporarily unloads and the detail page may briefly go blank while pnpm installs — do not close or restart DSH.',
      updateOverlayRunningTitle: 'Updating dsh-shell ({from} → {to})…',
      updateOverlayRunningHint: 'The plugin temporarily unloads during HMR. Do not close or restart DSH; this page will reopen once installation finishes.',
      updateRestoredHint: 'The previous version was restored automatically.',
      updateRestoreFailedHint: 'Automatic rollback also failed. Reinstall via Add plugin with github:Luca4Don3/dsh-shell.',
      updateAppliedTitle: 'Updated to {version}',
      updateApplied: 'The new version is now running.',
      updateRestartTitle: 'Updated to {version}',
      updateRestart: 'Restart DSH to finish applying this update.',
      updateDone: 'Update installed.',
      updateFailed: 'Update failed.',
      updateUnknown: 'Unknown',
      updateUnavailable: 'Cannot reach the host to check GitHub.',
      updateSourcePinnedTitle: 'Cannot update this install',
      updateSourcePinnedHint: 'This install is not pinned to a Git commit, so DSH cannot plan the update. Remove the plugin, then install the pinned spec {spec} again.',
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
      updateTitle: '更新 dsh-shell',
      updateDesc: '从 GitHub main 检查版本并由 DSH 插件管理器安全热更新。',
      updateBadgeLatest: '已是最新',
      updateBadgeAvailable: '可更新',
      updateBadgeChecking: '检查中',
      updateBadgeUpdating: '更新中',
      updateBadgeFailed: '检查失败',
      updateCurrent: '当前安装',
      updateLatest: 'GitHub main 最新',
      updateSource: '安装来源',
      updateSynced: '当前安装 · 已与 GitHub main 同步',
      updateCheckingHint: '正在读取 GitHub main 最新提交…',
      updateCommit: '最新提交',
      updateCheck: '检查更新',
      updateChecking: '检查中…',
      updateNow: '升级到 {version}',
      updateConfirmTitle: '确认更新到 {version}？',
      updateConfirm: '更新',
      updateCancel: '取消',
      updateClose: '关闭',
      updateFinish: '完成',
      updateRetry: '重试',
      updateBusy: '正在更新…',
      updateBusyHint: '正在从 GitHub main 安装 {version}… HMR 更新期间插件会短暂卸载，请勿关闭或重启 DSH。',
      updateUpToDate: '已是最新版本',
      updateAvailable: 'GitHub main 有更新的版本。',
      updateConfirmHint: '将从 {from} 更新到 {to}（来自 GitHub main）。开启 HMR 时插件会先短暂卸载再重装，详情页可能短暂空白，请勿关闭或重启 DSH。',
      updateOverlayRunningTitle: '正在更新 dsh-shell（{from} → {to}）…',
      updateOverlayRunningHint: 'HMR 更新期间插件会短暂卸载并重装，请勿关闭或重启 DSH；完成后将自动恢复页面。',
      updateRestoredHint: '已自动回滚到旧版本。',
      updateRestoreFailedHint: '自动回滚也未成功，请在「添加插件」中重新安装 github:Luca4Don3/dsh-shell。',
      updateAppliedTitle: '已更新到 {version}',
      updateApplied: '新版本已经开始运行。',
      updateRestartTitle: '已更新到 {version}',
      updateRestart: '重启 DSH 后生效。',
      updateDone: '更新已安装。',
      updateFailed: '更新失败。',
      updateUnknown: '未知',
      updateUnavailable: '无法连接宿主检查更新。',
      updateSourcePinnedTitle: '无法更新当前安装',
      updateSourcePinnedHint: '当前安装没有 pin 到 Git 提交，DSH 无法规划本次更新。请先移除本插件，再用 {spec} 重新安装。',
      updateCheckedAt: '上次检查于 {time}',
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
/* 顶部插件操作区与更新对话框：对齐 DSH 原生 npm 更新样式（PluginManagerPage / UpdateDialog） */
.ts-ghu-action {
	padding: 0 12px;
	font-size: 13px;
	line-height: 20px;
}
.ts-ghu-note {
	display: inline-flex;
	align-items: center;
	gap: 5px;
	font-size: 12px;
	line-height: 1.4;
	color: var(--dsw-alias-label-tertiary);
	max-width: 320px;
}
.ts-ghu-note[data-tone="ok"] { color: var(--dsw-alias-state-success-primary, var(--dsw-static-green-500, #16a34a)); }
.ts-ghu-note[data-tone="warn"] { color: var(--dsw-alias-state-warn-label, var(--dsw-static-yellow-500, #d97706)); }
.ts-ghu-note[data-tone="error"] { color: var(--dsw-alias-state-error-primary, var(--dsw-alias-label-error, #dc2626)); }
.ts-ghu-note-text {
	overflow: hidden;
	text-overflow: ellipsis;
	white-space: nowrap;
}
.ts-ghu-tag {
	display: inline-flex;
	align-items: center;
	height: 20px;
	padding: 0 8px;
	border-radius: 999px;
	font-size: 11px;
	font-weight: 500;
	line-height: 1;
	white-space: nowrap;
	color: var(--dsw-alias-state-business-primary, var(--dsw-static-blue-500, #3b82f6));
	background: color-mix(in srgb, var(--dsw-alias-state-business-primary, #3b82f6) 13%, transparent);
}
.ts-ghu-spinner {
	display: inline-block;
	width: 12px;
	height: 12px;
	border-radius: 50%;
	border: 1.5px solid currentColor;
	border-top-color: transparent;
	flex-shrink: 0;
	animation: ts-ghu-spin 0.8s linear infinite;
}
.ts-ghu-mono {
	font-family: var(--ds-font-family-code, ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace);
	font-variant-numeric: tabular-nums;
}
.ts-ghu-dialog { width: min(460px, 100%); max-height: min(800px, 100%); }
.ts-ghu-body {
	display: flex;
	flex-direction: column;
	gap: 16px;
	min-width: 0;
}
.ts-ghu-versions {
	display: flex;
	align-items: center;
	justify-content: center;
	gap: 16px;
	padding: 20px 16px;
	border-radius: var(--dsw-radius-md);
	background: var(--dsw-alias-bg-module-platform);
	color: var(--dsw-alias-label-tertiary);
}
.ts-ghu-ver { font-size: 16px; font-weight: 500; line-height: 24px; color: var(--dsw-alias-label-primary); }
.ts-ghu-ver[data-old] { color: var(--dsw-alias-label-tertiary); }
.ts-ghu-facts {
	display: flex;
	flex-direction: column;
	gap: 8px;
	margin: 0;
}
.ts-ghu-fact {
	display: flex;
	align-items: baseline;
	justify-content: space-between;
	gap: 12px;
	font-size: 13px;
	line-height: 20px;
}
.ts-ghu-fact dt { margin: 0; flex-shrink: 0; color: var(--dsw-alias-label-tertiary); }
.ts-ghu-fact dd {
	margin: 0;
	min-width: 0;
	display: flex;
	align-items: center;
	justify-content: flex-end;
	gap: 6px;
	flex-wrap: wrap;
	color: var(--dsw-alias-label-primary);
	text-align: right;
}
.ts-ghu-link {
	display: inline-flex;
	align-items: center;
	gap: 4px;
	color: var(--dsw-alias-label-primary);
	text-decoration: none;
}
.ts-ghu-link:hover { text-decoration: underline; }
.ts-ghu-commit-chip {
	display: inline-flex;
	align-items: center;
	gap: 4px;
	padding: 1px 6px;
	border-radius: var(--dsw-radius-sm, 6px);
	border: 0.5px solid var(--dsw-alias-border-l3, var(--dsw-alias-border-l2));
	background: var(--dsw-alias-bg-layer-2, transparent);
	color: var(--dsw-alias-label-secondary);
	font-size: 12px;
	line-height: 18px;
	text-decoration: none;
}
.ts-ghu-commit-chip:hover { color: var(--dsw-alias-label-primary); border-color: var(--dsw-alias-border-l4, var(--dsw-alias-border-l3)); }
.ts-ghu-commit-msg {
	font-size: 12.5px;
	color: var(--dsw-alias-label-secondary);
	overflow: hidden;
	text-overflow: ellipsis;
	white-space: nowrap;
	max-width: 280px;
}
.ts-ghu-time { font-size: 12px; color: var(--dsw-alias-label-tertiary); }
.ts-ghu-text { margin: 0; font-size: 13px; line-height: 20px; color: var(--dsw-alias-label-secondary); }
.ts-ghu-outcome {
	display: flex;
	align-items: flex-start;
	gap: 10px;
	padding: 12px 14px;
	border-radius: var(--dsw-radius-md);
	background: var(--dsw-alias-bg-module-platform);
}
.ts-ghu-outcome-icon { flex-shrink: 0; margin-top: 2px; display: inline-flex; }
.ts-ghu-outcome[data-tone="ok"] .ts-ghu-outcome-icon { color: var(--dsw-alias-state-success-primary, var(--dsw-static-green-500, #16a34a)); }
.ts-ghu-outcome[data-tone="warn"] .ts-ghu-outcome-icon { color: var(--dsw-alias-state-warn-label, var(--dsw-static-yellow-500, #d97706)); }
.ts-ghu-outcome[data-tone="error"] .ts-ghu-outcome-icon { color: var(--dsw-alias-state-error-primary, var(--dsw-alias-label-error, #dc2626)); }
.ts-ghu-outcome[data-tone="busy"] .ts-ghu-outcome-icon { color: var(--dsw-alias-label-secondary); }
.ts-ghu-outcome-text { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
.ts-ghu-outcome-title { font-size: 13px; font-weight: 500; line-height: 20px; color: var(--dsw-alias-label-primary); }
.ts-ghu-outcome-detail { font-size: 12.5px; line-height: 18px; color: var(--dsw-alias-label-secondary); word-break: break-word; }
.ts-ghu-fallback-mask {
	position: fixed;
	inset: 0;
	z-index: 1000;
	display: flex;
	align-items: center;
	justify-content: center;
	padding: 16px;
	background: rgba(0, 0, 0, 0.45);
}
.ts-ghu-fallback-card {
	width: min(460px, 100%);
	padding: 20px;
	border-radius: var(--dsw-radius-lg, 12px);
	background: var(--dsw-alias-bg-layer-1, #fff);
	border: 0.5px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.25));
	display: flex;
	flex-direction: column;
	gap: 16px;
}
.ts-ghu-fallback-title { margin: 0; font-size: 15px; font-weight: 600; color: var(--dsw-alias-label-primary); }
.ts-ghu-fallback-footer { display: flex; justify-content: flex-end; gap: 8px; }
@keyframes ts-ghu-spin { to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: reduce) {
	.ts-ghu-spinner { animation: none; }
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

    function resolvePluginManager(targetCtx) {
      if (!targetCtx) return undefined
      if (targetCtx.remote?.pluginManager !== undefined) return targetCtx.remote.pluginManager
      if (typeof targetCtx.get === 'function') {
        const colon = targetCtx.get('remote:pluginManager')
        if (colon !== undefined) return colon
        const dot = targetCtx.get('remote.pluginManager')
        if (dot !== undefined) return dot
      }
      return targetCtx['remote:pluginManager'] ?? targetCtx['remote.pluginManager']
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
    const iconArrowUp = () => svgIcon(13, [
      h('path', { key: 'p', d: 'M8 2.5L13 7.5H10V13.5H6V7.5H3L8 2.5Z' }),
    ])
    const iconRefresh = () => svgIcon(13, [
      h('path', { key: 'a', d: 'M13.5 8a5.5 5.5 0 1 1-1.35-3.6' }),
      h('path', { key: 'b', d: 'M13.5 2.5v2.8h-2.8' }),
    ])
    const iconChevronRight = () => svgIcon(14, [
      h('path', { key: 'p', d: 'M6 3.5L10.5 8L6 12.5' }),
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

    function isTargetBundle(subject) {
      return subject?.kind === 'bundle' && subject.pkg?.name === entryId
    }

    function isUpdateAvailable(state) {
      return state.installed !== undefined && state.latest !== undefined
        && compareVersions(state.latest.version, state.installed) > 0
    }

    // DSH 的更新规划只接受「同名 npm 包」或「pin 到完整提交的 Git 规格」；用
    // `github:owner/repo` 这类未 pin 的规格安装时，管理器会以这段英文诊断拒绝。
    // 识别它并换成可照做的重装提示，而不是把内部诊断原样交给用户。
    const UNPINNED_SOURCE_REFUSAL = /installed neither from a registry/i

    function isUnpinnedSourceRefusal(message) {
      return UNPINNED_SOURCE_REFUSAL.test(message)
    }

    /** 跨 plugins.detail.badge 与 plugins.detail.actions 共享的 GitHub 更新状态。 */
    function createGithubUpdateStore() {
      let state = {
        phase: 'idle',
        installed: undefined,
        latest: undefined,
        error: null,
        flash: null,
        dialog: null, // null | 'confirm' | 'running' | 'done'
        outcomeTone: 'ok',
        outcomeTitle: null,
        outcomeDetail: null,
      }
      const listeners = new Set()
      let flashTimer
      const notify = () => { for (const listener of listeners) listener() }
      const patch = (next) => {
        state = { ...state, ...next }
        notify()
      }
      const clearFlash = () => {
        if (flashTimer !== undefined) {
          clearTimeout(flashTimer)
          flashTimer = undefined
        }
      }
      const setFlash = (text) => {
        clearFlash()
        patch({ flash: text })
        if (text !== null) {
          flashTimer = setTimeout(() => {
            flashTimer = undefined
            patch({ flash: null })
          }, 4000)
        }
      }
      return {
        subscribe(listener) {
          listeners.add(listener)
          return () => { listeners.delete(listener) }
        },
        getSnapshot: () => state,
        patch,
        setFlash,
        dispose() {
          clearFlash()
          listeners.clear()
        },
      }
    }

    function renderDialog({ open, onClose, title, closeLabel, footer, children }) {
      if (!open) return null
      if (typeof Modal === 'function') {
        return h(Modal, {
          open: true,
          onClose,
          title,
          closeLabel,
          className: 'ts-ghu-dialog',
          footer,
        }, children)
      }
      return h('div', { className: 'ts-ghu-fallback-mask', role: 'dialog', 'aria-modal': 'true', 'aria-label': title },
        h('div', { className: 'ts-ghu-fallback-card' },
          h('h4', { className: 'ts-ghu-fallback-title' }, title),
          children,
          h('div', { className: 'ts-ghu-fallback-footer' }, footer)))
    }

    /** 标题旁的「可更新」标签，与 DSH 原生 npm 更新标签保持一致。 */
    function GithubUpdateBadge(props) {
      const state = React.useSyncExternalStore(props.store.subscribe, props.store.getSnapshot)
      if (!isTargetBundle(props.subject) || !isUpdateAvailable(state)) return null
      const label = props.t('updateBadgeAvailable')
      return typeof Tag === 'function'
        ? h(Tag, { tone: 'info' }, label)
        : h('span', { className: 'ts-ghu-tag' }, label)
    }

    /** 插件详情页顶部的 GitHub 更新按钮与原生风格更新弹窗。 */
    function GithubUpdateActions(props) {
      const t = props.t
      const store = props.store
      const target = isTargetBundle(props.subject)
      const state = React.useSyncExternalStore(store.subscribe, store.getSnapshot)

      const check = React.useCallback(async (isCancelled = () => false, manual = false) => {
        if (!target) return
        store.setFlash(null)
        store.patch({ phase: 'checking', error: null })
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
          store.patch({ phase: 'ready', error: message })
          return
        }
        if (isCancelled()) return
        const nextInstalled = typeof latest.installed === 'string' ? latest.installed : props.subject?.pkg?.version
        store.patch({ phase: 'ready', installed: nextInstalled, latest, error: null })
        if (manual) {
          const newer = nextInstalled !== undefined && compareVersions(latest.version, nextInstalled) > 0
          if (!newer) store.setFlash(t('updateUpToDate'))
        }
      }, [props, store, t, target])

      React.useEffect(() => {
        if (!target) return undefined
        const current = store.getSnapshot()
        if (current.phase !== 'idle') return undefined
        let cancelled = false
        void check(() => cancelled)
        return () => { cancelled = true }
      }, [target])

      if (!target) return null
      const installed = state.installed ?? props.subject?.pkg?.version
      const latest = state.latest
      const available = installed !== undefined && latest !== undefined && compareVersions(latest.version, installed) > 0
      const checking = state.phase === 'checking'
      const updating = state.dialog === 'running'
      const busy = checking || updating

      const runUpdate = async () => {
        if (!available || updating) return
        // 若未来 DSH 在 plugins.detail.actions 直接透传官方 openGitUpdate，优先走官方管理器流程。
        const nativeOpen = typeof props.openGitUpdate === 'function'
          ? props.openGitUpdate
          : (typeof props.update === 'function' ? props.update : undefined)
        if (nativeOpen !== undefined) {
          store.patch({ dialog: null })
          nativeOpen({ packageName: 'dsh-shell', version: latest.version, spec: latest.spec })
          return
        }
        if (typeof props.applyUpdate !== 'function') return
        const fromTag = formatVersion(installed) ?? installed
        const toTag = formatVersion(latest.version) ?? latest.version
        const overlay = props.overlay
        globalThis[PENDING_UPDATE_KEY] = { from: installed, to: latest.version, startedAt: Date.now() }
        overlay?.show?.({
          tone: 'info',
          title: t('updateOverlayRunningTitle').replace('{from}', fromTag).replace('{to}', toTag),
          detail: t('updateOverlayRunningHint'),
          dismissible: false,
        })
        store.patch({ dialog: 'running', error: null, outcomeTitle: null, outcomeDetail: null })
        try {
          const answer = await props.applyUpdate(latest.version, latest.spec)
          delete globalThis[PENDING_UPDATE_KEY]
          if (!answer || answer.ok !== true) throw new Error(answer?.error?.message ?? 'update failed')
          // updateBundle 返回 { from, to, step, result, restore? }，application 在 result 里。
          const value = answer.value
          const application = value?.result?.application ?? value?.application
          if (application === 'failed' || application === 'cancelled' || application === undefined) {
            const failure = value?.result?.error
            const baseDetail = (failure?.diagnostic ?? failure?.code ?? 'update did not apply').trim()
            if (isUnpinnedSourceRefusal(baseDetail)) {
              const pinnedHint = t('updateSourcePinnedHint').replace('{spec}', typeof latest?.spec === 'string' ? latest.spec : '')
              overlay?.show?.({
                tone: 'warn',
                title: t('updateSourcePinnedTitle'),
                detail: pinnedHint,
                dismissible: true,
                closeLabel: t('updateClose'),
              })
              store.patch({
                phase: 'ready',
                dialog: 'done',
                outcomeTone: 'warn',
                outcomeTitle: t('updateSourcePinnedTitle'),
                outcomeDetail: pinnedHint,
              })
              return
            }
            const restoreApp = value?.restore?.application
            const restoreOk = restoreApp === 'applied' || restoreApp === 'restart-required'
            const restoreNote = value?.step === 'install'
              ? (restoreOk ? t('updateRestoredHint') : t('updateRestoreFailedHint'))
              : ''
            const detail = restoreNote ? `${baseDetail} ${restoreNote}` : baseDetail
            overlay?.show?.({
              tone: 'error',
              title: t('updateFailed'),
              detail: detail.slice(0, 360),
              dismissible: true,
              closeLabel: t('updateClose'),
            })
            if (restoreOk) props.reopenDetail?.()
            store.patch({
              phase: 'ready',
              dialog: 'done',
              outcomeTone: 'error',
              outcomeTitle: t('updateFailed'),
              outcomeDetail: detail.slice(0, 300),
            })
            return
          }
          const verTag = formatVersion(latest.version) ?? latest.version
          const outcomeTitle = (application === 'restart-required' ? t('updateRestartTitle') : t('updateAppliedTitle')).replace('{version}', verTag)
          const outcomeDetail = application === 'applied' ? t('updateApplied')
            : application === 'restart-required' ? t('updateRestart') : t('updateDone')
          overlay?.show?.({
            tone: application === 'restart-required' ? 'warn' : 'ok',
            title: outcomeTitle,
            detail: outcomeDetail,
            dismissible: true,
            closeLabel: t('updateClose'),
            autoHideMs: 5000,
          })
          props.reopenDetail?.()
          store.patch({
            phase: 'ready',
            installed: latest.version,
            dialog: 'done',
            outcomeTone: application === 'restart-required' ? 'warn' : 'ok',
            outcomeTitle,
            outcomeDetail,
          })
        } catch (error) {
          delete globalThis[PENDING_UPDATE_KEY]
          props.log?.('pluginManager.update failed', error)
          const detail = typeof error?.message === 'string' ? error.message.trim() : ''
          const unpinnedSource = isUnpinnedSourceRefusal(detail)
          const outcomeTone = unpinnedSource ? 'warn' : 'error'
          const outcomeTitle = unpinnedSource ? t('updateSourcePinnedTitle') : t('updateFailed')
          const outcomeDetail = unpinnedSource
            ? t('updateSourcePinnedHint').replace('{spec}', typeof latest?.spec === 'string' ? latest.spec : '')
            : detail === '' ? t('updateFailed') : detail.slice(0, 300)
          overlay?.show?.({
            tone: outcomeTone,
            title: outcomeTitle,
            detail: outcomeDetail,
            dismissible: true,
            closeLabel: t('updateClose'),
          })
          store.patch({
            phase: 'ready',
            dialog: 'done',
            outcomeTone,
            outcomeTitle,
            outcomeDetail,
          })
        }
      }

      const closeDialog = () => {
        if (!updating) store.patch({ dialog: null })
      }

      const repoName = typeof latest?.repository === 'string' && /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(latest.repository)
        ? latest.repository : 'Luca4Don3/dsh-shell'
      const repoUrl = `https://github.com/${repoName}`
      const commitHref = typeof latest?.commitUrl === 'string' && /^https:\/\//.test(latest.commitUrl)
        ? latest.commitUrl : (latest ? `${repoUrl}/commit/${latest.commit}` : repoUrl)
      const installedTag = formatVersion(installed) ?? t('updateUnknown')
      const latestTag = formatVersion(latest?.version) ?? ''
      const commitTime = formatCommitTime(latest?.publishedAt, t)
      const checkedTime = formatClockTime(latest?.checkedAt)

      const dialogBody = latest === undefined ? null
        : state.dialog === 'confirm'
          ? h('div', { className: 'ts-ghu-body', 'data-plugin-update': 'confirm' },
              h('div', { className: 'ts-ghu-versions' },
                h('span', { className: 'ts-ghu-ver ts-ghu-mono', 'data-old': '' }, installedTag),
                iconChevronRight(),
                h('span', { className: 'ts-ghu-ver ts-ghu-mono' }, latestTag)),
              h('dl', { className: 'ts-ghu-facts' },
                h('div', { className: 'ts-ghu-fact' },
                  h('dt', null, t('updateSource')),
                  h('dd', null,
                    h('a', {
                      className: 'ts-ghu-link ts-ghu-mono',
                      href: repoUrl,
                      target: '_blank',
                      rel: 'noreferrer noopener',
                      title: t('updateRepoLink'),
                    }, `github.com/${repoName}`, iconExternal()),
                    h('a', {
                      className: 'ts-ghu-commit-chip ts-ghu-mono',
                      href: commitHref,
                      target: '_blank',
                      rel: 'noreferrer noopener',
                      title: t('updateCommitLink'),
                    }, iconGitCommit(), latest.commit.slice(0, 7)),
                    commitTime === null ? null : h('span', { className: 'ts-ghu-time', title: commitTime.title }, commitTime.label))),
                typeof latest.commitMessage === 'string' && latest.commitMessage.trim() !== ''
                  ? h('div', { className: 'ts-ghu-fact' },
                      h('dt', null, t('updateCommit')),
                      h('dd', null, h('span', { className: 'ts-ghu-commit-msg', title: latest.commitMessage }, latest.commitMessage)))
                  : null),
              h('p', { className: 'ts-ghu-text' },
                t('updateConfirmHint').replace('{from}', installedTag).replace('{to}', latestTag)))
          : state.dialog === 'running'
            ? h('div', { className: 'ts-ghu-body', 'data-plugin-update': 'running' },
                h('div', { className: 'ts-ghu-outcome', 'data-tone': 'busy', role: 'status' },
                  h('span', { className: 'ts-ghu-outcome-icon' },
                    typeof StateDot === 'function' ? h(StateDot, { state: 'ongoing', size: 14 }) : h('span', { className: 'ts-ghu-spinner', 'aria-hidden': true })),
                  h('span', { className: 'ts-ghu-outcome-text' },
                    h('span', { className: 'ts-ghu-outcome-title' }, t('updateBusy')),
                    h('span', { className: 'ts-ghu-outcome-detail' }, t('updateBusyHint').replace('{version}', latestTag)))))
            : h('div', { className: 'ts-ghu-body', 'data-plugin-update': 'done' },
                h('div', {
                  className: 'ts-ghu-outcome',
                  'data-tone': state.outcomeTone,
                  role: state.outcomeTone === 'error' ? 'alert' : 'status',
                },
                  h('span', { className: 'ts-ghu-outcome-icon' },
                    state.outcomeTone === 'error' ? iconAlert() : state.outcomeTone === 'warn' ? iconInfo() : iconCheck()),
                  h('span', { className: 'ts-ghu-outcome-text' },
                    h('span', { className: 'ts-ghu-outcome-title' }, state.outcomeTitle),
                    h('span', { className: 'ts-ghu-outcome-detail' }, state.outcomeDetail))))

      const dialogFooter = state.dialog === 'confirm'
        ? [
            h(Button, { key: 'cancel', variant: 'outline', onClick: closeDialog }, t('updateCancel')),
            h(Button, { key: 'confirm', variant: 'primary', onClick: () => void runUpdate() }, t('updateConfirm')),
          ]
        : state.dialog === 'running'
          ? h(Button, { variant: 'outline', disabled: true }, t('updateBusy'))
          : state.outcomeTone === 'error' && available
            ? [
                h(Button, { key: 'close', variant: 'outline', onClick: closeDialog }, t('updateClose')),
                h(Button, { key: 'retry', variant: 'primary', onClick: () => void runUpdate() }, t('updateRetry')),
              ]
            : h(Button, { variant: 'primary', onClick: closeDialog }, t('updateFinish'))

      const statusNote = state.error !== null && state.dialog === null
        ? h('span', { className: 'ts-ghu-note', 'data-tone': 'error', role: 'alert', title: state.error },
            iconAlert(),
            h('span', { className: 'ts-ghu-note-text' }, state.error))
        : state.flash !== null
          ? h('span', { className: 'ts-ghu-note', 'data-tone': 'ok', role: 'status' },
              iconCheck(),
              h('span', { className: 'ts-ghu-note-text' }, state.flash))
          : null

      return h(React.Fragment, null,
        available
          ? h(Button, {
              variant: 'primary',
              size: 'md',
              className: 'ts-ghu-action',
              icon: iconArrowUp(),
              disabled: busy,
              onClick: () => store.patch({ dialog: 'confirm', error: null }),
            }, t('updateNow').replace('{version}', latest.version))
          : null,
        h(Button, {
          variant: 'outline',
          size: 'md',
          className: 'ts-ghu-action',
          icon: checking ? h('span', { className: 'ts-ghu-spinner', 'aria-hidden': true }) : iconRefresh(),
          disabled: busy,
          title: checkedTime !== null ? t('updateCheckedAt').replace('{time}', checkedTime) : undefined,
          onClick: () => void check(undefined, true),
        }, checking ? t('updateChecking') : t('updateCheck')),
        statusNote,
        renderDialog({
          open: state.dialog !== null && latest !== undefined,
          onClose: closeDialog,
          title: t('updateTitle'),
          closeLabel: t('updateClose'),
          footer: dialogFooter,
          children: dialogBody,
        }))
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
        const showLivePicker = isAutoMode(savedShell) && !(live.status === 'ready' && (live.shells ?? []).length === 0)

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
            showLivePicker ? h('div', { className: 'ts-field' },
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
          h('p', { className: 'ts-footnote' }, t(showLivePicker ? 'liveHint' : 'restart')))
      }

      ctx.effect(() => ctx.configForms.whileServed([entryId], () =>
        ctx.slots.inject('plugins.bundle.config', () => ctx.slots.register({
          name: 'plugins.bundle.config',
          key: 'dsh-shell',
          locale: namespace,
        }, ShellConfigPage))))

      // 独立于 React 生命周期的悬浮更新状态条：HMR 第一阶段 removeBundle 会短暂卸载
      // 本插件客户端并清空右侧详情页，该状态条在安装进行中持续提示用户勿关闭/重启 DSH，
      // 并在失败且回滚也失败时保留错误信息与重装指引。
      const createUpdateOverlay = () => {
        let hideTimer = null
        const hide = () => {
          if (hideTimer !== null) { clearTimeout(hideTimer); hideTimer = null }
          if (typeof document === 'undefined') return
          const existing = document.getElementById(OVERLAY_ID)
          if (existing) existing.remove()
        }
        const show = ({ tone = 'info', title, detail, dismissible = true, closeLabel = 'Close', autoHideMs = 0 }) => {
          if (typeof document === 'undefined' || !document.body) return
          hide()
          const box = document.createElement('div')
          box.id = OVERLAY_ID
          box.setAttribute('role', tone === 'error' ? 'alert' : 'status')
          const border = tone === 'error'
            ? 'var(--dsw-alias-state-danger-primary, #e5484d)'
            : tone === 'warn'
              ? 'var(--dsw-alias-state-warning-primary, #e5a000)'
              : tone === 'ok'
                ? 'var(--dsw-alias-state-success-primary, #30a46c)'
                : 'var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.35))'
          box.style.cssText = [
            'position:fixed', 'right:20px', 'bottom:20px', 'z-index:9999',
            'max-width:380px', 'padding:12px 14px', 'border-radius:10px',
            'background:var(--dsw-alias-bg-elevated, var(--dsw-alias-bg-base, #1f2329))',
            `border:1px solid ${border}`,
            'box-shadow:0 8px 24px rgba(0,0,0,0.22)',
            'color:var(--dsw-alias-label-primary, #f5f5f5)',
            'font-family:"PingFang SC","MiSans","Microsoft YaHei",system-ui,sans-serif',
            'font-size:13px', 'line-height:1.5',
          ].join(';')
          const head = document.createElement('div')
          head.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:12px;font-weight:500;'
          const titleEl = document.createElement('span')
          titleEl.textContent = title ?? ''
          head.appendChild(titleEl)
          if (dismissible) {
            const btn = document.createElement('button')
            btn.type = 'button'
            btn.textContent = closeLabel
            btn.style.cssText = 'border:0;background:transparent;color:var(--dsw-alias-label-secondary, #aaa);cursor:pointer;font:inherit;font-size:12px;padding:2px 4px;'
            btn.addEventListener('click', hide)
            head.appendChild(btn)
          }
          box.appendChild(head)
          if (detail) {
            const body = document.createElement('p')
            body.textContent = detail
            body.style.cssText = 'margin:6px 0 0;font-size:12px;color:var(--dsw-alias-label-secondary, #bbb);word-break:break-word;'
            box.appendChild(body)
          }
          document.body.appendChild(box)
          if (autoHideMs > 0) hideTimer = setTimeout(hide, autoHideMs)
        }
        return { show, hide }
      }

      // 插件详情页顶部的 GitHub 更新按钮与标题徽标；参考 DSH 原生 npm 更新样式，
      // 通过可选注入按需挂载到 plugins.detail.actions / plugins.detail.badge。
      const registerGithubUpdate = (targetCtx) => {
        const updateStore = createGithubUpdateStore()
        const overlay = createUpdateOverlay()
        const reopenDetail = () => {
          try {
            const nav = typeof targetCtx.get === 'function' ? targetCtx.get('pluginNavigation') : targetCtx.pluginNavigation
            nav?.openBundle?.('dsh-shell')
          } catch {}
        }
        // HMR 重装完成挂载新版本时，若刚经历过本插件触发的 GitHub 更新，主动重新打开详情页。
        const pending = globalThis[PENDING_UPDATE_KEY]
        if (pending && Date.now() - pending.startedAt < PENDING_UPDATE_TTL_MS) {
          delete globalThis[PENDING_UPDATE_KEY]
          setTimeout(reopenDetail, 0)
        }
        targetCtx.effect(() => () => updateStore.dispose())
        targetCtx.effect(() => targetCtx.slots.inject('plugins.detail.badge', () => targetCtx.slots.register({
          name: 'plugins.detail.badge',
          id: 'dsh-shell-github-update-badge',
          order: 10,
          locale: namespace,
          inject: () => ({ store: updateStore }),
        }, GithubUpdateBadge)))
        targetCtx.effect(() => targetCtx.slots.inject('plugins.detail.actions', () => targetCtx.slots.register({
          name: 'plugins.detail.actions',
          id: 'dsh-shell-github-update-actions',
          order: 10,
          locale: namespace,
          inject: () => ({
            store: updateStore,
            overlay,
            reopenDetail,
            applyUpdate: async (version, spec) => {
              const manager = resolvePluginManager(targetCtx)
              if (manager === undefined || typeof manager.updateBundle !== 'function') throw new Error('pluginManager unavailable')
              return await manager.updateBundle('dsh-shell', version, { spec })
            },
            log: (label, error) => console.error('[dsh-shell]', label, error),
          }),
        }, GithubUpdateActions)))
      }
      if (typeof ctx.inject === 'function') {
        ctx.inject(['remote', pluginManagerServiceKey(ctx)], (pmCtx) => {
          registerGithubUpdate(pmCtx)
        })
      } else if (resolvePluginManager(ctx) !== undefined) {
        registerGithubUpdate(ctx)
      }
    }

    return { apply, inject, choices, options, operations, pluginManagerServiceKey, resolvePluginManager }
  },
})
