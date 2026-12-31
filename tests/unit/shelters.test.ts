import { describe, expect, test } from 'vitest'
import { getTown } from '@/lib/places'
import { CHECKED, FAR_KM, findShelters, NEAR_KM, SHELTERS } from '@/lib/shelters'

describe('the list of real centers', () => {
  test('covers the country, with nothing made up or broken', () => {
    expect(SHELTERS.length).toBeGreaterThan(400)
    expect(CHECKED).toBeGreaterThan(Date.UTC(2026, 0, 1))
    expect(new Set(SHELTERS.map((s) => s.id)).size).toBe(SHELTERS.length)
    for (const s of SHELTERS) {
      expect(s.name.trim(), s.id).not.toBe('')
      expect(s.name, s.id).not.toMatch(/sample/i)
      expect(s.lat > 4 && s.lat < 22 && s.lng > 114 && s.lng < 128, s.name).toBe(true)
    }
  })
  test('leaves out guesses, pick-up points and shelters that must stay private', () => {
    for (const s of SHELTERS) expect(s.name).not.toMatch(/possible|pick.?up|crisis|rehabilitation/i)
  })
  test('claims nothing the app cannot know: no space, no crowd, no features', () => {
    expect(Object.keys(SHELTERS[0]).sort()).toEqual(['address', 'id', 'kind', 'lat', 'lng', 'name'])
  })
  test('each is drawn as the kind of building it is', () => {
    const kind = (name: string) => SHELTERS.find((s) => s.name === name)?.kind
    expect(kind('Malanday National High School')).toBe('school')
    expect(kind('Filipinas Gym')).toBe('court')
    expect(kind('Bagong Silangan Evacuation Center')).toBe('hall')
  })
})

describe('finding centers', () => {
  test('nearest first, split by how far a family can reach', () => {
    const { near, farther } = findShelters({ lat: 14.6979, lng: 121.1104 }) // Bagong Silangan, Quezon City
    expect(near[0].name).toBe('Bagong Silangan Evacuation Center')
    expect(near.every((s) => s.km <= NEAR_KM)).toBe(true)
    expect(farther.every((s) => s.km > NEAR_KM && s.km <= FAR_KM)).toBe(true)
    const all = [...near, ...farther].map((s) => s.km)
    expect(all).toEqual([...all].sort((a, b) => a - b))
  })
  test('a center far away is never offered as near', () => {
    const { near, farther } = findShelters(getTown('lahug'))
    expect(near).toEqual([])
    expect(farther.map((s) => s.name)).toEqual(['Cordova Evacuation Center'])
  })
  test('nowhere near anything, both lists are empty', () => {
    expect(findShelters({ lat: 11, lng: 119 })).toEqual({ near: [], farther: [] })
  })
})
