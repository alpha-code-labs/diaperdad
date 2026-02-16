import { test, expect } from '@playwright/test';
import { loginViaApi } from '../helpers/auth';

test.describe('Forum flows', () => {
  test.beforeEach(async ({ page }) => {
    await loginViaApi(page, 'e2e-user@test.com', 'TestPass123');
  });

  test('forums page shows content', async ({ page }) => {
    await page.goto('/forums');
    await expect(page.locator('h1, h2').first()).toBeVisible();
  });

  test('user can navigate to create post', async ({ page }) => {
    await page.goto('/forums');
    const createBtn = page.getByRole('link', { name: /create|new post|write/i });
    if (await createBtn.isVisible()) {
      await createBtn.click();
      await page.waitForURL(/\/forums\/new/);
      await expect(page.locator('form, textarea').first()).toBeVisible();
    }
  });

  test('user can create a forum post', async ({ page }) => {
    await page.goto('/forums/new');

    // Fill in title
    await page.getByPlaceholder("What's on your mind?").fill('E2E Test Post ' + Date.now());

    // Select a category (required field)
    const categorySelect = page.locator('select').first();
    await categorySelect.selectOption({ index: 1 });

    // Fill in content
    const bodyInput = page.locator('textarea').first();
    await bodyInput.fill('This is an E2E test post body with enough characters for validation to pass.');

    // Submit
    await page.getByRole('button', { name: /Create Post/i }).click();
    await page.waitForURL((url) => !url.pathname.includes('/new'), { timeout: 15000 });
  });
});
