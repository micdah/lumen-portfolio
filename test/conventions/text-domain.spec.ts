import { describe, expect, it } from 'vitest'
import { textDomain } from './text-domain.ts'

const lines = (source: string, path = 'src/block/edit.tsx') =>
  textDomain.check(path, source).map((violation) => violation.line)

describe('text-domain', () => {
  it('accepts every translation function with the plugin domain', () => {
    const source = `
      __('Gallery', 'lumen-portfolio')
      _x('Grid', 'layout', 'lumen-portfolio')
      _n('%d image', '%d images', count, 'lumen-portfolio')
      _nx('%d image', '%d images', count, 'tile', 'lumen-portfolio')
      wp.i18n.__(\`Gallery\`, \`lumen-portfolio\`)
    `
    expect(lines(source)).toEqual([])
  })

  it('reports a missing domain', () => {
    expect(lines("__('Gallery')")).toEqual([1])
  })

  it('reports a wrong domain', () => {
    expect(lines("_x('Grid', 'layout', 'default')")).toEqual([1])
  })

  it('reports a domain that is not a literal', () => {
    const source = `
      const d = 'lumen-portfolio'
      __('Gallery', d)
    `
    expect(lines(source)).toEqual([3])
  })

  it('reports a domain in the wrong position', () => {
    expect(lines("_n('%d image', '%d images', 'lumen-portfolio')")).toEqual([1])
  })

  it('checks calls inside JSX', () => {
    const source = "const label = () => <p>{__('Gallery')}</p>"
    expect(lines(source)).toEqual([1])
  })

  it('ignores other functions such as sprintf', () => {
    expect(lines("sprintf(__('%d images', 'lumen-portfolio'), 3)")).toEqual([])
  })

  it('reports unparsable files', () => {
    expect(lines('__(')).toEqual([1])
  })

  it('applies to scripts only', () => {
    expect(textDomain.appliesTo('src/view.ts')).toBe(true)
    expect(textDomain.appliesTo('includes/Plugin.php')).toBe(false)
  })
})
