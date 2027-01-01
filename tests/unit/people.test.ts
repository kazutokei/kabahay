import { expect, test } from 'vitest'
import { addPeople, cleanPhone, parsePeople, PEOPLE_MAX, showPhone, smsLink } from '@/lib/people'

test('Philippine mobile numbers, however they are typed', () => {
  for (const typed of ['09171234567', '0917 123 4567', '0917-123-4567', '9171234567', '639171234567', '+63 917 123 4567', '+63 (0)917 123 4567', '0063 917 123 4567'])
    expect(cleanPhone(typed), typed).toBe('+639171234567')
  expect(showPhone('+639171234567')).toBe('0917 123 4567')
})

test('family abroad can be texted, landlines and mistakes cannot', () => {
  expect(cleanPhone('+971 50 123 4567')).toBe('+971501234567')
  for (const typed of ['', 'abc', '911', '0917 123 456', '0917 123 45678', '(02) 8123 4567', '+63 2 8123 4567', '501234567']) expect(cleanPhone(typed), typed).toBeNull()
})

test('the link keeps every character of the message', () => {
  const message = 'Si Peña & kids: 50% batt? #1 + ok https://a.b/?x=1&y=2'
  const link = smsLink('+639171234567', message)
  expect(link.startsWith('sms:+639171234567?&body=')).toBe(true)
  expect(new URLSearchParams(link.split('?&')[1].replaceAll('+', '%2B')).get('body')).toBe(message)
  expect(link.split('body=')[1]).not.toMatch(/[&#+ ?]/)
})

test('the same number is kept once, and the list has a limit', () => {
  const ana = { name: 'Ana', phone: '0917 123 4567' }
  expect(addPeople([], [ana, { name: 'Ana 2', phone: '+639171234567' }, { name: 'Landline', phone: '8123 4567' }])).toEqual({
    people: [{ name: 'Ana', phone: '+639171234567' }], skipped: 1, full: false,
  })
  const many = Array.from({ length: PEOPLE_MAX + 2 }, (_, i) => ({ name: `P${i}`, phone: `09${String(i).padStart(9, '0')}` }))
  const result = addPeople([], many)
  expect(result.people).toHaveLength(PEOPLE_MAX)
  expect(result.full).toBe(true)
  expect(addPeople([], [{ name: ' ', phone: '09171234567' }]).people[0].name).toBe('0917 123 4567')
})

test('damaged saved lists do not break the app', () => {
  for (const raw of [null, '', '{', '{}', 'null', '[null, 3, {"name":"x"}]']) expect(parsePeople(raw)).toEqual([])
  expect(parsePeople('[{"name":"Ana","phone":"+639171234567"}]')).toEqual([{ name: 'Ana', phone: '+639171234567' }])
})
