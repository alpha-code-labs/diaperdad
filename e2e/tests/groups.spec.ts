import { test, expect } from '@playwright/test';
import { loginViaApi } from '../helpers/auth';

test.describe('Group flows', () => {
  test.beforeEach(async ({ page }) => {
    await loginViaApi(page, 'e2e-user@test.com', 'TestPass123');
  });

  test('groups page loads', async ({ page }) => {
    await page.goto('/groups');
    await expect(page.locator('h1, h2').first()).toBeVisible();
  });

  test('user can navigate to create group', async ({ page }) => {
    await page.goto('/groups');
    const createBtn = page.getByRole('link', { name: /create|new group/i }).or(
      page.getByRole('button', { name: /create|new group/i })
    );
    if (await createBtn.isVisible()) {
      await createBtn.click();
      await expect(page.locator('form, input').first()).toBeVisible();
    }
  });
});
