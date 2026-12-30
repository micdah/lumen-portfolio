import { randomUUID } from 'node:crypto'
import { expect, test } from '../support/fixtures.ts'
import { gridLayout } from '../support/layout.ts'
import {
  createPage,
  createPattern,
  createTemplate,
  createUser,
  deleteTemplate,
  galleryBlock,
  logIn,
  readTemplate,
  trashPost,
  updatePage,
  uploadImage,
} from '../support/wordpress.ts'

const TEMPLATES = '/wp-admin/admin.php?page=lumen-portfolio'
// Screen-reader announcements repeat a notice's text elsewhere on the page.
const NOTICE = '.components-notice'
const PREVIEW_GRID =
  '.lumen-portfolio-edit__preview .wp-block-lumen-portfolio-gallery__grid'

test('a template is added, and its name is required', async ({ page }) => {
  const name = `Lumen template ${randomUUID()}`
  await page.goto(`${TEMPLATES}&action=new`)

  await expect(
    page.getByRole('heading', { name: 'New template' }),
  ).toBeVisible()
  await page.getByRole('button', { name: 'Add template' }).click()
  await expect(page.getByText('Enter a name for the template.')).toBeVisible()

  await page.getByRole('textbox', { name: 'Name (required)' }).fill(name)
  await page.getByRole('spinbutton', { name: 'Columns' }).fill('5')
  await expect(
    page.getByRole('button', { name: 'Reset Columns' }),
  ).toBeVisible()
  await page.getByRole('button', { name: 'Add template' }).click()

  await expect(page.locator(NOTICE).getByText('Template saved.')).toBeVisible()
  await expect(page.getByRole('heading', { name })).toBeVisible()
  const key = new URL(page.url()).searchParams.get('template')
  expect(key).not.toBeNull()
  const saved = await readTemplate(page, key ?? '')
  // Only the setting it sets is stored; the gap uses the plugin default.
  expect(saved?.settings).toEqual({ columns: 5 })

  await page.goto(TEMPLATES)
  const row = page.getByRole('row', { name: new RegExp(name) })
  await expect(row.getByText('Not used')).toBeVisible()
  await expect(row.getByText('Grid · 5 columns · 16 px gap')).toBeVisible()
})

test('the preview follows the settings as they change', async ({ page }) => {
  await uploadImage(page)
  const template = await createTemplate(page, { settings: { columns: 2 } })
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto(`${TEMPLATES}&template=${template.key}`)

  // The fields line up, though only the gap has a unit.
  const columns = await page
    .getByRole('spinbutton', { name: 'Columns' })
    .boundingBox()
  const gap = await page.getByRole('spinbutton', { name: 'Gap' }).boundingBox()
  expect(columns?.x).toBe(gap?.x)

  const grid = page.locator(PREVIEW_GRID)
  await expect(grid.locator('img').first()).toBeVisible()
  expect((await gridLayout(grid)).columns).toBe(2)

  await page.getByRole('spinbutton', { name: 'Columns (changed)' }).fill('4')
  await expect.poll(async () => (await gridLayout(grid)).columns).toBe(4)
  await page.getByRole('button', { name: 'Reset Columns' }).click()
  await expect.poll(async () => (await gridLayout(grid)).columns).toBe(3)

  await page.getByRole('button', { name: 'Save template' }).click()
  await expect(page.locator(NOTICE).getByText('Template saved.')).toBeVisible()
  expect((await readTemplate(page, template.key))?.settings).toEqual({})
})

test('where a template is used is listed, and deleting it is refused', async ({
  page,
}) => {
  const template = await createTemplate(page)
  const block = galleryBlock({ template: template.key })
  const published = await createPage(page, block)
  const draft = await createPage(page, block, 'draft', 'posts')
  const trashed = await createPage(page, block, 'draft')
  await trashPost(page, trashed.id)
  const pattern = await createPattern(page, block)

  await page.goto(TEMPLATES)
  const row = page.getByRole('row', { name: new RegExp(template.name) })
  await row.getByRole('button', { name: '4 places' }).click()

  const usage = page.getByRole('dialog', {
    name: `Where “${template.name}” is used`,
  })
  for (const [title, status] of [
    [published.title, 'Published'],
    [draft.title, 'Draft'],
    [trashed.title, 'In trash'],
    [pattern.title, 'Pattern'],
  ] as const) {
    const item = usage.getByRole('listitem').filter({ hasText: title })
    await expect(item.getByText(status, { exact: true })).toBeVisible()
  }
  await usage.getByRole('button', { name: 'Close' }).last().click()

  await row.getByRole('button', { name: `Delete ${template.name}` }).click()
  const refused = page.getByRole('dialog', {
    name: `Can’t delete “${template.name}”`,
  })
  await expect(refused.getByRole('listitem')).toHaveCount(4)
  await refused.getByRole('button', { name: 'Close' }).last().click()
  expect(await readTemplate(page, template.key)).not.toBeNull()
})

