import { Button, Modal, Notice, Spinner } from '@wordpress/components'
import { useEffect, useRef, useState } from '@wordpress/element'
import { __, _n, sprintf } from '@wordpress/i18n'
import type { ReactElement } from 'react'
import { inherited, templateSettings } from '../gallery/settings.ts'
import {
  deleteTemplate,
  errorMessage,
  fetchPlaces,
  fetchTemplates,
  type Place,
  refusedPlaces,
  saveSettings,
  type TemplateRecord,
} from '../templates/api.ts'
import { type AdminContext, editUrl, newUrl } from './context.ts'
import { PlacesDialog } from './PlacesDialog.tsx'
import { swatch } from './swatches.tsx'

type Dialog =
  | { kind: 'usage'; template: TemplateRecord; places: Place[] | null }
  | { kind: 'refused'; template: TemplateRecord; places: Place[] | null }
  | { kind: 'confirm'; template: TemplateRecord }

interface Message {
  status: 'success' | 'error'
  text: string
}

function placesText(count: number): string {
  return sprintf(
    /* translators: %d: number of places. */
    _n('%d place', '%d places', count, 'lumen-portfolio'),
    count,
  )
}

/** A small grid in the template's columns and gap. */
function Thumbnail({
  columns,
  gap,
  offset,
}: {
  columns: number
  gap: number
  offset: number
}): ReactElement {
  return (
    <div
      className="lumen-portfolio-thumbnail"
      aria-hidden="true"
      style={{
        gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
        gap: `${Math.max(1, Math.round(gap / 8))}px`,
      }}
    >
      {Array.from({ length: columns * 2 }, (_, index) => (
        <span key={index} style={{ background: swatch(index + offset) }} />
      ))}
    </div>
  )
}

