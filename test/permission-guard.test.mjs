import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  AUTO_PRESET, FULL_ACCESS_PRESET, WORKSPACE_WRITE_PRESET, captureAutoSessions, installAutoPermissionGuard,
  isGuardedFiber, restoreAutoSessions, snapshotStore,
} from '../permission-guard.mjs'

function fakeHost(initial, initialApproval = {}) {
  const state = new Map(Object.entries(initial))
  const approvalState = new Map(Object.entries(initialApproval))
  const events = new Map()
  const sessions = new Map([...state.keys()].map(id => [id, {
    id,
    append(type, data) {
      const list = events.get(id) ?? []
      list.push({ type, data })
      events.set(id, list)
      if (type === 'approval/policy') approvalState.set(id, data.policy)
    },
  }]))
  let autoRegistered = true
  function makePresets() {
    return {
      get names() { return ['read-only', 'workspace-write', FULL_ACCESS_PRESET, ...(autoRegistered ? [AUTO_PRESET] : [])] },
      current: session => state.get(session.id),
      set: (session, name) => {
        state.set(session.id, name)
        if (name === AUTO_PRESET) session.append('approval/policy', { policy: 'ask' })
        else if (name === FULL_ACCESS_PRESET) session.append('approval/policy', { policy: 'never' })
      },
    }
  }
  const approval = { overrideOf: session => approvalState.get(session.id) }
  return {
    state, approvalState, events, approval,
    presets: makePresets(),
    makePresets,
    sessions: { list: () => [...sessions.values()], get: id => sessions.get(id) },
    setAuto(value) { autoRegistered = value },
  }
}

test('restores sessions auto-review flipped to full access during a reload', () => {
  const host = fakeHost({ a: AUTO_PRESET, b: 'workspace-write', c: AUTO_PRESET })
  const store = new Map()
  assert.equal(captureAutoSessions(host.presets, host.sessions, store, 1000, host.approval), 2)
  // auto-review teardown: every Auto session becomes danger-full-access, Auto unregisters.
  host.state.set('a', FULL_ACCESS_PRESET)
  host.state.set('c', FULL_ACCESS_PRESET)
  host.setAuto(false)
  const nextPresets = host.makePresets()
  assert.deepEqual(restoreAutoSessions(nextPresets, host.sessions, store, 2000), [])
  host.setAuto(true)
  assert.deepEqual(restoreAutoSessions(nextPresets, host.sessions, store, 2000), ['a', 'c'])
  assert.equal(host.state.get('a'), AUTO_PRESET)
  assert.equal(host.state.get('b'), 'workspace-write')
  assert.equal(store.size, 0)
})

test('restores sessions auto-review flipped to workspace-write (DSH 0.4.1+) during a reload', () => {
  const host = fakeHost({ a: AUTO_PRESET, b: WORKSPACE_WRITE_PRESET, c: AUTO_PRESET })
  const store = new Map()
  assert.equal(captureAutoSessions(host.presets, host.sessions, store, 1000, host.approval), 2)
  // DSH 0.4.1+ auto-review teardown moves Auto sessions to workspace-write (or danger-full-access with open terminals).
  host.state.set('a', WORKSPACE_WRITE_PRESET)
  host.state.set('c', FULL_ACCESS_PRESET)
  host.setAuto(false)
  const nextPresets = host.makePresets()
  assert.deepEqual(restoreAutoSessions(nextPresets, host.sessions, store, 2000), [])
  host.setAuto(true)
  assert.deepEqual(restoreAutoSessions(nextPresets, host.sessions, store, 2000), ['a', 'c'])
  assert.equal(host.state.get('a'), AUTO_PRESET)
  assert.equal(host.state.get('b'), WORKSPACE_WRITE_PRESET)
  assert.equal(host.state.get('c'), AUTO_PRESET)
  assert.equal(store.size, 0)
})

test('preserves delegated subagent approval=never when restoring Auto', () => {
  const host = fakeHost({ parent: AUTO_PRESET, child: AUTO_PRESET }, { parent: 'ask', child: 'never' })
  const store = new Map()
  captureAutoSessions(host.presets, host.sessions, store, 1000, host.approval)
  host.state.set('parent', FULL_ACCESS_PRESET)
  host.state.set('child', FULL_ACCESS_PRESET)
  const nextPresets = host.makePresets()
  assert.deepEqual(restoreAutoSessions(nextPresets, host.sessions, store, 2000), ['parent', 'child'])
  assert.equal(host.state.get('parent'), AUTO_PRESET)
  assert.equal(host.approvalState.get('parent'), 'ask')
  assert.equal(host.state.get('child'), AUTO_PRESET)
  assert.equal(host.approvalState.get('child'), 'never')
})

