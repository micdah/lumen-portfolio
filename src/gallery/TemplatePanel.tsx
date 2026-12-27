import {
  Button,
  ExternalLink,
  PanelBody,
  SelectControl,
} from '@wordpress/components'
import { useInstanceId } from '@wordpress/compose'
import { __, _n, sprintf } from '@wordpress/i18n'
import type { ReactElement, Ref } from 'react'
import type { TemplateRecord } from '../templates/api.ts'
import type { Link } from './link.ts'
import { TemplateInfo } from './TemplateInfo.tsx'

interface Props {
  link: Link
  templates: TemplateRecord[] | null
  hasFailed: boolean
  isRetrying: boolean
  isOpen: boolean
  overrides: number
  canManage: boolean
  canSaveAs: boolean
  canUnlink: boolean
  editUrl: (key: string) => string
  pickerRef: Ref<HTMLSelectElement>
  onToggle: (isOpen: boolean) => void
  onRetry: () => void
  onPick: (key: string) => void
  onUnlink: () => void
  onResetAll: () => void
  onSaveAs: () => void
}

/** The explanation the info button shows, and the picker's description. */
function explanation(link: Link): string {
  if (link.kind === 'linked') {
    const linked = sprintf(
      /* translators: %s: template name. */
      __('Linked: changes to %s apply here too.', 'lumen-portfolio'),
      link.template.name,
    )
    return link.template.description === ''
      ? linked
      : `${link.template.description} ${linked}`
  }
  return __(
    'No template. This gallery uses its own settings over the plugin defaults.',
    'lumen-portfolio',
  )
}

function overrideText(link: Link, count: number): string {
  if (link.kind === 'linked') {
    return sprintf(
      /* translators: %d: number of settings. */
      _n(
        '%d setting overridden',
        '%d settings overridden',
        count,
        'lumen-portfolio',
      ),
      count,
    )
  }
  return sprintf(
    /* translators: %d: number of settings. */
    _n(
      '%d setting differs from the plugin defaults',
      '%d settings differ from the plugin defaults',
      count,
      'lumen-portfolio',
    ),
    count,
  )
}

/** The inspector's Template panel (docs/design.md, "Template panel"). */
export function TemplatePanel({
  link,
  templates,
  hasFailed,
  isRetrying,
  isOpen,
  overrides,
  canManage,
  canSaveAs,
  canUnlink,
  editUrl,
  pickerRef,
  onToggle,
  onRetry,
  onPick,
  onUnlink,
  onResetAll,
  onSaveAs,
}: Props): ReactElement {
  const id = useInstanceId(TemplatePanel, 'lumen-portfolio-template')
  const hasExplanation = link.kind === 'linked' || link.kind === 'none'
  // SelectControl describes the picker by its help, which CSS hides from view.
  const descriptionId = `${id}__help`

  const options = (templates ?? []).map((template) => ({
    value: template.key,
    label: template.isDefault
      ? sprintf(
          /* translators: %s: template name. */
          __('%s (default)', 'lumen-portfolio'),
          template.name,
        )
      : template.name,
  }))
  if (link.kind === 'missing') {
    options.unshift({
      value: link.key,
      label: __('Template not found', 'lumen-portfolio'),
    })
  }
  if (link.kind === 'loading' || link.kind === 'failed') {
    options.unshift({
      value: link.key,
      label:
        link.kind === 'loading'
          ? __('Loading…', 'lumen-portfolio')
          : __('Couldn’t be loaded', 'lumen-portfolio'),
    })
  }
  options.push({
    value: '',
    label: __('None (plugin defaults)', 'lumen-portfolio'),
  })

  const value =
    link.kind === 'linked'
      ? link.template.key
      : link.kind === 'none'
        ? ''
        : link.key

  return (
    <PanelBody
      title={__('Template', 'lumen-portfolio')}
      opened={isOpen}
      onToggle={onToggle}
    >
      <div className="lumen-portfolio-template-panel__label">
        <span aria-hidden="true">{__('Use template', 'lumen-portfolio')}</span>
        {hasExplanation && (
          <TemplateInfo
            text={explanation(link)}
            descriptionId={descriptionId}
          />
        )}
      </div>
      <SelectControl
        __next40pxDefaultSize
        __nextHasNoMarginBottom
        id={id}
        ref={pickerRef}
        label={__('Use template', 'lumen-portfolio')}
        hideLabelFromVision
        help={hasExplanation ? explanation(link) : undefined}
        className="lumen-portfolio-template-panel__picker"
        value={value}
        options={options}
        disabled={templates === null}
        onChange={(next: string): void => {
          if (next !== value) {
            onPick(next)
          }
        }}
      />
      {link.kind === 'missing' && (
        <p className="lumen-portfolio-template-panel__missing">
          {__('This gallery’s template wasn’t found.', 'lumen-portfolio')}
        </p>
      )}
      {hasFailed && (
        <p className="lumen-portfolio-template-panel__missing">
          {__('The templates couldn’t be loaded.', 'lumen-portfolio')}{' '}
          <Button
            variant="link"
            onClick={onRetry}
            isBusy={isRetrying}
            disabled={isRetrying}
            accessibleWhenDisabled
          >
            {__('Try again', 'lumen-portfolio')}
          </Button>
        </p>
      )}
      <div className="lumen-portfolio-template-panel__links">
        {link.kind === 'linked' && canManage && (
          <ExternalLink href={editUrl(link.template.key)}>
            {__('Edit template', 'lumen-portfolio')}
          </ExternalLink>
        )}
        {canManage && canSaveAs && (
          <Button variant="link" onClick={onSaveAs}>
            {__('Save as new template', 'lumen-portfolio')}
          </Button>
        )}
        {link.kind === 'linked' && canUnlink && (
          <Button variant="link" onClick={onUnlink}>
            {__('Unlink', 'lumen-portfolio')}
          </Button>
        )}
      </div>
      {/* Without the template, what counts as an override isn't known. */}
      {overrides > 0 && link.kind !== 'loading' && link.kind !== 'failed' && (
        <div className="lumen-portfolio-template-panel__overrides">
          <span>{overrideText(link, overrides)}</span>
          <Button variant="link" onClick={onResetAll}>
            {__('Reset all', 'lumen-portfolio')}
          </Button>
        </div>
      )}
    </PanelBody>
  )
}
