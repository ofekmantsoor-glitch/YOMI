// yomi backend. For now: health checks, so the frontend and Railway can see the service and its database are up.
// Clinical data never passes through here: the browser reads and writes through the Neon Data API, under RLS.
// Server-only work (e.g. adding a therapist account) belongs here later.
import { createServer } from 'node:http'
import { neon } from '@neondatabase/serverless'

const port = Number(process.env.PORT ?? 3001)
const sql = process.env.DATABASE_URL ? neon(process.env.DATABASE_URL) : null
const environment = process.env.RAILWAY_ENVIRONMENT_NAME ?? 'local'
const allowedOrigin = process.env.FRONTEND_ORIGIN ?? '*'

function send(res, status, body) {
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'access-control-allow-origin': allowedOrigin,
    'cache-control': 'no-store',
  })
  res.end(JSON.stringify(body))
}

const server = createServer(async (req, res) => {
  const path = new URL(req.url ?? '/', 'http://x').pathname
  if (req.method !== 'GET') return send(res, 405, { error: 'method_not_allowed' })
  if (path === '/' || path === '/health') return send(res, 200, { status: 'ok', service: 'backend', environment })
  if (path === '/health/db') {
    if (!sql) return send(res, 503, { status: 'error', db: 'not_configured' })
    try {
      const [row] = await sql`select count(*)::int as tables from information_schema.tables where table_schema = 'public'`
      return send(res, 200, { status: 'ok', db: 'connected', public_tables: row.tables })
    } catch {
      return send(res, 503, { status: 'error', db: 'unreachable' }) // no details: they could include connection info
    }
  }
  send(res, 404, { error: 'not_found' })
})

server.listen(port, '0.0.0.0', () => console.log(`backend listening on ${port} (${environment})`))
