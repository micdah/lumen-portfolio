import { expect, test } from '@playwright/test'

test('the plugin is active', async ({ page }) => {
  await page.goto('/wp-admin/plugins.php')

  const row = page.locator('tr[data-slug="lumen-portfolio"]')
  await expect(row).toHaveClass(/\bactive\b/)
  await expect(
    row.getByRole('link', { name: 'Deactivate Lumen Portfolio' }),
  ).toBeVisible()
})

test.describe('for visitors', () => {
  test.use({ storageState: { cookies: [], origins: [] } })

  test('the front page renders', async ({ page }) => {
    const response = await page.goto('/')

    expect(response?.status()).toBe(200)
    await expect(page.locator('body')).not.toContainText(
      'There has been a critical error',
    )
  })
})
