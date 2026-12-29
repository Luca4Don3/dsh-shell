import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { test } from 'node:test'

let bundle
runInNewContext(readFileSync(new URL('../client.js', import.meta.url), 'utf8'), {
  window: { __ModuleLoader__: { load(value) { bundle = value } } },
})
const client = bundle.factory((name) => {
  // The page takes its save control from the official primitives module; the
  // stub keeps the surface small and still exercises the fallback-free path.
  if (name === '@deepseek-ai/dsh-client-ui-primitives') return { Button: 'button' }
  assert.equal(name, 'react')
  return { createElement() {} }
})

test('the client reads only host-provided shell and WSL choices', () => {
  const schema = { uid: 1, refs: {
    1: { type: 'object', dict: { shell: 2, wslDistribution: 6 } },
    2: { type: 'union', list: [3, 4, 5] },
    3: { type: 'const', value: 'auto' },
    4: { type: 'const', value: 'bash' },
    5: { type: 'const', value: 'zsh' },
    6: { type: 'union', list: [7, 8] },
    7: { type: 'const', value: 'Ubuntu' },
    8: { type: 'const', value: 'Debian' },
  } }
  assert.deepEqual(Array.from(client.choices(schema, 'shell')), ['auto', 'bash', 'zsh'])
  assert.deepEqual(Array.from(client.choices(schema, 'wslDistribution')), ['Ubuntu', 'Debian'])
  assert.deepEqual(Array.from(client.choices(schema, 'missing')), [])
})

test('switching shells clears an incompatible custom path', () => {
  const edits = client.operations(
    { shell: 'zsh', shellPath: '/opt/zsh' },
    { shell: 'bash', wslDistribution: '' },
    ['auto', 'bash', 'zsh'], [],
  )
  assert.deepEqual(JSON.parse(JSON.stringify(edits)), [
    { op: 'set', path: ['shell'], value: 'bash' },
    { op: 'set', path: ['shellPath'], value: null },
  ])
})

test('default is a host-provided choice and clears manual path/WSL settings', () => {
  const edits = client.operations({ shell: 'wsl', shellPath: 'old-path', wslDistribution: 'Ubuntu' },
    { shell: 'default' }, ['auto', 'default', 'wsl'], ['Ubuntu'])
  assert.deepEqual(JSON.parse(JSON.stringify(edits)), [
    { op: 'set', path: ['shell'], value: 'default' },
    { op: 'set', path: ['shellPath'], value: null },
    { op: 'set', path: ['wslDistribution'], value: null },
  ])
  assert.throws(() => client.operations({}, { shell: 'default' }, ['auto'], []), /unavailable/)
})

test('the selected WSL distribution is saved and unavailable choices fail', () => {
  const edits = client.operations(
    { shell: 'wsl', wslDistribution: 'Ubuntu' },
    { shell: 'wsl', wslDistribution: 'Debian' },
    ['auto', 'wsl'], ['Ubuntu', 'Debian'],
  )
  assert.deepEqual(JSON.parse(JSON.stringify(edits)), [
    { op: 'set', path: ['wslDistribution'], value: 'Debian' },
  ])
  const switchAway = client.operations(
    { shell: 'wsl', wslDistribution: 'Ubuntu' },
    { shell: 'pwsh7', wslDistribution: '' },
    ['auto', 'pwsh7', 'wsl'], ['Ubuntu', 'Debian'],
  )
  assert.deepEqual(JSON.parse(JSON.stringify(switchAway)), [
    { op: 'set', path: ['shell'], value: 'pwsh7' },
    { op: 'set', path: ['wslDistribution'], value: null },
  ])
  assert.throws(() => client.operations({}, { shell: 'wsl', wslDistribution: 'Missing' }, ['auto', 'wsl'], ['Ubuntu']))
})

test('the client registers on the bundle detail page while the host serves it', () => {
  let registration
  const ctx = {
    locale: { bind: () => (key) => key, register: () => () => {} },
    configForms: {
      get: () => ({ subscribe() {}, getSnapshot() {} }),
      describe: () => ({ subscribe() {}, getSnapshot() {} }),
      whileServed: (namespaces, register) => {
        assert.deepEqual(Array.from(namespaces), ['dsh-shell'])
        return register()
      },
    },
    slots: {
      inject: (_name, register) => register(),
      register: (options, component) => {
        if (options.name === 'plugins.bundle.config') registration = { options, component }
        return () => {}
      },
    },
    effect: (register) => register(),
  }
  client.apply(ctx)
  assert.equal(registration.options.key, 'dsh-shell')
  assert.equal(typeof registration.component, 'function')
})

test('display labels preserve stable installation ids and original WSL distribution names', () => {
  const schema = { uid: 1, refs: {
    1: { type: 'object', dict: { shell: 2, wslDistribution: 4 } },
    2: { type: 'union', list: [3] },
    3: { type: 'const', value: 'git-bash:123', meta: { description: { en: 'Git Bash · D:\\Tools\\Git' } } },
    4: { type: 'union', list: [5] },
    5: { type: 'const', value: 'Ubuntu Dev', meta: { description: 'Ubuntu Dev · WSL 2 ★' } },
  } }
  assert.deepEqual(JSON.parse(JSON.stringify(client.options(schema, 'shell'))), [{ value: 'git-bash:123', label: 'Git Bash · D:\\Tools\\Git' }])
  assert.deepEqual(Array.from(client.choices(schema, 'wslDistribution')), ['Ubuntu Dev'])
  const edits = client.operations({ shell: 'auto' }, { shell: 'wsl', wslDistribution: 'Ubuntu Dev' }, ['auto', 'wsl'], ['Ubuntu Dev'])
  assert.equal(edits.find(edit => edit.path[0] === 'wslDistribution').value, 'Ubuntu Dev')
})

