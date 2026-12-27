import { speak } from '@wordpress/a11y'
import apiFetch from '@wordpress/api-fetch'
import {
  Button,
  Notice,
  Spinner,
  TextareaControl,
  TextControl,
} from '@wordpress/components'
import {
  createInterpolateElement,
  useEffect,
  useRef,
  useState,
} from '@wordpress/element'
import { __, _n, sprintf } from '@wordpress/i18n'
import type { FormEvent, ReactElement } from 'react'
import { OverridableRangeControl } from '../components/OverridableRangeControl.tsx'
import { GalleryGrid, layoutStyle } from '../gallery/GalleryGrid.tsx'
import type { MediaRecord } from '../gallery/media.ts'
import {
  isTemplateKey,
  overrideFor,
  resolveLayout,
  SETTING_KEYS,
  type SettingKey,
  type TemplateSettings,
  templateSettings,
} from '../gallery/settings.ts'
import {
  createTemplate,
  errorMessage,
  fetchPlaces,
  fetchTemplate,
  isNameTaken,
  type Place,
  type TemplateRecord,
  updateTemplate,
} from '../templates/api.ts'
import { nameProblem, type RefusedName } from '../templates/nameProblem.ts'
import { type AdminContext, editUrl } from './context.ts'
import { PlacesDialog } from './PlacesDialog.tsx'
import { SwatchGrid } from './swatches.tsx'
import '../components/invalid-field.css'

const PREVIEW_COUNT = 12

/** The newest images in the media library, or null while they load. */
function useNewestImages(): { images: MediaRecord[] | null; failed: boolean } {
  const [images, setImages] = useState<MediaRecord[] | null>(null)
  const [failed, setFailed] = useState(false)
  useEffect((): void => {
    apiFetch<MediaRecord[]>({
      path: `/wp/v2/media?media_type=image&per_page=${PREVIEW_COUNT}&orderby=date&order=desc&context=view&_fields=id,alt_text,mime_type,source_url,media_details`,
    }).then(setImages, (): void => setFailed(true))
  }, [])
  return { images, failed }
}

interface Fields {
  name: string
  description: string
  settings: TemplateSettings
}

/** The fields as they are saved. */
function trimmed(fields: Fields): Fields {
  return {
    name: fields.name.trim(),
    description: fields.description.trim(),
    settings: fields.settings,
  }
}

function areSame(a: Fields, b: Fields): boolean {
  return (
    a.name === b.name &&
    a.description === b.description &&
    SETTING_KEYS.every((key) => a.settings[key] === b.settings[key])
  )
}

const EMPTY: Fields = { name: '', description: '', settings: {} }

type Result = 'saved' | 'error' | null

