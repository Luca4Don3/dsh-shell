import assert from 'node:assert/strict'
import { Readable } from 'node:stream'
import { test } from 'node:test'
import { registerLiveRoutes } from '../live.mjs'

function makeService() {
  const bash = { id: 'posix-bash:x', shell: 'bash', label: 'bash · /bin/bash', path: '/bin/bash' }
  const zsh = { id: 'posix-zsh:y', shell: 'zsh', label: 'zsh · /opt/zsh', path: '/opt/zsh' }
  let liveSelection
  return {
    selected: bash,
    live: true,
    get liveSelection() { return liveSelection },
    current() { return liveSelection ?? bash },
    liveChoices() { return [bash, zsh] },
    setLive(id) {
      assert.equal(id, zsh.id)
      liveSelection = zsh
    },
    clearLive() { liveSelection = undefined },
  }
}

function makeContext() {
  let handler
  const ctx = {
    get: () => undefined,
    webServer: {
      register(options) {
        assert.equal(options.kind, 'prefix')
        assert.equal(options.path, '/api/dsh-shell/live')
        handler = options.handler
        return () => {}
      },
    },
  }
  return { ctx, handler: () => handler }
}

function request(method, tail, body, headers = {}) {
  const source = body === undefined ? Readable.from([]) : Readable.from([Buffer.from(JSON.stringify(body))])
  const req = Object.assign(source, {
    method,
    url: 'http://localhost/api/dsh-shell/live' + tail,
    headers: { host: 'localhost', origin: 'http://localhost', 'sec-fetch-site': 'same-origin', ...headers },
  })
  const res = {
    status: 0,
    headers: undefined,
    body: '',
    writeHead(status, headers) { this.status = status; this.headers = headers },
    end(body) { this.body = body },
  }
  return { req, res }
}

test('live routes report and change the current shell', async () => {
  const service = makeService()
  const { ctx, handler } = makeContext()
  registerLiveRoutes(ctx, service)

  const state = request('GET', '/state')
  await handler()(state.req, state.res)
  assert.equal(state.res.status, 200)
  const stateBody = JSON.parse(state.res.body)
  assert.equal(stateBody.current.shell, 'bash')
  assert.equal(stateBody.shells.length, 2)

  const select = request('POST', '/select', { shell: 'posix-zsh:y' }, { 'content-type': 'application/json' })
  await handler()(select.req, select.res)
  assert.equal(select.res.status, 200)
  assert.equal(JSON.parse(select.res.body).current.shell, 'zsh')
  assert.equal(service.current().shell, 'zsh')

  const reset = request('POST', '/reset', undefined, { 'content-type': 'application/json' })
  await handler()(reset.req, reset.res)
  assert.equal(reset.res.status, 200)
  assert.equal(JSON.parse(reset.res.body).current.shell, 'bash')
})

test('live routes reject cross-origin mutations and missing JSON', async () => {
  const service = makeService()
  const { ctx, handler } = makeContext()
  registerLiveRoutes(ctx, service)

  const cross = request('POST', '/select', { shell: 'posix-zsh:y' }, {
    'content-type': 'application/json',
    origin: 'https://evil.example',
  })
  await handler()(cross.req, cross.res)
  assert.equal(cross.res.status, 403)
  assert.equal(service.current().shell, 'bash')

  const missingType = request('POST', '/select', { shell: 'posix-zsh:y' })
  await handler()(missingType.req, missingType.res)
  assert.equal(missingType.res.status, 415)
  assert.equal(service.current().shell, 'bash')
})
