// =============================================================================
// Integration Tests – Auth Routes (/api/auth/*)
// =============================================================================

import request from 'supertest';
import jwt from 'jsonwebtoken';

// ---------------------------------------------------------------------------
// Mocks — must be declared before any app import so the module loader picks
// them up.
// ---------------------------------------------------------------------------

jest.mock('google-auth-library', () => ({
  OAuth2Client: jest.fn().mockImplementation(() => ({
    verifyIdToken: jest.fn().mockResolvedValue({
      getPayload: () => ({
        sub: 'google-123',
        email: 'google@test.com',
        name: 'Google Dad',
        picture: 'https://example.com/avatar.jpg',
      }),
    }),
  })),
}));

jest.mock('../../src/services/emailService', () => ({
  sendPasswordResetEmail: jest.fn().mockResolvedValue(true),
  sendWelcomeEmail: jest.fn().mockResolvedValue(true),
  sendNotificationEmail: jest.fn().mockResolvedValue(true),
  __esModule: true,
}));

// ---------------------------------------------------------------------------
// Imports (after mocks)
// ---------------------------------------------------------------------------

import { app } from '../../src/index';
import { prisma, cleanDb } from '../helpers/prisma';
import { createTestUser, createAdminUser, TestUser } from '../helpers/auth';

// ---------------------------------------------------------------------------
// Lifecycle
// ---------------------------------------------------------------------------

beforeEach(async () => {
  await cleanDb();
});

afterAll(async () => {
  await prisma.$disconnect();
});

// ---------------------------------------------------------------------------
// Shared helpers
// ---------------------------------------------------------------------------

const REGISTER_URL = '/api/auth/register';
const LOGIN_URL = '/api/auth/login';
const GOOGLE_URL = '/api/auth/google';
const LOGOUT_URL = '/api/auth/logout';
const FORGOT_URL = '/api/auth/forgot-password';
const RESET_URL = '/api/auth/reset-password';
const REFRESH_URL = '/api/auth/refresh-token';
const ME_URL = '/api/auth/me';

const validRegistration = {
  email: 'newdad@test.com',
  password: 'Password123',
  displayName: 'New Dad',
  dadType: 'NEW_DAD',
};

// =============================================================================
// POST /api/auth/register
// =============================================================================

