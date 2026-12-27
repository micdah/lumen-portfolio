import { Button, Notice, SelectControl, Spinner } from '@wordpress/components'
import { useEffect, useState } from '@wordpress/element'
import { __, sprintf } from '@wordpress/i18n'
import type { FormEvent, ReactElement } from 'react'
import {
  errorMessage,
  fetchSettings,
  fetchTemplates,
  saveSettings,
  type TemplateRecord,
} from '../templates/api.ts'
import { type AdminContext, newUrl } from './context.ts'

interface Message {
  status: 'success' | 'error'
  text: string
}

export function SettingsScreen({
  context,
}: {
  context: AdminContext
}): ReactElement {
  const [templates, setTemplates] = useState<TemplateRecord[] | null>(null)
  const [saved, setSaved] = useState<string>('')
  const [value, setValue] = useState<string>('')
  const [loadFailed, setLoadFailed] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [message, setMessage] = useState<Message | null>(null)

  useEffect((): void => {
    Promise.all([fetchTemplates(), fetchSettings()]).then(
      ([loaded, settings]): void => {
        setTemplates(loaded)
        const current = settings.defaultTemplates.gallery ?? ''
        setSaved(current)
        setValue(current)
      },
      (): void => setLoadFailed(true),
    )
  }, [])

  async function save(event: FormEvent): Promise<void> {
    event.preventDefault()
    setIsSaving(true)
    setMessage(null)
    try {
      const settings = await saveSettings({
        defaultTemplates: { gallery: value === '' ? null : value },
      })
      const current = settings.defaultTemplates.gallery ?? ''
      setSaved(current)
      setValue(current)
      setMessage({
        status: 'success',
        text: __('Settings saved.', 'lumen-portfolio'),
      })
    } catch (error) {
      setMessage({
        status: 'error',
        text: errorMessage(
          error,
          __('Couldn’t save the settings. Try again.', 'lumen-portfolio'),
        ),
      })
    } finally {
      setIsSaving(false)
    }
  }

  const hasTemplates = templates !== null && templates.length > 0
  const chosen = templates?.find((template) => template.key === value)
  let help: string
  if (!hasTemplates) {
    help = __(
      'There are no gallery templates yet, so new galleries use the plugin defaults.',
      'lumen-portfolio',
    )
  } else if (chosen === undefined) {
    help = __('New galleries use the plugin defaults.', 'lumen-portfolio')
  } else {
    help = sprintf(
      /* translators: %s: template name. */
      __(
        'New galleries look like “%s” until someone changes them.',
        'lumen-portfolio',
      ),
      chosen.name,
    )
  }

  return (
    <form className="lumen-portfolio-admin" onSubmit={save}>
      <h1>{__('Lumen Portfolio settings', 'lumen-portfolio')}</h1>
      {message !== null && (
        <Notice status={message.status} onRemove={(): void => setMessage(null)}>
          {message.text}
        </Notice>
      )}
      {loadFailed && (
        <Notice status="error" isDismissible={false}>
          {__(
            'The settings couldn’t be loaded. Reload the page to try again.',
            'lumen-portfolio',
          )}
        </Notice>
      )}
      {templates === null && !loadFailed && <Spinner />}
      {templates !== null && (
        <>
          <section className="lumen-portfolio-card">
            <h2>{__('Default template', 'lumen-portfolio')}</h2>
            <p className="lumen-portfolio-muted">
              {__(
                'New galleries link to this template. Choose None to start them with the plugin defaults. Existing galleries keep their template.',
                'lumen-portfolio',
              )}
            </p>
            <SelectControl
              __next40pxDefaultSize
              __nextHasNoMarginBottom
              label={__('Gallery block', 'lumen-portfolio')}
              value={value}
              disabled={!hasTemplates}
              options={[
                ...templates.map((template) => ({
                  value: template.key,
                  label: template.name,
                })),
                {
                  value: '',
                  label: __('None (plugin defaults)', 'lumen-portfolio'),
                },
              ]}
              onChange={(next: string): void => {
                setValue(next)
                setMessage(null)
              }}
              help={help}
            />
            {!hasTemplates && (
              <p>
                <a href={newUrl(context)}>
                  {__('Add a template', 'lumen-portfolio')}
                </a>
              </p>
            )}
          </section>
          <Button
            __next40pxDefaultSize
            variant="primary"
            type="submit"
            isBusy={isSaving}
            disabled={isSaving || value === saved}
            accessibleWhenDisabled
          >
            {__('Save changes', 'lumen-portfolio')}
          </Button>
        </>
      )}
    </form>
  )
}
