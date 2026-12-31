import { openDb } from './db'

/** Removes everything Silong saved about this person. The app's own files stay, so it still opens offline. */
export async function eraseMyData() {
  const db = await openDb()
  const tx = db.transaction(['forecasts', 'reports', 'votes', 'server'], 'readwrite')
  await Promise.all([...tx.objectStoreNames].map((name) => tx.objectStore(name).clear()))
  await tx.done
  for (const key of Object.keys(localStorage)) if (key.startsWith('silong.')) localStorage.removeItem(key)
}