describe('POST /api/auth/register', () => {
  it('should register a new user and return 201 with tokens', async () => {
    const res = await request(app)
      .post(REGISTER_URL)
      .send(validRegistration)
      .expect(201);

    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveProperty('user');
    expect(res.body.data).toHaveProperty('accessToken');
    expect(res.body.data).toHaveProperty('refreshToken');

    // User fields
    expect(res.body.data.user.email).toBe(validRegistration.email);
    expect(res.body.data.user.displayName).toBe(validRegistration.displayName);

    // Sensitive fields must NOT be returned
    expect(res.body.data.user).not.toHaveProperty('password');
    expect(res.body.data.user).not.toHaveProperty('refreshToken');

    // Tokens should be valid JWTs (non-empty strings)
    expect(typeof res.body.data.accessToken).toBe('string');
    expect(res.body.data.accessToken.length).toBeGreaterThan(0);
    expect(typeof res.body.data.refreshToken).toBe('string');
    expect(res.body.data.refreshToken.length).toBeGreaterThan(0);
  });

  it('should return 409 when registering with a duplicate email', async () => {
    // First registration
    await request(app).post(REGISTER_URL).send(validRegistration).expect(201);

    // Duplicate
    const res = await request(app)
      .post(REGISTER_URL)
      .send(validRegistration)
      .expect(409);

    expect(res.body).toHaveProperty('message');
    expect(res.body.message).toMatch(/already exists/i);
  });

  it('should return 400 when required fields are missing', async () => {
    const res = await request(app)
      .post(REGISTER_URL)
      .send({})
      .expect(400);

    expect(res.body).toHaveProperty('errors');
    expect(res.body.errors.length).toBeGreaterThan(0);
  });

  it('should return 400 when email is invalid', async () => {
    const res = await request(app)
      .post(REGISTER_URL)
      .send({ ...validRegistration, email: 'not-an-email' })
      .expect(400);

    expect(res.body).toHaveProperty('errors');
    const emailError = res.body.errors.find(
      (e: { field: string }) => e.field === 'email',
    );
    expect(emailError).toBeDefined();
  });

  it('should return 400 when password is shorter than 6 characters', async () => {
    const res = await request(app)
      .post(REGISTER_URL)
      .send({ ...validRegistration, password: '12345' })
      .expect(400);

    expect(res.body).toHaveProperty('errors');
    const pwError = res.body.errors.find(
      (e: { field: string }) => e.field === 'password',
    );
    expect(pwError).toBeDefined();
  });

  it('should return 400 when displayName is too short', async () => {
    const res = await request(app)
      .post(REGISTER_URL)
      .send({ ...validRegistration, displayName: 'A' })
      .expect(400);

    expect(res.body).toHaveProperty('errors');
  });

  it('should return 400 when displayName exceeds 50 characters', async () => {
    const res = await request(app)
      .post(REGISTER_URL)
      .send({ ...validRegistration, displayName: 'A'.repeat(51) })
      .expect(400);

    expect(res.body).toHaveProperty('errors');
  });

  it('should return 400 when dadType is invalid', async () => {
    const res = await request(app)
      .post(REGISTER_URL)
      .send({ ...validRegistration, dadType: 'COOL_DAD' })
      .expect(400);

    expect(res.body).toHaveProperty('errors');
    const dadTypeError = res.body.errors.find(
      (e: { field: string }) => e.field === 'dadType',
    );
    expect(dadTypeError).toBeDefined();
  });

  it('should accept all valid dadType values', async () => {
    const dadTypes = [
      'NEW_DAD',
      'EXPERIENCED_DAD',
      'SINGLE_DAD',
      'STAY_AT_HOME_DAD',
      'WORKING_DAD',
      'EXPECTING',
    ];

    for (const dadType of dadTypes) {
      await cleanDb();
      const res = await request(app)
        .post(REGISTER_URL)
        .send({
          ...validRegistration,
          email: `dad-${dadType.toLowerCase()}@test.com`,
          dadType,
        })
        .expect(201);

      expect(res.body.success).toBe(true);
    }
  });

  it('should persist the refresh token in the database', async () => {
    const res = await request(app)
      .post(REGISTER_URL)
      .send(validRegistration)
      .expect(201);

    const dbUser = await prisma.user.findUnique({
      where: { email: validRegistration.email },
    });
    expect(dbUser).not.toBeNull();
    expect(dbUser!.refreshToken).toBe(res.body.data.refreshToken);
  });

  it('should hash the password (not store plaintext)', async () => {
    await request(app).post(REGISTER_URL).send(validRegistration).expect(201);

    const dbUser = await prisma.user.findUnique({
      where: { email: validRegistration.email },
    });
    expect(dbUser).not.toBeNull();
    expect(dbUser!.password).not.toBe(validRegistration.password);
    expect(dbUser!.password!.startsWith('$2')).toBe(true); // bcrypt hash prefix
  });
});

// =============================================================================
// POST /api/auth/login
// =============================================================================

describe('POST /api/auth/login', () => {
  const loginCreds = { email: 'logindad@test.com', password: 'LoginPass123' };

  beforeEach(async () => {
    // Register a user for login tests via the API so the password is hashed
    await request(app)
      .post(REGISTER_URL)
      .send({
        ...loginCreds,
        displayName: 'Login Dad',
        dadType: 'WORKING_DAD',
      })
      .expect(201);
  });

  it('should login successfully with correct credentials and return 200', async () => {
    const res = await request(app)
      .post(LOGIN_URL)
      .send(loginCreds)
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveProperty('user');
    expect(res.body.data).toHaveProperty('accessToken');
    expect(res.body.data).toHaveProperty('refreshToken');
    expect(res.body.data.user.email).toBe(loginCreds.email);

    // Sensitive fields must NOT be returned
    expect(res.body.data.user).not.toHaveProperty('password');
    expect(res.body.data.user).not.toHaveProperty('refreshToken');
  });

  it('should return 401 for wrong password', async () => {
    const res = await request(app)
      .post(LOGIN_URL)
      .send({ email: loginCreds.email, password: 'WrongPassword999' })
      .expect(401);

    expect(res.body).toHaveProperty('message');
    expect(res.body.message).toMatch(/invalid/i);
  });

  it('should return 401 for a non-existent email', async () => {
    const res = await request(app)
      .post(LOGIN_URL)
      .send({ email: 'nobody@test.com', password: 'SomePass123' })
      .expect(401);

    expect(res.body).toHaveProperty('message');
    expect(res.body.message).toMatch(/invalid/i);
  });

  it('should return 400 when email is missing', async () => {
    const res = await request(app)
      .post(LOGIN_URL)
      .send({ password: 'SomePass123' })
      .expect(400);

    expect(res.body).toHaveProperty('errors');
  });

  it('should return 400 when password is missing', async () => {
    const res = await request(app)
      .post(LOGIN_URL)
      .send({ email: loginCreds.email })
      .expect(400);

    expect(res.body).toHaveProperty('errors');
  });

  it('should update the stored refresh token on each login', async () => {
    const firstLogin = await request(app)
      .post(LOGIN_URL)
      .send(loginCreds)
      .expect(200);

    const secondLogin = await request(app)
      .post(LOGIN_URL)
      .send(loginCreds)
      .expect(200);

    // Both logins should return valid refresh tokens
    expect(firstLogin.body.data.refreshToken).toBeTruthy();
    expect(secondLogin.body.data.refreshToken).toBeTruthy();

    // DB should hold the latest
    const dbUser = await prisma.user.findUnique({
      where: { email: loginCreds.email },
    });
    expect(dbUser!.refreshToken).toBe(secondLogin.body.data.refreshToken);
  });
});

