import React, { ReactElement } from 'react';
import { render, RenderOptions } from '@testing-library/react';
import { AuthContextValue, User } from '@/context/AuthContext';

// Default mock users
export const mockUser: User = {
  id: 'test-user-id',
  _id: 'test-user-id',
  email: 'test@test.com',
  displayName: 'Test Dad',
  role: 'user',
  createdAt: '2024-01-01T00:00:00Z',
};

export const mockAdminUser: User = {
  ...mockUser,
  id: 'admin-user-id',
  _id: 'admin-user-id',
  role: 'admin',
  displayName: 'Admin Dad',
};

// Create a mock AuthContext value
export function createMockAuthContext(overrides?: Partial<AuthContextValue>): AuthContextValue {
  return {
    user: mockUser,
    isAuthenticated: true,
    isLoading: false,
    loading: false,
    error: null,
    login: jest.fn(),
    signup: jest.fn(),
    googleLogin: jest.fn(),
    logout: jest.fn(),
    clearError: jest.fn(),
    updateUser: jest.fn(),
    ...overrides,
  };
}

// Re-export for convenience
export { render };
export type { RenderOptions };
