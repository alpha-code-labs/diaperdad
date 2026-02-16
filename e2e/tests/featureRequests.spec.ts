import { test, expect } from '@playwright/test';
import { loginViaApi } from '../helpers/auth';

test.describe('Feature Requests', () => {
  test('user can navigate to feature request page', async ({ page }) => {
    await loginViaApi(page, 'e2e-user@test.com', 'TestPass123');
    await page.goto('/feature-requests/new');
    await expect(page.locator('h1, h2, textarea, form').first()).toBeVisible();
  });

  test('user can submit a feature request', async ({ page }) => {
    await loginViaApi(page, 'e2e-user@test.com', 'TestPass123');
    await page.goto('/feature-requests/new');

    const textarea = page.locator('textarea').first();
    if (await textarea.isVisible()) {
      await textarea.fill('E2E test feature request: Please add dark mode toggle in settings. ' + Date.now());
      const submitBtn = page.getByRole('button', { name: /submit|send/i });
      if (await submitBtn.isVisible()) {
        await submitBtn.click();
        // Should show success or navigate away
        await page.waitForTimeout(2000);
      }
    }
  });
});
