import { randomUUID } from 'node:crypto'
import { expect, test } from '../support/fixtures.ts'
import {
  createPage,
  createTemplate,
  galleryBlock,
  updateTemplate,
  uploadImage,
} from '../support/wordpress.ts'

const GALLERY = '.wp-block-lumen-portfolio-gallery'

test('a gallery renders with its template and follows changes to it', async ({
  page,
  visitor,
}) => {
  const image = await uploadImage(page)
  const template = await createTemplate(page, {
    settings: { columns: 4, gap: 24 },
  })
  const created = await createPage(
    page,
    galleryBlock({ media: [image.id], template: template.key, gap: 4 }),
  )

  await visitor.goto(created.link)
  const gallery = visitor.locator(GALLERY)
  // The block's own gap wins over the template's.
  await expect(gallery).toHaveAttribute(
    'style',
    /--lumen-portfolio-columns:4;--lumen-portfolio-gap:4px/,
  )

  // The page isn't saved again; the template change shows on its own, and a
  // new name doesn't break the link.
  await updateTemplate(
    page,
    template.key,
    { columns: 2 },
    `${template.name} renamed`,
  )
  await visitor.reload()
  await expect(gallery).toHaveAttribute(
    'style',
    /--lumen-portfolio-columns:2;--lumen-portfolio-gap:4px/,
  )
})

test('a missing template renders the block’s settings over the plugin defaults', async ({
  page,
  visitor,
}) => {
  const image = await uploadImage(page)
  const created = await createPage(
    page,
    galleryBlock({ media: [image.id], template: randomUUID(), gap: 4 }),
  )

  const response = await visitor.goto(created.link)

  expect(response?.status()).toBe(200)
  await expect(visitor.locator(`${GALLERY} img`)).toHaveCount(1)
  await expect(visitor.locator(GALLERY)).toHaveAttribute(
    'style',
    /--lumen-portfolio-columns:3;--lumen-portfolio-gap:4px/,
  )
})
