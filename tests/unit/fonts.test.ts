import { statSync } from 'node:fs'
import { expect, test } from 'vitest'

// Slow connections pay for every kilobyte on the first visit.
test.each([['archivo-700.woff2', 16], ['atkinson-next.woff2', 36]])('%s is stored in the app and stays small', (file, limitKb) => {
  expect(statSync(`public/fonts/${file}`).size).toBeLessThan(limitKb * 1024)
})
