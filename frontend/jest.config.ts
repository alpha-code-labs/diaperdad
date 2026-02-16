import type { Config } from 'jest';
import nextJest from 'next/jest.js';

const createJestConfig = nextJest({ dir: './' });

const config: Config = {
  testEnvironment: 'jsdom',
  roots: ['<rootDir>/tests'],
  testMatch: ['**/*.test.{ts,tsx}'],
  setupFilesAfterEnv: ['<rootDir>/jest.setup.ts'],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
    '^next/navigation$': '<rootDir>/__mocks__/next/navigation.ts',
    '^next/link$': '<rootDir>/__mocks__/next/link.tsx',
    '^next/image$': '<rootDir>/__mocks__/next/image.tsx',
  },
  testTimeout: 10000,
};

export default createJestConfig(config);
