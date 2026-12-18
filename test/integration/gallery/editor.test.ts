import { editedContent, openEditor } from '../support/editor.ts'
import { expect, test } from '../support/fixtures.ts'
import { gridLayout } from '../support/layout.ts'
import {
  createPage,
  createUser,
  deleteAttachment,
  galleryBlock,
  logIn,
  uploadImage,
} from '../support/wordpress.ts'

const BLOCK = '[data-type="lumen-portfolio/gallery"]'
const GRID = '.wp-block-lumen-portfolio-gallery__grid'

test('a new gallery asks for photos', async ({ page }) => {
  const created = await createPage(
    page,
    '<!-- wp:paragraph --><p>Iceland 2026</p><!-- /wp:paragraph -->',
    'draft',
  )
  const canvas = await openEditor(page, created.id)

  await page.getByRole('button', { name: 'Block Inserter' }).click()
  await page.getByRole('searchbox', { name: 'Search' }).fill('Lumen Gallery')
  await page.getByRole('option', { name: 'Lumen Gallery' }).click()

  const block = canvas.locator(BLOCK)
  await expect(block.getByText('Choose the photos to show.')).toBeVisible()
  await expect(
    block.getByRole('button', { name: 'Select from media' }),
  ).toBeVisible()
  await expect(block.getByText('Or drop images here.')).toBeVisible()
  expect(await editedContent(page)).toContain(
    '<!-- wp:lumen-portfolio/gallery /-->',
  )
})

test('photos chosen in the media dialog fill the grid', async ({ page }) => {
  const first = await uploadImage(page)
  const second = await uploadImage(page)
  const created = await createPage(page, galleryBlock(), 'draft')
  const canvas = await openEditor(page, created.id)

  await canvas.getByRole('button', { name: 'Select from media' }).click()
  const dialog = page.getByRole('dialog')
  for (const image of [first, second]) {
    await dialog
      .getByRole('searchbox', { name: 'Search media' })
      .fill(image.title)
    await dialog.locator(`li.attachment[data-id="${image.id}"]`).click()
  }
  await dialog.getByRole('button', { name: 'Create a new gallery' }).click()
  await dialog.getByRole('button', { name: 'Insert gallery' }).click()

  await expect(canvas.locator(`${GRID} img`)).toHaveCount(2)
  expect(await editedContent(page)).toContain(
    `"media":[${first.id},${second.id}]`,
  )
})

test('a changed setting is stored, marked and can be reset', async ({
  page,
}) => {
  const image = await uploadImage(page)
  const created = await createPage(
    page,
    galleryBlock({ media: [image.id] }),
    'draft',
  )
  const canvas = await openEditor(page, created.id)
  // WordPress 7.1 turns off pointer events on images in the editor.
  await canvas.locator(`${GRID} li`).click()

  const settings = page.getByRole('region', { name: 'Editor settings' })
  const columns = settings.getByRole('spinbutton', { name: 'Columns' })
  await columns.fill('4')
  await expect(canvas.locator(BLOCK)).toHaveAttribute(
    'style',
    /--lumen-portfolio-columns:\s*4/,
  )
  expect(await editedContent(page)).toContain('"columns":4')
  await expect(
    settings.getByRole('button', { name: 'Reset Columns' }),
  ).toBeVisible()

  // Back to the plugin default: the override goes away.
  await settings
    .getByRole('spinbutton', { name: 'Columns (changed)' })
    .fill('3')
  await expect(
    settings.getByRole('button', { name: 'Reset Columns' }),
  ).toHaveCount(0)
  expect(await editedContent(page)).not.toContain('"columns"')

  const gap = settings.getByRole('spinbutton', { name: 'Gap' })
  await gap.fill('8')
  await expect(
    settings.getByRole('button', { name: 'Reset Gap' }),
  ).toBeVisible()
  expect(await editedContent(page)).toContain('"gap":8')
  await settings.getByRole('button', { name: 'Reset Gap' }).click()
  // The reset button goes away, so focus stays in the setting.
  await expect(settings.getByRole('spinbutton', { name: 'Gap' })).toBeFocused()
  await expect(settings.getByRole('spinbutton', { name: 'Gap' })).toHaveValue(
    '16',
  )
  expect(await editedContent(page)).not.toContain('"gap"')
})

