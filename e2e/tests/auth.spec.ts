import { test, expect } from '@playwright/test';

test.describe('Auth flows', () => {
  test('user can sign up with valid data', async ({ page }) => {
    await page.goto('/signup');

    const uniqueEmail = `e2e-signup-${Date.now()}@test.com`;
    await page.getByPlaceholder('How should we call you?').fill('Signup Dad');
    await page.getByPlaceholder('you@example.com').fill(uniqueEmail);
    await page.getByPlaceholder('At least 8 characters').fill('TestPass123');
    await page.getByPlaceholder('Re-enter your password').fill('TestPass123');

    // Select a dad type
    await page.locator('#signup-dadType').selectOption('NEW_DAD');

    await page.getByRole('button', { name: /Create Account/i }).click();

    // Should navigate away from signup (to onboarding or dashboard)
    await page.waitForURL((url) => !url.pathname.includes('/signup'), { timeout: 15000 });
  });

  test('user can log in with valid credentials', async ({ page }) => {
    await page.goto('/login');
    await page.getByPlaceholder('you@example.com').fill('e2e-user@test.com');
    await page.getByPlaceholder('Enter your password').fill('TestPass123');
    await page.getByRole('button', { name: /Sign In/i }).click();

    await page.waitForURL((url) => !url.pathname.includes('/login'), { timeout: 10000 });
  });

  test('login fails with wrong password', async ({ page }) => {
    await page.goto('/login');
    await page.getByPlaceholder('you@example.com').fill('e2e-user@test.com');
    await page.getByPlaceholder('Enter your password').fill('WrongPassword');
    await page.getByRole('button', { name: /Sign In/i }).click();

    // Should show error and stay on login page
    await expect(page.locator('[role="alert"], .text-red-500, .text-red-600, .text-red-700, .text-destructive').first()).toBeVisible({ timeout: 5000 });
  });

  test('visiting protected page while logged out redirects to login', async ({ page }) => {
    await page.goto('/dashboard');
    await page.waitForURL(/login/, { timeout: 10000 });
  });
});
