import next from 'eslint-config-next/core-web-vitals'
import ts from 'eslint-config-next/typescript'

const config = [
  ...next,
  ...ts,
  { ignores: ['node_modules/**', '.next/**', 'out/**', 'src-tauri/**', 'public/**', 'next-env.d.ts', '.superpowers/**', 'test-results/**', 'playwright-report/**', 'scripts/sw-template.js'] },
]
export default config
