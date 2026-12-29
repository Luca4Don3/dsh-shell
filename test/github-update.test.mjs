import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  createGithubUpdateChecker, GithubUpdateError, installedVersion, registerGithubUpdateRoute,
} from '../github-update.mjs'

const SHA = 'a'.repeat(40)
const manifest = Buffer.from(JSON.stringify({ name: 'dsh-shell', version: '0.6.0' })).toString('base64')

function stubFetch(handlers, calls = []) {
  return async (url, init) => {
    calls.push({ url, init })
    for (const [match, answer] of handlers) if (String(url).includes(match)) return answer()
    throw new Error(`unexpected URL ${url}`)
  }
}

function response(body, status = 200) {
  return { ok: status >= 200 && status < 300, status, json: async () => body }
}

test('the checker reads the main commit and its package.json version', async () => {
  const calls = []
  const checker = createGithubUpdateChecker({
    fetch: stubFetch([
      ['/commits/main', () => response({
        sha: SHA,
        html_url: 'https://example/commit',
        commit: {
          message: 'feat(client): redesign update card\n\nmore body lines',
          committer: { date: '2026-12-22T00:00:00Z' },
        },
      })],
      ['/contents/package.json', () => response({ encoding: 'base64', content: manifest })],
    ], calls),
    now: () => 1_000_000,
  })
  const info = await checker.check()
  assert.equal(info.commit, SHA)
  assert.equal(info.spec, `github:Luca4Don3/dsh-shell#${SHA}`)
  assert.equal(info.version, '0.6.0')
  assert.equal(info.packageName, 'dsh-shell')
  assert.equal(info.commitUrl, 'https://example/commit')
  assert.equal(info.commitMessage, 'feat(client): redesign update card')
  assert.equal(info.checkedAt, '1970-01-01T00:16:40.000Z')
  assert.equal(calls.length, 2)
  assert.equal(calls[0].init.headers['user-agent'], 'dsh-shell-update-check')
})

test('the checker refuses another package name and a malformed version', async () => {
  for (const body of [{ name: 'other', version: '1.0.0' }, { name: 'dsh-shell', version: 'bad' }]) {
    const checker = createGithubUpdateChecker({
      fetch: stubFetch([
        ['/commits/main', () => response({ sha: SHA })],
        ['/contents/package.json', () => response({ encoding: 'base64', content: Buffer.from(JSON.stringify(body)).toString('base64') })],
      ]),
    })
    await assert.rejects(checker.check(), (error) => error instanceof GithubUpdateError
      && error.code === 'invalid_manifest')
  }
})

test('the checker reports GitHub failures as typed network errors', async () => {
  const checker = createGithubUpdateChecker({
    fetch: async () => response({}, 403),
  })
  await assert.rejects(checker.check(), (error) => error instanceof GithubUpdateError && error.code === 'rate_limited')
})

test('the checker caches for the TTL and force bypasses the cache', async () => {
  let commits = 0
  const fetchImpl = stubFetch([
    ['/commits/main', () => { commits += 1; return response({ sha: SHA }) }],
    ['/contents/package.json', () => response({ encoding: 'base64', content: manifest })],
  ])
  let now = 1
  const checker = createGithubUpdateChecker({ fetch: fetchImpl, now: () => now, cacheTtlMs: 60_000 })
  await checker.check()
  now += 1_000
  await checker.check()
  assert.equal(commits, 1)
  await checker.check({ force: true })
  assert.equal(commits, 2)
})

test('the installed version comes from the loaded manifest', () => {
  assert.match(installedVersion() ?? '', /^\d+\.\d+\.\d+/)
})

function stubResponse() {
  const answer = { statusCode: 200, headers: {}, body: '' }
  return { answer, res: {
    writeHead(status, headers) { answer.statusCode = status; answer.headers = headers },
    end(body) { answer.body = body },
  } }
}

test('the route answers with the latest version and the installed one', async () => {
  const registered = []
  const ctx = {
    webServer: { register(route) { registered.push(route); return () => {} } },
    get() { return undefined },
  }
  const checker = createGithubUpdateChecker({
    fetch: stubFetch([
      ['/commits/main', () => response({ sha: SHA })],
      ['/contents/package.json', () => response({ encoding: 'base64', content: manifest })],
    ]),
  })
  registerGithubUpdateRoute(ctx, checker)
  assert.equal(registered.length, 1)
  assert.equal(registered[0].path, '/api/dsh-shell/github-update')
  const { answer, res } = stubResponse()
  await registered[0].handler({ method: 'GET', headers: {} }, res)
  const body = JSON.parse(answer.body)
  assert.equal(answer.statusCode, 200)
  assert.equal(body.version, '0.6.0')
  assert.equal(body.installed, installedVersion())
  assert.equal(answer.headers['cache-control'], 'no-store')
})

