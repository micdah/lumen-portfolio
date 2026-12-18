import { expect, test } from '../support/fixtures.ts'
import { gridLayout } from '../support/layout.ts'
import {
  createPage,
  deleteAttachment,
  galleryBlock,
  uploadImage,
} from '../support/wordpress.ts'

const GALLERY = '.wp-block-lumen-portfolio-gallery'
const GRID = '.wp-block-lumen-portfolio-gallery__grid'

test('renders the images in their manual order, linking to the full files', async ({
  page,
  visitor,
}) => {
  const landscape = await uploadImage(page, { width: 1500, height: 1000 })
  const portrait = await uploadImage(page, { width: 1000, height: 1500 })
  const square = await uploadImage(page, { width: 1200, height: 1200 })
  const created = await createPage(
    page,
    galleryBlock({ media: [portrait.id, landscape.id, square.id] }),
  )

  await visitor.goto(created.link)

  const links = visitor.locator(`${GRID} > li > a`)
  await expect(links).toHaveCount(3)
  const expected = [portrait, landscape, square]
  for (const [index, image] of expected.entries()) {
    await expect(links.nth(index)).toHaveAttribute('href', image.url)
    await expect(links.nth(index).getByRole('img')).toHaveAttribute(
      'alt',
      image.alt,
    )
  }
})

test('images load lazily, with srcset and sizes for the cropped tile', async ({
  page,
  visitor,
}) => {
  const landscape = await uploadImage(page, { width: 1500, height: 1000 })
  const portrait = await uploadImage(page, { width: 1000, height: 1500 })
  const created = await createPage(
    page,
    galleryBlock({ media: [landscape.id, portrait.id] }),
  )

  await visitor.goto(created.link)

  const images = visitor.locator(`${GRID} img`)
  await expect(images).toHaveCount(2)
  for (const image of await images.all()) {
    await expect(image).toHaveAttribute('loading', 'lazy')
    await expect(image).toHaveAttribute('decoding', 'async')
    await expect(image).toHaveAttribute('srcset', /\d+w,/)
  }
  // The theme bounds the gallery at its content width, where 3 columns fit.
  // A landscape image covers a square tile at 1.5 × the tile width.
  const landscapeSizes = await images.nth(0).getAttribute('sizes')
  const portraitSizes = await images.nth(1).getAttribute('sizes')
  const content = Number(
    /^\(min-width: (\d+)px\)/.exec(landscapeSizes ?? '')?.[1],
  )
  expect(content).toBeGreaterThanOrEqual(3 * 140)
  expect(landscapeSizes).toBe(
    `(min-width: ${content}px) ${round((content / 3) * 1.5)}px, (max-width: 420px) 420px, 50vw`,
  )
  expect(portraitSizes).toBe(
    `(min-width: ${content}px) ${round(content / 3)}px, (max-width: 420px) 280px, 33.33vw`,
  )
})

/** Formats like the plugin: at most two decimals, no trailing zeros. */
function round(value: number): string {
  return String(Number(value.toFixed(2)))
}

test('a click on a tile opens the full image', async ({ page, visitor }) => {
  const image = await uploadImage(page)
  const created = await createPage(page, galleryBlock({ media: [image.id] }))

  await visitor.goto(created.link)
  await visitor.locator(`${GRID} a`).click()

  await expect(visitor).toHaveURL(image.url)
})

test('uses the plugin defaults when nothing is stored', async ({
  page,
  visitor,
}) => {
  const images = [await uploadImage(page), await uploadImage(page)]
  const created = await createPage(
    page,
    galleryBlock({ media: images.map((image) => image.id) }),
  )
  await visitor.setViewportSize({ width: 1280, height: 900 })

  await visitor.goto(created.link)

  const layout = await gridLayout(visitor.locator(GRID))
  expect(layout.columns).toBe(3)
  expect(layout.columnGap).toBe(16)
  expect(layout.rowGap).toBe(16)
  expect(layout.tile.height).toBeCloseTo(layout.tile.width, 0)
})

test('applies stored columns and gap, clamped to their range', async ({
  page,
  visitor,
}) => {
  const image = await uploadImage(page)
  const stored = await createPage(
    page,
    galleryBlock({ media: [image.id], columns: 4, gap: 4 }),
  )
  const outOfRange = await createPage(
    page,
    galleryBlock({ media: [image.id], columns: 40, gap: 100 }),
  )
  await visitor.setViewportSize({ width: 1280, height: 900 })

  await visitor.goto(stored.link)
  let layout = await gridLayout(visitor.locator(GRID))
  expect(layout.columns).toBe(4)
  expect(layout.columnGap).toBe(4)

  await visitor.goto(outOfRange.link)
  layout = await gridLayout(visitor.locator(GRID))
  expect(layout.columnGap).toBe(64)
  await expect(visitor.locator(GALLERY)).toHaveAttribute(
    'style',
    /--lumen-portfolio-columns:8;/,
  )
})

