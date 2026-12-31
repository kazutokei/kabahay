// Serves the finished site from out/ for tests and local previews: npm start
import { createReadStream, existsSync, statSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname, join, normalize, sep } from 'node:path'
import { createGzip } from 'node:zlib'

const ROOT = normalize('out')
const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? ''
const PORT = Number(process.env.PORT ?? 4173)
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8', '.json': 'application/json', '.webmanifest': 'application/manifest+json',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2',
}

createServer((req, res) => {
  let file
  try {
    const path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname)
    file = path.startsWith(`${BASE}/`) ? join(ROOT, normalize(path.slice(BASE.length))) : join(ROOT, 'missing')
  } catch {
    return res.writeHead(400).end()
  }
  if (file !== ROOT && !file.startsWith(ROOT + sep)) return res.writeHead(403).end()
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html')
  const found = existsSync(file)
  if (!found) file = join(ROOT, '404.html')
  const type = TYPES[extname(file)] ?? 'application/octet-stream'
  const zip = /text|json|svg/.test(type) && /gzip/.test(req.headers['accept-encoding'] ?? '')
  res.writeHead(found ? 200 : 404, {
    'content-type': type,
    'cache-control': 'no-cache',
    ...(zip && { 'content-encoding': 'gzip' }),
  })
  const body = createReadStream(file).on('error', () => res.destroy())
  if (zip) body.pipe(createGzip()).pipe(res)
  else body.pipe(res)
}).listen(PORT, () => console.log(`KaBahay is at http://localhost:${PORT}${BASE}/`))
