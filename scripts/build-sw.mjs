// Runs after `next build`: lists the finished site and writes out/sw.js.
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, renameSync, rmdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'

const OUT = 'out'
const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? ''
const listFiles = () =>
  readdirSync(OUT, { recursive: true, withFileTypes: true })
    .filter((f) => f.isFile())
    .map((f) => join(f.parentPath, f.name).slice(OUT.length).replaceAll('\\', '/'))
    .sort()

// On Windows, Next writes __next.safe/__PAGE__.txt but the browser asks for __next.safe.__PAGE__.txt.
for (const path of listFiles()) {
  const fixed = path.replace(/(\/__next\.[^/]+)\/(__PAGE__\.txt)$/, '$1.$2')
  if (fixed === path) continue
  renameSync(join(OUT, path), join(OUT, fixed))
  rmdirSync(dirname(join(OUT, path)))
}
const files = listFiles()

// Next.js adds the base path to its own files, but not to font addresses written in our CSS.
if (BASE) {
  for (const path of files.filter((f) => f.endsWith('.css'))) {
    const css = readFileSync(join(OUT, path), 'utf8')
    writeFileSync(join(OUT, path), css.replace(/url\((['"]?)\/fonts\//g, `url($1${BASE}/fonts/`))
  }
}

// Leaflet is found by its CSS class name, because chunk names change on every build.
const isMapCode = (path) => /\.(js|css)$/.test(path) && readFileSync(join(OUT, path), 'utf8').includes('leaflet-container')
const skip = (path) => /\.map$|^\/(ping\.txt|sw\.js|fonts\/.*\.txt|404|_not-found)/.test(path) || isMapCode(path)

const hash = createHash('sha256')
const list = files.filter((path) => !skip(path))
for (const path of list) hash.update(path).update(readFileSync(join(OUT, path)))
hash.update(readFileSync('scripts/sw-template.js'))

// Pages are cached under the address people visit: /safe/ rather than /safe/index.html
const urls = list.map((path) => BASE + path.replace(/index\.html$/, ''))
const sw = readFileSync('scripts/sw-template.js', 'utf8')
  .replace('__VERSION__', hash.digest('hex').slice(0, 12))
  .replace('__BASE__', BASE)
  .replace('__FILES__', () => JSON.stringify(urls))
writeFileSync(join(OUT, 'sw.js'), sw)
console.log(`Service worker: ${urls.length} files available offline`)