export function TemplateForm({
  context,
  templateKey,
}: {
  context: AdminContext
  templateKey: string | null
}): ReactElement {
  const { limits } = context
  const [template, setTemplate] = useState<TemplateRecord | null>(null)
  const [loadFailed, setLoadFailed] = useState(false)
  const [fields, setFields] = useState<Fields>(EMPTY)
  const [savedFields, setSavedFields] = useState<Fields>(EMPTY)
  const [isSaving, setIsSaving] = useState(false)
  const [triedEmpty, setTriedEmpty] = useState(false)
  const [refused, setRefused] = useState<RefusedName | null>(null)
  const [result, setResult] = useState<Result>(null)
  const [error, setError] = useState('')
  const preview = useNewestImages()
  const [places, setPlaces] = useState<Place[] | null | undefined>(undefined)
  // Tells the answer for the open dialog from one for a dialog since closed.
  const placesRequest = useRef(0)
  const nameField = useRef<HTMLInputElement>(null)

  useEffect((): void => {
    if (templateKey === null) {
      return
    }
    if (!isTemplateKey(templateKey)) {
      setLoadFailed(true)
      return
    }
    fetchTemplate(templateKey).then(
      (loaded: TemplateRecord): void => {
        const current = {
          name: loaded.name,
          description: loaded.description,
          settings: templateSettings(loaded.settings, limits),
        }
        setTemplate(loaded)
        setFields(current)
        setSavedFields(current)
      },
      (): void => setLoadFailed(true),
    )
  }, [templateKey, limits])

  const isNew = templateKey === null && template === null
  const hasNoImages = preview.images?.length === 0
  const isLoading = templateKey !== null && template === null
  const isDirty = !areSame(trimmed(fields), trimmed(savedFields))
  const nameError = nameProblem(fields.name, triedEmpty, refused)
  const usage = template?.usage ?? 0

  function showPlaces(): void {
    if (template === null) {
      return
    }
    placesRequest.current += 1
    const request = placesRequest.current
    setPlaces(null)
    fetchPlaces(template.key).then(
      (found: Place[]): void => {
        if (request === placesRequest.current) {
          setPlaces(found)
        }
      },
      (caught: unknown): void => {
        if (request === placesRequest.current) {
          setPlaces(undefined)
          setError(
            errorMessage(
              caught,
              __('The list couldn’t be loaded. Try again.', 'lumen-portfolio'),
            ),
          )
          setResult('error')
        }
      },
    )
  }

  function closePlaces(): void {
    placesRequest.current += 1
    setPlaces(undefined)
  }

  function change(patch: Partial<Fields>): void {
    setFields((current) => ({ ...current, ...patch }))
    setResult(null)
  }

  function setSetting(key: SettingKey, value: number | undefined): void {
    // A value equal to the plugin default isn't stored, as for blocks.
    const stored = overrideFor(value, limits[key].default, limits[key])
    const settings = { ...fields.settings }
    if (stored === undefined) {
      delete settings[key]
    } else {
      settings[key] = stored
    }
    change({ settings })
  }

  async function save(event: FormEvent): Promise<void> {
    event.preventDefault()
    if (isSaving) {
      return
    }
    if (fields.name.trim() === '') {
      setTriedEmpty(true)
      nameField.current?.focus()
      return
    }
    setIsSaving(true)
    setResult(null)
    setRefused(null)
    const input = trimmed(fields)
    try {
      const saved =
        template === null
          ? await createTemplate(input)
          : await updateTemplate(template.key, input)
      if (template === null) {
        window.history.replaceState(null, '', editUrl(context, saved.key))
      }
      // The count is left out when it couldn't be checked.
      setTemplate({ ...saved, usage: saved.usage ?? template?.usage })
      setSavedFields(input)
      setResult('saved')
    } catch (caught) {
      // If the name was changed meanwhile, the notice says what was refused.
      if (
        isNameTaken(caught) &&
        nameField.current?.value.trim() === input.name
      ) {
        const message = errorMessage(caught, '')
        setRefused({ name: input.name, message })
        speak(message, 'assertive')
        nameField.current.focus()
        return
      }
      setError(
        errorMessage(
          caught,
          __(
            'Couldn’t save the template. Your changes are still here; try again.',
            'lumen-portfolio',
          ),
        ),
      )
      setResult('error')
    } finally {
      setIsSaving(false)
    }
  }

  if (loadFailed) {
    return (
      <div className="lumen-portfolio-admin">
        <Notice status="error" isDismissible={false}>
          {__('The template wasn’t found.', 'lumen-portfolio')}{' '}
          <a href={context.templatesUrl}>
            {__('Back to the templates', 'lumen-portfolio')}
          </a>
        </Notice>
      </div>
    )
  }
  if (isLoading) {
    return <Spinner />
  }

  const layout = resolveLayout({}, limits, fields.settings)
  const savedText =
    usage > 0
      ? sprintf(
          /* translators: %d: number of places. */
          _n(
            'Template saved. The place that uses it now shows the change.',
            'Template saved. The %d places that use it now show the change.',
            usage,
            'lumen-portfolio',
          ),
          usage,
        )
      : __('Template saved.', 'lumen-portfolio')

  return (
    <form
      className="lumen-portfolio-admin lumen-portfolio-edit"
      onSubmit={save}
    >
      <div className="lumen-portfolio-edit__header">
        <a href={context.templatesUrl}>
          {__('Gallery templates', 'lumen-portfolio')}
        </a>
        <span aria-hidden="true" className="lumen-portfolio-muted">
          /
        </span>
        <h1>
          {isNew
            ? __('New template', 'lumen-portfolio')
            : (template?.name ?? '')}
        </h1>
        {template?.isDefault === true && (
          <span className="lumen-portfolio-badge">
            {__('Default for new galleries', 'lumen-portfolio')}
          </span>
        )}
        <div className="lumen-portfolio-edit__actions">
          {isDirty && !isSaving && (
            <span className="lumen-portfolio-muted">
              {__('Unsaved changes', 'lumen-portfolio')}
            </span>
          )}
          <a className="button button-link" href={context.templatesUrl}>
            {__('Cancel', 'lumen-portfolio')}
          </a>
          <Button
            __next40pxDefaultSize
            variant="primary"
            type="submit"
            isBusy={isSaving}
            disabled={isSaving || (!isDirty && !isNew)}
            accessibleWhenDisabled
          >
            {isSaving
              ? __('Saving…', 'lumen-portfolio')
              : isNew
                ? __('Add template', 'lumen-portfolio')
                : __('Save template', 'lumen-portfolio')}
          </Button>
        </div>
      </div>

      <div className="lumen-portfolio-edit__body">
        <div className="lumen-portfolio-edit__form">
          {result === 'saved' && (
            <Notice status="success" onRemove={(): void => setResult(null)}>
              {savedText}
            </Notice>
          )}
          {result === 'error' && (
            <Notice status="error" onRemove={(): void => setResult(null)}>
              {error}
            </Notice>
          )}
          {usage > 0 && (
            <Notice status="warning" isDismissible={false}>
              {createInterpolateElement(
                sprintf(
                  /* translators: %d: number of places. */
                  _n(
                    'Used in <places>%d place</places>. Saving changes it.',
                    'Used in <places>%d places</places>. Saving changes all of them.',
                    usage,
                    'lumen-portfolio',
                  ),
                  usage,
                ),
                {
                  places: <Button variant="link" onClick={showPlaces} />,
                },
              )}
            </Notice>
          )}

          <TextControl
            __next40pxDefaultSize
            __nextHasNoMarginBottom
            ref={nameField}
            label={__('Name (required)', 'lumen-portfolio')}
            value={fields.name}
            onChange={(name: string): void => change({ name })}
            aria-invalid={nameError !== undefined}
            help={nameError}
            className={
              nameError === undefined ? undefined : 'lumen-portfolio-invalid'
            }
          />
          <TextareaControl
            __nextHasNoMarginBottom
            label={__('Description', 'lumen-portfolio')}
            help={__(
              'Shown when choosing a template in the editor.',
              'lumen-portfolio',
            )}
            value={fields.description}
            onChange={(description: string): void => change({ description })}
            rows={2}
          />

          <h2 className="lumen-portfolio-edit__section">
            {__('Grid', 'lumen-portfolio')}
          </h2>
          <p className="lumen-portfolio-muted">
            {__(
              'A dot marks a setting this template sets. Without it, the setting uses the plugin default.',
              'lumen-portfolio',
            )}
          </p>
          <OverridableRangeControl
            label={__('Columns', 'lumen-portfolio')}
            value={fields.settings.columns}
            inherited={limits.columns.default}
            min={limits.columns.min}
            max={limits.columns.max}
            onChange={(value: number | undefined): void =>
              setSetting('columns', value)
            }
          />
          <OverridableRangeControl
            label={__('Gap', 'lumen-portfolio')}
            value={fields.settings.gap}
            inherited={limits.gap.default}
            min={limits.gap.min}
            max={limits.gap.max}
            unit="px"
            onChange={(value: number | undefined): void =>
              setSetting('gap', value)
            }
          />
        </div>

        <section
          className="lumen-portfolio-edit__preview"
          aria-label={__('Preview', 'lumen-portfolio')}
        >
          <h2>
            {__('Preview', 'lumen-portfolio')}{' '}
            {preview.images !== null && preview.images.length > 0 && (
              <span className="lumen-portfolio-muted">
                {__(
                  'The newest images in the media library',
                  'lumen-portfolio',
                )}
              </span>
            )}
          </h2>
          {preview.failed && (
            <Notice status="error" isDismissible={false}>
              {__('The images couldn’t be loaded.', 'lumen-portfolio')}
            </Notice>
          )}
          {hasNoImages && (
            <p className="lumen-portfolio-muted">
              {createInterpolateElement(
                __(
                  'The media library has no images yet, so colors stand in for them. <a>Upload images</a>',
                  'lumen-portfolio',
                ),
                {
                  // biome-ignore lint/a11y/useAnchorContent: the translated text fills it
                  a: <a href={context.uploadUrl} />,
                },
              )}
            </p>
          )}
          <div
            className="wp-block-lumen-portfolio-gallery"
            style={layoutStyle(layout)}
          >
            {hasNoImages || preview.failed ? (
              <SwatchGrid count={PREVIEW_COUNT} />
            ) : (
              <GalleryGrid shown={preview.images} count={PREVIEW_COUNT} />
            )}
          </div>
        </section>
      </div>
      {places !== undefined && template !== null && (
        <PlacesDialog
          title={sprintf(
            /* translators: %s: template name. */
            __('Where “%s” is used', 'lumen-portfolio'),
            template.name,
          )}
          intro={__(
            'Including drafts, trashed posts, patterns and widgets.',
            'lumen-portfolio',
          )}
          places={places}
          onClose={closePlaces}
        />
      )}
    </form>
  )
}
