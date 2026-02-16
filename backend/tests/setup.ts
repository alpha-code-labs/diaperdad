import { execSync } from 'child_process';

export default async function globalSetup() {
  process.env.NODE_ENV = 'test';
  process.env.DATABASE_URL =
    process.env.DATABASE_URL ||
    'postgresql://dadplatform:change_me_strong_password@localhost:5433/dad_community_test?schema=public';
  process.env.JWT_SECRET = 'test-jwt-secret-for-testing-only';
  process.env.JWT_REFRESH_SECRET = 'test-refresh-secret-for-testing-only';
  process.env.JWT_EXPIRES_IN = '15m';
  process.env.JWT_REFRESH_EXPIRES_IN = '7d';
  process.env.CORS_ORIGIN = 'http://localhost:3000';
  process.env.GOOGLE_CLIENT_ID = 'test-google-client-id';

  // Push schema to test database
  execSync('npx prisma db push --skip-generate --accept-data-loss', {
    cwd: process.cwd(),
    env: { ...process.env },
    stdio: 'pipe',
  });
}