test('a rejected save reloads the latest configuration so a fresh selection can be saved', async () => {
  const slots = []
  let cursor = 0
  let effects = []
  const React = {
    createElement: (type, props, ...children) => ({ type, props, children }),
    useSyncExternalStore: (_subscribe, read) => read(),
    useEffect: () => {},
    useState(initial) {
      const index = cursor++
      if (!(index in slots)) slots[index] = initial
      return [slots[index], value => { slots[index] = value }]
    },
    useEffect: callback => { effects.push(callback) },
  }
  const module = bundle.factory(() => React)
  let state = { status: 'ready', writable: true, revision: 'first', value: { shell: 'auto' } }
  const schema = { uid: 1, refs: {
    1: { type: 'object', dict: { shell: 2 } },
    2: { type: 'union', list: [3, 4, 5] },
    3: { type: 'const', value: 'auto' }, 4: { type: 'const', value: 'bash' }, 5: { type: 'const', value: 'zsh' },
  } }
  const revisions = []
  const form = { subscribe() {}, getSnapshot: () => state, async mutate(_ops, revision) {
    revisions.push(revision)
    if (revisions.length === 1) {
      state = { ...state, revision: 'latest', value: { shell: 'bash' } }
      return false
    }
    return revision === state.revision
  } }
  let component
  module.apply({
    locale: { bind: () => key => key, register() {} },
    configForms: { get: () => form,
      describe: () => ({ subscribe() {}, getSnapshot: () => ({ view: { namespaces: [{ ns: 'dsh-shell', schema }] } }) }),
      whileServed: (_entries, register) => register(),
    },
    slots: { inject: (_slot, register) => register(), register: (options, value) => { if (options.name === 'plugins.bundle.config') component = value } },
    effect: register => register(),
  })
  function render() {
    cursor = 0
    effects = []
    const tree = component()
    for (const effect of effects) effect()
    return tree
  }
  function find(tree, type) {
    if (tree?.type === type) return tree
    return tree?.children?.flat(Infinity).map(child => find(child, type)).find(Boolean)
  }
  render()
  find(render(), 'select').props.onChange({ target: { value: 'zsh' } })
  await find(render(), 'button').props.onClick()
  render()
  assert.equal(find(render(), 'select').props.value, 'bash')
  find(render(), 'select').props.onChange({ target: { value: 'zsh' } })
  await find(render(), 'button').props.onClick()
  assert.deepEqual(revisions, ['first', 'latest'])
})
test('the shell list hides family aliases and keeps a saved alias visible', () => {
  const schema = { uid: 1, refs: {
    1: { type: 'object', dict: { shell: 2 } },
    2: { type: 'union', list: [3, 4, 5, 6, 7] },
    3: { type: 'const', value: 'auto' },
    4: { type: 'const', value: 'default' },
    5: { type: 'const', value: 'bash', meta: { description: 'bash · default installation (legacy)' } },
    6: { type: 'const', value: 'posix-bash:b1fd29', meta: { description: 'bash · /bin/bash' } },
    7: { type: 'const', value: 'posix-zsh:4e61fc', meta: { description: 'zsh · /opt/homebrew/bin/zsh' } },
  } }
  function page(value) {
    let component
    const React = {
      createElement: (type, props, ...children) => ({ type, props, children }),
      useSyncExternalStore: (_subscribe, read) => read(),
      useEffect: () => {},
      useState: (initial) => [initial, () => {}],
    }
    const module = bundle.factory((name) => (name === 'react' ? React : { Button: 'button' }))
    const state = { status: 'ready', writable: true, revision: 1, value }
    module.apply({
      locale: { bind: () => (key) => key, register() {} },
      configForms: {
        get: () => ({ subscribe() {}, getSnapshot: () => state }),
        describe: () => ({ subscribe() {}, getSnapshot: () => ({ view: { namespaces: [{ ns: 'dsh-shell', schema }] } }) }),
        whileServed: (_entries, register) => register(),
      },
      slots: { inject: (_slot, register) => register(), register: (options, value) => { if (options.name === 'plugins.bundle.config') component = value } },
      effect: (register) => register(),
    })
    const tree = component()
    const find = (node, type) => (node?.type === type ? node
      : node?.children?.flat(Infinity).map((child) => find(child, type)).find(Boolean))
    return find(tree, 'select')
  }
  const values = (select) => select.children.flat(Infinity).map((option) => option.props.value)
  // An installation is selected: the family alias that duplicates it is hidden.
  assert.deepEqual(values(page({ shell: 'posix-bash:b1fd29' })), ['auto', 'default', 'posix-bash:b1fd29', 'posix-zsh:4e61fc'])
  // A profile that saved the alias keeps exactly that one row, labelled as legacy.
  const legacy = page({ shell: 'bash' })
  assert.deepEqual(values(legacy), ['auto', 'default', 'bash', 'posix-bash:b1fd29', 'posix-zsh:4e61fc'])
  const aliasRow = legacy.children.flat(Infinity).find((option) => option.props.value === 'bash')
  assert.equal(aliasRow.children.flat().join(''), 'bash · legacySelected')
})
test('the list starts with common shells and keeps a rare saved shell visible', () => {
  const schema = { uid: 1, refs: {
    1: { type: 'object', dict: { shell: 2 } },
    2: { type: 'union', list: [3, 4, 5, 6, 7] },
    3: { type: 'const', value: 'auto' },
    4: { type: 'const', value: 'default' },
    5: { type: 'const', value: 'posix-bash:aaa', meta: { description: 'bash · /bin/bash' } },
    6: { type: 'const', value: 'posix-ksh:bbb', meta: { description: 'ksh · /bin/ksh' } },
    7: { type: 'const', value: 'posix-tcsh:ccc', meta: { description: 'tcsh · /bin/tcsh' } },
  } }
  function page(value) {
    let component
    const React = {
      createElement: (type, props, ...children) => ({ type, props, children }),
      useSyncExternalStore: (_subscribe, read) => read(),
      useEffect: () => {},
      useState: (initial) => [initial, () => {}],
    }
    const module = bundle.factory((name) => (name === 'react' ? React : { Button: 'button' }))
    const state = { status: 'ready', writable: true, revision: 1, value }
    module.apply({
      locale: { bind: () => (key) => key, register() {} },
      configForms: {
        get: () => ({ subscribe() {}, getSnapshot: () => state }),
        describe: () => ({ subscribe() {}, getSnapshot: () => ({ view: { namespaces: [{ ns: 'dsh-shell', schema }] } }) }),
        whileServed: (_entries, register) => register(),
      },
      slots: { inject: (_slot, register) => register(), register: (options, value) => { if (options.name === 'plugins.bundle.config') component = value } },
      effect: (register) => register(),
    })
    return component()
  }
  const find = (node, type) => (node?.type === type ? node
    : node?.children?.flat(Infinity).map((child) => find(child, type)).find(Boolean))
  const values = (tree) => find(tree, 'select').children.flat(Infinity).map((option) => option.props.value)
  // A common shell is saved: dash-family and C-shell entries stay collapsed.
  assert.deepEqual(values(page({ shell: 'posix-bash:aaa' })), ['auto', 'default', 'posix-bash:aaa'])
  // A rare shell that is the saved value must stay selectable.
  assert.deepEqual(values(page({ shell: 'posix-ksh:bbb' })), ['auto', 'default', 'posix-bash:aaa', 'posix-ksh:bbb'])
  // The toggle offers the hidden rows instead of dropping them.
  const toggle = find(page({ shell: 'posix-bash:aaa' }), 'button')
  assert.ok(toggle !== undefined)

  // Collapsing back to common shells must keep an unsaved rare draft selectable.
  let component
  const states = [
    { revision: 1, base: { shell: 'posix-bash:aaa' }, shell: 'posix-ksh:bbb', wslDistribution: '' },
    false,
    null,
    false,
  ]
  let slot = 0
  const React = {
    createElement: (type, props, ...children) => ({ type, props, children }),
    useSyncExternalStore: (_subscribe, read) => read(),
    useEffect: () => {},
    useState: () => [states[slot++], () => {}],
  }
  const module = bundle.factory((name) => (name === 'react' ? React : { Button: 'button' }))
  const state = { status: 'ready', writable: true, revision: 1, value: { shell: 'posix-bash:aaa' } }
  module.apply({
    locale: { bind: () => (key) => key, register() {} },
    configForms: {
      get: () => ({ subscribe() {}, getSnapshot: () => state }),
      describe: () => ({ subscribe() {}, getSnapshot: () => ({ view: { namespaces: [{ ns: 'dsh-shell', schema }] } }) }),
      whileServed: (_entries, register) => register(),
    },
    slots: { inject: (_slot, register) => register(), register: (options, value) => { if (options.name === 'plugins.bundle.config') component = value } },
    effect: (register) => register(),
  })
  const collapsedWithDraft = component()
  assert.deepEqual(values(collapsedWithDraft), ['auto', 'default', 'posix-bash:aaa', 'posix-ksh:bbb'])
  assert.equal(find(collapsedWithDraft, 'select').props.value, 'posix-ksh:bbb')
})

