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
      updateDesc: 'Checks the latest version and commit on GitHub main. The DSH plugin manager runs the update and briefly stops and reloads the plugin.',
      updateCurrent: 'Installed version',
      updateLatest: 'Latest version',
      updateCommit: 'Latest commit',
      updateCheck: 'Check for updates',
      updateChecking: 'Checking…',
      updateNow: 'Update now',
      updateConfirm: 'Confirm update',
      updateCancel: 'Cancel',
      updateBusy: 'Updating…',
      updateUpToDate: 'Already up to date',
      updateAvailable: 'A newer version is available on GitHub main.',
      updateConfirmHint: 'Install {version} from GitHub main? The DSH plugin manager replaces the installed copy.',
      updateApplied: 'Update installed and hot-reloaded.',
      updateRestart: 'Update installed; restart DSH to use it.',
      updateDone: 'Update installed.',
      updateFailed: 'The update failed.',
      updateUnknown: 'Unknown',
      updateUnavailable: 'Cannot reach the host to check GitHub.',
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
      updateDesc: '从 GitHub main 检查最新版本与提交。更新由 DSH 插件管理器执行，会短暂停止并重新加载插件。',
      updateCurrent: '当前版本',
      updateLatest: '最新版本',
      updateCommit: '最新提交',
      updateCheck: '检查更新',
      updateChecking: '检查中…',
      updateNow: '立即更新',
      updateConfirm: '确认更新',
      updateCancel: '取消',
      updateBusy: '更新中…',
      updateUpToDate: '已是最新版本',
      updateAvailable: 'GitHub main 有更新的版本。',
      updateConfirmHint: '从 GitHub main 安装 {version}？DSH 插件管理器会替换当前安装的副本。',
      updateApplied: '更新已安装并热重载。',
      updateRestart: '更新已安装；重启 DSH 后生效。',
      updateDone: '更新已安装。',
      updateFailed: '更新失败。',
      updateUnknown: '未知',
      updateUnavailable: '无法连接宿主检查更新。',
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
.ts-update-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 12px 0; }
.ts-panel > * + .ts-update-row { border-top: 0.5px solid var(--dsw-alias-border-l2); }
.ts-update-value { font-size: 12px; line-height: 1.5; color: var(--dsw-alias-label-tertiary); font-variant-numeric: tabular-nums; }
.ts-update-link { color: inherit; text-decoration: underline; }
`

    function ensureStyles() {
      if (typeof document === 'undefined' || document.getElementById(STYLE_ID) !== null) return () => {}
      const style = document.createElement('style')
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
    function isFamilyAlias(value) {
      return typeof value === 'string' && !value.includes(':') && !MODE_VALUES.has(value)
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

    // `remote` 是外层服务，`remote.pluginManager` 是子服务，Cordis 两者都要声明。
    const inject = ['slots', 'configForms', 'locale', 'remote', 'remote.pluginManager']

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

    /** 插件详情页的 GitHub 版本区域；只在该 bundle 的页面渲染。 */
    function GithubUpdateSection(props) {
      const t = props.t
      const target = props.subject?.kind === 'bundle' && props.subject.pkg?.name === 'dsh-shell'
      const [state, setState] = React.useState({
        phase: 'loading', installed: undefined, latest: undefined, error: null, note: null, confirming: false,
      })
      const patch = (next) => setState((current) => ({ ...current, ...next }))
      // 手动检查的短暂提示；初始自动检查不显示“已是最新版本”，避免常驻信息。
      const hintTimer = React.useRef(undefined)
      const [flash, setFlash] = React.useState(null)
      React.useEffect(() => () => {
        if (hintTimer.current !== undefined) clearTimeout(hintTimer.current)
      }, [])

      const check = React.useCallback(async (isCancelled = () => false, manual = false) => {
        if (!target) return
        patch({ phase: 'checking', error: null, note: null, confirming: false })
        let latest
        try {
          if (typeof fetch !== 'function') throw new Error('fetch unavailable')
          const response = await fetch('/api/dsh-shell/github-update', { headers: { accept: 'application/json' } })
          if (!response.ok) throw new Error('HTTP ' + response.status)
          const value = await response.json()
          if (!value || typeof value.version !== 'string' || typeof value.spec !== 'string' || typeof value.commit !== 'string') throw new Error('invalid response')
          latest = value
        } catch (error) {
          if (isCancelled()) return
          props.log?.('github update check failed', error)
          patch({ phase: 'ready', installed: undefined, latest: undefined, error: t('updateUnavailable') })
          return
        }
        if (isCancelled()) return
        const nextInstalled = typeof latest.installed === 'string' ? latest.installed : undefined
        patch({ phase: 'ready', installed: nextInstalled, latest, error: null })
        if (manual) {
          const newer = nextInstalled !== undefined && compareVersions(latest.version, nextInstalled) > 0
          if (!newer) {
            if (hintTimer.current !== undefined) clearTimeout(hintTimer.current)
            setFlash(t('updateUpToDate'))
            hintTimer.current = setTimeout(() => { hintTimer.current = undefined; setFlash(null) }, 4000)
          }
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

      const hintText = state.error !== null ? { tone: 'error', text: state.error, role: 'alert' }
        : state.note !== null ? { tone: 'ok', text: state.note }
          : state.confirming === true ? { tone: 'muted', text: t('updateConfirmHint').replace('{version}', latest.version) }
            : available ? { tone: 'info', text: t('updateAvailable') }
              : flash !== null ? { tone: 'muted', text: flash }
                : null

      return h('section', { className: 'ts-section' },
        h('h4', { className: 'ts-title' }, t('updateTitle')),
        h('p', { className: 'ts-desc' }, t('updateDesc')),
        h('div', { className: 'ts-panel' },
          h('div', { className: 'ts-update-row' },
            h('span', { className: 'ts-label' }, t('updateCurrent')),
            h('span', { className: 'ts-update-value' }, installed ?? t('updateUnknown'))),
          h('div', { className: 'ts-update-row' },
            h('span', { className: 'ts-label' }, t('updateLatest')),
            h('span', { className: 'ts-update-value' }, latest?.version ?? (busy ? t('updateChecking') : t('updateUnknown')))),
          latest === undefined ? null : h('div', { className: 'ts-update-row' },
            h('span', { className: 'ts-label' }, t('updateCommit')),
            h('a', { className: 'ts-update-value ts-update-link', href: latest.commitUrl, target: '_blank', rel: 'noreferrer noopener' }, latest.commit.slice(0, 7)))),
        h('div', { className: 'ts-actions' },
          h(Button, { variant: 'outline', disabled: busy, onClick: () => void check(undefined, true) },
            busy ? t('updateChecking') : t('updateCheck')),
          available && state.confirming !== true
            ? h(Button, { variant: 'outline', disabled: busy, onClick: () => patch({ confirming: true, note: null, error: null }) }, t('updateNow'))
            : null,
          state.confirming === true
            ? h(Button, { variant: 'outline', disabled: busy, onClick: () => void update() }, busy ? t('updateBusy') : t('updateConfirm'))
            : null,
          state.confirming === true
            ? h(Button, { variant: 'outline', disabled: busy, onClick: () => patch({ confirming: false }) }, t('updateCancel'))
            : null,
          // 所有更新提示统一放在按钮右侧，与失败原因同一位置。
          hintText === null ? null : h('span', {
            className: 'ts-status',
            'data-tone': hintText.tone,
            role: hintText.role ?? 'status',
          }, hintText.text)),
      )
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
          if (savedShell !== 'auto') {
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
        const withoutAliases = allShellItems.filter(item => !isFamilyAlias(item.value)
          || item.value === savedShell
          || item.value === draft?.shell
          || !installedFamilies.has(item.value))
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

        const mode = current.shell === 'auto' ? 'modeAuto' : current.shell === 'default' ? 'modeDefault' : 'modeManual'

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
                isFamilyAlias(value) ? value + ' · ' + t('legacySelected') : label))),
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
            savedShell === 'auto' ? h('div', { className: 'ts-field' },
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
          h('p', { className: 'ts-footnote' }, t(savedShell === 'auto' ? 'liveHint' : 'restart')))
      }

      ctx.effect(() => ctx.configForms.whileServed([entryId], () =>
        ctx.slots.inject('plugins.bundle.config', () => ctx.slots.register({
          name: 'plugins.bundle.config',
          key: 'dsh-shell',
          locale: namespace,
        }, ShellConfigPage))))

      // 插件详情页的 GitHub 版本卡片；更新仍由 DSH 插件管理器执行。
      ctx.effect(() => ctx.slots.inject('plugins.detail.section', () => ctx.slots.register({
        name: 'plugins.detail.section',
        id: 'dsh-shell-github-update',
        order: 20,
        locale: namespace,
        inject: () => ({
          applyUpdate: async (version, spec) => {
            const manager = ctx.remote?.pluginManager
            if (manager === undefined || typeof manager.updateBundle !== 'function') throw new Error('pluginManager unavailable')
            return await manager.updateBundle('dsh-shell', version, { spec })
          },
          log: (label, error) => console.error('[dsh-shell]', label, error),
        }),
      }, GithubUpdateSection)))
    }

    return { apply, inject, choices, options, operations }
  },
})
