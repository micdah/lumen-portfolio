import apiFetch from '@wordpress/api-fetch'
import { useEntityRecords } from '@wordpress/core-data'
import { useEffect, useState } from '@wordpress/element'

/** The fields of a media REST record that the preview uses. */
export interface MediaRecord {
  id: number
  alt_text: string
  mime_type: string
  source_url: string
  media_details?: {
    sizes?: Record<string, { source_url: string } | undefined>
  }
}

export interface GalleryMedia {
  /** Records still in the library, in the block's order; null while loading. */
  shown: MediaRecord[] | null
  /** Ids whose attachment was deleted from the media library. */
  missing: number[]
  /** Whether the records couldn't be loaded. */
  failed: boolean
}

/** Resolves to the HTTP status of one attachment's REST request. */
export type StatusFetcher = (id: number) => Promise<number>

const FIELDS = 'id,alt_text,mime_type,source_url,media_details'

/**
 * Splits the block's ids into images to show and ids the media query didn't
 * return. Records that aren't images are left out without a warning, as the
 * server does.
 */
export function partitionMedia(
  ids: number[],
  records: MediaRecord[],
): { shown: MediaRecord[]; absent: number[] } {
  const byId = new Map(records.map((record) => [record.id, record]))
  const shown: MediaRecord[] = []
  const absent: number[] = []
  for (const id of ids) {
    const record = byId.get(id)
    if (record === undefined) {
      absent.push(id)
    } else if (record.mime_type.startsWith('image/')) {
      shown.push(record)
    }
  }
  return { shown, absent }
}

/**
 * The ids whose attachment no longer exists. An id the media query left out
 * may only be unreadable for this user, such as an image attached to someone
 * else's private post, so only a "not found" counts as deleted.
 */
export async function deletedIds(
  ids: number[],
  status: StatusFetcher,
): Promise<number[]> {
  const statuses = await Promise.all(ids.map(status))
  return ids.filter((_, index) => statuses[index] === 404)
}

async function attachmentStatus(id: number): Promise<number> {
  try {
    await apiFetch({
      path: `/wp/v2/media/${id}?context=view&_fields=id`,
      parse: false,
    })
    return 200
  } catch (error) {
    // With `parse: false`, a failed request rejects with its Response.
    return error instanceof Response ? error.status : 0
  }
}

/** The deleted ids among `absent`, or null while they are being checked. */
function useDeletedIds(absent: number[]): number[] | null {
  const key = absent.join(',')
  const [checked, setChecked] = useState<{
    key: string
    deleted: number[]
  } | null>(null)

  useEffect((): (() => void) | undefined => {
    if (key === '') {
      return undefined
    }
    let isCurrent = true
    deletedIds(key.split(',').map(Number), attachmentStatus).then(
      (deleted: number[]): void => {
        if (isCurrent) {
          setChecked({ key, deleted })
        }
      },
    )
    return (): void => {
      isCurrent = false
    }
  }, [key])

  if (key === '') {
    return []
  }
  return checked?.key === key ? checked.deleted : null
}

/** The preview's image: the `large` size, as on the site, or the original. */
export function previewUrl(record: MediaRecord): string {
  return record.media_details?.sizes?.large?.source_url ?? record.source_url
}

export function useGalleryMedia(ids: number[]): GalleryMedia {
  // Sorted, so reordering in the media dialog reuses the cached query.
  const include = [...new Set(ids)].sort((a, b) => a - b)
  const { records, hasResolved } = useEntityRecords<MediaRecord>(
    'postType',
    'attachment',
    { include, per_page: -1, context: 'view', _fields: FIELDS },
    { enabled: include.length > 0 },
  )
  const loaded =
    include.length > 0 && hasResolved && records !== null ? records : null
  const partition = loaded === null ? null : partitionMedia(ids, loaded)
  const deleted = useDeletedIds(partition?.absent ?? [])

  if (include.length === 0) {
    return { shown: [], missing: [], failed: false }
  }
  if (!hasResolved) {
    return { shown: null, missing: [], failed: false }
  }
  // A resolved query without records is a failed request.
  if (partition === null) {
    return { shown: null, missing: [], failed: true }
  }
  return { shown: partition.shown, missing: deleted ?? [], failed: false }
}
