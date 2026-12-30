import {
  BlockControls,
  store as blockEditorStore,
  InspectorControls,
  MediaUpload,
  MediaUploadCheck,
  useBlockProps,
} from '@wordpress/block-editor'
import type { BlockEditProps } from '@wordpress/blocks'
import {
  Button,
  DropZone,
  Notice,
  PanelBody,
  Placeholder,
  Spinner,
  ToolbarButton,
} from '@wordpress/components'
import { dispatch, select, useDispatch, useSelect } from '@wordpress/data'
import {
  createInterpolateElement,
  useCallback,
  useEffect,
  useRef,
  useState,
} from '@wordpress/element'
import { __, _n, sprintf } from '@wordpress/i18n'
import { link as linkIcon } from '@wordpress/icons'
import { store as noticesStore } from '@wordpress/notices'
import type { ReactElement, ReactNode } from 'react'
import { OverridableRangeControl } from '../components/OverridableRangeControl.tsx'
import type { TemplateRecord } from '../templates/api.ts'
import { freeName } from '../templates/names.ts'
import { store as templatesStore } from '../templates/store.ts'
import { GalleryGrid, layoutStyle } from './GalleryGrid.tsx'
import { icon } from './icon.tsx'
import { type Link, templateLink } from './link.ts'
import { useGalleryMedia } from './media.ts'
import { SaveAsTemplate } from './SaveAsTemplate.tsx'
import {
  type GalleryAttributes,
  type GalleryLimits,
  inherited,
  overriddenKeys,
  overrideFor,
  overridesAfterSwitch,
  parseLimits,
  resolveLayout,
  settingsForNewTemplate,
  type TemplateSettings,
  templateSettings,
  unlinkedOverrides,
} from './settings.ts'
import { TemplatePanel } from './TemplatePanel.tsx'
import { useGalleryUpdates } from './useGalleryUpdates.ts'

/** What the server passes about templates (Plugin.php). */
interface TemplateContext {
  canManage: boolean
  editUrl: string
}

interface SelectedMedia {
  id?: number
}

type MediaUploadFunction = (options: {
  allowedTypes: string[]
  filesList: File[]
  onFileChange: (media: SelectedMedia[]) => void
  onError: (message: string) => void
}) => void

const ALLOWED_TYPES = ['image']

function galleryLimits(): GalleryLimits {
  return parseLimits(window.lumenPortfolio?.gallery)
}

function templateContext(): TemplateContext {
  const value = (window.lumenPortfolio?.templates ?? {}) as Record<
    string,
    unknown
  >
  return {
    canManage: value.canManage === true,
    editUrl: typeof value.editUrl === 'string' ? value.editUrl : '',
  }
}

function mediaIds(media: SelectedMedia[]): number[] | undefined {
  const ids = media.flatMap((item) => (item.id === undefined ? [] : [item.id]))
  return ids.length > 0 ? ids : undefined
}

/** Opens WordPress's media dialog in gallery mode, with the block's images. */
function MediaButton({
  ids,
  onSelect,
  render,
}: {
  ids: number[]
  onSelect: (ids: number[] | undefined) => void
  render: (open: () => void) => ReactNode
}): ReactElement {
  return (
    <MediaUploadCheck>
      <MediaUpload<SelectedMedia[]>
        gallery
        multiple
        mode="browse"
        allowedTypes={ALLOWED_TYPES}
        value={ids}
        onSelect={(media: SelectedMedia[]): void => onSelect(mediaIds(media))}
        render={({ open }: { open: () => void }): ReactNode => render(open)}
      />
    </MediaUploadCheck>
  )
}

/** What a gallery without photos says about its look. */
function newGalleryText(link: Link): ReactNode {
  if (link.kind === 'linked') {
    return createInterpolateElement(
      __(
        'Choose the photos to show. The look comes from the <template /> template.',
        'lumen-portfolio',
      ),
      { template: <strong>{link.template.name}</strong> },
    )
  }
  if (link.kind === 'none') {
    return __(
      'Choose the photos to show. The gallery uses the plugin defaults.',
      'lumen-portfolio',
    )
  }
  return __('Choose the photos to show.', 'lumen-portfolio')
}