test('a removed saved WSL distribution falls back to the first available choice so saving is not deadlocked', () => {
  const schema = { uid: 1, refs: {
    1: { type: 'object', dict: { shell: 2, wslDistribution: 5 } },
    2: { type: 'union', list: [3, 4] },
    3: { type: 'const', value: 'auto' },
    4: { type: 'const', value: 'wsl' },
    5: { type: 'union', list: [6] },
    6: { type: 'const', value: 'Debian', meta: { description: 'Debian · WSL 2' } },
  } }
  let component
  const React = {
    createElement: (type, props, ...children) => ({ type, props, children }),
    useSyncExternalStore: (_subscribe, read) => read(),
    useEffect: () => {},
    useState: (initial) => [initial, () => {}],
  }
  const module = bundle.factory((name) => (name === 'react' ? React : { Button: 'button' }))
  const state = { status: 'ready', writable: true, revision: 1, value: { shell: 'wsl', wslDistribution: 'RemovedDistro' } }
  module.apply({
    locale: { bind: () => (key) => key, register() {} },
    configForms: {
      get: () => ({ subscribe() {}, getSnapshot: () => state }),
      describe: () => ({ subscribe() {}, getSnapshot: () => ({ view: { namespaces: [{ ns: 'dsh-shell', schema }] } }) }),
      whileServed: (_entries, register) => register(),
    },
    slots: { inject: (_slot, register) => register(), register: (options, value) => { if (options.name === 'plugins.bundle.config') component = value } },
    effect: (register) => register(),
  })
  const tree = component()
  const findAll = (node, pred, out = []) => {
    if (!node || typeof node !== 'object') return out
    if (pred(node)) out.push(node)
    for (const child of node.children?.flat(Infinity) ?? []) findAll(child, pred, out)
    return out
  }
  const wslSelect = findAll(tree, n => n.type === 'select' && n.props?.id === 'dsh-shell-wsl')[0]
  assert.equal(wslSelect.props.value, 'Debian')
  const saveButton = findAll(tree, n => n.type === 'button' && n.props?.variant === 'primary')[0]
  assert.equal(saveButton.props.disabled, false)
})

