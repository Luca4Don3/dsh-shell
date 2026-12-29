/**
 * GitHub 版本检查：读取公开仓库 main 的最新 commit 与该 commit 的 package.json。
 * 只做只读检查，不读取凭据、不触发安装；真正的更新由 DSH 插件的 updateBundle
 * 完成，因此这里不执行 pnpm，也不写 profile 文件。
 */
import { readFileSync } from 'node:fs'
import { isTrustedRequest, sendJson } from './http-utils.mjs'

export const GITHUB_REPOSITORY = 'Luca4Don3/dsh-shell'
export const GITHUB_PACKAGE = 'dsh-shell'

const GITHUB_API = 'https://api.github.com/repos'
const DEFAULT_TIMEOUT_MS = 12_000
const DEFAULT_CACHE_TTL_MS = 5 * 60_000
const VERSION_RE = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/
const COMMIT_RE = /^[0-9a-f]{40}$/i
const HEADERS = {
  accept: 'application/vnd.github+json',
  'x-github-api-version': '2022-11-28',
  'user-agent': 'dsh-shell-update-check',
}

/** 当前加载的包版本；读取失败时返回 undefined，界面显示“未知”。 */
export function installedVersion() {
  try {
    const manifest = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'))
    return typeof manifest.version === 'string' ? manifest.version : undefined
  } catch {
    return undefined
  }
}

export class GithubUpdateError extends Error {
  constructor(message, code) {
    super(message)
    this.name = 'GithubUpdateError'
    this.code = code
  }
}

/** 提取提交首行作为简短更新摘要，避免多行正文撑开页面。 */
function commitSummary(raw) {
  if (typeof raw !== 'string') return undefined
  const firstLine = raw.split(/\r?\n/u).map((line) => line.trim()).find((line) => line.length > 0)
  if (firstLine === undefined) return undefined
  const normalized = firstLine.replace(/\s+/gu, ' ')
  return normalized.length > 120 ? `${normalized.slice(0, 119)}…` : normalized
}

