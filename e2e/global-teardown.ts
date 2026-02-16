import { FullConfig } from '@playwright/test';

async function globalTeardown(_config: FullConfig) {
  // Cleanup is handled by test DB reset if using test environment
  // For E2E against dev, we leave data intact
}

export default globalTeardown;