test('the GitHub update section only renders for dsh-shell and handles check, confirm, and hot-reload', async () => {
  const fetched = []
  let localBundle
  runInNewContext(readFileSync(new URL('../client.js', import.meta.url), 'utf8'), {
    window: { __ModuleLoader__: { load(value) { localBundle = value } } },
    setTimeout,
    clearTimeout,
    console,
    fetch: async (url) => {
      fetched.push(String(url))
      return {
        ok: true,
        status: 200,
        json: async () => ({
          repository: 'Luca4Don3/dsh-shell',
          version: '0.6.13',
          installed: '0.6.12',
          commit: 'b'.repeat(40),
          spec: `github:Luca4Don3/dsh-shell#${'b'.repeat(40)}`,
          commitUrl: `https://github.com/Luca4Don3/dsh-shell/commit/${'b'.repeat(40)}`,
          commitMessage: 'feat(client): polish update UI',
          publishedAt: '2026-12-22T06:00:00Z',
          checkedAt: '2026-12-22T07:00:00Z',
        }),
      }
    },
  })
  const slots = []
  let cursor = 0
  let effects = []
  const React = {
    createElement: (type, props, ...children) => ({ type, props, children }),
    useSyncExternalStore: (_subscribe, read) => read(),
    useState(initial) {
      const index = cursor++
      if (!(index in slots)) slots[index] = initial
      const set = (next) => { slots[index] = typeof next === 'function' ? next(slots[index]) : next }
      return [slots[index], set]
    },
    useCallback: (fn) => fn,
    useEffect: (callback) => { effects.push(callback) },
  }
  const module = localBundle.factory((name) => (name === 'react' ? React : { Button: 'button' }))
  let actionsComponent
  let actionsInjected
  let badgeComponent
  let badgeInjected
  const updateCalls = []
  module.apply({
    locale: { bind: () => (key) => key, register() {} },
    configForms: {
      get: () => ({ subscribe() {}, getSnapshot() {} }),
      describe: () => ({ subscribe() {}, getSnapshot() {} }),
      whileServed: (_entries, register) => register(),
    },
    remote: {
      pluginManager: {
        updateBundle: async (name, version, opts) => {
          updateCalls.push([name, version, opts])
          return { ok: true, value: { result: { application: 'applied' } } }
        },
      },
    },
    slots: {
      inject: (_slot, register) => register(),
      register: (options, value) => {
        if (options.name === 'plugins.detail.actions') {
          actionsComponent = value
          actionsInjected = options.inject()
        } else if (options.name === 'plugins.detail.badge') {
          badgeComponent = value
          badgeInjected = options.inject()
        }
        return () => {}
      },
    },
    effect: (register) => register(),
  })

  const findAll = (node, pred, out = []) => {
    if (!node || typeof node !== 'object') return out
    if (pred(node)) out.push(node)
    for (const child of node.children?.flat(Infinity) ?? []) findAll(child, pred, out)
    return out
  }
  const textOf = (node) => {
    if (typeof node === 'string' || typeof node === 'number') return String(node)
    if (!node || typeof node !== 'object') return ''
    return (node.children?.flat(Infinity) ?? []).map(textOf).join('')
  }

  // Non-matching bundle returns null for both header actions and badge.
  cursor = 0
  assert.equal(actionsComponent({ t: (k) => k, subject: { kind: 'bundle', pkg: { name: 'other' } }, ...actionsInjected }), null)
  assert.equal(badgeComponent({ t: (k) => k, subject: { kind: 'bundle', pkg: { name: 'other' } }, ...badgeInjected }), null)

  const render = () => {
    cursor = 0
    effects = []
    return actionsComponent({
      t: (k) => k,
      subject: { kind: 'bundle', pkg: { name: 'dsh-shell', version: '0.6.12' } },
      ...actionsInjected,
    })
  }
  const renderBadge = () => badgeComponent({
    t: (k) => k,
    subject: { kind: 'bundle', pkg: { name: 'dsh-shell', version: '0.6.12' } },
    ...badgeInjected,
  })
  // Initial render triggers mount effect -> auto check without ?force=1.
  render()
  for (const fn of effects) fn()
  await new Promise((r) => setTimeout(r, 0))
  assert.deepEqual(fetched, ['/api/dsh-shell/github-update'])

  // Available state: top badge appears and primary upgrade button renders in plugins.detail.actions.
  assert.equal(textOf(renderBadge()), 'updateBadgeAvailable')
  const availableTree = render()
  const updateBtn = findAll(availableTree, (n) => n.type === 'button' && textOf(n) === 'updateNow')[0]
  assert.ok(updateBtn)
  assert.equal(updateBtn.props.variant, 'primary')
  assert.equal(updateBtn.props.size, 'md')

  // Manual check button calls ?force=1.
  const checkBtn = findAll(availableTree, (n) => n.type === 'button' && textOf(n) === 'updateCheck')[0]
  checkBtn.props.onClick()
  await new Promise((r) => setTimeout(r, 0))
  assert.equal(fetched[1], '/api/dsh-shell/github-update?force=1')

  // Click Upgrade button -> opens npm-style confirmation modal with version transition, commit summary, and primary Confirm button.
  findAll(render(), (n) => n.type === 'button' && textOf(n) === 'updateNow')[0].props.onClick()
  const confirmTree = render()
  assert.match(textOf(confirmTree), /v0\.6\.12/)
  assert.match(textOf(confirmTree), /v0\.6\.13/)
  assert.match(textOf(confirmTree), /feat\(client\): polish update UI/)
  const confirmBtn = findAll(confirmTree, (n) => n.type === 'button' && textOf(n) === 'updateConfirm')[0]
  assert.ok(confirmBtn)
  assert.equal(confirmBtn.props.variant, 'primary')

  // Click Confirm -> calls pluginManager.updateBundle, updates installed to 0.6.13, hides upgrade button & badge, shows ok outcome in modal.
  confirmBtn.props.onClick()
  await new Promise((r) => setTimeout(r, 0))
  assert.deepEqual(JSON.parse(JSON.stringify(updateCalls)), [['dsh-shell', '0.6.13', { spec: `github:Luca4Don3/dsh-shell#${'b'.repeat(40)}` }]])
  const doneTree = render()
  assert.equal(renderBadge(), null)
  assert.equal(findAll(doneTree, (n) => n.type === 'button' && textOf(n) === 'updateNow').length, 0)
  const outcome = findAll(doneTree, (n) => n.props?.className === 'ts-ghu-outcome')[0]
  assert.equal(outcome.props['data-tone'], 'ok')
  assert.match(textOf(outcome), /updateApplied/)
})

