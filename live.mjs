/**
 * Session-level live shell switching for the POSIX one-shot tool.
 *
 * The selected shell applies to subsequent commands; persistent terminals keep
 * the shell they were opened with. The route is mounted only when the plugin
 * row runs in live mode and the Web host exposes its webServer service.
 */
export const LIVE_SHELLS = new Set(['bash', 'zsh', 'sh', 'dash', 'ksh', 'mksh', 'ash'])

const API = '/api/dsh-shell/live'

function json(res, status, value) {
  const body = JSON.stringify(value)
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'content-length': Buffer.byteLength(body),
  })
  res.end(body)
}

function trusted(req) {
  const origin = req.headers.origin
  if (origin !== undefined) {
    try {
      if (new URL(origin).host !== req.headers.host) return false
    } catch {
      return false
    }
  }
  const site = req.headers['sec-fetch-site']
  if (site !== undefined && !['same-origin', 'none'].includes(site)) return false
  return true
}

async function readJson(req, limit = 16 * 1024) {
  const chunks = []
  let size = 0
  for await (const chunk of req) {
    size += chunk.length
    if (size > limit) throw new Error('request body too large')
    chunks.push(chunk)
  }
  if (size === 0) return {}
  return JSON.parse(Buffer.concat(chunks).toString('utf8'))
}

function publicSelection(selection) {
  if (selection === undefined || selection === null) return null
  return {
    id: selection.id,
    shell: selection.shell,
    label: selection.label ?? selection.path ?? selection.shell,
    path: selection.path,
  }
}

function state(service) {
  const choices = service.liveChoices()
  const current = service.current()
  const currentChoice = choices.find(item => item.id === current?.id)
    ?? choices.find(item => item.shell === current?.shell)
  return {
    ok: true,
    current: currentChoice === undefined
      ? publicSelection(current)
      : { ...publicSelection(current), id: currentChoice.id },
    startup: publicSelection(service.selected),
    override: service.liveSelection !== undefined,
    shells: choices,
  }
}

export function registerLiveRoutes(ctx, service) {
  const dispose = ctx.webServer.register({
    kind: 'prefix',
    path: API,
    handler: async (req, res) => {
      try {
        const connection = ctx.get('connection')
        const rejection = connection?.requestRejection?.(req)
        if (rejection !== undefined) {
          return json(res, rejection, { ok: false, error: rejection === 401 ? 'unauthorized' : 'forbidden' })
        }
        if (!trusted(req)) return json(res, 403, { ok: false, error: 'forbidden' })
        if (!service.live) return json(res, 409, { ok: false, error: 'live mode is not active' })
        const url = new URL(req.url ?? '/', 'http://localhost')
        const tail = url.pathname.slice(API.length) || '/'
        if (req.method === 'GET' && tail === '/state') return json(res, 200, state(service))
        if (req.method === 'POST' && tail === '/select') {
          if (!String(req.headers['content-type'] ?? '').toLowerCase().includes('application/json')) {
            return json(res, 415, { ok: false, error: 'content-type must be application/json' })
          }
          const body = await readJson(req)
          if (typeof body.shell !== 'string' || body.shell.length === 0) {
            return json(res, 400, { ok: false, error: 'shell is required' })
          }
          service.setLive(body.shell)
          return json(res, 200, state(service))
        }
        if (req.method === 'POST' && tail === '/reset') {
          service.clearLive()
          return json(res, 200, state(service))
        }
        return json(res, 404, { ok: false, error: 'not found' })
      } catch (error) {
        return json(res, 400, { ok: false, error: String(error?.message ?? error) })
      }
    },
  })
  return () => {
    if (typeof dispose === 'function') dispose()
  }
}