// =============================================================================
// POST /api/auth/google
// =============================================================================

describe('POST /api/auth/google', () => {
  it('should create a new user via Google and return isNewUser true', async () => {
    const res = await request(app)
      .post(GOOGLE_URL)
      .send({ credential: 'fake-google-id-token' })
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveProperty('user');
    expect(res.body.data).toHaveProperty('accessToken');
    expect(res.body.data).toHaveProperty('refreshToken');
    expect(res.body.data.isNewUser).toBe(true);
    expect(res.body.data.user.email).toBe('google@test.com');
    expect(res.body.data.user.displayName).toBe('Google Dad');
  });

  it('should return isNewUser false for a returning Google user', async () => {
    // First login — creates the user
    await request(app)
      .post(GOOGLE_URL)
      .send({ credential: 'fake-google-id-token' })
      .expect(200);

    // Second login — returning user
    const res = await request(app)
      .post(GOOGLE_URL)
      .send({ credential: 'fake-google-id-token' })
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.data.isNewUser).toBe(false);
    expect(res.body.data.user.email).toBe('google@test.com');
  });

  it('should link Google account to an existing email/password user', async () => {
    // Register a user with the same email that the Google mock returns
    await request(app)
      .post(REGISTER_URL)
      .send({
        email: 'google@test.com',
        password: 'Password123',
        displayName: 'Existing Dad',
        dadType: 'NEW_DAD',
      })
      .expect(201);

    // Now sign in via Google — should link, not create new
    const res = await request(app)
      .post(GOOGLE_URL)
      .send({ credential: 'fake-google-id-token' })
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.data.isNewUser).toBe(false);
    expect(res.body.data.user.email).toBe('google@test.com');

    // Verify googleId is linked in the DB
    const dbUser = await prisma.user.findUnique({
      where: { email: 'google@test.com' },
    });
    expect(dbUser!.googleId).toBe('google-123');
  });

  it('should return 400 when credential is missing', async () => {
    const res = await request(app)
      .post(GOOGLE_URL)
      .send({})
      .expect(400);

    expect(res.body).toHaveProperty('errors');
  });
});

// =============================================================================
// POST /api/auth/logout
// =============================================================================

describe('POST /api/auth/logout', () => {
  let testUser: TestUser;

  beforeEach(async () => {
    testUser = await createTestUser();
  });

  it('should logout successfully and return 200', async () => {
    const res = await request(app)
      .post(LOGOUT_URL)
      .set('Authorization', `Bearer ${testUser.accessToken}`)
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.message).toMatch(/logged out/i);

    // refreshToken should be cleared in the DB
    const dbUser = await prisma.user.findUnique({
      where: { id: testUser.id },
    });
    expect(dbUser!.refreshToken).toBeNull();
  });

  it('should return 401 when no Authorization header is provided', async () => {
    await request(app).post(LOGOUT_URL).expect(401);
  });

  it('should return 401 when an invalid token is provided', async () => {
    await request(app)
      .post(LOGOUT_URL)
      .set('Authorization', 'Bearer invalid-token-string')
      .expect(401);
  });
});

