import { randomUUID } from 'node:crypto'
import type { FrameLocator, Locator, Page } from '@playwright/test'
import {
  editedContent,
  isTemplateList,
  openEditor,
  returnToTab,
} from '../support/editor.ts'
import { expect, test } from '../support/fixtures.ts'
import {
  createPage,
  createTemplate,
  createUser,
  galleryBlock,
  logIn,
  readTemplate,
  updateTemplate,
  uploadImage,
} from '../support/wordpress.ts'

const BLOCK = '[data-type="lumen-portfolio/gallery"]'
const GRID = '.wp-block-lumen-portfolio-gallery__grid'
const SNACKBAR = '.components-snackbar'

/** Opens a draft with one gallery block and selects it. */
async function editGallery(
  page: Page,
  attributes: Record<string, unknown>,
): Promise<FrameLocator> {
  const image = await uploadImage(page)
  // A post, so authors can create it too.
  const created = await createPage(
    page,
    galleryBlock({ media: [image.id], ...attributes }),
    'draft',
    'posts',
  )
  const canvas = await openEditor(page, created.id)
  // WordPress 7.1 turns off pointer events on images in the editor.
  await canvas.locator(`${GRID} li`).click()
  return canvas
}

function inspector(page: Page): Locator {
  return page.getByRole('region', { name: 'Editor settings' })
}

test('a linked gallery inherits its template and marks only its overrides', async ({
  page,
}) => {
  const template = await createTemplate(page, {
    settings: { columns: 4, gap: 24 },
  })
  const canvas = await editGallery(page, { template: template.key })
  const settings = inspector(page)

  await expect(canvas.locator(BLOCK)).toHaveAttribute(
    'style',
    /--lumen-portfolio-columns:\s*4/,
  )
  await expect(
    settings.getByRole('spinbutton', { name: 'Columns' }),
  ).toHaveValue('4')
  await expect(
    settings.getByRole('button', { name: 'Reset Columns' }),
  ).toHaveCount(0)

  await settings.getByRole('spinbutton', { name: 'Columns' }).fill('2')
  await expect(settings.getByText('1 setting overridden')).toBeVisible()
  expect(await editedContent(page)).toContain('"columns":2')

  // Back to the template's value: the override goes away.
  await settings
    .getByRole('spinbutton', { name: 'Columns (changed)' })
    .fill('4')
  await expect(settings.getByText('1 setting overridden')).toHaveCount(0)
  expect(await editedContent(page)).not.toContain('"columns"')

  await settings.getByRole('spinbutton', { name: 'Gap' }).fill('8')
  await settings.getByRole('spinbutton', { name: 'Columns' }).fill('6')
  await expect(settings.getByText('2 settings overridden')).toBeVisible()
  await settings.getByRole('button', { name: 'Reset all' }).click()
  await expect(settings.getByRole('spinbutton', { name: 'Gap' })).toHaveValue(
    '24',
  )
  const content = await editedContent(page)
  expect(content).not.toContain('"gap"')
  expect(content).not.toContain('"columns"')
})

test('switching template keeps the overrides that still differ', async ({
  page,
}) => {
  const first = await createTemplate(page, { settings: { columns: 4 } })
  const second = await createTemplate(page, { settings: { columns: 3 } })
  await editGallery(page, { template: first.key, columns: 3, gap: 8 })

  await inspector(page)
    .getByRole('combobox', { name: 'Use template' })
    .selectOption({ label: second.name })

  await expect(
    page
      .locator(SNACKBAR)
      .getByText(`Now using ${second.name}. Your 1 changed setting is kept.`),
  ).toBeVisible()
  const content = await editedContent(page)
  expect(content).toContain(`"template":"${second.key}"`)
  expect(content).toContain('"gap":8')
  expect(content).not.toContain('"columns"')

  await page
    .locator(SNACKBAR)
    .filter({ hasText: `Now using ${second.name}.` })
    .getByRole('button', { name: 'Undo' })
    .click()
  const undone = await editedContent(page)
  expect(undone).toContain(`"template":"${first.key}"`)
  expect(undone).toContain('"columns":3')
})

