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
import { useSelect } from '@wordpress/data'
import { useEffect, useRef, useState } from '@wordpress/element'
import { __, _n, sprintf } from '@wordpress/i18n'
import type { CSSProperties, ReactElement, ReactNode } from 'react'
import { OverridableRangeControl } from '../components/OverridableRangeControl.tsx'
import { GalleryGrid } from './GalleryGrid.tsx'
import { icon } from './icon.tsx'
import { useGalleryMedia } from './media.ts'
import {
  type GalleryAttributes,
  type GalleryLimits,
  overrideFor,
  parseLimits,
  type ResolvedLayout,
  resolveLayout,
} from './settings.ts'

declare global {
  interface Window {
    lumenPortfolio?: { gallery?: unknown }
  }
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

function layoutStyle(layout: ResolvedLayout): CSSProperties {
  return {
    '--lumen-portfolio-columns': layout.columns,
    '--lumen-portfolio-gap': `${layout.gap}px`,
  } as CSSProperties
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

function NewGallery({
  onSelect,
}: {
  onSelect: (ids: number[] | undefined) => void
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
      instructions={__('Choose the photos to show.', 'lumen-portfolio')}
      className="lumen-portfolio-gallery-placeholder"
    >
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
        {isUploading && (
          <p className="lumen-portfolio-gallery-placeholder__hint">
            <Spinner />
            {__('Uploading…', 'lumen-portfolio')}
          </p>
        )}
        {!isUploading && mediaUpload !== undefined && (
          <p className="lumen-portfolio-gallery-placeholder__hint">
            {__('Or drop images here.', 'lumen-portfolio')}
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

export function Edit({
  attributes,
  setAttributes,
}: BlockEditProps<GalleryAttributes>): ReactElement {
  const limits = galleryLimits()
  const ids = attributes.media ?? []
  const { shown, missing, failed } = useGalleryMedia(ids)
  const layout = resolveLayout(attributes, limits)
  const blockProps = useBlockProps({ style: layoutStyle(layout) })

  const setMedia = (media: number[] | undefined): void =>
    setAttributes({ media })
  const removeMissing = (): void => {
    const kept = ids.filter((id) => !missing.includes(id))
    setMedia(kept.length > 0 ? kept : undefined)
  }

  const inspector = (
    <InspectorControls>
      <PanelBody title={__('Source', 'lumen-portfolio')}>
        <p>{sourceSummary(shown?.length ?? ids.length)}</p>
        <MediaButton
          ids={ids}
          onSelect={setMedia}
          render={(open: () => void): ReactNode => (
            <Button __next40pxDefaultSize variant="secondary" onClick={open}>
              {__('Edit images', 'lumen-portfolio')}
            </Button>
          )}
        />
      </PanelBody>
      {ids.length > 0 && (
        <PanelBody title={__('Layout', 'lumen-portfolio')}>
          <OverridableRangeControl
            label={__('Columns', 'lumen-portfolio')}
            value={
              attributes.columns === undefined ? undefined : layout.columns
            }
            inherited={limits.columns.default}
            min={limits.columns.min}
            max={limits.columns.max}
            help={__(
              'Fewer columns show on narrow screens, so photos stay large enough to see. Wide and Full width give the gallery more room.',
              'lumen-portfolio',
            )}
            onChange={(value: number | undefined): void =>
              setAttributes({ columns: overrideFor(value, limits.columns) })
            }
          />
          <OverridableRangeControl
            label={__('Gap', 'lumen-portfolio')}
            value={attributes.gap === undefined ? undefined : layout.gap}
            inherited={limits.gap.default}
            min={limits.gap.min}
            max={limits.gap.max}
            unit="px"
            onChange={(value: number | undefined): void =>
              setAttributes({ gap: overrideFor(value, limits.gap) })
            }
          />
        </PanelBody>
      )}
    </InspectorControls>
  )

  if (ids.length === 0) {
    return (
      <div {...blockProps}>
        {inspector}
        <NewGallery onSelect={setMedia} />
      </div>
    )
  }

  return (
    <div {...blockProps}>
      {inspector}
      <BlockControls group="other">
        <MediaButton
          ids={ids}
          onSelect={setMedia}
          render={(open: () => void): ReactNode => (
            <ToolbarButton onClick={open}>
              {__('Edit images', 'lumen-portfolio')}
            </ToolbarButton>
          )}
        />
      </BlockControls>
      {failed && (
        <Notice status="error" isDismissible={false}>
          {__(
            'The images couldn’t be loaded. Reload the editor to try again.',
            'lumen-portfolio',
          )}
        </Notice>
      )}
      {missing.length > 0 && (
        <MissingMediaNotice count={missing.length} onRemove={removeMissing} />
      )}
      <GalleryGrid shown={shown} count={ids.length} />
    </div>
  )
}