test('the GitHub update section shows server error details and restart-required warning', async () => {
  let responseMode = 'error'
  let localBundle
  runInNewContext(readFileSync(new URL('../client.js', import.meta.url), 'utf8'), {
    window: { __ModuleLoader__: { load(value) { localBundle = value } } },
    setTimeout,
    clearTimeout,
    console,
    fetch: async () => {
      if (responseMode === 'error') {
        return { ok: false, status: 502, json: async () => ({ error: 'GitHub API 限流，请稍后再试' }) }
      }
      return {
        ok: true,
        status: 200,
        json: async () => ({
          repository: 'Luca4Don3/dsh-shell',
          version: '0.7.0',
          installed: '0.6.12',
          commit: 'c'.repeat(40),
          spec: `github:Luca4Don3/dsh-shell#${'c'.repeat(40)}`,
          commitUrl: `https://github.com/Luca4Don3/dsh-shell/commit/${'c'.repeat(40)}`,
          checkedAt: '2026-12-22T07:00:00Z',
        }),
      }
    },
  })
  const slots = []
  let cursor = 0
  let effects = []
  const React = {
    createElement: (type, props, ...children) => ({ type, props, children }),
    useSyncExternalStore: (_subscribe, read) => read(),
    useState(initial) {
      const index = cursor++
      if (!(index in slots)) slots[index] = initial
      const set = (next) => { slots[index] = typeof next === 'function' ? next(slots[index]) : next }
      return [slots[index], set]
    },
    useCallback: (fn) => fn,
    useEffect: (callback) => { effects.push(callback) },
  }
  const module = localBundle.factory((name) => (name === 'react' ? React : { Button: 'button' }))
  let detailComponent
  let injectedProps
  let updateResult = { ok: true, value: { result: { application: 'failed', error: { diagnostic: 'lock busy' } } } }
  module.apply({
    locale: { bind: () => (key) => key, register() {} },
    configForms: {
      get: () => ({ subscribe() {}, getSnapshot() {} }),
      describe: () => ({ subscribe() {}, getSnapshot() {} }),
      whileServed: (_entries, register) => register(),
    },
    remote: { pluginManager: { updateBundle: async () => updateResult } },
    slots: {
      inject: (_slot, register) => register(),
      register: (options, value) => {
        if (options.name === 'plugins.detail.actions') { detailComponent = value; injectedProps = options.inject() }
        return () => {}
      },
    },
    effect: (register) => register(),
  })
  const findAll = (node, pred, out = []) => {
    if (!node || typeof node !== 'object') return out
    if (pred(node)) out.push(node)
    for (const child of node.children?.flat(Infinity) ?? []) findAll(child, pred, out)
    return out
  }
  const textOf = (node) => (typeof node === 'string' || typeof node === 'number' ? String(node)
    : !node || typeof node !== 'object' ? '' : (node.children?.flat(Infinity) ?? []).map(textOf).join(''))
  const render = () => {
    cursor = 0
    effects = []
    return detailComponent({ t: (k) => k, subject: { kind: 'bundle', pkg: { name: 'dsh-shell' } }, ...injectedProps })
  }

  // Initial check returns 502 with server error -> header error note surfaces exact server reason.
  render()
  for (const fn of effects) fn()
  await new Promise((r) => setTimeout(r, 0))
  const errNote = findAll(render(), (n) => n.props?.className === 'ts-ghu-note')[0]
  assert.equal(errNote.props['data-tone'], 'error')
  assert.match(textOf(errNote), /GitHub API 限流/)

  // Recovery check succeeds, failed update surfaces host diagnostic in modal with Retry button.
  responseMode = 'ok'
  findAll(render(), (n) => n.type === 'button' && textOf(n) === 'updateCheck')[0].props.onClick()
  await new Promise((r) => setTimeout(r, 0))
  findAll(render(), (n) => n.type === 'button' && textOf(n) === 'updateNow')[0].props.onClick()
  findAll(render(), (n) => n.type === 'button' && textOf(n) === 'updateConfirm')[0].props.onClick()
  await new Promise((r) => setTimeout(r, 0))
  const failOutcome = findAll(render(), (n) => n.props?.className === 'ts-ghu-outcome')[0]
  assert.equal(failOutcome.props['data-tone'], 'error')
  assert.match(textOf(failOutcome), /lock busy/)

  // Retry succeeds with restart-required -> warn outcome in modal.
  updateResult = { ok: true, value: { result: { application: 'restart-required' } } }
  findAll(render(), (n) => n.type === 'button' && textOf(n) === 'updateRetry')[0].props.onClick()
  await new Promise((r) => setTimeout(r, 0))
  const warnOutcome = findAll(render(), (n) => n.props?.className === 'ts-ghu-outcome')[0]
  assert.equal(warnOutcome.props['data-tone'], 'warn')
  assert.match(textOf(warnOutcome), /updateRestart/)
})