/** 创建带短 TTL 缓存的 GitHub 更新检查器。 */
export function createGithubUpdateChecker(options = {}) {
  const repository = options.repository ?? GITHUB_REPOSITORY
  const packageName = options.packageName ?? GITHUB_PACKAGE
  const fetchImpl = options.fetch ?? globalThis.fetch
  const now = options.now ?? Date.now
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS
  const cacheTtlMs = options.cacheTtlMs ?? DEFAULT_CACHE_TTL_MS
  let cached
  let cachedAt = Number.NEGATIVE_INFINITY
  let commitEtag
  let inflight

  async function requestJson(url, extraHeaders = undefined, allowNotModified = false, externalSignal = undefined) {
    if (typeof fetchImpl !== 'function') throw new GithubUpdateError('当前宿主没有可用的 fetch', 'network')
    externalSignal?.throwIfAborted?.()
    let timedOut = false
    const controller = new AbortController()
    const timer = setTimeout(() => { timedOut = true; controller.abort() }, timeoutMs)
    const signal = externalSignal && typeof AbortSignal?.any === 'function'
      ? AbortSignal.any([controller.signal, externalSignal])
      : controller.signal
    try {
      const headers = extraHeaders ? { ...HEADERS, ...extraHeaders } : HEADERS
      const response = await fetchImpl(url, { headers, signal })
      if (allowNotModified && response.status === 304) return { notModified: true, etag: response.headers?.get?.('etag') ?? undefined }
      if (response.status === 403 || response.status === 429) throw new GithubUpdateError('GitHub API 限流，请稍后再试', 'rate_limited')
      if (!response.ok) throw new GithubUpdateError(`GitHub 返回 HTTP ${response.status}`, 'network')
      return { notModified: false, etag: response.headers?.get?.('etag') ?? undefined, data: await response.json() }
    } catch (error) {
      if (error instanceof GithubUpdateError) throw error
      if (externalSignal?.aborted && !timedOut) throw new GithubUpdateError('GitHub 检查已取消', 'aborted')
      const message = timedOut || (error instanceof Error && error.name === 'AbortError') ? 'GitHub 检查超时' : '无法连接 GitHub'
      throw new GithubUpdateError(message, 'network')
    } finally {
      clearTimeout(timer)
    }
  }

  async function refresh(externalSignal = undefined) {
    const commitHeaders = commitEtag !== undefined && cached !== undefined ? { 'if-none-match': commitEtag } : undefined
    const commitResult = await requestJson(`${GITHUB_API}/${repository}/commits/main`, commitHeaders, commitHeaders !== undefined, externalSignal)
    if (commitResult.notModified && cached !== undefined) {
      if (commitResult.etag !== undefined) commitEtag = commitResult.etag
      return { ...cached, checkedAt: new Date(now()).toISOString() }
    }
    const commit = commitResult.data
    const sha = typeof commit?.sha === 'string' && COMMIT_RE.test(commit.sha) ? commit.sha.toLowerCase() : undefined
    if (sha === undefined) throw new GithubUpdateError('GitHub commit 响应格式无效', 'invalid_response')
    const contentsResult = await requestJson(`${GITHUB_API}/${repository}/contents/package.json?ref=${encodeURIComponent(sha)}`, undefined, false, externalSignal)
    const contents = contentsResult.data
    if (contents?.encoding !== 'base64' || typeof contents.content !== 'string') {
      throw new GithubUpdateError('GitHub package.json 响应格式无效', 'invalid_response')
    }
    let manifest
    try {
      manifest = JSON.parse(Buffer.from(contents.content, 'base64').toString('utf8'))
    } catch {
      throw new GithubUpdateError('GitHub package.json 不是合法 JSON', 'invalid_manifest')
    }
    if (typeof manifest !== 'object' || manifest === null) throw new GithubUpdateError('GitHub package.json 不是对象', 'invalid_manifest')
    if (manifest.name !== packageName) throw new GithubUpdateError(`GitHub 包名不匹配：${String(manifest.name)}`, 'invalid_manifest')
    const version = typeof manifest.version === 'string' && VERSION_RE.test(manifest.version) ? manifest.version : undefined
    if (version === undefined) throw new GithubUpdateError('GitHub package.json 版本无效', 'invalid_manifest')
    const commitUrl = typeof commit.html_url === 'string' ? commit.html_url : `https://github.com/${repository}/commit/${sha}`
    const publishedAt = typeof commit.commit?.committer?.date === 'string' ? commit.commit.committer.date : undefined
    const commitMessage = commitSummary(commit.commit?.message)
    if (commitResult.etag !== undefined) commitEtag = commitResult.etag
    return {
      repository,
      packageName,
      version,
      commit: sha,
      spec: `github:${repository}#${sha}`,
      commitUrl,
      ...(publishedAt === undefined ? {} : { publishedAt }),
      ...(commitMessage === undefined ? {} : { commitMessage }),
      checkedAt: new Date(now()).toISOString(),
    }
  }

  return {
    async check(request = {}) {
      if (request.force !== true && cached !== undefined && cacheTtlMs > 0 && now() - cachedAt < cacheTtlMs) return cached
      if (inflight !== undefined) return inflight
      inflight = (async () => {
        const info = await refresh(request.signal)
        cached = info
        cachedAt = now()
        return info
      })()
      try {
        return await inflight
      } finally {
        inflight = undefined
      }
    },
  }
}

function forceRequested(req) {
  if (typeof req?.url !== 'string') return false
  try {
    return new URL(req.url, 'http://localhost').searchParams.get('force') === '1'
  } catch {
    return false
  }
}

/** 只读的 GitHub 版本路由；返回最新版本、提交和当前安装版本。 */
export function registerGithubUpdateRoute(ctx, checker = createGithubUpdateChecker()) {
  const installed = installedVersion()
  const dispose = ctx.webServer.register({
    kind: 'exact',
    path: '/api/dsh-shell/github-update',
    handler: async (req, res) => {
      const head = req.method === 'HEAD'
      try {
        if (req.method !== 'GET' && !head) return sendJson(res, 405, { ok: false, error: 'method not allowed' })
        const connection = ctx.get('connection')
        const rejection = connection?.requestRejection?.(req)
        if (rejection !== undefined) return sendJson(res, rejection, { ok: false, error: rejection === 401 ? 'unauthorized' : 'forbidden' }, head)
        if (!isTrustedRequest(req)) return sendJson(res, 403, { ok: false, error: 'forbidden' }, head)
        const fiberSignal = ctx.fiber?.signal
        const info = await checker.check(fiberSignal === undefined
          ? { force: forceRequested(req) }
          : { force: forceRequested(req), signal: fiberSignal })
        return sendJson(res, 200, { ...info, installed }, head)
      } catch (error) {
        return sendJson(res, 502, { error: String(error?.message ?? error) }, head)
      }
    },
  })
  return () => {
    if (typeof dispose === 'function') dispose()
  }
}
