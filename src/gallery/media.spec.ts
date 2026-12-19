import { describe, expect, it, vi } from 'vitest'

vi.mock('@wordpress/core-data', () => ({ useEntityRecords: vi.fn() }))
vi.mock('@wordpress/api-fetch', () => ({ default: vi.fn() }))

const { deletedIds, partitionMedia, previewUrl } = await import('./media.ts')

function record(id: number, mime_type = 'image/jpeg') {
  return { id, alt_text: '', mime_type, source_url: `/full-${id}.jpg` }
}

describe('partitionMedia', () => {
  it('keeps the block order, not the order of the records', () => {
    const { shown } = partitionMedia(
      [3, 1, 2],
      [record(1), record(2), record(3)],
    )
    expect(shown.map((media) => media.id)).toEqual([3, 1, 2])
  })

  it('reports ids the query did not return', () => {
    const { shown, absent } = partitionMedia([1, 5, 2], [record(1), record(2)])
    expect(shown.map((media) => media.id)).toEqual([1, 2])
    expect(absent).toEqual([5])
  })

  it('leaves out attachments that are not images, without reporting them', () => {
    const { shown, absent } = partitionMedia(
      [1, 2],
      [record(1), record(2, 'video/mp4')],
    )
    expect(shown.map((media) => media.id)).toEqual([1])
    expect(absent).toEqual([])
  })
})

describe('deletedIds', () => {
  it('counts only ids the REST API cannot find as deleted', async () => {
    const statuses: Record<number, number> = { 1: 404, 2: 403, 3: 401, 4: 0 }
    const deleted = await deletedIds(
      [1, 2, 3, 4],
      async (id) => statuses[id] ?? 200,
    )
    expect(deleted).toEqual([1])
  })
})

describe('previewUrl', () => {
  it('uses the large size when there is one', () => {
    const media = {
      ...record(1),
      media_details: { sizes: { large: { source_url: '/large-1.jpg' } } },
    }
    expect(previewUrl(media)).toBe('/large-1.jpg')
  })

  it('falls back to the original for small images', () => {
    expect(previewUrl(record(1))).toBe('/full-1.jpg')
  })
})
