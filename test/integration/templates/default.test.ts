// The default template is site-wide, so these tests run in their own
// project, after the others (playwright.config.ts).
import type { FrameLocator, Page } from '@playwright/test'
import {
  editedContent,
  knownDefault,
  openEditor,
  returnToTab,
} from '../support/editor.ts'
import { expect, test } from '../support/fixtures.ts'
import {
  createPage,
  createTemplate,
  defaultTemplate,
  setDefaultTemplate,
} from '../support/wordpress.ts'

const BLOCK = '[data-type="lumen-portfolio/gallery"]'
// Screen-reader announcements repeat a notice's text elsewhere on the page.
const NOTICE = '.components-notice'

async function insertGallery(page: Page): Promise<FrameLocator> {
  const created = await createPage(
    page,
    '<!-- wp:paragraph --><p>Iceland 2026</p><!-- /wp:paragraph -->',
    'draft',
  )
  const canvas = await openEditor(page, created.id)
  await page.getByRole('button', { name: 'Block Inserter' }).click()
  await page.getByRole('searchbox', { name: 'Search' }).fill('Lumen Gallery')
  await page.getByRole('option', { name: 'Lumen Gallery' }).click()
  return canvas
}

test.afterEach(async ({ page }) => {
  await setDefaultTemplate(page, null)
})

test('the default template is set in Settings, and new galleries link to it', async ({
  page,
}) => {
  const template = await createTemplate(page)
  await page.goto('/wp-admin/admin.php?page=lumen-portfolio-settings')

  await page
    .getByRole('combobox', { name: 'Gallery block' })
    .selectOption({ label: template.name })
  await page.getByRole('button', { name: 'Save changes' }).click()
  await expect(page.locator(NOTICE).getByText('Settings saved.')).toBeVisible()
  expect(await defaultTemplate(page)).toBe(template.key)

  const canvas = await insertGallery(page)
  await expect(
    canvas
      .locator(BLOCK)
      .getByText(`The look comes from the ${template.name} template.`),
  ).toBeVisible()
  expect(await editedContent(page)).toContain(
    `<!-- wp:lumen-portfolio/gallery {"template":"${template.key}"} /-->`,
  )
})

test('without a default, a new gallery uses the plugin defaults', async ({
  page,
}) => {
  const canvas = await insertGallery(page)

  await expect(
    canvas
      .locator(BLOCK)
      .getByText('The gallery uses the plugin defaults.', { exact: false }),
  ).toBeVisible()
  expect(await editedContent(page)).toContain(
    '<!-- wp:lumen-portfolio/gallery /-->',
  )
})

test('deleting the default template clears the default', async ({ page }) => {
  const template = await createTemplate(page)
  await setDefaultTemplate(page, template.key)
  const stored = page.locator(
    '[name="lumen_portfolio_default_gallery_template"]',
  )
  await page.goto('/wp-admin/options.php')
  await expect(stored).toHaveValue(template.key)
  await page.goto('/wp-admin/admin.php?page=lumen-portfolio')

  const row = page.getByRole('row', { name: new RegExp(template.name) })
  await expect(row.getByText('Default for new galleries')).toBeVisible()
  await row.getByRole('button', { name: `Delete ${template.name}` }).click()
  const confirm = page.getByRole('dialog', {
    name: `Delete “${template.name}”?`,
  })
  await expect(
    confirm.getByText(
      'It is the default for new galleries, so new galleries will use the plugin defaults',
    ),
  ).toBeVisible()
  await confirm.getByRole('button', { name: 'Delete template' }).click()

  await expect(
    page
      .locator(NOTICE)
      .getByText('New galleries now use the plugin defaults.'),
  ).toBeVisible()
  expect(await defaultTemplate(page)).toBeNull()
  // Cleared, not only hidden because its template is gone.
  await page.goto('/wp-admin/options.php')
  await expect(page.locator('#all-options, .form-table').first()).toBeVisible()
  await expect(stored).toHaveCount(0)
})

test('a default set in another tab is used by the next new gallery', async ({
  page,
}) => {
  const first = await createTemplate(page)
  const second = await createTemplate(page)
  await setDefaultTemplate(page, first.key)
  const canvas = await insertGallery(page)
  await expect(
    canvas.locator(BLOCK).getByText(first.name, { exact: true }),
  ).toBeVisible()

  await setDefaultTemplate(page, second.key)
  await returnToTab(page)
  await expect.poll(async () => await knownDefault(page)).toBe(second.key)
  await page.getByRole('option', { name: 'Lumen Gallery' }).click()

  await expect(
    canvas.locator(BLOCK).getByText(second.name, { exact: true }),
  ).toBeVisible()
  const content = await editedContent(page)
  expect(content).toContain(`"template":"${first.key}"`)
  expect(content).toContain(`"template":"${second.key}"`)
})
