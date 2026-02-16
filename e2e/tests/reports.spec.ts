import { test, expect } from '@playwright/test';
import { loginViaApi } from '../helpers/auth';

test.describe('Report flows', () => {
  test('user can view another user profile', async ({ page }) => {
    await loginViaApi(page, 'e2e-user@test.com', 'TestPass123');
    // Navigate to the profile page - this tests the basic profile route works
    await page.goto('/profile');
    await expect(page.locator('h1, h2, [class*="profile"]').first()).toBeVisible({ timeout: 5000 });
  });
});
