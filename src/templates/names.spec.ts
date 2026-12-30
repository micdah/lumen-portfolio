import { describe, expect, it } from 'vitest'
import { freeName } from './names.ts'

describe('freeName', () => {
  it('keeps a name no template has', () => {
    expect(freeName('Copy of Portfolio', ['Portfolio'])).toBe(
      'Copy of Portfolio',
    )
  })

  it('adds the first free number, whatever the case', () => {
    expect(
      freeName('New template', ['new template', 'New template 2', 'Other']),
    ).toBe('New template 3')
  })
})
