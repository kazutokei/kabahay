import { createElement as h, type ReactElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, test } from 'vitest'
import { Building, CheckInArt, FloodPerson, Gauge, GAUGE, Scene, Thumb } from '@/components/art'
import type { SceneLook } from '@/lib/home'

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

test('drawings are hidden from screen readers, and two on one page do not mix up their colors', () => {
  const look = { sky: 'storm', night: false, windy: true, water: true } as const
  const all = draw(
    h('div', null, h(Scene, { look }), h(Scene, { look: { ...look, sky: 'clear' } }), h(Building, { kind: 'court', filled: 1 }), h(Thumb, { kind: 'hall' }),
      h(Gauge, { depth: 'knee' }), h(FloodPerson, { depth: 'knee' }), h(FloodPerson, { depth: 'waist' }),
      ...(['safe_home', 'evacuation_center', 'need_assistance'] as const).map((status) => h(CheckInArt, { key: status, status }))),
  )
  expect(all.split('<svg').length).toBe(all.split('aria-hidden="true"').length)
  const ids = [...all.matchAll(/ id="([^"]+)"/g)].map((m) => m[1])
  expect(new Set(ids).size).toBe(ids.length)
  for (const [, used] of all.matchAll(/url\(#([^)]+)\)/g)) expect(ids).toContain(used)
})