test('an unpinned Git install replaces the raw refusal with a reinstall hint', async () => {
  let localBundle
  runInNewContext(readFileSync(new URL('../client.js', import.meta.url), 'utf8'), {
    window: { __ModuleLoader__: { load(value) { localBundle = value } } },
    setTimeout,
    clearTimeout,
    console,
    fetch: async () => ({
      ok: true,
      status: 200,
      json: async () => ({
        repository: 'Luca4Don3/dsh-shell',
        version: '0.7.0',
        installed: '0.6.12',
        commit: 'd'.repeat(40),
        spec: `github:Luca4Don3/dsh-shell#${'d'.repeat(40)}`,
        checkedAt: '2026-12-22T07:00:00Z',
      }),
    }),
  })
  const slots = []
  let cursor = 0
  let effects = []
  const React = {
    createElement: (type, props, ...children) => ({ type, props, children }),
    useSyncExternalStore: (_subscribe, read) => read(),
    useState(initial) {
      const index = cursor++
      if (!(index in slots)) slots[index] = initial
      const set = (next) => { slots[index] = typeof next === 'function' ? next(slots[index]) : next }
      return [slots[index], set]
    },
    useCallback: (fn) => fn,
    useEffect: (callback) => { effects.push(callback) },
  }
  const module = localBundle.factory((name) => (name === 'react' ? React : { Button: 'button' }))
  let detailComponent
  let injectedProps
  let updateResult
  module.apply({
    locale: { bind: () => (key) => key, register() {} },
    configForms: {
      get: () => ({ subscribe() {}, getSnapshot() {} }),
      describe: () => ({ subscribe() {}, getSnapshot() {} }),
      whileServed: (_entries, register) => register(),
    },
    remote: { pluginManager: { updateBundle: async () => updateResult } },
    slots: {
      inject: (_slot, register) => register(),
      register: (options, value) => {
        if (options.name === 'plugins.detail.actions') { detailComponent = value; injectedProps = options.inject() }
        return () => {}
      },
    },
    effect: (register) => register(),
  })
  const findAll = (node, pred, out = []) => {
    if (!node || typeof node !== 'object') return out
    if (pred(node)) out.push(node)
    for (const child of node.children?.flat(Infinity) ?? []) findAll(child, pred, out)
    return out
  }
  const textOf = (node) => (typeof node === 'string' || typeof node === 'number' ? String(node)
    : !node || typeof node !== 'object' ? '' : (node.children?.flat(Infinity) ?? []).map(textOf).join(''))
  const t = (key) => (key === 'updateSourcePinnedHint' ? 'reinstall {spec}' : key)
  const render = () => {
    cursor = 0
    effects = []
    return detailComponent({ t, subject: { kind: 'bundle', pkg: { name: 'dsh-shell' } }, ...injectedProps })
  }

  // DSH refuses to plan an update from an unpinned Git install; the dialog must
  // explain it and hand over the pinned spec instead of echoing the raw refusal.
  updateResult = {
    ok: true,
    value: {
      result: {
        application: 'failed',
        error: { code: 'invalid-spec', diagnostic: 'dsh-shell is installed neither from a registry under its own name nor from a Git commit' },
      },
    },
  }
  render()
  for (const fn of effects) fn()
  await new Promise((r) => setTimeout(r, 0))
  findAll(render(), (n) => n.type === 'button' && textOf(n) === 'updateNow')[0].props.onClick()
  findAll(render(), (n) => n.type === 'button' && textOf(n) === 'updateConfirm')[0].props.onClick()
  await new Promise((r) => setTimeout(r, 0))
  const outcome = findAll(render(), (n) => n.props?.className === 'ts-ghu-outcome')[0]
  assert.equal(outcome.props['data-tone'], 'warn')
  const text = textOf(outcome)
  assert.match(text, /updateSourcePinnedTitle/)
  assert.match(text, /github:/)
  assert.match(text, /d{40}/)
  assert.doesNotMatch(text, /neither from a registry/i)
  // A refusal is not retryable: the dialog offers only the finish action.
  assert.equal(findAll(render(), (n) => n.type === 'button' && textOf(n) === 'updateRetry').length, 0)
  assert.equal(findAll(render(), (n) => n.type === 'button' && textOf(n) === 'updateFinish').length, 1)
})

test('client top-level inject does not require remote.pluginManager and adapts colon vs dot associate keys', () => {
  assert.deepEqual(Array.from(client.inject), ['slots', 'configForms', 'locale'])
  assert.equal(client.pluginManagerServiceKey({ reflect: { props: { 'remote:settings': { type: 'service' } } } }), 'remote:pluginManager')
  assert.equal(client.pluginManagerServiceKey({ reflect: { props: { 'remote.settings': { type: 'service' } } } }), 'remote.pluginManager')
  assert.equal(client.pluginManagerServiceKey({}), 'remote.pluginManager')

  for (const [props, expectedKey] of [
    [{ 'remote:settings': { type: 'service' } }, 'remote:pluginManager'],
    [{ 'remote.settings': { type: 'service' } }, 'remote.pluginManager'],
  ]) {
    const requestedInjects = []
    const registeredSlots = []
    const ctx = {
      reflect: { props },
      locale: { bind: () => (key) => key, register: () => () => {} },
      configForms: {
        get: () => ({ subscribe() {}, getSnapshot() {} }),
        describe: () => ({ subscribe() {}, getSnapshot() {} }),
        whileServed: (_namespaces, register) => register(),
      },
      slots: {
        inject: (_name, register) => register(),
        register: (options) => { registeredSlots.push(options.name); return () => {} },
      },
      effect: (register) => register(),
      inject: (deps, callback) => {
        requestedInjects.push(Array.from(deps))
        // Do not invoke callback: simulates a host without remote.pluginManager.
        assert.equal(typeof callback, 'function')
      },
    }
    client.apply(ctx)
    assert.deepEqual(registeredSlots, ['plugins.bundle.config'])
    assert.deepEqual(requestedInjects, [['remote', expectedKey]])
  }
})

