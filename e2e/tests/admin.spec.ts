import { test, expect } from '@playwright/test';
import { loginViaApi } from '../helpers/auth';

test.describe('Admin access control', () => {
  test('non-admin user cannot access /admin', async ({ page }) => {
    await loginViaApi(page, 'e2e-user@test.com', 'TestPass123');
    await page.goto('/admin');

    // Non-admin should be redirected to /dashboard
    await page.waitForURL(/dashboard|login/, { timeout: 10000 });
  });
});
