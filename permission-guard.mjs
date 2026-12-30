/**
 * 热更新期间保持「Auto（自动审查）」权限预设。
 *
 * 根因：官方 @deepseek-ai/dsh-permission-presets 依赖 `shell` 服务，而
 * @deepseek-ai/dsh-experimental-auto-review 依赖 permissionPresets。dsh-shell
 * 热更新时会先移除 dsh-shell / selected-shell 条目，`shell` 与 `shellSelection`
 * 随之下线，连带卸载 permissionPresets 与 auto-review。auto-review 在「根仍处于
 * ACTIVE」的卸载路径里会把所有 Auto 会话改写成 `danger-full-access`（它认为这是
 * 用户在运行时移除了插件），更新装回后会话就停留在完全权限。
 *
 * 处理：仅在 dsh-shell 自身条目或其替换的 `shell` / `shellSelection` 提供者离开
 * ACTIVE 的同一刻（Cordis 先同步发出 `internal/status`，再通知依赖方，依赖方的
 * 卸载副作用随后才异步执行），记录当前处于 Auto 的会话及其审批策略覆盖；新实例
 * 装回、Auto 预设重新注册后，把这些会话从 `danger-full-access` 恢复为 Auto（并
 * 为子代理会话保持 `approval: 'never'`）。手动禁用 auto-review 不会触发快照。
 * 快照按 Cordis root 隔离存于内存，不写任何 profile 或会话之外的文件。
 */

export const AUTO_PRESET = 'auto'
export const WORKSPACE_WRITE_PRESET = 'workspace-write'
export const FULL_ACCESS_PRESET = 'danger-full-access'
const REVERTED_PRESETS = new Set([WORKSPACE_WRITE_PRESET, FULL_ACCESS_PRESET])
export const SNAPSHOT_TTL_MS = 10 * 60_000

const ROOTS_KEY = Symbol.for('dsh-shell.autoPermissionSnapshots')
const FALLBACK_KEY = Symbol.for('dsh-shell.autoPermissionSnapshot')
// Cordis FiberState 是 const enum（未导出）：PENDING, LOADING, ACTIVE, ...
const FIBER_ACTIVE = 2
// 只监听 dsh-shell 自身及其接管/切换的 shell 服务，避免误拦截用户手动关闭 auto-review。
const GUARDED_SERVICES = new Set(['shell', 'shellSelection'])

function contextRoot(ctx, explicitRoot) {
  if (explicitRoot && typeof explicitRoot === 'object') return explicitRoot
  if (!ctx || typeof ctx !== 'object') return undefined
  // Cordis 4.1 暴露 ctx.root；4.2 由调用方通过 options.root（ctx[Context.root]）传入。
  return ctx.root && typeof ctx.root === 'object' ? ctx.root : undefined
}

/**
 * 跨模块重载共享、按 Cordis root 隔离的快照：
 * sessionId -> { at, approval, fromPresets }。
 */
export function snapshotStore(ctx, scope = globalThis, explicitRoot) {
  const root = contextRoot(ctx, explicitRoot)
  if (root === undefined) return scope[FALLBACK_KEY] ??= new Map()
  const roots = scope[ROOTS_KEY] ??= new WeakMap()
  let store = roots.get(root)
  if (store === undefined) {
    store = new Map()
    roots.set(root, store)
  }
  return store
}

function hasAuto(presets) {
  try {
    const names = presets?.names
    return Array.isArray(names) && names.includes(AUTO_PRESET)
  } catch {
    return false
  }
}

function listSessions(sessions) {
  try {
    const value = sessions?.list?.()
    return value == null ? [] : [...value]
  } catch {
    return []
  }
}

function currentPreset(presets, session) {
  try {
    return presets.current(session)
  } catch {
    return undefined
  }
}

function approvalOverride(approval, session) {
  try {
    return approval?.overrideOf?.(session)
  } catch {
    return undefined
  }
}

/** 判断一个离开 ACTIVE 的 fiber 是否属于 dsh-shell 或其接管的 shell 服务。 */
export function isGuardedFiber(fiber) {
  const name = fiber?.entry?.options?.name
  if (typeof name === 'string' && (name === 'dsh-shell' || name.startsWith('dsh-shell/'))) return true
  try {
    const store = fiber?.ctx?.reflect?.store
    if (store) {
      for (const key of Reflect.ownKeys(store)) {
        const impl = store[key]
        if (impl?.ctx?.fiber === fiber && GUARDED_SERVICES.has(impl.name)) return true
      }
    }
  } catch {
    // 未知的宿主结构：只依赖条目名判断。
  }
  return false
}

