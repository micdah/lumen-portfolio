import { Popover, Tooltip } from '@wordpress/components'
import { useState } from '@wordpress/element'
import { __ } from '@wordpress/i18n'
import { Icon, info } from '@wordpress/icons'
import type { KeyboardEvent, MouseEvent, ReactElement } from 'react'

/**
 * An info button that explains the block's template: in a tooltip on hover
 * and keyboard focus, and in a popover when pressed, as touch has no hover.
 */
export function TemplateInfo({
  text,
  descriptionId,
}: {
  text: string
  descriptionId: string
}): ReactElement {
  const [isOpen, setIsOpen] = useState(false)

  return (
    <>
      <Tooltip text={text} className="lumen-portfolio-template-info__tooltip">
        <button
          type="button"
          className="lumen-portfolio-template-info"
          aria-label={__('About this template', 'lumen-portfolio')}
          aria-describedby={descriptionId}
          aria-expanded={isOpen}
          onClick={(event: MouseEvent<HTMLButtonElement>): void => {
            // Safari doesn't focus a pressed button, and blur closes the popover.
            event.currentTarget.focus()
            setIsOpen(!isOpen)
          }}
          onBlur={(): void => setIsOpen(false)}
          onKeyDown={(event: KeyboardEvent): void => {
            if (event.key === 'Escape' && isOpen) {
              event.stopPropagation()
              setIsOpen(false)
            }
          }}
        >
          <Icon icon={info} size={18} />
        </button>
      </Tooltip>
      {isOpen && (
        <Popover
          placement="bottom-start"
          focusOnMount={false}
          className="lumen-portfolio-template-info__popover"
        >
          {text}
        </Popover>
      )}
    </>
  )
}
