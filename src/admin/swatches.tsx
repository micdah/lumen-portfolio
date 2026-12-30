import type { ReactElement } from 'react'

const COLOURS = [
  '#e9a283',
  '#6d7f9e',
  '#5e7f73',
  '#7a5d86',
  '#9fb0b8',
  '#d4573f',
  '#3fbf8f',
  '#c98f6b',
  '#bcd3e0',
  '#55703a',
]

/** The colour that stands in for the photo at a position in a grid. */
export function swatch(index: number): string | undefined {
  return COLOURS[index % COLOURS.length]
}

/** The gallery's grid with coloured tiles, for when there are no photos. */
export function SwatchGrid({ count }: { count: number }): ReactElement {
  return (
    <ul className="wp-block-lumen-portfolio-gallery__grid" aria-hidden="true">
      {Array.from({ length: count }, (_, index) => (
        <li
          key={index}
          className="wp-block-lumen-portfolio-gallery__item"
          style={{ background: swatch(index) }}
        />
      ))}
    </ul>
  )
}
