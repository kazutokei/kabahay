import { SAFETY_STATUSES } from '@/lib/checkin'
import { createElement as h, type ReactElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, test } from 'vitest'
import { Building, CheckInArt, FloodPerson, Gauge, GAUGE, Neighbor, ProblemArt, ProblemThumb, Scene, Street, STREET } from '@/components/art'
import type { SceneLook } from '@/lib/home'
import { CATEGORIES, DEPTHS, FLOOD } from '@/lib/reports'

const draw = (el: ReactElement) => renderToStaticMarkup(el)
const scene = (look: Partial<SceneLook>) => draw(h(Scene, { look: { sky: 'clear', night: false, windy: false, water: false, ...look } }))
const parts = (svg: string) => new Set([...svg.matchAll(/data-part="([\w-]+)"/g)].map((m) => m[1]))
const count = (svg: string, part: string) => svg.split(`data-part="${part}"`).length - 1

describe('the home scene', () => {
  test('a clear day has a sun and nothing alarming', () => {
    expect(parts(scene({}))).toEqual(new Set(['sun', 'cloud']))
  })
  test('a clear night has a moon and lit windows', () => {
    expect(parts(scene({ night: true }))).toEqual(new Set(['moon', 'lit']))
  })
  test('a storm has rain, water, clouds and lit windows, day or night', () => {
    for (const night of [true, false]) expect(parts(scene({ sky: 'storm', water: true, night }))).toEqual(new Set(['rain', 'water', 'cloud', 'lit']))
  })
  test('a cloudy sky never shows sun, moon or rain', () => {
    expect(parts(scene({ sky: 'cloudy' }))).toEqual(new Set(['cloud']))
    expect(parts(scene({ sky: 'cloudy', night: true }))).toEqual(new Set(['cloud', 'lit']))
  })
  test('the palm bends in strong wind under any sky', () => {
    for (const sky of ['clear', 'cloudy', 'rain', 'storm'] as const) {
      expect(parts(scene({ sky, windy: true })).has('palm-bent')).toBe(true)
      expect(parts(scene({ sky })).has('palm-bent')).toBe(false)
    }
  })
})

test('people inside a center show how full it is, and it never looks full while there is space', () => {
  for (const kind of ['court', 'school', 'hall'] as const) {
    const people = [0, 0.02, 0.58, 0.96, 1].map((filled) => count(draw(h(Building, { kind, filled })), 'person'))
    expect(people).toEqual([0, 1, 6, 9, 10])
  }
})

test('the flood is drawn to scale beside an average adult', () => {
  const water = (svg: string) => Number(/data-part="water"[^>]* y="([\d.]+)"/.exec(svg)![1])
  const share = (GAUGE.floor - water(draw(h(Gauge, { depth: 'waist' })))) / GAUGE.person
  expect(share).toBeCloseTo(37 / 64, 2)
  expect(count(draw(h(Gauge, {})), 'water')).toBe(0)
  expect(water(draw(h(FloodPerson, { depth: 'chest' })))).toBeLessThan(water(draw(h(FloodPerson, { depth: 'knee' }))))
})

test('the street is flooded to the reported depth, and dry when nothing is reported', () => {
  const top = (svg: string) => Number(/data-part="water"[^>]* y="([\d.]+)"/.exec(svg)![1])
  for (const depth of DEPTHS) expect((STREET.ground - top(draw(h(Street, { depth })))) / STREET.inch).toBeCloseTo(FLOOD[depth].inches, 1)
  expect(parts(draw(h(Street, {}))).has('water')).toBe(false)
})

test('a house in the circle is lit only when there is recent news', () => {
  expect(parts(draw(h(Neighbor, { status: 'safe_home', lit: true })))).toEqual(new Set(['glow', 'lit']))
  expect(parts(draw(h(Neighbor, { status: 'safe_home', lit: false })))).toEqual(new Set())
})

test('drawings are hidden from screen readers, and two on one page do not mix up their colors', () => {
  const look = { sky: 'storm', night: false, windy: true, water: true } as const
  const all = draw(
    h('div', null, h(Scene, { look }), h(Scene, { look: { ...look, sky: 'clear' } }), h(Building, { kind: 'court', filled: 1 }), h(Street, { depth: 'knee' }), h(Street, {}),
      h(Neighbor, { status: 'need_assistance', lit: true }), h(Neighbor, { lit: false }), ...CATEGORIES.flatMap((kind) => [h(ProblemArt, { key: kind, kind }), h(ProblemThumb, { key: `${kind}-thumb`, kind })]),
      h(Gauge, { depth: 'knee' }), h(FloodPerson, { depth: 'knee' }), h(FloodPerson, { depth: 'waist' }),
      ...SAFETY_STATUSES.map((status) => h(CheckInArt, { key: status, status }))),
  )
  expect(all.split('<svg').length).toBe(all.split('aria-hidden="true"').length)
  const ids = [...all.matchAll(/ id="([^"]+)"/g)].map((m) => m[1])
  expect(new Set(ids).size).toBe(ids.length)
  for (const [, used] of all.matchAll(/url\(#([^)]+)\)/g)) expect(ids).toContain(used)
})
