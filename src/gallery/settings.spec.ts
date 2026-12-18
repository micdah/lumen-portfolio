import { describe, expect, it } from 'vitest'
import {
  type GalleryLimits,
  overrideFor,
  parseLimits,
  resolveLayout,
} from './settings.ts'

const limits: GalleryLimits = {
  columns: { default: 3, min: 1, max: 8 },
  gap: { default: 16, min: 0, max: 64 },
}

describe('parseLimits', () => {
  it('accepts the limits the server passes', () => {
    expect(parseLimits(limits)).toEqual(limits)
  })

  it('rejects missing or malformed limits', () => {
    expect(() => parseLimits(undefined)).toThrow()
    expect(() =>
      parseLimits({ columns: { default: 3, min: 1 }, gap: limits.gap }),
    ).toThrow()
  })
})

describe('resolveLayout', () => {
  it('uses the defaults when nothing is stored', () => {
    expect(resolveLayout({}, limits)).toEqual({ columns: 3, gap: 16 })
  })

  it('uses stored values, clamped to their range', () => {
    expect(resolveLayout({ columns: 5, gap: 0 }, limits)).toEqual({
      columns: 5,
      gap: 0,
    })
    expect(resolveLayout({ columns: 40, gap: -3 }, limits)).toEqual({
      columns: 8,
      gap: 0,
    })
  })

  it('ignores values that are not integers', () => {
    expect(resolveLayout({ columns: 2.5 }, limits).columns).toBe(3)
  })
})

describe('overrideFor', () => {
  it('stores a value that differs from the default', () => {
    expect(overrideFor(5, limits.columns)).toBe(5)
  })

  it('stores nothing for the default value', () => {
    expect(overrideFor(3, limits.columns)).toBeUndefined()
  })

  it('stores nothing for a cleared field', () => {
    expect(overrideFor(undefined, limits.gap)).toBeUndefined()
    expect(overrideFor(Number.NaN, limits.gap)).toBeUndefined()
  })

  it('clamps before comparing with the default', () => {
    expect(overrideFor(99, limits.columns)).toBe(8)
    expect(overrideFor(15.6, limits.gap)).toBeUndefined()
  })
})
