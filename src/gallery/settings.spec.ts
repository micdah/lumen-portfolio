import { describe, expect, it } from 'vitest'
import {
  type GalleryLimits,
  inherited,
  isTemplateKey,
  overriddenKeys,
  overrideFor,
  overridesAfterSwitch,
  parseLimits,
  resolveLayout,
  settingsForNewTemplate,
  templateSettings,
  unlinkedOverrides,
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

describe('isTemplateKey', () => {
  it('accepts lower-case UUIDs only', () => {
    expect(isTemplateKey('0f8fad5b-d9cb-469f-a165-70867728950e')).toBe(true)
    expect(isTemplateKey('0F8FAD5B-D9CB-469F-A165-70867728950E')).toBe(false)
    expect(isTemplateKey('')).toBe(false)
    expect(isTemplateKey(undefined)).toBe(false)
  })
})

describe('templateSettings', () => {
  it('keeps valid known settings, clamped', () => {
    expect(
      templateSettings({ columns: 0, gap: 90, media: [1], other: 2 }, limits),
    ).toEqual({ columns: 1, gap: 64 })
  })

  it('drops invalid values and anything that is not an object', () => {
    expect(templateSettings({ columns: '4', gap: 2.5 }, limits)).toEqual({})
    expect(templateSettings(null, limits)).toEqual({})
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

  it('resolves the override, then the template, then the plugin default', () => {
    expect(resolveLayout({ gap: 4 }, limits, { columns: 5, gap: 24 })).toEqual({
      columns: 5,
      gap: 4,
    })
    expect(resolveLayout({}, limits, { columns: 2 })).toEqual({
      columns: 2,
      gap: 16,
    })
  })
})

describe('inherited', () => {
  it('is the template value, or the plugin default it leaves unset', () => {
    expect(inherited('gap', { gap: 8 }, limits)).toBe(8)
    expect(inherited('gap', { columns: 2 }, limits)).toBe(16)
    expect(inherited('columns', null, limits)).toBe(3)
  })
})

describe('overrideFor', () => {
  it('stores a value that differs from what the setting inherits', () => {
    expect(overrideFor(5, 3, limits.columns)).toBe(5)
    expect(overrideFor(3, 4, limits.columns)).toBe(3)
  })

  it('stores nothing for the inherited value', () => {
    expect(overrideFor(3, 3, limits.columns)).toBeUndefined()
    expect(overrideFor(8, 8, limits.gap)).toBeUndefined()
  })

  it('stores nothing for a cleared field', () => {
    expect(overrideFor(undefined, 16, limits.gap)).toBeUndefined()
    expect(overrideFor(Number.NaN, 16, limits.gap)).toBeUndefined()
  })

  it('clamps before comparing with the inherited value', () => {
    expect(overrideFor(99, 3, limits.columns)).toBe(8)
    expect(overrideFor(15.6, 16, limits.gap)).toBeUndefined()
  })
})

describe('overriddenKeys', () => {
  it('lists the settings the block stores', () => {
    expect(overriddenKeys({ gap: 4, media: [1] })).toEqual(['gap'])
    expect(overriddenKeys({})).toEqual([])
  })
})

describe('overridesAfterSwitch', () => {
  it('keeps overrides that still differ and drops those the new template gives', () => {
    expect(
      overridesAfterSwitch({ columns: 4, gap: 24 }, { gap: 24 }, limits),
    ).toEqual({ columns: 4, gap: undefined })
  })

  it('compares with the plugin default for no template', () => {
    expect(overridesAfterSwitch({ gap: 16 }, null, limits)).toEqual({
      gap: undefined,
    })
  })
})

describe('unlinkedOverrides', () => {
  it('copies the resolved values that differ from the plugin defaults', () => {
    expect(
      unlinkedOverrides({ gap: 12 }, { columns: 4, gap: 8 }, limits),
    ).toEqual({ columns: 4, gap: 12 })
    expect(unlinkedOverrides({}, { columns: 3, gap: 16 }, limits)).toEqual({
      columns: undefined,
      gap: undefined,
    })
  })
})

describe('settingsForNewTemplate', () => {
  it('sets the values that give the current look, leaving defaults unset', () => {
    expect(
      settingsForNewTemplate({ columns: 4 }, { columns: 2, gap: 16 }, limits),
    ).toEqual({ columns: 4 })
  })
})
