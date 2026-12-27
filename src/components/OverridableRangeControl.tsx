import { Button, RangeControl } from '@wordpress/components'
import { useRef } from '@wordpress/element'
import { __, sprintf } from '@wordpress/i18n'
import type { ReactElement } from 'react'
import './overridable-control.css'

interface Props {
  label: string
  /** The stored override; undefined while the setting inherits. */
  value: number | undefined
  /** The value the setting resolves to without an override. */
  inherited: number
  min: number
  max: number
  unit?: string
  help?: string
  disabled?: boolean
  onChange: (value: number | undefined) => void
}

/**
 * A range setting that marks an override with a dot and offers a reset
 * (docs/design.md, "Overrides").
 */
export function OverridableRangeControl({
  label,
  value,
  inherited,
  min,
  max,
  unit,
  help,
  disabled = false,
  onChange,
}: Props): ReactElement {
  const isOverridden = value !== undefined
  const root = useRef<HTMLDivElement>(null)

  // The reset button disappears once pressed, so focus moves to the field.
  function reset(): void {
    root.current
      ?.querySelector<HTMLInputElement>('input[type="number"]')
      ?.focus()
    onChange(undefined)
  }
  const className = isOverridden
    ? 'lumen-portfolio-override is-overridden'
    : 'lumen-portfolio-override'
  const accessibleLabel = isOverridden
    ? sprintf(
        /* translators: %s: setting name, such as "Columns". */
        __('%s (changed)', 'lumen-portfolio'),
        label,
      )
    : label

  return (
    <div className={className} ref={root}>
      <div className="lumen-portfolio-override__header" aria-hidden="true">
        <span className="lumen-portfolio-override__dot" />
        <span className="lumen-portfolio-override__label">{label}</span>
      </div>
      {isOverridden && !disabled && (
        <Button
          variant="link"
          size="small"
          className="lumen-portfolio-override__reset"
          aria-label={sprintf(
            /* translators: %s: setting name, such as "Columns". */
            __('Reset %s', 'lumen-portfolio'),
            label,
          )}
          onClick={reset}
        >
          {__('Reset', 'lumen-portfolio')}
        </Button>
      )}
      <div className="lumen-portfolio-override__control">
        <RangeControl
          __next40pxDefaultSize
          __nextHasNoMarginBottom
          label={accessibleLabel}
          hideLabelFromVision
          value={value ?? inherited}
          min={min}
          max={max}
          step={1}
          help={help}
          disabled={disabled}
          onChange={(next?: number) => onChange(next)}
        />
        {/* Always there, so the fields of all settings line up. */}
        <span className="lumen-portfolio-override__unit">{unit}</span>
      </div>
    </div>
  )
}