test('legacy shell: "live" stays hidden normally but renders as a legacy Auto option when saved', () => {
  const schema = { uid: 1, refs: {
    1: { type: 'object', dict: { shell: 2 } },
    2: { type: 'union', list: [3, 4, 5, 6] },
    3: { type: 'const', value: 'auto' },
    4: { type: 'const', value: 'default' },
    5: { type: 'const', value: 'live', meta: { description: 'live · legacy alias for Auto' } },
    6: { type: 'const', value: 'posix-bash:aaa', meta: { description: 'bash · /bin/bash' } },
  } }
  function renderFor(savedShell) {
    let component
    const React = {
      createElement: (type, props, ...children) => ({ type, props, children }),
      useSyncExternalStore: (_subscribe, read) => read(),
      useEffect: () => {},
      useState: (initial) => [initial, () => {}],
    }
    const module = bundle.factory((name) => (name === 'react' ? React : { Button: 'button' }))
    const state = { status: 'ready', writable: true, revision: 1, value: { shell: savedShell } }
    module.apply({
      locale: { bind: () => (key) => key, register() {} },
      configForms: {
        get: () => ({ subscribe() {}, getSnapshot: () => state }),
        describe: () => ({ subscribe() {}, getSnapshot: () => ({ view: { namespaces: [{ ns: 'dsh-shell', schema }] } }) }),
        whileServed: (_entries, register) => register(),
      },
      slots: { inject: (_slot, register) => register(), register: (options, value) => { if (options.name === 'plugins.bundle.config') component = value } },
      effect: (register) => register(),
    })
    return component()
  }
  const findAll = (node, pred, out = []) => {
    if (!node || typeof node !== 'object') return out
    if (pred(node)) out.push(node)
    for (const child of node.children?.flat(Infinity) ?? []) findAll(child, pred, out)
    return out
  }
  const selectOptions = (tree) => findAll(tree, n => n.type === 'select' && n.props?.id === 'dsh-shell-shell')[0]
    .children.flat(Infinity).map((option) => ({ value: option.props.value, text: option.children.flat().join('') }))

  // Hidden when saved value is auto.
  assert.deepEqual(selectOptions(renderFor('auto')).map(o => o.value), ['auto', 'default', 'posix-bash:aaa'])
  // Visible with legacy label when saved value is live, and live picker stays shown.
  const liveTree = renderFor('live')
  const liveOpts = selectOptions(liveTree)
  assert.deepEqual(liveOpts.map(o => o.value), ['auto', 'default', 'live', 'posix-bash:aaa'])
  assert.equal(liveOpts.find(o => o.value === 'live').text, 'live · legacySelected')
  assert.equal(findAll(liveTree, n => n.type === 'select').length, 2, 'live shell picker should render for legacy shell: live')
})

test('live shell picker hides when host reports no live-switchable shells (e.g. Windows)', async () => {
  const schema = { uid: 1, refs: {
    1: { type: 'object', dict: { shell: 2 } },
    2: { type: 'union', list: [3, 4] },
    3: { type: 'const', value: 'auto' },
    4: { type: 'const', value: 'pwsh', meta: { description: 'PowerShell 7' } },
  } }
  const slots = []
  let cursor = 0
  let effects = []
  const React = {
    createElement: (type, props, ...children) => ({ type, props, children }),
    useSyncExternalStore: (_subscribe, read) => read(),
    useState(initial) {
      const index = cursor++
      if (!(index in slots)) slots[index] = initial
      return [slots[index], value => { slots[index] = typeof value === 'function' ? value(slots[index]) : value }]
    },
    useEffect: callback => { effects.push(callback) },
  }
  let fetched = false
  let isolatedBundle
  runInNewContext(readFileSync(new URL('../client.js', import.meta.url), 'utf8'), {
    window: { __ModuleLoader__: { load(value) { isolatedBundle = value } } },
    fetch: async () => {
      fetched = true
      return { ok: true, json: async () => ({ ok: true, current: { id: 'auto', shell: 'pwsh' }, shells: [] }) }
    },
  })
  const module = isolatedBundle.factory((name) => (name === 'react' ? React : { Button: 'button' }))
  const state = { status: 'ready', writable: true, revision: 1, value: { shell: 'auto' } }
  let component
  module.apply({
    locale: { bind: () => (key) => key, register() {} },
    configForms: {
      get: () => ({ subscribe() {}, getSnapshot: () => state }),
      describe: () => ({ subscribe() {}, getSnapshot: () => ({ view: { namespaces: [{ ns: 'dsh-shell', schema }] } }) }),
      whileServed: (_entries, register) => register(),
    },
    slots: { inject: (_slot, register) => register(), register: (options, value) => { if (options.name === 'plugins.bundle.config') component = value } },
    effect: (register) => register(),
  })
  const findAll = (node, pred, out = []) => {
    if (!node || typeof node !== 'object') return out
    if (pred(node)) out.push(node)
    for (const child of node.children?.flat(Infinity) ?? []) findAll(child, pred, out)
    return out
  }
  const render = () => { cursor = 0; effects = []; return component() }
  render()
  for (const run of effects) run()
  await new Promise((resolve) => setTimeout(resolve, 0))
  assert.equal(fetched, true)
  const tree = render()
  assert.equal(findAll(tree, n => n.type === 'select').length, 1, 'empty live shell picker must be hidden')
  const footnote = findAll(tree, n => n.type === 'p' && n.props?.className === 'ts-footnote')[0]
  assert.equal(footnote.children.flat().join(''), 'restart')
})

