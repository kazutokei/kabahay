import { openDb } from './db'

/** The relay could not be reached, so the person's last shared location is still there. */
export class StillShared extends Error {}

/** Removes everything KaBahay saved about this person, including what Family Circle shared, unless `phoneOnly`. The app's own files stay, so it still opens offline. */
export async function eraseMyData(phoneOnly = false) {
  // Loaded only for people who have a circle.
  if (!phoneOnly && localStorage.getItem('silong.circle.v1')) {
    const { deleteMemberPing, getCircle, patchCircle } = await import('./circle')
    const circle = getCircle()
    if (circle?.visibleUntil && circle.visibleUntil > Date.now()) {
      patchCircle(circle.circleId, { sharing: false, shareUntil: null })
      if (!(await deleteMemberPing(circle))) throw new StillShared()
    }
  }
  const db = await openDb()
  const tx = db.transaction(['forecasts', 'reports', 'votes', 'server'], 'readwrite')
  await Promise.all([...tx.objectStoreNames].map((name) => tx.objectStore(name).clear()))
  await tx.done
  for (const key of Object.keys(localStorage)) if (key.startsWith('silong.')) localStorage.removeItem(key)
}
