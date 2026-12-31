import type { NextConfig } from 'next'

const config: NextConfig = {
  output: 'export',
  // GitHub Pages serves the site under /kabahay. Everywhere else it sits at the root.
  basePath: process.env.NEXT_PUBLIC_BASE_PATH || undefined,
  trailingSlash: true,
  images: { unoptimized: true },
}
export default config
