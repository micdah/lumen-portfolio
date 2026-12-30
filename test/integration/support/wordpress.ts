import { randomUUID } from 'node:crypto'
import { expect, type Page } from '@playwright/test'

export interface Attachment {
  id: number
  title: string
  alt: string
  url: string
}

export interface CreatedPage {
  id: number
  link: string
  title: string
}

export interface ImageOptions {
  width?: number
  height?: number
  alt?: string
  title?: string
  /** The post the image is uploaded to, which governs who may read it. */
  attachedTo?: number
}

export interface User {
  username: string
  password: string
}

/** A nonce for REST requests made with the logged-in admin's cookies. */
async function restNonce(page: Page): Promise<string> {
  const response = await page.request.get(
    '/wp-admin/admin-ajax.php?action=rest-nonce',
  )
  expect(response.ok()).toBe(true)
  return (await response.text()).trim()
}

/** A gradient JPEG drawn in the browser, so no binary fixtures are needed. */
async function drawJpeg(
  page: Page,
  width: number,
  height: number,
): Promise<Buffer> {
  const hue = Math.floor(Math.random() * 360)
  const dataUrl = await page.evaluate(
    async ({ width, height, hue }) => {
      const canvas = new OffscreenCanvas(width, height)
      const context = canvas.getContext('2d')
      if (context === null) {
        throw new Error('No 2D canvas')
      }
      const gradient = context.createLinearGradient(0, 0, width, height)
      gradient.addColorStop(0, `hsl(${hue} 60% 70%)`)
      gradient.addColorStop(1, `hsl(${(hue + 120) % 360} 50% 30%)`)
      context.fillStyle = gradient
      context.fillRect(0, 0, width, height)
      const blob = await canvas.convertToBlob({ type: 'image/jpeg' })
      return await new Promise<string>((resolve) => {
        const reader = new FileReader()
        reader.onload = () => resolve(String(reader.result))
        reader.readAsDataURL(blob)
      })
    },
    { width, height, hue },
  )
  return Buffer.from(dataUrl.slice(dataUrl.indexOf(',') + 1), 'base64')
}

/** Uploads a new image to the media library. */
export async function uploadImage(
  page: Page,
  options: ImageOptions = {},
): Promise<Attachment> {
  const { width = 1500, height = 1000 } = options
  const name = `lumen-test-${randomUUID()}`
  const title = options.title ?? name
  const alt = options.alt ?? `Test image ${name}`
  const response = await page.request.post('/wp-json/wp/v2/media', {
    headers: { 'X-WP-Nonce': await restNonce(page) },
    multipart: {
      file: {
        name: `${name}.jpg`,
        mimeType: 'image/jpeg',
        buffer: await drawJpeg(page, width, height),
      },
      title,
      alt_text: alt,
      ...(options.attachedTo === undefined
        ? {}
        : { post: String(options.attachedTo) }),
    },
  })
  expect(response.ok()).toBe(true)
  const media = (await response.json()) as { id: number; source_url: string }
  return { id: media.id, title, alt, url: media.source_url }
}

export async function deleteAttachment(page: Page, id: number): Promise<void> {
  const response = await page.request.delete(
    `/wp-json/wp/v2/media/${id}?force=true`,
    { headers: { 'X-WP-Nonce': await restNonce(page) } },
  )
  expect(response.ok()).toBe(true)
}

/** The block comment the editor would save for these attributes. */
export function galleryBlock(attributes: Record<string, unknown> = {}): string {
  const json =
    Object.keys(attributes).length > 0 ? ` ${JSON.stringify(attributes)}` : ''
  return `<!-- wp:lumen-portfolio/gallery${json} /-->`
}

/** Creates a page, or a post, with the given block markup. */
export async function createPage(
  page: Page,
  content: string,
  status: 'publish' | 'draft' | 'private' = 'publish',
  type: 'pages' | 'posts' = 'pages',
): Promise<CreatedPage> {
  const title = `Lumen test ${randomUUID()}`
  const response = await page.request.post(`/wp-json/wp/v2/${type}`, {
    headers: { 'X-WP-Nonce': await restNonce(page) },
    data: { title, content, status },
  })
  expect(response.ok()).toBe(true)
  const created = (await response.json()) as { id: number; link: string }
  return { id: created.id, link: created.link, title }
}

/** Creates a user with the given role. */
export async function createUser(page: Page, role: string): Promise<User> {
  const username = `lumen-${randomUUID().slice(0, 8)}`
  const password = randomUUID()
  const response = await page.request.post('/wp-json/wp/v2/users', {
    headers: { 'X-WP-Nonce': await restNonce(page) },
    data: {
      username,
      password,
      email: `${username}@example.com`,
      roles: [role],
    },
  })
  expect(response.ok()).toBe(true)
  return { username, password }
}

/**
 * Logs a page's browser context in. Posts the form, because wp-login.php
 * moves focus from a timer, which can catch a password mid-fill.
 */