test('an unused template is deleted after confirming', async ({ page }) => {
  const template = await createTemplate(page)
  await page.goto(TEMPLATES)

  const row = page.getByRole('row', { name: new RegExp(template.name) })
  await row.getByRole('button', { name: `Delete ${template.name}` }).click()
  const confirm = page.getByRole('dialog', {
    name: `Delete “${template.name}”?`,
  })
  await expect(
    confirm.getByText('No galleries use this template.'),
  ).toBeVisible()
  await confirm.getByRole('button', { name: 'Delete template' }).click()

  await expect(
    page.locator(NOTICE).getByText(`Template “${template.name}” deleted.`),
  ).toBeVisible()
  await expect(row).toHaveCount(0)
  expect(await readTemplate(page, template.key)).toBeNull()
})

test('a template in use can’t be deleted through the REST route', async ({
  page,
}) => {
  const template = await createTemplate(page)
  await createPage(page, galleryBlock({ template: template.key }), 'draft')

  const nonce = await page.request.get(
    '/wp-admin/admin-ajax.php?action=rest-nonce',
  )
  const response = await page.request.delete(
    `/wp-json/lumen-portfolio/v1/templates/${template.key}`,
    { headers: { 'X-WP-Nonce': (await nonce.text()).trim() } },
  )

  expect(response.status()).toBe(409)
  expect(await readTemplate(page, template.key)).not.toBeNull()
})

test('editors can read templates but not change them', async ({
  page,
  browser,
  baseURL,
}) => {
  const template = await createTemplate(page)
  const editor = await createUser(page, 'editor')
  const context = await browser.newContext({ baseURL })
  const editorPage = await context.newPage()
  await logIn(editorPage, editor)
  const nonce = await editorPage.request.get(
    '/wp-admin/admin-ajax.php?action=rest-nonce',
  )
  const headers = { 'X-WP-Nonce': (await nonce.text()).trim() }
  const routes = '/wp-json/lumen-portfolio/v1'
  const request = editorPage.request

  expect(
    (
      await request.get(`${routes}/templates/${template.key}`, { headers })
    ).status(),
  ).toBe(200)
  for (const response of [
    await request.post(`${routes}/templates`, {
      headers,
      data: { name: 'Not allowed' },
    }),
    await request.post(`${routes}/templates/${template.key}`, {
      headers,
      data: { name: 'Not allowed' },
    }),
    await request.delete(`${routes}/templates/${template.key}`, { headers }),
    await request.get(`${routes}/templates/${template.key}/usage`, {
      headers,
    }),
    await request.put(`${routes}/default-templates/gallery`, {
      headers,
      data: { template: template.key },
    }),
    await request.delete(`${routes}/default-templates/gallery`, { headers }),
  ]) {
    expect(response.status()).toBe(403)
  }
  expect((await readTemplate(page, template.key))?.name).toBe(template.name)
  await context.close()
})

test('names and descriptions are kept as typed', async ({ page }) => {
  const typed = `Black & White <3 C:\\Photos &amp; ${randomUUID()}`
  const template = await createTemplate(page, {
    name: typed,
    description: typed,
  })
  await page.goto(`${TEMPLATES}&template=${template.key}`)
  const name = page.getByRole('textbox', { name: 'Name (required)' })
  await expect(name).toHaveValue(typed)

  // Saving again doesn't change them either.
  await page.getByRole('spinbutton', { name: 'Columns' }).fill('5')
  await page.getByRole('button', { name: 'Save template' }).click()
  await expect(page.locator(NOTICE).getByText('Template saved.')).toBeVisible()
  await page.reload()
  await expect(name).toHaveValue(typed)
  await expect(page.getByRole('textbox', { name: 'Description' })).toHaveValue(
    typed,
  )
})

test('a change made while saving stays unsaved', async ({ page }) => {
  const template = await createTemplate(page, { settings: { columns: 2 } })
  await page.goto(`${TEMPLATES}&template=${template.key}`)
  const columns = page.getByRole('spinbutton', { name: 'Columns' })
  await columns.fill('4')

  let answer = (): void => undefined
  const held = new Promise<void>((resolve) => {
    answer = resolve
  })
  await page.route(
    (url) => decodeURIComponent(url.href).includes(`templates/${template.key}`),
    async (route) => {
      await held
      await route.continue()
    },
  )
  await page.getByRole('button', { name: 'Save template' }).click()
  await expect(page.getByRole('button', { name: 'Saving…' })).toBeVisible()
  await columns.fill('6')
  answer()

  await expect(page.locator(NOTICE).getByText('Template saved.')).toBeVisible()
  await expect(page.getByText('Unsaved changes')).toBeVisible()
  await page.getByRole('button', { name: 'Save template' }).click()
  await expect(page.getByText('Unsaved changes')).toHaveCount(0)
  await expect
    .poll(async () => (await readTemplate(page, template.key))?.settings)
    .toEqual({ columns: 6 })
})