test('unlinking keeps the gallery’s look and can be undone', async ({
  page,
}) => {
  const template = await createTemplate(page, { settings: { columns: 5 } })
  const canvas = await editGallery(page, { template: template.key, gap: 4 })

  await inspector(page).getByRole('button', { name: 'Unlink' }).click()

  let content = await editedContent(page)
  expect(content).toContain('"template":""')
  expect(content).toContain('"columns":5')
  expect(content).toContain('"gap":4')
  await expect(canvas.locator(BLOCK)).toHaveAttribute(
    'style',
    /--lumen-portfolio-columns:\s*5/,
  )

  await page
    .locator(SNACKBAR)
    .filter({ hasText: `Unlinked from ${template.name}.` })
    .getByRole('button', { name: 'Undo' })
    .click()
  content = await editedContent(page)
  expect(content).toContain(`"template":"${template.key}"`)
  expect(content).not.toContain('"columns"')
})

test('saving as a new template links the gallery to it', async ({ page }) => {
  await editGallery(page, { columns: 5 })
  const name = `Lumen template ${randomUUID()}`

  await inspector(page)
    .getByRole('button', { name: 'Save as new template' })
    .click()
  const dialog = page.getByRole('dialog', { name: 'Save as new template' })
  await expect(dialog.getByRole('textbox', { name: 'Name' })).toHaveValue(
    'New template',
  )
  await dialog.getByRole('textbox', { name: 'Name' }).fill('')
  await dialog.getByRole('button', { name: 'Save template' }).click()
  await expect(dialog.getByText('Enter a name for the template.')).toBeVisible()
  const taken = await createTemplate(page)
  await dialog.getByRole('textbox', { name: 'Name' }).fill(taken.name)
  await dialog.getByRole('button', { name: 'Save template' }).click()
  await expect(
    dialog.getByText(`There is already a template named “${taken.name}”.`),
  ).toBeVisible()
  await dialog.getByRole('textbox', { name: 'Name' }).fill(name)
  await dialog.getByRole('button', { name: 'Save template' }).click()

  await expect(
    page
      .locator(SNACKBAR)
      .getByText(`Saved as “${name}”. This gallery now links to it.`),
  ).toBeVisible()
  const content = await editedContent(page)
  expect(content).not.toContain('"columns"')
  const key = /"template":"([0-9a-f-]{36})"/.exec(content)?.[1] ?? ''
  const saved = await readTemplate(page, key)
  expect(saved?.name).toBe(name)
  expect(saved?.settings).toEqual({ columns: 5 })
})

test('a missing template is reported, and the gallery can keep its settings', async ({
  page,
}) => {
  const canvas = await editGallery(page, {
    template: randomUUID(),
    columns: 5,
  })
  const block = canvas.locator(BLOCK)

  await expect(
    block.getByText('This gallery’s template wasn’t found'),
  ).toBeVisible()
  await expect(block).toHaveAttribute('style', /--lumen-portfolio-columns:\s*5/)
  await expect(block).toHaveAttribute('style', /--lumen-portfolio-gap:\s*16px/)

  await block.getByRole('button', { name: 'Keep without template' }).click()
  await expect(
    block.getByText('This gallery’s template wasn’t found'),
  ).toHaveCount(0)
  const content = await editedContent(page)
  expect(content).toContain('"template":""')
  expect(content).toContain('"columns":5')
})

test('authors can pick templates but not manage them', async ({
  page,
  browser,
  baseURL,
}) => {
  const template = await createTemplate(page)
  const author = await createUser(page, 'author')
  const context = await browser.newContext({ baseURL })
  const authorPage = await context.newPage()
  await logIn(authorPage, author)

  const canvas = await editGallery(authorPage, { template: template.key })
  await expect(canvas.locator(`${GRID} img`)).toHaveCount(1)
  const settings = inspector(authorPage)
  await expect(
    settings.getByRole('combobox', { name: 'Use template' }),
  ).toHaveValue(template.key)
  await expect(settings.getByRole('button', { name: 'Unlink' })).toBeVisible()
  await expect(
    settings.getByRole('link', { name: /Edit template/ }),
  ).toHaveCount(0)
  await expect(
    settings.getByRole('button', { name: 'Save as new template' }),
  ).toHaveCount(0)
  await context.close()
})

