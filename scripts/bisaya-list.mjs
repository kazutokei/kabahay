// Writes docs/bisaya-review.md, the plain list a fluent speaker checks. Run: npm run bisaya
import { build } from 'esbuild'
import { writeFileSync } from 'node:fs'

const { outputFiles } = await build({
  stdin: {
    contents: `export { en } from './src/lib/i18n/en'; export { taglish } from './src/lib/i18n/taglish'; export { bisaya } from './src/lib/i18n/bisaya'`,
    resolveDir: process.cwd(),
  },
  bundle: true, write: false, format: 'esm',
})
const { en, taglish, bisaya } = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].text).toString('base64')}`)

const NAMES = {
  app: 'General', nav: 'Tabs', conn: 'Connection', demo: 'Demo', settings: 'Settings', place: 'Barangay', offer: 'Bisaya offer',
  wind: 'Wind', rain: 'Rain', wx: 'Forecast', bag: 'Go-bag', hot: 'Emergency numbers', shelter: 'Shelters', amenity: 'Shelter features',
  filter: 'Filters', report: 'Reports', depth: 'Flood depth', access: 'Can vehicles pass?', error: 'Mistakes in forms',
  safe: "I'm Safe", msg: 'Text messages', setup: 'First launch', legal: 'Policies', tour: 'Guide', card: 'Status card', call: 'Calling', age: 'Time',
}
const cell = (s) => s.replaceAll('|', '\\|')
const groups = new Map()
for (const key of Object.keys(en)) {
  const group = key.split('.')[0]
  groups.set(group, [...(groups.get(group) ?? []), key])
}
const total = Object.keys(en).length
const waiting = Object.values(bisaya).filter((line) => !line.reviewed).length
let n = 0
let md = `# Bisaya review

${total - waiting} of ${total} lines approved, ${waiting} waiting. Lines that are waiting show in English in the app.

Reply with the number of any line to change and the better wording. Words in {braces} are filled in by the app and must stay.
`
for (const [group, keys] of groups) {
  md += `\n## ${NAMES[group] ?? group}\n\n| # | English | Taglish | Bisaya | Approved |\n|---|---|---|---|---|\n`
  for (const key of keys) md += `| ${++n} | ${cell(en[key])} | ${cell(taglish[key])} | ${cell(bisaya[key].text)} | ${bisaya[key].reviewed ? 'yes' : ''} |\n`
}
writeFileSync('docs/bisaya-review.md', md)
console.log(`${total} lines, ${waiting} waiting for review`)
