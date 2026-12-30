import { Button, Modal } from '@wordpress/components'
import { __ } from '@wordpress/i18n'
import type { ReactElement } from 'react'
import type { Place } from '../templates/api.ts'

/** "Pattern · In trash": a special type, and a status other than published. */
function placeLabel(place: Place): string {
  const special = [
    'wp_block',
    'wp_template',
    'wp_template_part',
    'widget',
  ].includes(place.type)
  const parts: string[] = []
  if (special) {
    parts.push(place.typeLabel)
  }
  if (!special || place.status !== 'publish') {
    parts.push(place.statusLabel)
  }
  return parts.join(' · ')
}

/** Lists the places that use a template: where it's used, or why it can't be deleted. */
export function PlacesDialog({
  title,
  intro,
  places,
  onClose,
}: {
  title: string
  intro: string
  places: Place[] | null
  onClose: () => void
}): ReactElement {
  return (
    <Modal
      title={title}
      onRequestClose={onClose}
      className="lumen-portfolio-places"
    >
      <p>
        {places?.length === 0
          ? __('No galleries use this template any more.', 'lumen-portfolio')
          : intro}
      </p>
      {places === null ? (
        <p>{__('Loading…', 'lumen-portfolio')}</p>
      ) : places.length === 0 ? null : (
        <ul className="lumen-portfolio-places__list">
          {places.map((place) => (
            <li key={`${place.type}-${place.id}`}>
              {place.editUrl === '' ? (
                <span>{place.title}</span>
              ) : (
                <a href={place.editUrl}>{place.title}</a>
              )}
              <span
                className={`lumen-portfolio-places__status is-${place.status}`}
              >
                {placeLabel(place)}
              </span>
            </li>
          ))}
        </ul>
      )}
      <div className="lumen-portfolio-admin__actions">
        <Button __next40pxDefaultSize variant="primary" onClick={onClose}>
          {__('Close', 'lumen-portfolio')}
        </Button>
      </div>
    </Modal>
  )
}