test('Undo changes only the gallery that switched', async ({ page }) => {
  const [first, second, other] = [
    await createTemplate(page, { settings: { columns: 4 } }),
    await createTemplate(page),
    await createTemplate(page),
  ]
  const image = await uploadImage(page)
  const created = await createPage(
    page,
    [
      galleryBlock({ media: [image.id], gap: 8, template: first.key }),
      galleryBlock({ media: [image.id], gap: 9, template: other.key }),
      galleryBlock({ media: [image.id], gap: 9, template: other.key }),
    ].join('\n\n'),
    'draft',
  )
  const canvas = await openEditor(page, created.id)
  const before = await editedContent(page)
  await canvas.locator(`${GRID} li`).first().click()
  await inspector(page)
    .getByRole('combobox', { name: 'Use template' })
    .selectOption({ label: second.name })
  expect(await editedContent(page)).toContain(second.key)

  // The other two are selected by the time Undo is pressed.
  await canvas.locator(`${GRID} li`).nth(1).click()
  await canvas
    .locator(`${GRID} li`)
    .nth(2)
    .click({ modifiers: ['Shift'] })
  await expect(canvas.locator(`${BLOCK}.is-multi-selected`)).toHaveCount(2)
  await page.locator(SNACKBAR).getByRole('button', { name: 'Undo' }).click()

  expect(await editedContent(page)).toBe(before)
})

test('unlinking several galleries keeps the look of each', async ({ page }) => {
  const [four, two] = [
    await createTemplate(page, { settings: { columns: 4 } }),
    await createTemplate(page, { settings: { columns: 2 } }),
  ]
  const image = await uploadImage(page)
  const created = await createPage(
    page,
    [
      galleryBlock({ media: [image.id], template: four.key }),
      galleryBlock({ media: [image.id], template: two.key }),
    ].join('\n\n'),
    'draft',
  )
  const canvas = await openEditor(page, created.id)
  const before = await editedContent(page)
  await canvas.locator(`${GRID} li`).first().click()
  await canvas
    .locator(`${GRID} li`)
    .nth(1)
    .click({ modifiers: ['Shift'] })
  await expect(canvas.locator(`${BLOCK}.is-multi-selected`)).toHaveCount(2)

  await inspector(page).getByRole('button', { name: 'Unlink' }).click()
  await expect(canvas.locator(BLOCK).first()).toHaveAttribute(
    'style',
    /--lumen-portfolio-columns:\s*4/,
  )
  await expect(canvas.locator(BLOCK).nth(1)).toHaveAttribute(
    'style',
    /--lumen-portfolio-columns:\s*2/,
  )
  const content = await editedContent(page)
  expect(content).not.toContain(four.key)
  expect(content).not.toContain(two.key)

  await page.locator(SNACKBAR).getByRole('button', { name: 'Undo' }).click()
  expect(await editedContent(page)).toBe(before)
})

test('a template changed in another tab shows on return', async ({ page }) => {
  const template = await createTemplate(page, { settings: { columns: 4 } })
  const canvas = await editGallery(page, { template: template.key })
  await expect(canvas.locator(BLOCK)).toHaveAttribute(
    'style',
    /--lumen-portfolio-columns:\s*4/,
  )

  await updateTemplate(page, template.key, { columns: 2 })
  await returnToTab(page)

  await expect(canvas.locator(BLOCK)).toHaveAttribute(
    'style',
    /--lumen-portfolio-columns:\s*2/,
  )
})

test('a failed load holds the settings, and trying again recovers', async ({
  page,
}) => {
  const template = await createTemplate(page, { settings: { columns: 4 } })
  await page.route(
    (url) => isTemplateList({ url: () => url.href }),
    (route) => route.abort(),
  )
  const canvas = await editGallery(page, { template: template.key, gap: 4 })
  const settings = inspector(page)
  await expect(
    canvas.getByText('The templates couldn’t be loaded', { exact: false }),
  ).toBeVisible()
  await expect(
    settings.getByRole('spinbutton', { name: 'Columns' }),
  ).toBeDisabled()
  await expect(settings.getByRole('button', { name: 'Reset all' })).toHaveCount(
    0,
  )

  await page.unrouteAll()
  await settings.getByRole('button', { name: 'Try again' }).click()
  // The button is gone, so focus moves on to the picker.
  await expect(
    settings.getByRole('combobox', { name: 'Use template' }),
  ).toBeFocused()

  await expect(canvas.locator(BLOCK)).toHaveAttribute(
    'style',
    /--lumen-portfolio-columns:\s*4/,
  )
  await expect(
    settings.getByRole('spinbutton', { name: 'Columns' }),
  ).toBeEnabled()
})