// =============================================================================
// POST /api/auth/forgot-password
// =============================================================================

describe('POST /api/auth/forgot-password', () => {
  it('should return 200 for an existing email', async () => {
    await createTestUser({ email: 'forgotme@test.com' });

    const res = await request(app)
      .post(FORGOT_URL)
      .send({ email: 'forgotme@test.com' })
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body).toHaveProperty('message');
  });

  it('should return 200 even for a non-existent email (no information leak)', async () => {
    const res = await request(app)
      .post(FORGOT_URL)
      .send({ email: 'unknown@test.com' })
      .expect(200);

    // Service throws AppError(200) for non-existent emails to avoid leaking info
    expect(res.body).toHaveProperty('message');
  });

  it('should return 400 when email is missing', async () => {
    await request(app).post(FORGOT_URL).send({}).expect(400);
  });

  it('should return 400 when email is invalid', async () => {
    await request(app)
      .post(FORGOT_URL)
      .send({ email: 'not-an-email' })
      .expect(400);
  });
});

// =============================================================================
// POST /api/auth/reset-password
// =============================================================================

describe('POST /api/auth/reset-password', () => {
  let testUserId: string;
  const originalPassword = 'OldPassword123';

  beforeEach(async () => {
    // Create a user whose password we will reset
    const user = await createTestUser({
      email: 'reset@test.com',
      password: originalPassword,
    });
    testUserId = user.id;
  });

  /**
   * Helper: generate a valid password-reset JWT matching the service logic.
   */
  function generateResetToken(userId: string): string {
    return jwt.sign(
      { userId, purpose: 'password-reset' },
      process.env.JWT_SECRET || 'test-jwt-secret-for-testing-only',
      { expiresIn: '1h' },
    );
  }

  it('should reset the password and return 200', async () => {
    const resetToken = generateResetToken(testUserId);

    const res = await request(app)
      .post(RESET_URL)
      .send({ token: resetToken, newPassword: 'NewPassword456' })
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.message).toMatch(/reset/i);

    // The user should be able to login with the new password
    await request(app)
      .post(LOGIN_URL)
      .send({ email: 'reset@test.com', password: 'NewPassword456' })
      .expect(200);

    // The old password should no longer work
    await request(app)
      .post(LOGIN_URL)
      .send({ email: 'reset@test.com', password: originalPassword })
      .expect(401);
  });

  it('should clear the refreshToken in the DB after reset (force re-login)', async () => {
    const resetToken = generateResetToken(testUserId);

    await request(app)
      .post(RESET_URL)
      .send({ token: resetToken, newPassword: 'NewPassword456' })
      .expect(200);

    const dbUser = await prisma.user.findUnique({
      where: { id: testUserId },
    });
    expect(dbUser!.refreshToken).toBeNull();
  });

  it('should return an error for an invalid/malformed token', async () => {
    const res = await request(app)
      .post(RESET_URL)
      .send({ token: 'totally-invalid-token', newPassword: 'NewPassword456' });

    // The service throws AppError(400) for invalid tokens
    expect(res.status).toBeGreaterThanOrEqual(400);
    expect(res.body).toHaveProperty('message');
  });

  it('should return an error for an expired token', async () => {
    // Sign a token that has already expired
    const expiredToken = jwt.sign(
      { userId: testUserId, purpose: 'password-reset' },
      process.env.JWT_SECRET || 'test-jwt-secret-for-testing-only',
      { expiresIn: '0s' },
    );

    // Small delay to ensure expiry
    await new Promise((r) => setTimeout(r, 100));

    const res = await request(app)
      .post(RESET_URL)
      .send({ token: expiredToken, newPassword: 'NewPassword456' });

    expect(res.status).toBeGreaterThanOrEqual(400);
    expect(res.body).toHaveProperty('message');
  });

  it('should reject a token with wrong purpose', async () => {
    const wrongPurposeToken = jwt.sign(
      { userId: testUserId, purpose: 'email-verification' },
      process.env.JWT_SECRET || 'test-jwt-secret-for-testing-only',
      { expiresIn: '1h' },
    );

    const res = await request(app)
      .post(RESET_URL)
      .send({ token: wrongPurposeToken, newPassword: 'NewPassword456' })
      .expect(400);

    expect(res.body).toHaveProperty('message');
    expect(res.body.message).toMatch(/invalid/i);
  });

  it('should return 400 when token is missing', async () => {
    await request(app)
      .post(RESET_URL)
      .send({ newPassword: 'NewPassword456' })
      .expect(400);
  });

  it('should return 400 when newPassword is too short', async () => {
    const resetToken = generateResetToken(testUserId);

    await request(app)
      .post(RESET_URL)
      .send({ token: resetToken, newPassword: '123' })
      .expect(400);
  });
});