function NewGallery({
  link,
  onSelect,
  onChooseTemplate,
}: {
  link: Link
  onSelect: (ids: number[] | undefined) => void
  onChooseTemplate: () => void
}): ReactElement {
  const [error, setError] = useState<string | undefined>(undefined)
  const [isUploading, setIsUploading] = useState(false)
  // Uploads finish after the media dialog may have filled the gallery.
  const isMounted = useRef(true)
  useEffect((): (() => void) => {
    isMounted.current = true
    return (): void => {
      isMounted.current = false
    }
  }, [])
  const mediaUpload = useSelect(
    (select) =>
      (
        select(blockEditorStore).getSettings() as {
          mediaUpload?: MediaUploadFunction
        }
      ).mediaUpload,
    [],
  )

  function upload(files: File[]): void {
    setError(undefined)
    setIsUploading(true)
    mediaUpload?.({
      allowedTypes: ALLOWED_TYPES,
      filesList: files,
      // Called while uploading too; ids exist once every file is saved.
      onFileChange: (media: SelectedMedia[]): void => {
        if (!isMounted.current) {
          return
        }
        if (media.every((item) => item.id !== undefined)) {
          setIsUploading(false)
          onSelect(mediaIds(media))
        }
      },
      onError: (message: string): void => {
        if (isMounted.current) {
          setIsUploading(false)
          setError(message)
        }
      },
    })
  }

  return (
    <Placeholder
      icon={icon}
      label={__('Lumen Gallery', 'lumen-portfolio')}
      className="lumen-portfolio-gallery-placeholder"
    >
      <p className="lumen-portfolio-gallery-placeholder__instructions">
        {newGalleryText(link)}
      </p>
      {error !== undefined && (
        <Notice status="error" isDismissible={false}>
          {error}
        </Notice>
      )}
      <div className="lumen-portfolio-gallery-placeholder__actions">
        <MediaButton
          ids={[]}
          onSelect={onSelect}
          render={(open: () => void): ReactNode => (
            <Button __next40pxDefaultSize variant="primary" onClick={open}>
              {__('Select from media', 'lumen-portfolio')}
            </Button>
          )}
        />
        {isUploading ? (
          <p className="lumen-portfolio-gallery-placeholder__hint">
            <Spinner />
            {__('Uploading…', 'lumen-portfolio')}
          </p>
        ) : (
          <p className="lumen-portfolio-gallery-placeholder__hint">
            {mediaUpload !== undefined &&
              __('Or drop images here.', 'lumen-portfolio')}
            {link.kind !== 'loading' && link.kind !== 'failed' && (
              <Button variant="link" onClick={onChooseTemplate}>
                {link.kind === 'linked'
                  ? __('Change template', 'lumen-portfolio')
                  : __('Choose a template', 'lumen-portfolio')}
              </Button>
            )}
          </p>
        )}
      </div>
      {mediaUpload !== undefined && <DropZone onFilesDrop={upload} />}
    </Placeholder>
  )
}

function MissingMediaNotice({
  count,
  onRemove,
}: {
  count: number
  onRemove: () => void
}): ReactElement {
  return (
    <Notice
      status="warning"
      isDismissible={false}
      className="lumen-portfolio-gallery-notice"
      actions={[
        {
          label: _n(
            'Remove it from this gallery',
            'Remove them from this gallery',
            count,
            'lumen-portfolio',
          ),
          onClick: onRemove,
          variant: 'link',
        },
      ]}
    >
      <strong>
        {sprintf(
          /* translators: %d: number of images. */
          _n(
            '%d image is no longer in the media library',
            '%d images are no longer in the media library',
            count,
            'lumen-portfolio',
          ),
          count,
        )}
      </strong>
      <br />
      {_n(
        'It was deleted, so the gallery leaves it out.',
        'They were deleted, so the gallery leaves them out.',
        count,
        'lumen-portfolio',
      )}
    </Notice>
  )
}

