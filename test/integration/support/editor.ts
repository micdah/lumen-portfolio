import { expect, type FrameLocator, type Page } from '@playwright/test'

interface EditorGlobals {
  wp: {
    data: {
      select(store: 'core/editor'): { getEditedPostContent(): string }
      select(store: 'lumen-portfolio/templates'): {
        getTemplates(): { key: string; isDefault: boolean }[] | null
      }
    }
  }
}

/**
 * Gives the page's browser its own editor preferences, without the welcome
 * guide, which would cover the editor. WordPress keeps preferences, such as
 * whether the sidebar is open, on the user, whom parallel tests share; a newer
 * copy in the browser wins over those.
 */
async function isolatePreferences(page: Page): Promise<void> {
  const nonce = await page.request.get(
    '/wp-admin/admin-ajax.php?action=rest-nonce',
  )
  const response = await page.request.get('/wp-json/wp/v2/users/me', {
    headers: { 'X-WP-Nonce': (await nonce.text()).trim() },
  })
  expect(response.ok()).toBe(true)
  const user = (await response.json()) as { id: number }
  await page.addInitScript((key: string): void => {
    if (window.location.pathname === '/wp-admin/post.php') {
      window.localStorage.setItem(
        key,
        JSON.stringify({
          'core/edit-post': { welcomeGuide: false },
          _modified: '2100-01-01T00:00:00.000Z',
        }),
      )
    }
  }, `WP_PREFERENCES_USER_${user.id}`)
}

/** Opens a post in the block editor and returns its canvas. */
export async function openEditor(
  page: Page,
  id: number,
): Promise<FrameLocator> {
  await isolatePreferences(page)
  const response = await page.goto(`/wp-admin/post.php?post=${id}&action=edit`)
  // A connection cut partway still shows a page, whose editor never starts.
  expect(await response?.finished()).toBeNull()
  const canvas = page.frameLocator('iframe[name="editor-canvas"]')
  // The editor boots slower than a page renders, more so under parallel runs.
  await expect(
    canvas.locator('.block-editor-block-list__layout').first(),
  ).toBeVisible({ timeout: 20_000 })
  return canvas
}

/** The post content as the editor would save it now. */
export async function editedContent(page: Page): Promise<string> {
  return await page.evaluate(() =>
    (window as unknown as EditorGlobals).wp.data
      .select('core/editor')
      .getEditedPostContent(),
  )
}

/** Tells the page that its tab is in view again. */
export async function returnToTab(page: Page): Promise<void> {
  await page.evaluate((): void => {
    document.dispatchEvent(new Event('visibilitychange'))
  })
}

/** Whether a request or response is the editor's list of templates. */
export function isTemplateList(message: { url(): string }): boolean {
  return decodeURIComponent(message.url()).includes(
    '/lumen-portfolio/v1/templates?',
  )
}

/** The key of the default template the editor knows of. */
export async function knownDefault(page: Page): Promise<string | undefined> {
  return await page.evaluate(
    () =>
      (window as unknown as EditorGlobals).wp.data
        .select('lumen-portfolio/templates')
        .getTemplates()
        ?.find((template) => template.isDefault)?.key,
  )
}
