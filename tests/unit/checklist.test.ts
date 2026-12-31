import { expect, test } from 'vitest'
import { BAG, parseChecklist } from '@/lib/checklist'

test('twelve items; damaged or unknown saved ticks are ignored', () => {
  expect(BAG).toHaveLength(12)
  expect(parseChecklist('["whistle","gold","water"]')).toEqual(['water', 'whistle'])
  expect(parseChecklist('{oops')).toEqual([])
  expect(parseChecklist('null')).toEqual([])
})