test('GitHub HMR update shows persistent overlay, reopens detail on apply/rollback, and delegates to openGitUpdate when present', async () => {
  const slots = []
  let cursor = 0
  let effects = []
  const React = {
    createElement: (type, props, ...children) => ({ type, props, children }),
    useSyncExternalStore: (_subscribe, read) => read(),
    useState(initial) {
      const index = cursor++
      if (!(index in slots)) slots[index] = initial
      return [slots[index], value => { slots[index] = typeof value === 'function' ? value(slots[index]) : value }]
    },
    useCallback: (fn) => fn,
    useEffect: (fn) => { effects.push(fn) },
  }
  const sha = 'b'.repeat(40)
  let isolatedBundle
  runInNewContext(readFileSync(new URL('../client.js', import.meta.url), 'utf8'), {
    window: { __ModuleLoader__: { load(value) { isolatedBundle = value } } },
    setTimeout,
    clearTimeout,
    console,
    fetch: async () => ({
      ok: true,
      status: 200,
      json: async () => ({
        repository: 'Luca4Don3/dsh-shell',
        packageName: 'dsh-shell',
        installed: '0.6.26',
        version: '0.6.27',
        commit: sha,
        spec: `github:Luca4Don3/dsh-shell#${sha}`,
        commitUrl: `https://github.com/Luca4Don3/dsh-shell/commit/${sha}`,
        checkedAt: '2026-12-28T00:00:00Z',
      }),
    }),
  })
  const module = isolatedBundle.factory((name) => (name === 'react' ? React : { Button: 'button' }))
  const openedBundles = []
  let updateResult = {
    ok: true,
    value: {
      step: 'install',
      result: { application: 'failed', error: { diagnostic: 'network timeout' } },
      restore: { application: 'failed', error: { diagnostic: 'still offline' } },
    },
  }
  let detailComponent
  let injectedProps
  module.apply({
    locale: { bind: () => (k) => k, register() {} },
    configForms: {
      get: () => ({ subscribe() {}, getSnapshot() {} }),
      describe: () => ({ subscribe() {}, getSnapshot() {} }),
      whileServed: (_entries, register) => register(),
    },
    get: (key) => (key === 'pluginNavigation' ? { openBundle: (name) => openedBundles.push(name) } : undefined),
    remote: { pluginManager: { updateBundle: async () => updateResult } },
    slots: {
      inject: (_slot, register) => register(),
      register: (options, value) => {
        if (options.name === 'plugins.detail.actions') { detailComponent = value; injectedProps = options.inject() }
        return () => {}
      },
    },
    effect: (register) => register(),
  })
  const overlayEvents = []
  const overlay = { show: (event) => overlayEvents.push(event), hide: () => {} }
  const findAll = (node, pred, out = []) => {
    if (!node || typeof node !== 'object') return out
    if (pred(node)) out.push(node)
    for (const child of node.children?.flat(Infinity) ?? []) findAll(child, pred, out)
    return out
  }
  const textOf = (node) => (typeof node === 'string' || typeof node === 'number' ? String(node)
    : !node || typeof node !== 'object' ? '' : (node.children?.flat(Infinity) ?? []).map(textOf).join(''))
  const render = (extra = {}) => {
    cursor = 0
    effects = []
    return detailComponent({ t: (k) => k, subject: { kind: 'bundle', pkg: { name: 'dsh-shell' } }, ...injectedProps, overlay, ...extra })
  }

  render()
  for (const fn of effects) fn()
  await new Promise((r) => setTimeout(r, 0))

  // Case 1: both install and restore fail -> persistent error overlay with restore-failed guidance, no reopen.
  findAll(render(), (n) => n.type === 'button' && textOf(n) === 'updateNow')[0].props.onClick()
  findAll(render(), (n) => n.type === 'button' && textOf(n) === 'updateConfirm')[0].props.onClick()
  await new Promise((r) => setTimeout(r, 0))
  assert.equal(overlayEvents[0].tone, 'info')
  assert.equal(overlayEvents[0].dismissible, false)
  assert.equal(overlayEvents[1].tone, 'error')
  assert.match(overlayEvents[1].detail, /network timeout/)
  assert.match(overlayEvents[1].detail, /updateRestoreFailedHint/)
  assert.equal(openedBundles.length, 0)

  // Case 2: retry succeeds -> ok overlay + pluginNavigation.openBundle('dsh-shell') reopens detail page.
  updateResult = { ok: true, value: { step: 'install', result: { application: 'applied' } } }
  findAll(render(), (n) => n.type === 'button' && textOf(n) === 'updateRetry')[0].props.onClick()
  await new Promise((r) => setTimeout(r, 0))
  assert.equal(overlayEvents[overlayEvents.length - 1].tone, 'ok')
  assert.deepEqual(openedBundles, ['dsh-shell'])

  // Case 3: native openGitUpdate provided on slot props -> delegates directly without calling applyUpdate.
  const nativeCalls = []
  injectedProps.store.patch({ installed: '0.6.26', dialog: 'confirm' })
  findAll(render({ openGitUpdate: (payload) => nativeCalls.push(payload) }),
    (n) => n.type === 'button' && textOf(n) === 'updateConfirm')[0].props.onClick()
  assert.deepEqual(JSON.parse(JSON.stringify(nativeCalls)), [{
    packageName: 'dsh-shell',
    version: '0.6.27',
    spec: `github:Luca4Don3/dsh-shell#${sha}`,
  }])
})

test('resolvePluginManager and applyUpdate fall back to remote:pluginManager when P19 remote.pluginManager accessor is absent', async () => {
  const calls = []
  const manager = {
    updateBundle: async (name, version, opts) => {
      calls.push([name, version, opts])
      return { ok: true, value: { step: 'install', result: { application: 'applied' } } }
    },
  }
  assert.equal(client.resolvePluginManager({ get: (k) => (k === 'remote:pluginManager' ? manager : undefined) }), manager)
  assert.equal(client.resolvePluginManager({ 'remote:pluginManager': manager }), manager)

  let injectedProps
  client.apply({
    locale: { bind: () => (k) => k, register() {} },
    configForms: {
      get: () => ({ subscribe() {}, getSnapshot() {} }),
      describe: () => ({ subscribe() {}, getSnapshot() {} }),
      whileServed: (_entries, register) => register(),
    },
    reflect: { props: { 'remote:pluginManager': {} } },
    inject: (_deps, cb) => cb({
      get: (k) => (k === 'remote:pluginManager' ? manager : undefined),
      slots: {
        inject: (_slot, register) => register(),
        register: (options) => {
          if (options.name === 'plugins.detail.actions') injectedProps = options.inject()
          return () => {}
        },
      },
      effect: (register) => register(),
    }),
    slots: { inject: (_slot, register) => register(), register: () => () => {} },
    effect: (register) => register(),
  })
  const sha = 'd'.repeat(40)
  const answer = await injectedProps.applyUpdate('0.6.30', `github:Luca4Don3/dsh-shell#${sha}`)
  assert.equal(answer.ok, true)
  assert.deepEqual(JSON.parse(JSON.stringify(calls)), [['dsh-shell', '0.6.30', { spec: `github:Luca4Don3/dsh-shell#${sha}` }]])
})