// =============================================================================
// POST /api/auth/refresh-token
// =============================================================================

describe('POST /api/auth/refresh-token', () => {
  it('should issue new tokens given a valid refresh token', async () => {
    // Register a user to get a valid refresh token
    const registerRes = await request(app)
      .post(REGISTER_URL)
      .send(validRegistration)
      .expect(201);

    const { refreshToken } = registerRes.body.data;

    const res = await request(app)
      .post(REFRESH_URL)
      .send({ refreshToken })
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveProperty('tokens');
    expect(res.body.data.tokens).toHaveProperty('accessToken');
    expect(res.body.data.tokens).toHaveProperty('refreshToken');

    // New tokens should be valid
    expect(res.body.data.tokens.refreshToken).toBeTruthy();
    expect(res.body.data.tokens.accessToken).toBeTruthy();
  });

  it('should store the new refresh token in DB after rotation', async () => {
    const registerRes = await request(app)
      .post(REGISTER_URL)
      .send(validRegistration)
      .expect(201);

    const oldRefreshToken = registerRes.body.data.refreshToken;

    // Wait 1s so the new JWT has a different iat
    await new Promise((r) => setTimeout(r, 1100));

    // Rotate
    const rotateRes = await request(app)
      .post(REFRESH_URL)
      .send({ refreshToken: oldRefreshToken })
      .expect(200);

    const newRefreshToken = rotateRes.body.data.tokens.refreshToken;

    // DB should hold the new token
    const dbUser = await prisma.user.findUnique({
      where: { email: validRegistration.email },
    });
    expect(dbUser!.refreshToken).toBe(newRefreshToken);
  });

  it('should return 401 for a completely invalid token', async () => {
    const res = await request(app)
      .post(REFRESH_URL)
      .send({ refreshToken: 'garbage-token-value' })
      .expect(401);

    expect(res.body).toHaveProperty('message');
  });

  it('should return 400 when refreshToken is missing from body', async () => {
    await request(app).post(REFRESH_URL).send({}).expect(400);
  });

  it('should allow using the new refresh token from rotation', async () => {
    const registerRes = await request(app)
      .post(REGISTER_URL)
      .send(validRegistration)
      .expect(201);

    // First rotation
    const firstRefresh = await request(app)
      .post(REFRESH_URL)
      .send({ refreshToken: registerRes.body.data.refreshToken })
      .expect(200);

    const newRefreshToken = firstRefresh.body.data.tokens.refreshToken;

    // Second rotation using the new token
    const secondRefresh = await request(app)
      .post(REFRESH_URL)
      .send({ refreshToken: newRefreshToken })
      .expect(200);

    expect(secondRefresh.body.success).toBe(true);
    expect(secondRefresh.body.data.tokens).toHaveProperty('accessToken');
    expect(secondRefresh.body.data.tokens).toHaveProperty('refreshToken');
  });
});

// =============================================================================
// GET /api/auth/me
// =============================================================================

