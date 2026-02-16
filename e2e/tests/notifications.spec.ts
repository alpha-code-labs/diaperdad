import { test, expect } from '@playwright/test';
import { loginViaApi } from '../helpers/auth';

test.describe('Notifications', () => {
  test.beforeEach(async ({ page }) => {
    await loginViaApi(page, 'e2e-user@test.com', 'TestPass123');
  });

  test('notifications page loads', async ({ page }) => {
    await page.goto('/notifications');
    await expect(page.locator('h1, h2').first()).toBeVisible();
  });

  test('notification bell is visible in navbar', async ({ page }) => {
    await page.goto('/dashboard');
    // The bell is an <a> link to /notifications in the top navbar
    const bell = page.locator('a[href="/notifications"]');
    await expect(bell).toBeVisible({ timeout: 5000 });
  });
});