function MissingTemplateNotice({
  onChoose,
  onKeepWithout,
}: {
  onChoose: () => void
  onKeepWithout: () => void
}): ReactElement {
  return (
    <Notice
      status="warning"
      isDismissible={false}
      className="lumen-portfolio-gallery-notice"
      actions={[
        {
          label: __('Choose a template', 'lumen-portfolio'),
          onClick: onChoose,
          variant: 'primary',
        },
        {
          label: __('Keep without template', 'lumen-portfolio'),
          onClick: onKeepWithout,
          variant: 'link',
        },
      ]}
    >
      <strong>
        {__('This gallery’s template wasn’t found', 'lumen-portfolio')}
      </strong>
      <br />
      {__(
        'It may have been deleted, or the gallery came from another site. The gallery shows its own settings over the plugin defaults.',
        'lumen-portfolio',
      )}
    </Notice>
  )
}

function TemplatesFailedNotice({
  onRetry,
}: {
  onRetry: () => void
}): ReactElement {
  return (
    <Notice
      status="error"
      isDismissible={false}
      className="lumen-portfolio-gallery-notice"
      actions={[
        {
          label: __('Try again', 'lumen-portfolio'),
          onClick: onRetry,
          variant: 'link',
        },
      ]}
    >
      {__(
        'The templates couldn’t be loaded, so this gallery may look different on the site.',
        'lumen-portfolio',
      )}
    </Notice>
  )
}

function sourceSummary(count: number): string {
  if (count === 0) {
    return __('No images yet.', 'lumen-portfolio')
  }
  return sprintf(
    /* translators: %d: number of images. */
    _n(
      '%d image, in the order set in the media dialog.',
      '%d images, in the order set in the media dialog.',
      count,
      'lumen-portfolio',
    ),
    count,
  )
}

function switchedText(
  name: string | undefined,
  galleries: number,
  kept: number,
): string {
  const switched =
    name === undefined
      ? _n(
          'This gallery no longer uses a template.',
          'These galleries no longer use a template.',
          galleries,
          'lumen-portfolio',
        )
      : sprintf(
          /* translators: %s: template name. */
          __('Now using %s.', 'lumen-portfolio'),
          name,
        )
  if (kept === 0) {
    return switched
  }
  return `${switched} ${sprintf(
    /* translators: %d: number of settings. */
    _n(
      'Your %d changed setting is kept.',
      'Your %d changed settings are kept.',
      kept,
      'lumen-portfolio',
    ),
    kept,
  )}`
}

function unlinkedText(name: string, galleries: number): string {
  if (galleries > 1) {
    return __(
      'Unlinked. The galleries look the same; their settings are now their own.',
      'lumen-portfolio',
    )
  }
  return sprintf(
    /* translators: %s: template name. */
    __(
      'Unlinked from %s. The gallery looks the same; its settings are now its own.',
      'lumen-portfolio',
    ),
    name,
  )
}

/**
 * Opens the block settings sidebar, where the template picker is. The post
 * and site editors share one; the widgets editor has its own.
 */
function openBlockSidebar(): void {
  const sidebars = dispatch('core/interface') as
    | { enableComplementaryArea?: (scope: string, area: string) => void }
    | undefined
  if (select('core/edit-widgets') === undefined) {
    sidebars?.enableComplementaryArea?.('core', 'edit-post/block')
  } else {
    sidebars?.enableComplementaryArea?.(
      'core/edit-widgets',
      'edit-widgets/block-inspector',
    )
  }
}

/**
 * Whether nothing on the page has focus, seen from an element that may be in
 * the editor canvas, a frame with a focused element of its own.
 */
function hasNoFocus(element: HTMLElement): boolean {
  const own = element.ownerDocument
  const active = document.activeElement
  return (
    own.activeElement === own.body &&
    (active === document.body || active === own.defaultView?.frameElement)
  )
}

/** Whether the block was just inserted: nothing is stored yet. */
function isPristine(attributes: GalleryAttributes): boolean {
  return Object.values(attributes).every((value) => value === undefined)
}

