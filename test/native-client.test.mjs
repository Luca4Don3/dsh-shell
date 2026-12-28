import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'
import { useOfficialDependencies } from './official-helpers.mjs'

// Real Cordis host integration for client.js across every pinned DSH release.
const official = useOfficialDependencies()
if (official.skip) {
  test('native client integration requires the official runtime', { skip: official.skip }, () => {})
} else {
  const { Context, Service } = await import('@deepseek-ai/cordis')
  const cordisVersion = JSON.parse(
    readFileSync(join(official.root, 'node_modules', '@deepseek-ai', 'cordis', 'package.json'), 'utf8'),
  ).version

  let bundle
  runInNewContext(readFileSync(new URL('../client.js', import.meta.url), 'utf8'), {
    window: { __ModuleLoader__: { load(value) { bundle = value } } },
  })
  const client = bundle.factory((name) => {
    if (name === '@deepseek-ai/dsh-client-ui-primitives') return { Button: 'button' }
    return {
      createElement: (type, props, ...children) => ({ type, props, children }),
      useSyncExternalStore: (_subscribe, read) => read(),
      useState: (initial) => [initial, () => {}],
      useCallback: (fn) => fn,
      useEffect: () => {},
    }
  })

  function mountCoreServices(ctx) {
    const registrations = new Map()
    ctx.provide('locale', { bind: () => (key) => key, register: () => () => {} })
    ctx.provide('configForms', {
      get: () => ({ subscribe() {}, getSnapshot: () => ({ status: 'loading' }) }),
      describe: () => ({ subscribe() {}, getSnapshot: () => ({ view: { namespaces: [] } }) }),
      whileServed: (_namespaces, register) => register(),
    })
    ctx.provide('slots', {
      inject: (_name, register) => register(),
      register: (options, component) => {
        registrations.set(options.name, { options, component })
        return () => {
          if (registrations.get(options.name)?.component === component) registrations.delete(options.name)
        }
      },
    })
    return registrations
  }

  test('client mounts ShellConfigPage on real Cordis even when remote.pluginManager is absent', async (t) => {
    const ctx = new Context()
    t.after(() => ctx.fiber.dispose())
    const registrations = mountCoreServices(ctx)
    const fiber = await ctx.plugin(client)
    await fiber.await()
    assert.ok(registrations.has('plugins.bundle.config'), 'core shell settings page must mount without pluginManager')
    assert.equal(registrations.has('plugins.detail.actions'), false, 'GitHub update actions stay dormant without pluginManager')
    assert.equal(registrations.has('plugins.detail.badge'), false, 'GitHub update badge stays dormant without pluginManager')
  })

  test('client optionally mounts GitHub update actions and badge on real Cordis and invokes updateBundle with proper injection', async (t) => {
    const ctx = new Context()
    t.after(() => ctx.fiber.dispose())
    const registrations = mountCoreServices(ctx)

    // Register a real Cordis Service named `remote` plus associated sub-services.
    // On Cordis 4.2.2+ (DSH 0.4.0-alpha.1+), `provide` normalizes `.` to `:` so
    // `ctx.reflect.props` exposes `remote:settings` and `remote:pluginManager`.
    class FakeRemote extends Service {
      constructor(inner) {
        super(inner, 'remote')
      }
    }
    const updateCalls = []
    await ctx.plugin(FakeRemote)
    ctx.provide('remote.settings', { describe: async () => ({}) })
    ctx.provide('remote.pluginManager', {
      async updateBundle(name, version, options) {
        updateCalls.push([name, version, options])
        return { ok: true, value: { result: { application: 'applied' } } }
      },
    })

    const usesColon = Object.hasOwn(ctx.reflect.props, 'remote:settings')
    assert.equal(
      client.pluginManagerServiceKey(ctx),
      usesColon ? 'remote:pluginManager' : 'remote.pluginManager',
      `expected matching associate key for Cordis ${cordisVersion}`,
    )

    const fiber = await ctx.plugin(client)
    await fiber.await()
    // Let the child ctx.inject fiber finish mounting.
    await new Promise((resolve) => setTimeout(resolve, 0))

    assert.ok(registrations.has('plugins.bundle.config'))
    assert.ok(registrations.has('plugins.detail.badge'), 'GitHub update badge must mount when remote + pluginManager exist')
    const detail = registrations.get('plugins.detail.actions')
    assert.ok(detail, 'GitHub update actions must mount when remote + pluginManager exist')
    const injected = detail.options.inject()
    const answer = await injected.applyUpdate('0.6.15', 'github:Luca4Don3/dsh-shell#0123456789abcdef0123456789abcdef01234567')
    assert.equal(answer.ok, true)
    assert.deepEqual(JSON.parse(JSON.stringify(updateCalls)), [[
      'dsh-shell',
      '0.6.15',
      { spec: 'github:Luca4Don3/dsh-shell#0123456789abcdef0123456789abcdef01234567' },
    ]])
  })

  test('active Cordis fiber state matches permission-guard FIBER_ACTIVE', async (t) => {
    const guardSource = readFileSync(new URL('../permission-guard.mjs', import.meta.url), 'utf8')
    const match = guardSource.match(/const FIBER_ACTIVE = (\d+)/)
    assert.ok(match, 'permission-guard.mjs must define FIBER_ACTIVE')
    const expectedActive = Number(match[1])
    const ctx = new Context()
    t.after(() => ctx.fiber.dispose())
    const fiber = await ctx.plugin(() => {})
    await fiber.await()
    assert.equal(fiber.state, expectedActive, `Cordis ${cordisVersion} active fiber.state drifted from FIBER_ACTIVE`)
  })
}