test('a template can be deleted once its galleries switch away', async ({
  page,
}) => {
  const template = await createTemplate(page)
  const created = await createPage(
    page,
    galleryBlock({ template: template.key }),
  )
  await page.goto(TEMPLATES)
  const row = page.getByRole('row', { name: new RegExp(template.name) })
  await expect(row.getByRole('button', { name: '1 place' })).toBeVisible()

  // The list was loaded before the gallery switched.
  await updatePage(page, created.id, galleryBlock())
  await row.getByRole('button', { name: '1 place' }).click()
  const usage = page.getByRole('dialog', {
    name: `Where “${template.name}” is used`,
  })
  await expect(
    usage.getByText('No galleries use this template any more.'),
  ).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(row.getByText('Not used')).toBeVisible()
  // The button that opened the dialog is gone.
  await expect(
    page.getByRole('heading', { name: 'Gallery templates' }),
  ).toBeFocused()

  await row.getByRole('button', { name: `Delete ${template.name}` }).click()
  await page
    .getByRole('dialog', { name: `Delete “${template.name}”?` })
    .getByRole('button', { name: 'Delete template' })
    .click()

  await expect(row).toHaveCount(0)
  expect(await readTemplate(page, template.key)).toBeNull()
})

test('a name that isn’t text is refused, not an error', async ({
  page,
  visitor,
}) => {
  const nonce = await page.request.get(
    '/wp-admin/admin-ajax.php?action=rest-nonce',
  )
  const headers = { 'X-WP-Nonce': (await nonce.text()).trim() }
  const route = '/wp-json/lumen-portfolio/v1/templates'

  for (const data of [
    { name: [] },
    { name: null },
    { name: 'Valid', description: {} },
  ]) {
    const refused = await page.request.post(route, { headers, data })
    expect(refused.status()).toBe(400)
    const anonymous = await visitor.request.post(route, { data })
    expect([400, 401]).toContain(anonymous.status())
  }
  // The body's name is valid, but the address repeats it as a list.
  const repeated = await visitor.request.post(`${route}?name[]=x`, {
    data: { name: 'Valid', description: null },
  })
  expect(repeated.status()).toBe(401)
})

test('coloured tiles preview the settings when there are no photos to show', async ({
  page,
}) => {
  const template = await createTemplate(page, { settings: { columns: 2 } })
  const isMedia = (url: URL): boolean =>
    decodeURIComponent(url.href).includes('/wp/v2/media?')
  const tiles = page.locator(`${PREVIEW_GRID} li`)
  await page.setViewportSize({ width: 1440, height: 900 })

  await page.route(isMedia, (route) => route.abort())
  await page.goto(`${TEMPLATES}&template=${template.key}`)
  await expect(
    page.locator(NOTICE).getByText('The images couldn’t be loaded.'),
  ).toBeVisible()
  await expect(tiles.first()).toHaveCSS(
    'background-color',
    'rgb(233, 162, 131)',
  )

  await page.unrouteAll()
  await page.route(isMedia, (route) => route.fulfill({ json: [] }))
  await page.reload()
  await expect(page.getByRole('link', { name: 'Upload images' })).toBeVisible()
  await expect(tiles).toHaveCount(12)
  await expect(tiles.first()).toHaveCSS(
    'background-color',
    'rgb(233, 162, 131)',
  )
  const grid = page.locator(PREVIEW_GRID)
  expect((await gridLayout(grid)).columns).toBe(2)
  await page.getByRole('spinbutton', { name: 'Columns' }).fill('4')
  await expect.poll(async () => (await gridLayout(grid)).columns).toBe(4)
})