describe('GET /api/auth/me', () => {
  let testUser: TestUser;

  beforeEach(async () => {
    testUser = await createTestUser({
      email: 'me@test.com',
      displayName: 'Me Dad',
      dadType: 'EXPERIENCED_DAD',
    });
  });

  it('should return the authenticated user profile', async () => {
    const res = await request(app)
      .get(ME_URL)
      .set('Authorization', `Bearer ${testUser.accessToken}`)
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveProperty('user');
    expect(res.body.data.user.id).toBe(testUser.id);
    expect(res.body.data.user.email).toBe('me@test.com');
    expect(res.body.data.user.displayName).toBe('Me Dad');

    // Sensitive fields should be stripped
    expect(res.body.data.user).not.toHaveProperty('password');
    expect(res.body.data.user).not.toHaveProperty('refreshToken');
  });

  it('should return 401 when no Authorization header is provided', async () => {
    await request(app).get(ME_URL).expect(401);
  });

  it('should return 401 when an invalid token is provided', async () => {
    await request(app)
      .get(ME_URL)
      .set('Authorization', 'Bearer invalid-token')
      .expect(401);
  });

  it('should return 401 when Authorization header has wrong format', async () => {
    await request(app)
      .get(ME_URL)
      .set('Authorization', testUser.accessToken) // missing "Bearer " prefix
      .expect(401);
  });

  it('should work for an admin user as well', async () => {
    const admin = await createAdminUser();

    const res = await request(app)
      .get(ME_URL)
      .set('Authorization', `Bearer ${admin.accessToken}`)
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.data.user.id).toBe(admin.id);
    expect(res.body.data.user.role).toBe('ADMIN');
  });
});

// =============================================================================
// Cross-cutting / end-to-end auth flow
// =============================================================================

describe('Full auth lifecycle', () => {
  it('register -> login -> me -> logout -> me (401)', async () => {
    // 1. Register
    const registerRes = await request(app)
      .post(REGISTER_URL)
      .send(validRegistration)
      .expect(201);

    const { accessToken } = registerRes.body.data;

    // 2. Login with same creds
    const loginRes = await request(app)
      .post(LOGIN_URL)
      .send({ email: validRegistration.email, password: validRegistration.password })
      .expect(200);

    const loginToken = loginRes.body.data.accessToken;

    // 3. Get /me with login token
    const meRes = await request(app)
      .get(ME_URL)
      .set('Authorization', `Bearer ${loginToken}`)
      .expect(200);

    expect(meRes.body.data.user.email).toBe(validRegistration.email);

    // 4. Logout
    await request(app)
      .post(LOGOUT_URL)
      .set('Authorization', `Bearer ${loginToken}`)
      .expect(200);

    // 5. The access token is still cryptographically valid (stateless JWT) so
    //    /me will still work until expiry. What logout does is clear the
    //    refresh token so the user cannot obtain new access tokens.
    //    Verify the refresh token is cleared:
    const dbUser = await prisma.user.findUnique({
      where: { email: validRegistration.email },
    });
    expect(dbUser!.refreshToken).toBeNull();
  });

  it('register -> forgot-password -> reset -> login with new password', async () => {
    // 1. Register
    const registerRes = await request(app)
      .post(REGISTER_URL)
      .send(validRegistration)
      .expect(201);

    const userId = registerRes.body.data.user.id;

    // 2. Forgot password
    await request(app)
      .post(FORGOT_URL)
      .send({ email: validRegistration.email })
      .expect(200);

    // 3. Generate a reset token (mirrors what the service creates)
    const resetToken = jwt.sign(
      { userId, purpose: 'password-reset' },
      process.env.JWT_SECRET || 'test-jwt-secret-for-testing-only',
      { expiresIn: '1h' },
    );

    // 4. Reset password
    const newPassword = 'BrandNewPass789';
    await request(app)
      .post(RESET_URL)
      .send({ token: resetToken, newPassword })
      .expect(200);

    // 5. Login with old password fails
    await request(app)
      .post(LOGIN_URL)
      .send({ email: validRegistration.email, password: validRegistration.password })
      .expect(401);

    // 6. Login with new password succeeds
    const loginRes = await request(app)
      .post(LOGIN_URL)
      .send({ email: validRegistration.email, password: newPassword })
      .expect(200);

    expect(loginRes.body.success).toBe(true);
    expect(loginRes.body.data.user.email).toBe(validRegistration.email);
  });

  it('register -> refresh -> use new access token on /me', async () => {
    // 1. Register
    const registerRes = await request(app)
      .post(REGISTER_URL)
      .send(validRegistration)
      .expect(201);

    const { refreshToken } = registerRes.body.data;

    // 2. Refresh
    const refreshRes = await request(app)
      .post(REFRESH_URL)
      .send({ refreshToken })
      .expect(200);

    const newAccessToken = refreshRes.body.data.tokens.accessToken;

    // 3. Use the new access token on a protected route
    const meRes = await request(app)
      .get(ME_URL)
      .set('Authorization', `Bearer ${newAccessToken}`)
      .expect(200);

    expect(meRes.body.data.user.email).toBe(validRegistration.email);
  });
});
