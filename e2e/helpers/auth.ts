import { Page } from '@playwright/test';

/**
 * Log in via the UI login form.
 */
export async function loginAs(page: Page, email: string, password: string) {
  await page.goto('/login');
  await page.getByPlaceholder('you@example.com').fill(email);
  await page.getByPlaceholder('Enter your password').fill(password);
  await page.getByRole('button', { name: /Sign In/i }).click();
  // Wait for navigation away from login page
  await page.waitForURL((url) => !url.pathname.includes('/login'), { timeout: 15000 });
}

/**
 * Login via API and set tokens in localStorage (faster than UI login).
 */
export async function loginViaApi(page: Page, email: string, password: string) {
  const response = await page.request.post('http://localhost:4000/api/auth/login', {
    data: { email, password },
  });

  const body = await response.json();
  const { user, accessToken, refreshToken } = body.data;

  // Navigate to app first so we can set localStorage on the right origin
  await page.goto('/');
  await page.evaluate(
    ({ at, rt, u }) => {
      localStorage.setItem('accessToken', at);
      localStorage.setItem('refreshToken', rt);
      localStorage.setItem('user', JSON.stringify(u));
    },
    { at: accessToken, rt: refreshToken, u: user },
  );

  // Reload so AuthContext picks up the stored tokens
  await page.reload();
  // Wait for AuthContext to finish initialising (calls /auth/me)
  await page.waitForTimeout(1000);
}