export async function logIn(page: Page, user: User): Promise<void> {
  // Sets the test cookie that wp-login.php requires.
  await page.goto('/wp-login.php')
  const response = await page.request.post('/wp-login.php', {
    form: {
      log: user.username,
      pwd: user.password,
      testcookie: '1',
      redirect_to: '/wp-admin/',
    },
  })
  expect(response.ok()).toBe(true)
}

export interface CreatedTemplate {
  key: string
  name: string
}

export interface TemplateOptions {
  name?: string
  description?: string
  settings?: { columns?: number; gap?: number }
}

/** Creates a Gallery template with a unique name. */
export async function createTemplate(
  page: Page,
  options: TemplateOptions = {},
): Promise<CreatedTemplate> {
  const response = await page.request.post(
    '/wp-json/lumen-portfolio/v1/templates',
    {
      headers: { 'X-WP-Nonce': await restNonce(page) },
      data: {
        block: 'gallery',
        name: options.name ?? `Lumen template ${randomUUID()}`,
        description: options.description ?? '',
        settings: options.settings ?? {},
      },
    },
  )
  expect(response.ok()).toBe(true)
  const created = (await response.json()) as { key: string; name: string }
  return { key: created.key, name: created.name }
}

export async function updateTemplate(
  page: Page,
  key: string,
  settings: { columns?: number; gap?: number },
  name?: string,
): Promise<void> {
  const response = await page.request.post(
    `/wp-json/lumen-portfolio/v1/templates/${key}`,
    {
      headers: { 'X-WP-Nonce': await restNonce(page) },
      data: { settings, ...(name === undefined ? {} : { name }) },
    },
  )
  expect(response.ok()).toBe(true)
}

/** Deletes a template that nothing uses. */
export async function deleteTemplate(page: Page, key: string): Promise<void> {
  const response = await page.request.delete(
    `/wp-json/lumen-portfolio/v1/templates/${key}`,
    { headers: { 'X-WP-Nonce': await restNonce(page) } },
  )
  expect(response.ok()).toBe(true)
}

/** A template as the REST route returns it, or null when it is gone. */
export async function readTemplate(
  page: Page,
  key: string,
): Promise<{ name: string; settings: Record<string, number> } | null> {
  const response = await page.request.get(
    `/wp-json/lumen-portfolio/v1/templates/${key}`,
    { headers: { 'X-WP-Nonce': await restNonce(page) } },
  )
  if (response.status() === 404) {
    return null
  }
  expect(response.ok()).toBe(true)
  return (await response.json()) as {
    name: string
    settings: Record<string, number>
  }
}

/** Sets the Gallery block's default template; null for none. */
export async function setDefaultTemplate(
  page: Page,
  key: string | null,
): Promise<void> {
  const route = '/wp-json/lumen-portfolio/v1/default-templates/gallery'
  const headers = { 'X-WP-Nonce': await restNonce(page) }
  const response =
    key === null
      ? await page.request.delete(route, { headers })
      : await page.request.put(route, { headers, data: { template: key } })
  expect(response.ok()).toBe(true)
}

/** The Gallery block's default template key, or null. */
export async function defaultTemplate(page: Page): Promise<string | null> {
  const response = await page.request.get(
    '/wp-json/lumen-portfolio/v1/templates',
    { headers: { 'X-WP-Nonce': await restNonce(page) } },
  )
  expect(response.ok()).toBe(true)
  const templates = (await response.json()) as {
    key: string
    isDefault: boolean
  }[]
  return templates.find((template) => template.isDefault)?.key ?? null
}

/** Replaces a page's content. */
export async function updatePage(
  page: Page,
  id: number,
  content: string,
): Promise<void> {
  const response = await page.request.post(`/wp-json/wp/v2/pages/${id}`, {
    headers: { 'X-WP-Nonce': await restNonce(page) },
    data: { content },
  })
  expect(response.ok()).toBe(true)
}

/** Moves a page or post to the trash. */
export async function trashPost(
  page: Page,
  id: number,
  type: 'pages' | 'posts' = 'pages',
): Promise<void> {
  const response = await page.request.delete(`/wp-json/wp/v2/${type}/${id}`, {
    headers: { 'X-WP-Nonce': await restNonce(page) },
  })
  expect(response.ok()).toBe(true)
}

/** Creates a synced pattern with the given block markup. */
export async function createPattern(
  page: Page,
  content: string,
): Promise<CreatedPage> {
  const title = `Lumen pattern ${randomUUID()}`
  const response = await page.request.post('/wp-json/wp/v2/blocks', {
    headers: { 'X-WP-Nonce': await restNonce(page) },
    data: { title, content, status: 'publish' },
  })
  expect(response.ok()).toBe(true)
  const created = (await response.json()) as { id: number; link: string }
  return { id: created.id, link: created.link, title }
}
