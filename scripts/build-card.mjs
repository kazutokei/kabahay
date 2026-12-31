// Bundles src/card/main.ts and inlines it into public/card.html (< 20 KB standalone page).
import { build } from 'esbuild'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'

const result = await build({
  entryPoints: ['src/card/main.ts'],
  bundle: true,
  minify: true,
  format: 'iife',
  target: 'es2020',
  write: false,
})

const js = result.outputFiles[0].text.replace(/<\/script/gi, '<\\/script')
const template = readFileSync('src/card/template.html', 'utf8')
const html = template.replace('/*__SCRIPT__*/', () => js)
mkdirSync('public', { recursive: true })
writeFileSync('public/card.html', html)

const bytes = Buffer.byteLength(html, 'utf8')
console.log(`Status card: ${bytes} bytes (${(bytes / 1024).toFixed(1)} KB)`)
if (bytes >= 20_480) {
  throw new Error(`Status card exceeds 20 KB limit: ${bytes} bytes`)
}
