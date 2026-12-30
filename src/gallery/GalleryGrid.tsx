import type { CSSProperties, ReactElement } from 'react'
import { type MediaRecord, previewUrl } from './media.ts'
import type { ResolvedLayout } from './settings.ts'

/** The wrapper's custom properties, as Renderer.php sets them. */
export function layoutStyle(layout: ResolvedLayout): CSSProperties {
  return {
    '--lumen-portfolio-columns': layout.columns,
    '--lumen-portfolio-gap': `${layout.gap}px`,
  } as CSSProperties
}

interface Props {
  /** Records to show, or null while they load. */
  shown: MediaRecord[] | null
  /** How many tiles to hold while loading. */
  count: number
}

/**
 * The editor preview: the same markup and classes as Renderer.php, with
 * spans instead of links so a click selects the block (ADR 0007).
 */
export function GalleryGrid({ shown, count }: Props): ReactElement {
  if (shown === null) {
    return (
      <ul className="wp-block-lumen-portfolio-gallery__grid" aria-busy="true">
        {Array.from({ length: count }, (_, index) => (
          <li key={index} className="wp-block-lumen-portfolio-gallery__item" />
        ))}
      </ul>
    )
  }

  return (
    <ul className="wp-block-lumen-portfolio-gallery__grid">
      {shown.map((media, index) => (
        // The same image may appear twice, so the position is part of the key.
        <li
          key={`${media.id}-${index}`}
          className="wp-block-lumen-portfolio-gallery__item"
        >
          <span className="wp-block-lumen-portfolio-gallery__link">
            <img
              className="wp-block-lumen-portfolio-gallery__image"
              src={previewUrl(media)}
              alt={media.alt_text}
              loading="lazy"
              decoding="async"
            />
          </span>
        </li>
      ))}
    </ul>
  )
}
