import bcrypt from 'bcryptjs';
import { prisma } from './prisma';
import { generateAccessToken } from '../../src/config/jwt';

export interface TestUser {
  id: string;
  email: string;
  displayName: string;
  role: string;
  accessToken: string;
}

/**
 * Create a user directly in the DB and return their access token.
 * Bypasses the API so tests can set up auth state instantly.
 */
export async function createTestUser(overrides?: Partial<{
  email: string;
  displayName: string;
  role: 'ADMIN' | 'MODERATOR' | 'AUTHOR' | 'MEMBER';
  password: string;
  dadType: string;
}>): Promise<TestUser> {
  const email = overrides?.email || `testuser-${Date.now()}-${Math.random().toString(36).slice(2)}@test.com`;
  const password = overrides?.password || 'TestPass123';
  const hashedPassword = await bcrypt.hash(password, 10);

  const user = await prisma.user.create({
    data: {
      email,
      password: hashedPassword,
      displayName: overrides?.displayName || 'Test User',
      role: overrides?.role || 'MEMBER',
      dadType: (overrides?.dadType as any) || 'NEW_DAD',
    },
  });

  const accessToken = generateAccessToken(user.id, user.role);

  return {
    id: user.id,
    email: user.email,
    displayName: user.displayName,
    role: user.role,
    accessToken,
  };
}

export async function createAdminUser(email?: string): Promise<TestUser> {
  return createTestUser({
    role: 'ADMIN',
    email: email || `admin-${Date.now()}-${Math.random().toString(36).slice(2)}@test.com`,
    displayName: 'Admin Dad',
  });
}

export async function createModeratorUser(email?: string): Promise<TestUser> {
  return createTestUser({
    role: 'MODERATOR',
    email: email || `mod-${Date.now()}-${Math.random().toString(36).slice(2)}@test.com`,
    displayName: 'Moderator Dad',
  });
}
