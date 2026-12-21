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
      description: 'Picks the shell that runs agent commands and the persistent terminal. The choice is read at startup.',
      shell: 'Shell',
      distribution: 'WSL distribution',
      modeAuto: 'Auto keeps the adapter and environment inheritance dsh-shell is known for.',
      modeDefault: 'Default runs DSH native Bash / PowerShell with official jobs and terminals; no startup scripts or login-shell inheritance.',
      modeManual: 'Manual keeps the selected dsh-shell adapter and its startup configuration.',
      modeLive: 'Live keeps the bash tool name and switches the one-shot shell at runtime; new terminals follow the selection, existing persistent terminals keep their shell.',
      liveShell: 'Live shell',
      liveHint: 'Applies to the next one-shot command and new terminals. Existing persistent terminals keep their shell.',
      liveApply: 'Apply live',
      liveSaving: 'Applying…',
      liveSaved: 'Live shell updated for subsequent commands.',
      liveFailed: 'The live shell could not be changed.',
      liveUnavailable: 'Live switching is unavailable in this runtime.',
      distributionHint: 'WSL requires danger-full-access; confined modes fail explicitly.',
      restart: 'Switching the shell takes a full DSH restart and a new session; it is never switched live.',
      liveRestartNote: 'Selecting Live the first time requires a full DSH restart; the live picker then applies without one. Existing persistent terminals keep their shell.',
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
    }
    const zh = {
      title: 'Shell 环境',
      description: '选择 Agent 命令与持久终端使用的 Shell。选择只在启动时读取。',
      shell: 'Shell',
      distribution: 'WSL 发行版',
      modeAuto: 'Auto 保留 dsh-shell 原有适配方式与环境继承行为。',
      modeDefault: 'Default 使用 DSH 原生 Bash / PowerShell 与官方 Job、终端，不加载初始化脚本，不通过登录 Shell 采集环境。',
      modeManual: '手动选择继续使用对应的 dsh-shell 适配器和 Shell 启动配置。',
      modeLive: 'Live 保持 bash 工具名，在运行时切换一次性命令使用的 Shell；新终端跟随选择，已有持久终端保持原 Shell。',
      liveShell: '当前 Shell',
      liveHint: '作用于下一条一次性命令和新终端；已有持久终端保持原 Shell。',
      liveApply: '热切换',
      liveSaving: '切换中…',
      liveSaved: '后续命令已使用新的 Shell。',
      liveFailed: '无法切换当前 Shell。',
      liveUnavailable: '当前运行时不可用热切换。',
      distributionHint: 'WSL 需要 danger-full-access；受限模式会明确失败。',
      restart: '切换后必须完整重启 DSH 并新建会话，不支持运行中热切换。',
      liveRestartNote: '首次选择 Live 需要完整重启 DSH；之后可用热切换选择器切换，无需重启。已有持久终端保持原 Shell。',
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
.ts-status { font-size: 12px; line-height: 1.5; }
.ts-live-actions { display: flex; align-items: center; gap: 8px; margin-top: 8px; }
.ts-status[data-tone="ok"] { color: var(--dsw-alias-label-secondary); }
.ts-status[data-tone="error"] { color: var(--dsw-alias-label-error, var(--dsw-alias-state-error-primary)); }
.ts-status[data-tone="muted"] { color: var(--dsw-alias-label-tertiary); }
.ts-footnote { margin: 12px 0 0; font-size: 12px; line-height: 1.5; color: var(--dsw-alias-label-tertiary); }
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
    const MODE_VALUES = new Set(['auto', 'default', 'live', 'wsl', 'pwsh7', 'powershell'])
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
    const COMMON_IDS = new Set(['auto', 'default', 'live', 'pwsh7', 'powershell', 'wsl'])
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
        shellPath: draft.shell !== 'default' && draft.shell !== 'live' && draft.shell === base.shell
          ? base.shellPath ?? null : null,
        wslDistribution: draft.shell === 'wsl' ? draft.wslDistribution : null,
      }
      return Object.entries(next).flatMap(([field, value]) =>
        (base[field] ?? (field === 'shell' ? 'auto' : null)) === value
          ? [] : [{ op: 'set', path: [field], value }])
    }

    const inject = ['slots', 'configForms', 'locale']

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
          if (savedShell !== 'live') {
            setLive({ status: 'idle', shells: [], current: null })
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

        const mode = current.shell === 'auto' ? 'modeAuto' : current.shell === 'default' ? 'modeDefault'
          : current.shell === 'live' ? 'modeLive' : 'modeManual'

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
            savedShell === 'live' ? h('div', { className: 'ts-field' },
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
          h('p', { className: 'ts-footnote' }, t(savedShell === 'live' ? 'liveRestartNote' : 'restart')))
      }

      ctx.effect(() => ctx.configForms.whileServed([entryId], () =>
        ctx.slots.inject('plugins.bundle.config', () => ctx.slots.register({
          name: 'plugins.bundle.config',
          key: 'dsh-shell',
          locale: namespace,
        }, ShellConfigPage))))
    }

    return { apply, inject, choices, options, operations }
  },
})
