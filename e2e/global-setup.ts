import { FullConfig } from '@playwright/test';

async function globalSetup(_config: FullConfig) {
  // Seed test data via API calls
  const API = 'http://localhost:4000/api';

  try {
    // Register test user
    await fetch(`${API}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'e2e-user@test.com',
        password: 'TestPass123',
        displayName: 'E2E Test Dad',
        dadType: 'NEW_DAD',
      }),
    });

    // Register admin user (will need to be promoted via DB in real setup)
    await fetch(`${API}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'e2e-admin@test.com',
        password: 'AdminPass123',
        displayName: 'E2E Admin Dad',
        dadType: 'EXPERIENCED_DAD',
      }),
    });
  } catch (e) {
    console.warn('[E2E Setup] Seed may have partially failed (users might already exist):', e);
  }
}

export default globalSetup;
