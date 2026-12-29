/** Shared HTTP response and same-origin guard helpers for dsh-shell web routes. */

export function sendJson(res, status, value, headOnly = false) {
  const body = JSON.stringify(value)
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'content-length': Buffer.byteLength(body),
  })
  if (headOnly) res.end()
  else res.end(body)
}

export function isTrustedRequest(req) {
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