test('a deleted image is reported and can be removed', async ({ page }) => {
  const kept = await uploadImage(page)
  const deleted = await uploadImage(page)
  const created = await createPage(
    page,
    galleryBlock({ media: [kept.id, deleted.id] }),
    'draft',
  )
  await deleteAttachment(page, deleted.id)
  const canvas = await openEditor(page, created.id)

  const block = canvas.locator(BLOCK)
  await expect(
    block.getByText('1 image is no longer in the media library'),
  ).toBeVisible()
  await expect(block.locator(`${GRID} img`)).toHaveCount(1)
  // The block keeps the id until someone removes it.
  expect(await editedContent(page)).toContain(
    `"media":[${kept.id},${deleted.id}]`,
  )

  await block
    .getByRole('button', { name: 'Remove it from this gallery' })
    .click()

  await expect(
    block.getByText('1 image is no longer in the media library'),
  ).toHaveCount(0)
  expect(await editedContent(page)).toContain(`"media":[${kept.id}]`)
})

test('the editor preview lays out like the site', async ({ page, visitor }) => {
  const images = await Promise.all(
    Array.from({ length: 5 }, () => uploadImage(page)),
  )
  const created = await createPage(
    page,
    galleryBlock({
      media: images.map((image) => image.id),
      columns: 2,
      gap: 24,
    }),
  )
  await page.setViewportSize({ width: 1440, height: 900 })
  await visitor.setViewportSize({ width: 1280, height: 900 })

  const canvas = await openEditor(page, created.id)
  await expect(canvas.locator(`${GRID} img`)).toHaveCount(5)
  const editor = await gridLayout(canvas.locator(GRID))

  await visitor.goto(created.link)
  const site = await gridLayout(visitor.locator(GRID))

  for (const layout of [editor, site]) {
    expect(layout.columns).toBe(2)
    expect(layout.columnGap).toBe(24)
    expect(layout.rowGap).toBe(24)
    expect(layout.tile.height).toBeCloseTo(layout.tile.width, 0)
    expect(layout.tile.width).toBeCloseTo((layout.width - 24) / 2, 0)
  }
})

test('the toolbar sets wide or full alignment', async ({ page }) => {
  const image = await uploadImage(page)
  const created = await createPage(
    page,
    galleryBlock({ media: [image.id] }),
    'draft',
  )
  const canvas = await openEditor(page, created.id)
  // WordPress 7.1 turns off pointer events on images in the editor.
  await canvas.locator(`${GRID} li`).click()

  await page.getByRole('button', { name: 'Align' }).click()
  await page.getByRole('menuitemradio', { name: 'Wide width' }).click()

  await expect(canvas.locator(BLOCK)).toHaveClass(/\balignwide\b/)
  expect(await editedContent(page)).toContain('"align":"wide"')
})

test('an image the author may not read is not reported as deleted', async ({
  page,
  browser,
  baseURL,
}) => {
  const author = await createUser(page, 'author')
  const privatePost = await createPage(page, '', 'private', 'posts')
  const hidden = await uploadImage(page, { attachedTo: privatePost.id })
  const visible = await uploadImage(page)
  const deleted = await uploadImage(page)
  await deleteAttachment(page, deleted.id)

  const context = await browser.newContext({ baseURL })
  const authorPage = await context.newPage()
  await logIn(authorPage, author)
  const draft = await createPage(
    authorPage,
    galleryBlock({ media: [visible.id, hidden.id, deleted.id] }),
    'draft',
    'posts',
  )
  const canvas = await openEditor(authorPage, draft.id)

  // Every id is checked before the notice shows, so its count settles it.
  const block = canvas.locator(BLOCK)
  await expect(
    block.getByText('1 image is no longer in the media library'),
  ).toBeVisible()
  await block
    .getByRole('button', { name: 'Remove it from this gallery' })
    .click()
  expect(await editedContent(authorPage)).toContain(
    `"media":[${visible.id},${hidden.id}]`,
  )
  await context.close()
})