test('drops columns on a narrow screen so tiles stay large enough', async ({
  page,
  visitor,
}) => {
  const images = [
    await uploadImage(page),
    await uploadImage(page),
    await uploadImage(page),
  ]
  const created = await createPage(
    page,
    galleryBlock({ media: images.map((image) => image.id), columns: 6 }),
  )
  await visitor.setViewportSize({ width: 390, height: 844 })

  await visitor.goto(created.link)

  const layout = await gridLayout(visitor.locator(GRID))
  expect(layout.columns).toBeLessThan(6)
  expect(layout.tile.width).toBeGreaterThanOrEqual(140)
  expect(layout.tile.height).toBeCloseTo(layout.tile.width, 0)
})

test('skips images deleted from the media library', async ({
  page,
  visitor,
}) => {
  const kept = await uploadImage(page)
  const deleted = await uploadImage(page)
  const created = await createPage(
    page,
    galleryBlock({ media: [deleted.id, kept.id] }),
  )
  await deleteAttachment(page, deleted.id)

  await visitor.goto(created.link)

  const links = visitor.locator(`${GRID} a`)
  await expect(links).toHaveCount(1)
  await expect(links).toHaveAttribute('href', kept.url)
})

test('renders nothing without images to show', async ({ page, visitor }) => {
  const deleted = await uploadImage(page)
  const empty = await createPage(page, galleryBlock())
  const allDeleted = await createPage(
    page,
    galleryBlock({ media: [deleted.id] }),
  )
  await deleteAttachment(page, deleted.id)

  for (const created of [empty, allDeleted]) {
    const response = await visitor.goto(created.link)
    expect(response?.status()).toBe(200)
    await expect(visitor.locator('main')).toBeVisible()
    await expect(visitor.locator(GALLERY)).toHaveCount(0)
  }
})

test('names the link after the image title when it has no alt text', async ({
  page,
  visitor,
}) => {
  const image = await uploadImage(page, {
    alt: '',
    title: 'Fog over the fjord',
  })
  const created = await createPage(page, galleryBlock({ media: [image.id] }))

  await visitor.goto(created.link)

  await expect(
    visitor.getByRole('link', { name: 'Fog over the fjord' }),
  ).toBeVisible()
})

test('tiles are reachable by keyboard and show their focus', async ({
  page,
  visitor,
}) => {
  const images = [await uploadImage(page), await uploadImage(page)]
  const created = await createPage(
    page,
    galleryBlock({ media: images.map((image) => image.id) }),
  )

  await visitor.goto(created.link)
  const links = visitor.locator(`${GRID} a`)
  await links.first().focus()
  await visitor.keyboard.press('Tab')

  await expect(links.nth(1)).toBeFocused()
  await expect(links.nth(1)).toHaveCSS('outline-style', 'solid')
})

test('the page loads no script from the plugin', async ({ page, visitor }) => {
  const image = await uploadImage(page)
  const created = await createPage(page, galleryBlock({ media: [image.id] }))

  await visitor.goto(created.link)

  await expect(visitor.locator(`${GRID} a`)).toHaveCount(1)
  await expect(
    visitor.locator('script[src*="/plugins/lumen-portfolio/"]'),
  ).toHaveCount(0)
})

test('wide and full alignment give the gallery more room', async ({
  page,
  visitor,
}) => {
  const image = await uploadImage(page, { width: 1500, height: 1000 })
  const withAlign = (align?: string): string =>
    `<!-- wp:paragraph --><p>Intro</p><!-- /wp:paragraph -->\n${galleryBlock({
      media: [image.id],
      ...(align === undefined ? {} : { align }),
    })}`
  const none = await createPage(page, withAlign())
  const wide = await createPage(page, withAlign('wide'))
  const full = await createPage(page, withAlign('full'))
  await visitor.setViewportSize({ width: 1800, height: 900 })
  const gallery = visitor.locator(GALLERY)
  const sizes = visitor.locator(`${GRID} img`)

  await visitor.goto(none.link)
  const contentWidth = Math.round(
    (await visitor.getByText('Intro').boundingBox())?.width ?? 0,
  )
  expect(Math.round((await gallery.boundingBox())?.width ?? 0)).toBe(
    contentWidth,
  )
  await expect(sizes).toHaveAttribute(
    'sizes',
    new RegExp(`^\\(min-width: ${contentWidth}px\\)`),
  )

  await visitor.goto(wide.link)
  await expect(gallery).toHaveClass(/\balignwide\b/)
  const wideWidth = Math.round((await gallery.boundingBox())?.width ?? 0)
  expect(wideWidth).toBeGreaterThan(contentWidth)
  await expect(sizes).toHaveAttribute(
    'sizes',
    new RegExp(`^\\(min-width: ${wideWidth}px\\)`),
  )

  await visitor.goto(full.link)
  await expect(gallery).toHaveClass(/\balignfull\b/)
  const viewportWidth = await visitor.evaluate(
    () => document.documentElement.clientWidth,
  )
  expect(Math.round((await gallery.boundingBox())?.width ?? 0)).toBe(
    viewportWidth,
  )
  await expect(sizes).not.toHaveAttribute('sizes', /min-width/)
})
