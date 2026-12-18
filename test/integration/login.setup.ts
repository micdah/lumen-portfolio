import { expect, test as setup } from '@playwright/test'
import { adminState } from '../../playwright.config.ts'

// Posts the login form instead of typing into it: wp-login.php moves focus to
// the username field from a timer, which can catch a password mid-fill.
setup('log in as the administrator', async ({ page }) => {
  // Sets the test cookie that wp-login.php requires.
  await page.goto('/wp-login.php')
  const response = await page.request.post('/wp-login.php', {
    form: {
      log: 'admin',
      pwd: 'password',
      testcookie: '1',
      redirect_to: '/wp-admin/',
    },
  })
  expect(response.ok()).toBe(true)

  await page.goto('/wp-admin/')
  await expect(page.locator('#wpadminbar')).toBeVisible()
  await page.context().storageState({ path: adminState })
})
