import { expect, test } from 'vitest'
import { addReport, listReports } from '@/lib/reports'

// No IndexedDB in this file: like a browser that blocks storage.
test('never claims a report was saved when storage is blocked', async () => {
  await expect(
    addReport({ barangayId: 'lahug', category: 'power', location: 'Gorordo Ave', summary: 'No power' }, 1),
  ).rejects.toThrow()
  await expect(listReports('live', 1)).rejects.toThrow()
})