test('clears snapshot on new presets instance when session stayed Auto so later manual full-access is respected', () => {
  const host = fakeHost({ a: AUTO_PRESET })
  const store = new Map()
  captureAutoSessions(host.presets, host.sessions, store, 1000, host.approval)
  // On the SAME presets instance (before auto-review finishes unloading), keep the snapshot.
  assert.deepEqual(restoreAutoSessions(host.presets, host.sessions, store, 1500), [])
  assert.equal(store.size, 1)
  // Once a NEW presets instance is active and Auto is still intact, clear the snapshot.
  const nextPresets = host.makePresets()
  assert.deepEqual(restoreAutoSessions(nextPresets, host.sessions, store, 2000), [])
  assert.equal(store.size, 0)
  // Later, user manually switches to full access — a catalog change must not override it.
  host.state.set('a', FULL_ACCESS_PRESET)
  assert.deepEqual(restoreAutoSessions(nextPresets, host.sessions, store, 3000), [])
  assert.equal(host.state.get('a'), FULL_ACCESS_PRESET)
})

test('keeps user choices and expires stale snapshots', () => {
  const host = fakeHost({ a: AUTO_PRESET, b: AUTO_PRESET })
  const store = new Map()
  captureAutoSessions(host.presets, host.sessions, store, 0)
  host.state.set('a', 'read-only')
  host.state.set('b', FULL_ACCESS_PRESET)
  assert.deepEqual(restoreAutoSessions(host.presets, host.sessions, store, 10 * 60_000 + 1), [])
  assert.equal(host.state.get('a'), 'read-only')
  assert.equal(host.state.get('b'), FULL_ACCESS_PRESET)
  assert.equal(store.size, 0)
})

test('guards only dsh-shell and shell/shellSelection providers, not manual auto-review disable', () => {
  assert.equal(isGuardedFiber({ entry: { options: { name: 'dsh-shell/assembly' } } }), true)
  assert.equal(isGuardedFiber({ entry: { options: { name: 'dsh-shell' } } }), true)
  const shellFiber = {}
  shellFiber.ctx = { reflect: { store: { [Symbol('shell')]: { name: 'shell', ctx: { fiber: shellFiber } } } } }
  assert.equal(isGuardedFiber(shellFiber), true)
  // Manually disabling auto-review or unrelated plugins must NOT be captured.
  assert.equal(isGuardedFiber({
    entry: { options: { name: '@deepseek-ai/dsh-experimental-auto-review' } },
    ctx: { reflect: { store: {} } },
  }), false)
  const llmFiber = {}
  llmFiber.ctx = { reflect: { store: { [Symbol('llm')]: { name: 'llm', ctx: { fiber: llmFiber } } } } }
  assert.equal(isGuardedFiber(llmFiber), false)
})

test('snapshotStore isolates entries per Cordis root', () => {
  const scope = {}
  const rootA = {}
  const rootB = {}
  const storeA = snapshotStore({}, scope, rootA)
  const storeB = snapshotStore({}, scope, rootB)
  assert.notEqual(storeA, storeB)
  assert.equal(snapshotStore({}, scope, rootA), storeA)
})

test('guard snapshots on provider unload and restores once Auto returns', () => {
  const host = fakeHost({ a: AUTO_PRESET }, { a: 'never' })
  const store = new Map()
  const listeners = new Map()
  const inner = {
    permissionPresets: host.presets,
    sessions: host.sessions,
    get: name => name === 'approval' ? host.approval : undefined,
    effect(fn) { fn() },
    on(name, cb) { listeners.set(name, cb) },
  }
  const ctx = {
    on(name, cb, options) { assert.equal(options.global, true); listeners.set(name, cb) },
    inject(names, cb) { assert.deepEqual(names, ['permissionPresets', 'sessions']); cb(inner) },
  }
  installAutoPermissionGuard(ctx, { store, now: () => 5 })
  listeners.get('internal/status')({ state: 5, entry: { options: { name: 'dsh-shell/assembly' } } }, 2)
  assert.deepEqual([...store.keys()], ['a'])
  host.state.set('a', FULL_ACCESS_PRESET)
  listeners.get('permission-presets/catalog-changed')()
  assert.equal(host.state.get('a'), AUTO_PRESET)
  assert.equal(host.approvalState.get('a'), 'never')
})