test('two templates can’t have the same name', async ({ page }) => {
  const taken = await createTemplate(page)
  const other = await createTemplate(page)
  const problem = `There is already a template named “${taken.name.toUpperCase()}”. Choose another name.`
  const name = page.getByRole('textbox', { name: 'Name (required)' })

  for (const [address, button] of [
    ['action=new', 'Add template'],
    [`template=${other.key}`, 'Save template'],
  ] as const) {
    await page.goto(`${TEMPLATES}&${address}`)
    await name.fill(taken.name.toUpperCase())
    await page.getByRole('button', { name: button }).click()
    await expect(page.locator('form').getByText(problem)).toBeVisible()
    await expect(page.locator('#a11y-speak-assertive')).toHaveText(problem)
    await expect(name).toBeFocused()
  }
  expect((await readTemplate(page, other.key))?.name).toBe(other.name)

  // Once the name is free, saving again clears the error.
  const freed = await createTemplate(page)
  await name.fill(freed.name)
  await page.getByRole('button', { name: 'Save template' }).click()
  const refusal = page
    .locator('form')
    .getByText(`There is already a template named “${freed.name}”.`)
  await expect(refusal).toBeVisible()
  await deleteTemplate(page, freed.key)
  await page.getByRole('button', { name: 'Save template' }).click()
  await expect(page.locator(NOTICE).getByText('Template saved.')).toBeVisible()
  await expect(refusal).toHaveCount(0)

  // Its own name, in another case, is free to use.
  await page.goto(`${TEMPLATES}&template=${taken.key}`)
  await name.fill(taken.name.toUpperCase())
  await page.getByRole('button', { name: 'Save template' }).click()
  await expect(page.locator(NOTICE).getByText('Template saved.')).toBeVisible()
})

test('a refused name is reported even if it was changed meanwhile', async ({
  page,
}) => {
  const taken = await createTemplate(page)
  await page.goto(`${TEMPLATES}&action=new`)
  const name = page.getByRole('textbox', { name: 'Name (required)' })
  await name.fill(taken.name)

  let answer = (): void => undefined
  const held = new Promise<void>((resolve) => {
    answer = resolve
  })
  await page.route(
    (url) => decodeURIComponent(url.href).includes('/v1/templates'),
    async (route) => {
      await held
      await route.continue()
    },
  )
  await page.getByRole('button', { name: 'Add template' }).click()
  await expect(page.getByRole('button', { name: 'Saving…' })).toBeVisible()
  await name.fill(`${taken.name} 2`)
  answer()

  await expect(
    page
      .locator(NOTICE)
      .getByText(`There is already a template named “${taken.name}”.`),
  ).toBeVisible()
  await expect(name).toHaveAttribute('aria-invalid', 'false')
})

test('only the address decides which template a request is about', async ({
  page,
}) => {
  const kept = await createTemplate(page, { settings: { columns: 2 } })
  const named = await createTemplate(page)
  const nonce = await page.request.get(
    '/wp-admin/admin-ajax.php?action=rest-nonce',
  )
  const headers = { 'X-WP-Nonce': (await nonce.text()).trim() }
  const route = '/wp-json/lumen-portfolio/v1/templates'

  for (const key of ['', kept.key]) {
    const updated = await page.request.post(`${route}/${named.key}`, {
      headers,
      data: { key, settings: { columns: 7 } },
    })
    expect(((await updated.json()) as { key: string }).key).toBe(named.key)
  }
  const deleted = await page.request.delete(
    `${route}/${named.key}?key=${kept.key}`,
    { headers },
  )
  expect(((await deleted.json()) as { key: string }).key).toBe(named.key)

  expect((await readTemplate(page, kept.key))?.settings).toEqual({ columns: 2 })
})

test('only an existing template can be made the default', async ({ page }) => {
  const nonce = await page.request.get(
    '/wp-admin/admin-ajax.php?action=rest-nonce',
  )
  const headers = { 'X-WP-Nonce': (await nonce.text()).trim() }

  for (const template of [randomUUID(), '', null]) {
    const response = await page.request.put(
      '/wp-json/lumen-portfolio/v1/default-templates/gallery',
      { headers, data: { template } },
    )
    expect(response.status()).toBe(400)
  }
})

test('settings a template can’t have are refused, not dropped', async ({
  page,
}) => {
  const template = await createTemplate(page, { settings: { columns: 4 } })
  const nonce = await page.request.get(
    '/wp-admin/admin-ajax.php?action=rest-nonce',
  )
  const headers = { 'X-WP-Nonce': (await nonce.text()).trim() }
  const route = '/wp-json/lumen-portfolio/v1/templates'

  for (const settings of [
    { columns: 'five' },
    { columns: 2.5 },
    { columns: 9 },
    { gap: -1 },
    { colums: 5 },
    'columns',
  ]) {
    const created = await page.request.post(route, {
      headers,
      data: { name: `Lumen template ${randomUUID()}`, settings },
    })
    expect(created.status()).toBe(400)
    const updated = await page.request.post(`${route}/${template.key}`, {
      headers,
      data: { settings },
    })
    expect(updated.status()).toBe(400)
  }
  expect((await readTemplate(page, template.key))?.settings).toEqual({
    columns: 4,
  })
})