/** 记录当前处于 Auto 的 live 会话；只增不减，由恢复或过期清理。 */
export function captureAutoSessions(presets, sessions, store, now, approval) {
  if (!presets || !sessions || !hasAuto(presets)) return 0
  let count = 0
  for (const session of listSessions(sessions)) {
    const id = session?.id
    if (typeof id !== 'string' || currentPreset(presets, session) !== AUTO_PRESET) continue
    store.set(id, {
      at: now,
      approval: approvalOverride(approval, session),
      fromPresets: presets,
    })
    count++
  }
  return count
}

function normalizeEntry(value) {
  return typeof value === 'number'
    ? { at: value, approval: undefined, fromPresets: undefined }
    : value
}

/**
 * Auto 重新可用后，把快照内被改写为 `workspace-write`（DSH 0.4.1+ 默认）或
 * `danger-full-access`（DSH 0.4.0 及以下，或存在持久终端无法收窄沙箱时的回退）的会话恢复为 Auto。
 * - 若权限服务已换新实例且会话仍是 Auto，直接清理快照，避免后续误覆盖用户手动切换。
 * - 若仍是快照时的旧权限服务实例且会话还是 Auto，说明 auto-review 尚未完成卸载，继续等待。
 * - 子代理会话原本固定 `approval: 'never'`，恢复 Auto 后同步恢复该策略。
 * @returns 已恢复的会话 id。
 */
export function restoreAutoSessions(presets, sessions, store, now, ttl = SNAPSHOT_TTL_MS) {
  const restored = []
  if (store.size === 0 || !presets || !sessions || !hasAuto(presets)) return restored
  for (const [id, raw] of [...store]) {
    const entry = normalizeEntry(raw)
    if (!entry || now - entry.at > ttl) {
      store.delete(id)
      continue
    }
    let session
    try {
      session = sessions.get(id)
    } catch {
      session = undefined
    }
    if (!session) continue
    const current = currentPreset(presets, session)
    if (current === undefined) continue
    if (current === AUTO_PRESET) {
      // 新 permissionPresets 实例已激活并注册 Auto，说明无需恢复，清理以免日后误覆盖用户选择。
      if (entry.fromPresets !== presets) store.delete(id)
      continue
    }
    if (REVERTED_PRESETS.has(current)) {
      try {
        presets.set(session, AUTO_PRESET)
        // 委派子代理会话在 Auto 下固定 approval: 'never'（拒绝即终局，不弹窗问用户）；
        // presets.set(session, 'auto') 会把 approval 写成 'ask'，这里原样补回。
        if (entry.approval === 'never' && typeof session.append === 'function') {
          session.append('approval/policy', { policy: 'never' })
        }
        restored.push(id)
      } catch {
        continue
      }
    }
    store.delete(id)
  }
  return restored
}

/** 在 dsh-shell 选择服务里安装快照与恢复逻辑。 */
export function installAutoPermissionGuard(ctx, options = {}) {
  const store = options.store ?? snapshotStore(ctx, globalThis, options.root)
  const now = options.now ?? Date.now
  let live

  // internal/status 在依赖方被通知前同步发出，此时 auto-review 尚未改写会话。
  ctx.on('internal/status', (fiber, oldState) => {
    if (live === undefined || oldState !== FIBER_ACTIVE || fiber?.state === FIBER_ACTIVE) return
    if (!isGuardedFiber(fiber)) return
    try {
      const approval = typeof live.ctx?.get === 'function' ? live.ctx.get('approval') : undefined
      captureAutoSessions(live.presets, live.sessions, store, now(), approval)
    } catch (error) {
      ctx.logger?.warn?.(`dsh-shell: cannot snapshot Auto permission sessions (${error?.message ?? error})`)
    }
  }, { global: true })

  ctx.inject(['permissionPresets', 'sessions'], (inner) => {
    const presets = inner.permissionPresets
    const sessions = inner.sessions
    inner.effect(() => {
      live = { presets, sessions, ctx: inner }
      return () => {
        if (live?.presets === presets) live = undefined
      }
    }, 'dsh-shell auto permission guard')
    const restore = () => {
      try {
        const ids = restoreAutoSessions(presets, sessions, store, now())
        if (ids.length) inner.logger?.info?.(`restored the Auto permission preset for ${ids.length} session(s) after a hot reload`)
      } catch (error) {
        inner.logger?.warn?.(`dsh-shell: cannot restore Auto permission sessions (${error?.message ?? error})`)
      }
    }
    // auto-review 可能先于或晚于本回调完成 registerAuto：两种顺序都覆盖。
    inner.on('permission-presets/catalog-changed', restore)
    restore()
  })
}
