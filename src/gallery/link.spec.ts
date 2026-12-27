import { describe, expect, it } from 'vitest'
import type { TemplateRecord } from '../templates/api.ts'
import { templateLink } from './link.ts'

const key = '0f8fad5b-d9cb-469f-a165-70867728950e'
const template: TemplateRecord = {
  key,
  block: 'gallery',
  name: 'Portfolio',
  description: '',
  settings: {},
  isDefault: false,
}

describe('templateLink', () => {
  it('links to the template with the key', () => {
    expect(templateLink(key, [template], false)).toEqual({
      kind: 'linked',
      template,
    })
  })

  it('has no template without a valid key, whatever has loaded', () => {
    for (const none of [undefined, '', 'portfolio']) {
      expect(templateLink(none, null, true)).toEqual({ kind: 'none' })
    }
  })

  it('calls a template missing only once the templates have loaded', () => {
    expect(templateLink(key, null, false)).toEqual({ kind: 'loading', key })
    expect(templateLink(key, null, true)).toEqual({ kind: 'failed', key })
    expect(templateLink(key, [], false)).toEqual({ kind: 'missing', key })
  })
})
