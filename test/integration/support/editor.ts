import { expect, type FrameLocator, type Page } from '@playwright/test'

interface EditorGlobals {
  wp: {
    data: {
      select(store: 'core/editor'): { getEditedPostContent(): string }
    }
  }
}

/** Turns off the welcome guide, which would cover the editor. */
async function skipWelcomeGuide(page: Page): Promise<void> {
  const nonceResponse = await page.request.get(
    '/wp-admin/admin-ajax.php?action=rest-nonce',
  )
  const response = await page.request.post('/wp-json/wp/v2/users/me', {
    headers: { 'X-WP-Nonce': (await nonceResponse.text()).trim() },
    data: {
      meta: {
        persisted_preferences: {
          'core/edit-post': { welcomeGuide: false },
          _modified: new Date().toISOString(),
        },
      },
    },
  })
  expect(response.ok()).toBe(true)
}

/** Opens a post in the block editor and returns its canvas. */
export async function openEditor(
  page: Page,
  id: number,
): Promise<FrameLocator> {
  await skipWelcomeGuide(page)
  await page.goto(`/wp-admin/post.php?post=${id}&action=edit`)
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