test('an empty gallery reports a missing template too', async ({ page }) => {
  const created = await createPage(
    page,
    galleryBlock({ template: randomUUID() }),
    'draft',
  )
  const canvas = await openEditor(page, created.id)

  await expect(
    canvas.getByText('This gallery’s template wasn’t found'),
  ).toBeVisible()
  await expect(
    canvas.getByText('The gallery uses the plugin defaults.'),
  ).toHaveCount(0)
})

test('the toolbar’s template button opens the sidebar at the picker', async ({
  page,
}) => {
  const template = await createTemplate(page)
  await editGallery(page, { template: template.key })
  const picker = inspector(page).getByRole('combobox', { name: 'Use template' })
  await expect(picker).toBeVisible()
  await inspector(page)
    .getByRole('button', { name: 'Template', exact: true })
    .click()
  await expect(picker).toHaveCount(0)
  await page.getByRole('button', { name: 'Close Settings' }).click()

  await page.getByRole('button', { name: `Template: ${template.name}` }).click()

  await expect(picker).toBeFocused()
})

test('adjusting a setting is one undo step, for one gallery or several', async ({
  page,
}) => {
  const template = await createTemplate(page)
  const image = await uploadImage(page)
  const gallery = galleryBlock({ media: [image.id], template: template.key })
  const created = await createPage(page, `${gallery}\n\n${gallery}`, 'draft')
  const canvas = await openEditor(page, created.id)
  const settings = inspector(page)
  const undo = page.getByRole('button', { name: 'Undo', exact: true })
  const before = await editedContent(page)

  await canvas.locator(`${GRID} li`).first().click()
  for (const several of [false, true]) {
    if (several) {
      await canvas
        .locator(`${GRID} li`)
        .nth(1)
        .click({ modifiers: ['Shift'] })
      await expect(canvas.locator(`${BLOCK}.is-multi-selected`)).toHaveCount(2)
      await expect(
        settings.getByRole('button', { name: 'Edit images' }),
      ).toHaveCount(0)
    }
    await settings.getByRole('spinbutton', { name: 'Columns' }).fill('5')
    const withColumns = await editedContent(page)
    const gap = settings.getByRole('spinbutton', { name: 'Gap' })
    for (const value of ['20', '24', '28']) {
      await gap.fill(value)
      await expect
        .poll(async () => await editedContent(page))
        .toContain(`"gap":${value}`)
    }

    // Reset is a step of its own, so undoing it gives the last value back.
    const adjusted = await editedContent(page)
    await settings.getByRole('button', { name: 'Reset Gap' }).click()
    expect(await editedContent(page)).toBe(withColumns)
    await undo.click()
    expect(await editedContent(page)).toBe(adjusted)

    await undo.click()
    expect(await editedContent(page)).toBe(withColumns)
    await undo.click()
    expect(await editedContent(page)).toBe(before)
  }
})

test('trying again leaves focus where the user has moved it', async ({
  page,
}) => {
  const template = await createTemplate(page)
  const isList = (url: URL): boolean => isTemplateList({ url: () => url.href })
  await page.route(isList, (route) => route.abort())
  const canvas = await editGallery(page, { template: template.key })
  const tryAgain = canvas.getByRole('button', { name: 'Try again' })
  await expect(tryAgain).toBeVisible()

  let answer = (): void => undefined
  const held = new Promise<void>((resolve) => {
    answer = resolve
  })
  await page.unrouteAll()
  await page.route(isList, async (route) => {
    await held
    await route.continue()
  })
  await tryAgain.click()
  const editImages = inspector(page).getByRole('button', {
    name: 'Edit images',
  })
  await editImages.focus()
  answer()

  await expect(tryAgain).toHaveCount(0)
  await expect(
    inspector(page).getByRole('combobox', { name: 'Use template' }),
  ).toBeEnabled()
  await expect(editImages).toBeFocused()
})
