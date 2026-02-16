import { test, expect } from '@playwright/test';

test.describe('Navigation — core pages load', () => {
  test('home page loads', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveTitle(/DiaperDad|Dad/i);
  });

  test('forums page loads', async ({ page }) => {
    await page.goto('/forums');
    await expect(page.locator('h1, h2').first()).toBeVisible();
  });

  test('groups page loads', async ({ page }) => {
    await page.goto('/groups');
    await expect(page.locator('h1, h2').first()).toBeVisible();
  });

  test('articles page loads', async ({ page }) => {
    await page.goto('/articles');
    await expect(page.locator('h1, h2').first()).toBeVisible();
  });

  test('events page loads', async ({ page }) => {
    await page.goto('/events');
    await expect(page.locator('h1, h2').first()).toBeVisible();
  });

  test('login page loads', async ({ page }) => {
    await page.goto('/login');
    await expect(page.getByRole('button', { name: /Sign In/i })).toBeVisible();
  });

  test('signup page loads', async ({ page }) => {
    await page.goto('/signup');
    await expect(page.getByRole('button', { name: /Create Account/i })).toBeVisible();
  });
});