export function TemplatesList({
  context,
}: {
  context: AdminContext
}): ReactElement {
  const [templates, setTemplates] = useState<TemplateRecord[] | null>(null)
  const [loadFailed, setLoadFailed] = useState(false)
  const [message, setMessage] = useState<Message | null>(null)
  const [dialog, setDialog] = useState<Dialog | null>(null)
  // Tells the answer for the open dialog from one for a dialog since closed.
  const dialogRequest = useRef(0)
  const heading = useRef<HTMLHeadingElement>(null)
  const { limits } = context

  async function load(): Promise<void> {
    try {
      setTemplates(await fetchTemplates({ usage: true }))
    } catch {
      setLoadFailed(true)
    }
  }

  useEffect((): void => {
    void load()
  }, [])

  // A dialog gives focus back to the button that opened it, which may be gone.
  const hadDialog = useRef(false)
  useEffect((): void => {
    if (
      dialog === null &&
      hadDialog.current &&
      document.activeElement === document.body
    ) {
      heading.current?.focus()
    }
    hadDialog.current = dialog !== null
  }, [dialog])

  function openDialog(next: Dialog | null): number {
    dialogRequest.current += 1
    setDialog(next)
    return dialogRequest.current
  }

  function closeDialog(): void {
    openDialog(null)
  }

  function setUsage(key: string, usage: number): void {
    setTemplates(
      (current) =>
        current?.map((item) =>
          item.key === key ? { ...item, usage } : item,
        ) ?? null,
    )
  }

  async function showPlaces(
    template: TemplateRecord,
    kind: 'usage' | 'refused',
  ): Promise<void> {
    const request = openDialog({ kind, template, places: null })
    try {
      const places = await fetchPlaces(template.key)
      setUsage(template.key, places.length)
      if (request !== dialogRequest.current) {
        return
      }
      // Its galleries may have switched since the page loaded.
      setDialog(
        kind === 'refused' && places.length === 0
          ? { kind: 'confirm', template }
          : { kind, template, places },
      )
    } catch (error) {
      if (request !== dialogRequest.current) {
        return
      }
      closeDialog()
      setMessage({
        status: 'error',
        text: errorMessage(
          error,
          __('The list couldn’t be loaded. Try again.', 'lumen-portfolio'),
        ),
      })
    }
  }

  async function makeDefault(template: TemplateRecord): Promise<void> {
    setMessage(null)
    try {
      await saveSettings({ defaultTemplates: { gallery: template.key } })
      setTemplates(
        (current) =>
          current?.map((item) => ({
            ...item,
            isDefault: item.key === template.key,
          })) ?? null,
      )
      setMessage({
        status: 'success',
        text: sprintf(
          /* translators: %s: template name. */
          __('“%s” is now the default for new galleries.', 'lumen-portfolio'),
          template.name,
        ),
      })
      // The pressed button goes away, so focus moves to the page's heading.
      heading.current?.focus()
    } catch (error) {
      setMessage({
        status: 'error',
        text: errorMessage(
          error,
          __('The default couldn’t be changed. Try again.', 'lumen-portfolio'),
        ),
      })
    }
  }

  async function remove(template: TemplateRecord): Promise<void> {
    closeDialog()
    setMessage(null)
    try {
      await deleteTemplate(template.key)
      setTemplates(
        (current) =>
          current?.filter((item) => item.key !== template.key) ?? null,
      )
      const deleted = sprintf(
        /* translators: %s: template name. */
        __('Template “%s” deleted.', 'lumen-portfolio'),
        template.name,
      )
      setMessage({
        status: 'success',
        text: template.isDefault
          ? `${deleted} ${__('New galleries now use the plugin defaults.', 'lumen-portfolio')}`
          : deleted,
      })
      heading.current?.focus()
    } catch (error) {
      const places = refusedPlaces(error)
      if (places !== null) {
        setUsage(template.key, places.length)
        openDialog({ kind: 'refused', template, places })
        return
      }
      setMessage({
        status: 'error',
        text: sprintf(
          /* translators: %s: template name. */
          __('Couldn’t delete “%s”. Try again.', 'lumen-portfolio'),
          template.name,
        ),
      })
    }
  }

  function askToDelete(template: TemplateRecord): void {
    if ((template.usage ?? 0) > 0) {
      void showPlaces(template, 'refused')
    } else {
      openDialog({ kind: 'confirm', template })
    }
  }

  return (
    <div className="lumen-portfolio-admin">
      <div className="lumen-portfolio-admin__title">
        <h1 className="wp-heading-inline" ref={heading} tabIndex={-1}>
          {__('Gallery templates', 'lumen-portfolio')}
        </h1>
        <a className="page-title-action" href={newUrl(context)}>
          {__('Add template', 'lumen-portfolio')}
        </a>
      </div>
      <p className="lumen-portfolio-admin__intro">
        {__(
          'A template holds how a gallery looks. Galleries that use it update when it changes.',
          'lumen-portfolio',
        )}
      </p>

      {message !== null && (
        <Notice status={message.status} onRemove={(): void => setMessage(null)}>
          {message.text}
        </Notice>
      )}
      {loadFailed && (
        <Notice status="error" isDismissible={false}>
          {__(
            'The templates couldn’t be loaded. Reload the page to try again.',
            'lumen-portfolio',
          )}
        </Notice>
      )}
      {templates === null && !loadFailed && <Spinner />}

      {templates !== null && templates.length === 0 && (
        <section className="lumen-portfolio-empty">
          <h2>{__('No gallery templates yet', 'lumen-portfolio')}</h2>
          <p>
            {__(
              'Save a layout as a template, and every gallery that uses it changes when you edit it. Until then, new galleries use the plugin defaults.',
              'lumen-portfolio',
            )}
          </p>
          <a className="button button-primary" href={newUrl(context)}>
            {__('Add template', 'lumen-portfolio')}
          </a>
        </section>
      )}

      {templates !== null && templates.length > 0 && (
        <table className="wp-list-table widefat fixed lumen-portfolio-templates">
          <thead>
            <tr>
              <th scope="col" className="column-preview">
                {__('Preview', 'lumen-portfolio')}
              </th>
              <th scope="col" className="column-name">
                {__('Name', 'lumen-portfolio')}
              </th>
              <th scope="col" className="column-usage">
                {__('Used in', 'lumen-portfolio')}
              </th>
              <th scope="col" className="column-actions">
                <span className="screen-reader-text">
                  {__('Actions', 'lumen-portfolio')}
                </span>
              </th>
            </tr>
          </thead>
          <tbody>
            {templates.map((template, index) => {
              const settings = templateSettings(template.settings, limits)
              const columns = inherited('columns', settings, limits)
              const gap = inherited('gap', settings, limits)
              const usage = template.usage ?? 0
              return (
                <tr key={template.key}>
                  <td className="column-preview">
                    <Thumbnail columns={columns} gap={gap} offset={index * 3} />
                  </td>
                  <td className="column-name">
                    <div className="lumen-portfolio-templates__name">
                      <a href={editUrl(context, template.key)}>
                        <strong>{template.name}</strong>
                      </a>
                      {template.isDefault && (
                        <span className="lumen-portfolio-badge">
                          {__('Default for new galleries', 'lumen-portfolio')}
                        </span>
                      )}
                    </div>
                    {template.description !== '' && (
                      <p className="lumen-portfolio-templates__description">
                        {template.description}
                      </p>
                    )}
                    <p className="lumen-portfolio-templates__summary">
                      {sprintf(
                        /* translators: 1: number of columns, 2: gap in pixels. */
                        _n(
                          'Grid · %1$d column · %2$d px gap',
                          'Grid · %1$d columns · %2$d px gap',
                          columns,
                          'lumen-portfolio',
                        ),
                        columns,
                        gap,
                      )}
                    </p>
                  </td>
                  <td className="column-usage">
                    {usage > 0 ? (
                      <Button
                        variant="link"
                        onClick={(): void => {
                          void showPlaces(template, 'usage')
                        }}
                      >
                        {placesText(usage)}
                      </Button>
                    ) : (
                      <span className="lumen-portfolio-muted">
                        {__('Not used', 'lumen-portfolio')}
                      </span>
                    )}
                  </td>
                  <td className="column-actions">
                    <div className="lumen-portfolio-templates__actions">
                      <a
                        href={editUrl(context, template.key)}
                        aria-label={sprintf(
                          /* translators: %s: template name. */
                          __('Edit %s', 'lumen-portfolio'),
                          template.name,
                        )}
                      >
                        {__('Edit', 'lumen-portfolio')}
                      </a>
                      {!template.isDefault && (
                        <Button
                          variant="link"
                          onClick={(): void => {
                            void makeDefault(template)
                          }}
                          aria-label={sprintf(
                            /* translators: %s: template name. */
                            __('Make %s the default', 'lumen-portfolio'),
                            template.name,
                          )}
                        >
                          {__('Make default', 'lumen-portfolio')}
                        </Button>
                      )}
                      <Button
                        variant="link"
                        isDestructive
                        onClick={(): void => askToDelete(template)}
                        aria-label={sprintf(
                          /* translators: %s: template name. */
                          __('Delete %s', 'lumen-portfolio'),
                          template.name,
                        )}
                      >
                        {__('Delete', 'lumen-portfolio')}
                      </Button>
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      )}

      {dialog?.kind === 'usage' && (
        <PlacesDialog
          title={sprintf(
            /* translators: %s: template name. */
            __('Where “%s” is used', 'lumen-portfolio'),
            dialog.template.name,
          )}
          intro={sprintf(
            /* translators: %s: "3 places". */
            __(
              '%s, including drafts, trashed posts, patterns and widgets.',
              'lumen-portfolio',
            ),
            placesText(dialog.places?.length ?? dialog.template.usage ?? 0),
          )}
          places={dialog.places}
          onClose={closeDialog}
        />
      )}
      {dialog?.kind === 'refused' && (
        <PlacesDialog
          title={sprintf(
            /* translators: %s: template name. */
            __('Can’t delete “%s”', 'lumen-portfolio'),
            dialog.template.name,
          )}
          intro={sprintf(
            /* translators: %s: "3 places". */
            __(
              'It is used in %s, including drafts, trashed posts, patterns and widgets. Switch those galleries to another template first.',
              'lumen-portfolio',
            ),
            placesText(dialog.places?.length ?? dialog.template.usage ?? 0),
          )}
          places={dialog.places}
          onClose={closeDialog}
        />
      )}
      {dialog?.kind === 'confirm' && (
        <Modal
          title={sprintf(
            /* translators: %s: template name. */
            __('Delete “%s”?', 'lumen-portfolio'),
            dialog.template.name,
          )}
          onRequestClose={closeDialog}
          size="medium"
        >
          <p>
            {__(
              'No galleries use this template. This can’t be undone.',
              'lumen-portfolio',
            )}
          </p>
          {dialog.template.isDefault && (
            <p>
              {__(
                'It is the default for new galleries, so new galleries will use the plugin defaults until you choose another default in Settings.',
                'lumen-portfolio',
              )}
            </p>
          )}
          <div className="lumen-portfolio-admin__actions">
            <Button
              __next40pxDefaultSize
              variant="tertiary"
              onClick={closeDialog}
            >
              {__('Cancel', 'lumen-portfolio')}
            </Button>
            <Button
              __next40pxDefaultSize
              variant="primary"
              isDestructive
              onClick={(): void => {
                void remove(dialog.template)
              }}
            >
              {__('Delete template', 'lumen-portfolio')}
            </Button>
          </div>
        </Modal>
      )}
    </div>
  )
}