export function Edit({
  attributes,
  clientId,
  isSelected,
}: BlockEditProps<GalleryAttributes>): ReactElement {
  const limits = galleryLimits()
  const context = templateContext()
  const ids = attributes.media ?? []
  const { shown, missing, failed } = useGalleryMedia(ids)
  const { templates, templatesFailed, isLoadingTemplates } = useSelect(
    (from) => ({
      templates: from(templatesStore).getTemplates(),
      templatesFailed: from(templatesStore).hasFailed(),
      isLoadingTemplates: from(templatesStore).isLoading(),
    }),
    [],
  )
  const isOneOfSeveral = useSelect(
    (from) => {
      const selected = (
        from(blockEditorStore) as unknown as {
          getMultiSelectedBlockClientIds: () => string[]
        }
      ).getMultiSelectedBlockClientIds()
      return selected.length > 1 && selected.includes(clientId)
    },
    [clientId],
  )
  const update = useGalleryUpdates(clientId)
  const { add: addTemplate, refresh: refreshTemplates } =
    useDispatch(templatesStore)
  const { createSuccessNotice } = useDispatch(noticesStore)
  const { __unstableMarkNextChangeAsNotPersistent: markNotPersistent } =
    useDispatch(blockEditorStore) as unknown as {
      __unstableMarkNextChangeAsNotPersistent: () => void
    }
  const [isSavingAs, setIsSavingAs] = useState(false)
  const [isPanelOpen, setIsPanelOpen] = useState(true)
  const [wasInserted] = useState(() => isPristine(attributes))
  const block = useRef<HTMLDivElement>(null)

  // The picker may only mount once the sidebar and its panel open, so a focus
  // request waits for it, for as long as the block stays selected.
  const picker = useRef<HTMLSelectElement | null>(null)
  const wantsFocus = useRef(false)
  const pickerRef = useCallback((element: HTMLSelectElement | null): void => {
    picker.current = element
    if (element !== null && wantsFocus.current) {
      wantsFocus.current = false
      element.focus()
    }
  }, [])
  const focusPicker = (): void => {
    openBlockSidebar()
    setIsPanelOpen(true)
    if (picker.current === null) {
      wantsFocus.current = true
    } else {
      picker.current.focus()
    }
  }

  // "Try again" goes away once the templates load, so focus moves on, unless
  // it already has.
  const retriedFrom = useRef<'picker' | 'block' | null>(null)
  function retry(from: 'picker' | 'block'): void {
    retriedFrom.current = from
    void refreshTemplates()
  }
  useEffect((): void => {
    if (templates === null || retriedFrom.current === null) {
      return
    }
    const next = retriedFrom.current === 'picker' ? picker : block
    retriedFrom.current = null
    if (next.current !== null && hasNoFocus(next.current)) {
      next.current.focus()
    }
  }, [templates])
  useEffect((): void => {
    // A retry that failed keeps its button, so there is nothing to move.
    if (!isLoadingTemplates && templates === null) {
      retriedFrom.current = null
    }
  }, [isLoadingTemplates, templates])

  useEffect((): void => {
    if (!isSelected) {
      wantsFocus.current = false
    }
  }, [isSelected])

  /** The settings of the template that attributes link to, if any. */
  const templateOf = (from: GalleryAttributes): TemplateSettings | null => {
    const its = templateLink(from.template, templates, templatesFailed)
    return its.kind === 'linked'
      ? templateSettings(its.template.settings, limits)
      : null
  }

  // A new block links to the default template once the templates are known
  // (ADR 0002). Choosing one, or none, before that settles it.
  const isAwaitingDefault =
    wasInserted && attributes.template === undefined && templates === null
  useEffect((): void => {
    const preset = templates?.find((candidate) => candidate.isDefault)
    if (wasInserted && attributes.template === undefined && preset) {
      markNotPersistent()
      update(
        (current) => ({
          ...overridesAfterSwitch(
            current,
            templateSettings(preset.settings, limits),
            limits,
          ),
          template: preset.key,
        }),
        { onlyThis: true, keepsUndoLevel: true },
      )
    }
    // Only as the templates load; a default set later is for later blocks.
  }, [templates === null])

  const link: Link = isAwaitingDefault
    ? { kind: templatesFailed ? 'failed' : 'loading', key: 'default' }
    : templateLink(attributes.template, templates, templatesFailed)
  const template = templateOf(attributes)
  const layout = resolveLayout(attributes, limits, template)
  const blockProps = useBlockProps({
    ref: block,
    style: layoutStyle(layout),
  })
  const overrides = overriddenKeys(attributes).length
  // Until the template is known, changes can't be compared with what it gives.
  const isTemplatePending = link.kind === 'loading' || link.kind === 'failed'
  const linkedName = link.kind === 'linked' ? link.template.name : undefined

  // Photos belong to one gallery, even when several are selected.
  const setMedia = (media: number[] | undefined): void => {
    update(() => ({ media }), { onlyThis: true })
  }
  const removeMissing = (): void => {
    const kept = ids.filter((id) => !missing.includes(id))
    setMedia(kept.length > 0 ? kept : undefined)
  }

  /** Says what changed, with an Undo for exactly the galleries changed. */
  function announce(text: string, undo: () => void): void {
    void createSuccessNotice(text, {
      type: 'snackbar',
      actions: [{ label: __('Undo', 'lumen-portfolio'), onClick: undo }],
    })
  }

  function pickTemplate(key: string): void {
    const next = templates?.find((candidate) => candidate.key === key) ?? null
    const nextSettings =
      next === null ? null : templateSettings(next.settings, limits)
    const { patches, undo } = update((current) => ({
      ...overridesAfterSwitch(current, nextSettings, limits),
      template: next === null ? '' : next.key,
    }))
    if (ids.length > 0) {
      const kept = patches.flatMap(overriddenKeys).length
      // Switching, to None in particular, can change the gallery's look.
      announce(switchedText(next?.name, patches.length, kept), undo)
    }
  }

  function unlink(): void {
    if (link.kind !== 'linked') {
      return
    }
    const { patches, undo } = update((current) => {
      const its = templateOf(current)
      return its === null
        ? null
        : { ...unlinkedOverrides(current, its, limits), template: '' }
    })
    announce(unlinkedText(link.template.name, patches.length), undo)
    // The pressed button goes away, so focus stays in the panel.
    picker.current?.focus()
  }

  function resetAll(): void {
    update(() => ({ columns: undefined, gap: undefined }))
    picker.current?.focus()
  }

  function keepWithoutTemplate(): void {
    update(() => ({ template: '' }), { onlyThis: true })
    block.current?.focus()
  }

  function savedAs(saved: TemplateRecord): void {
    setIsSavingAs(false)
    void addTemplate(saved)
    update(() => ({
      template: saved.key,
      columns: undefined,
      gap: undefined,
    }))
    void createSuccessNotice(
      sprintf(
        /* translators: %s: template name. */
        __('Saved as “%s”. This gallery now links to it.', 'lumen-portfolio'),
        saved.name,
      ),
      { type: 'snackbar' },
    )
  }

  const setting = (
    key: 'columns' | 'gap',
    label: string,
    unit: string | undefined,
    help: string | undefined,
  ): ReactElement => (
    <OverridableRangeControl
      label={label}
      value={attributes[key] === undefined ? undefined : layout[key]}
      inherited={inherited(key, template, limits)}
      min={limits[key].min}
      max={limits[key].max}
      unit={unit}
      help={help}
      disabled={isTemplatePending}
      onChange={(value: number | undefined): void => {
        update(
          (current) => ({
            [key]: overrideFor(
              value,
              inherited(key, templateOf(current), limits),
              limits[key],
            ),
          }),
          // Only Reset passes no value, and it is a step of its own.
          { adjusts: value === undefined ? undefined : key },
        )
      }}
    />
  )

  const inspector = (
    <InspectorControls>
      <TemplatePanel
        link={link}
        templates={templates}
        hasFailed={templatesFailed}
        isOpen={isPanelOpen}
        overrides={overrides}
        canManage={context.canManage}
        canSaveAs={ids.length > 0 && !isTemplatePending && !isOneOfSeveral}
        canUnlink={ids.length > 0}
        editUrl={(key: string): string => context.editUrl.replace('%s', key)}
        pickerRef={pickerRef}
        onToggle={setIsPanelOpen}
        isRetrying={isLoadingTemplates}
        onRetry={(): void => retry('picker')}
        onPick={pickTemplate}
        onUnlink={unlink}
        onResetAll={resetAll}
        onSaveAs={(): void => setIsSavingAs(true)}
      />
      <PanelBody title={__('Source', 'lumen-portfolio')}>
        <p>{sourceSummary(shown?.length ?? ids.length)}</p>
        {!isOneOfSeveral && (
          <MediaButton
            ids={ids}
            onSelect={setMedia}
            render={(open: () => void): ReactNode => (
              <Button __next40pxDefaultSize variant="secondary" onClick={open}>
                {ids.length > 0
                  ? __('Edit images', 'lumen-portfolio')
                  : __('Select from media', 'lumen-portfolio')}
              </Button>
            )}
          />
        )}
      </PanelBody>
      {ids.length > 0 && (
        <PanelBody title={__('Layout', 'lumen-portfolio')}>
          {setting(
            'columns',
            __('Columns', 'lumen-portfolio'),
            undefined,
            __(
              'Fewer columns show on narrow screens, so photos stay large enough to see. Wide and Full width give the gallery more room.',
              'lumen-portfolio',
            ),
          )}
          {setting('gap', __('Gap', 'lumen-portfolio'), 'px', undefined)}
        </PanelBody>
      )}
    </InspectorControls>
  )

  const toolbarLabel =
    link.kind === 'linked'
      ? link.template.name
      : link.kind === 'missing'
        ? __('Template not found', 'lumen-portfolio')
        : link.kind === 'none'
          ? __('No template', 'lumen-portfolio')
          : __('Template', 'lumen-portfolio')

  const controls = (
    <BlockControls group="other">
      <ToolbarButton
        icon={linkIcon}
        label={sprintf(
          /* translators: %s: template name, or that there is none. */
          __('Template: %s', 'lumen-portfolio'),
          toolbarLabel,
        )}
        showTooltip={false}
        onClick={focusPicker}
      >
        <span className="lumen-portfolio-toolbar-template">{toolbarLabel}</span>
      </ToolbarButton>
      {ids.length > 0 && !isOneOfSeveral && (
        <MediaButton
          ids={ids}
          onSelect={setMedia}
          render={(open: () => void): ReactNode => (
            <ToolbarButton onClick={open}>
              {__('Edit images', 'lumen-portfolio')}
            </ToolbarButton>
          )}
        />
      )}
    </BlockControls>
  )

  const saveAs = isSavingAs && (
    <SaveAsTemplate
      initialName={freeName(
        linkedName === undefined
          ? __('New template', 'lumen-portfolio')
          : sprintf(
              /* translators: %s: template name. */
              __('Copy of %s', 'lumen-portfolio'),
              linkedName,
            ),
        (templates ?? []).map(({ name }) => name),
      )}
      settings={settingsForNewTemplate(attributes, template, limits)}
      onSaved={savedAs}
      onClose={(): void => setIsSavingAs(false)}
    />
  )

  const templateNotice =
    link.kind === 'failed' ? (
      <TemplatesFailedNotice onRetry={(): void => retry('block')} />
    ) : link.kind === 'missing' ? (
      <MissingTemplateNotice
        onChoose={focusPicker}
        onKeepWithout={keepWithoutTemplate}
      />
    ) : null

  if (ids.length === 0) {
    return (
      <div {...blockProps}>
        {inspector}
        {controls}
        {templateNotice}
        <NewGallery
          link={link}
          onSelect={setMedia}
          onChooseTemplate={focusPicker}
        />
      </div>
    )
  }

  return (
    <div {...blockProps}>
      {inspector}
      {controls}
      {saveAs}
      {templateNotice}
      {failed && (
        <Notice
          status="error"
          isDismissible={false}
          className="lumen-portfolio-gallery-notice"
        >
          {__(
            'The images couldn’t be loaded. Reload the editor to try again.',
            'lumen-portfolio',
          )}
        </Notice>
      )}
      {missing.length > 0 && (
        <MissingMediaNotice count={missing.length} onRemove={removeMissing} />
      )}
      <GalleryGrid
        shown={link.kind === 'loading' ? null : shown}
        count={ids.length}
      />
    </div>
  )
}
