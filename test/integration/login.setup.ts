import { expect, test as setup } from '@playwright/test';
import { adminState } from '../../playwright.config.ts';

setup('log in as the administrator', async ({ page }) => {
	await page.goto('/wp-login.php');
	await page.getByLabel('Username or Email Address').fill('admin');
	await page.getByLabel('Password', { exact: true }).fill('password');
	await page.getByRole('button', { name: 'Log In' }).click();
	await expect(page.locator('#wpadminbar')).toBeVisible();
	await page.context().storageState({ path: adminState });
});