test('the route rejects non-GET requests and reports a failed check', async () => {
  const registered = []
  const ctx = { webServer: { register(route) { registered.push(route); return () => {} } }, get() { return undefined } }
  registerGithubUpdateRoute(ctx, { check: async () => { throw new Error('down') } })
  const { answer, res } = stubResponse()
  await registered[0].handler({ method: 'POST', headers: {} }, res)
  assert.equal(answer.statusCode, 405)
  const failed = stubResponse()
  await registered[0].handler({ method: 'GET', headers: {} }, failed.res)
  assert.equal(failed.answer.statusCode, 502)
  assert.equal(JSON.parse(failed.answer.body).error, 'down')
})

test('the route forwards force=1 to bypass the cache', async () => {
  const registered = []
  const seen = []
  const ctx = { webServer: { register(route) { registered.push(route); return () => {} } }, get() { return undefined } }
  registerGithubUpdateRoute(ctx, {
    check: async (opts) => {
      seen.push(opts)
      return { repository: 'Luca4Don3/dsh-shell', packageName: 'dsh-shell', version: '0.6.13', commit: SHA, spec: `github:Luca4Don3/dsh-shell#${SHA}`, commitUrl: `https://github.com/Luca4Don3/dsh-shell/commit/${SHA}`, checkedAt: '2026-12-22T07:00:00Z' }
    },
  })
  await registered[0].handler({ method: 'GET', url: '/api/dsh-shell/github-update', headers: {} }, stubResponse().res)
  await registered[0].handler({ method: 'GET', url: '/api/dsh-shell/github-update?force=1', headers: {} }, stubResponse().res)
  assert.deepEqual(seen, [{ force: false }, { force: true }])
})

test('the checker deduplicates concurrent refreshes (single-flight)', async () => {
  let commits = 0
  let release
  const gate = new Promise((resolve) => { release = resolve })
  const checker = createGithubUpdateChecker({
    fetch: async (url) => {
      if (String(url).includes('/commits/main')) {
        commits += 1
        await gate
        return response({ sha: SHA })
      }
      if (String(url).includes('/contents/package.json')) return response({ encoding: 'base64', content: manifest })
      throw new Error(`unexpected URL ${url}`)
    },
  })
  const first = checker.check()
  const second = checker.check()
  release()
  const [a, b] = await Promise.all([first, second])
  assert.equal(commits, 1)
  assert.deepEqual(a, b)
})

test('the checker sends If-None-Match and reuses cached manifest on 304 Not Modified', async () => {
  const calls = []
  let now = 1_000_000
  let contentsCalls = 0
  const checker = createGithubUpdateChecker({
    fetch: async (url, init) => {
      calls.push({ url, init })
      if (String(url).includes('/commits/main')) {
        if (init.headers['if-none-match'] === 'W/"etag-1"') {
          return { ok: false, status: 304, headers: new Headers({ etag: 'W/"etag-1"' }), json: async () => { throw new Error('304 has no body') } }
        }
        return { ok: true, status: 200, headers: new Headers({ etag: 'W/"etag-1"' }), json: async () => ({ sha: SHA }) }
      }
      if (String(url).includes('/contents/package.json')) {
        contentsCalls += 1
        return response({ encoding: 'base64', content: manifest })
      }
      throw new Error(`unexpected URL ${url}`)
    },
    now: () => now,
    cacheTtlMs: 60_000,
  })
  const first = await checker.check()
  assert.equal(contentsCalls, 1)
  now += 120_000
  const second = await checker.check({ force: true })
  assert.equal(contentsCalls, 1, '304 Not Modified must skip fetching package.json')
  assert.equal(calls[2].init.headers['if-none-match'], 'W/"etag-1"')
  assert.equal(second.version, first.version)
  assert.equal(second.commit, first.commit)
  assert.notEqual(second.checkedAt, first.checkedAt)
})

test('HEAD /api/dsh-shell/github-update sends headers and content-length without a response body, and fiber.signal aborts in-flight checks', async () => {
  const registered = []
  const abortController = new AbortController()
  const ctx = {
    fiber: { signal: abortController.signal },
    webServer: { register(route) { registered.push(route); return () => {} } },
    get() { return undefined },
  }
  const checker = createGithubUpdateChecker({
    fetch: stubFetch([
      ['/commits/main', () => response({ sha: SHA })],
      ['/contents/package.json', () => response({ encoding: 'base64', content: manifest })],
    ]),
  })
  registerGithubUpdateRoute(ctx, checker)
  const head = stubResponse()
  head.answer.body = undefined
  await registered[0].handler({ method: 'HEAD', headers: {} }, head.res)
  assert.equal(head.answer.statusCode, 200)
  assert.ok(Number(head.answer.headers['content-length']) > 0)
  assert.equal(head.answer.body, undefined, 'HEAD response must not write body bytes')

  const slowChecker = createGithubUpdateChecker({
    fetch: (_url, init) => new Promise((_resolve, reject) => {
      init.signal.addEventListener('abort', () => reject(Object.assign(new Error('aborted'), { name: 'AbortError' })))
    }),
  })
  const pending = slowChecker.check({ signal: abortController.signal })
  abortController.abort()
  await assert.rejects(pending, (err) => err instanceof GithubUpdateError && err.code === 'aborted')
})
