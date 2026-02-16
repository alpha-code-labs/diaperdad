import React from 'react';
import { render, screen } from '@testing-library/react';
import Navbar from '@/components/layout/Navbar';

// Mock all external dependencies
jest.mock('@/context/AuthContext', () => ({
  useAuthContext: jest.fn(),
}));

jest.mock('@/context/ThemeContext', () => ({
  useTheme: jest.fn(() => ({
    isDark: false,
    toggleTheme: jest.fn(),
  })),
}));

jest.mock('@/hooks/useNotifications', () => ({
  useNotifications: jest.fn(() => ({
    unreadCount: 0,
    markAllAsRead: jest.fn(),
    notifications: [],
    loading: false,
    refresh: jest.fn(),
    markAsRead: jest.fn(),
  })),
}));

jest.mock('@/lib/socket', () => ({
  connectSocket: jest.fn(),
  disconnectSocket: jest.fn(),
  getSocket: jest.fn(),
}));

import { useAuthContext } from '@/context/AuthContext';
const mockUseAuthContext = useAuthContext as jest.Mock;

describe('Navbar', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders brand name', () => {
    mockUseAuthContext.mockReturnValue({
      user: null,
      isAuthenticated: false,
      logout: jest.fn(),
    });
    render(<Navbar />);
    expect(screen.getByText('DiaperDad')).toBeInTheDocument();
  });

  it('shows login link when unauthenticated', () => {
    mockUseAuthContext.mockReturnValue({
      user: null,
      isAuthenticated: false,
      logout: jest.fn(),
    });

    // usePathname returns a non-home/non-auth page so the auth buttons show
    const { usePathname } = require('next/navigation');
    (usePathname as jest.Mock).mockReturnValue('/articles');

    render(<Navbar />);
    expect(screen.getByText('Log In')).toBeInTheDocument();
    expect(screen.getByText('Sign Up')).toBeInTheDocument();
  });

  it('shows user menu when authenticated', () => {
    mockUseAuthContext.mockReturnValue({
      user: {
        id: 'u1',
        _id: 'u1',
        displayName: 'Papa Bear',
        email: 'papa@test.com',
        role: 'user',
        createdAt: '2024-01-01',
      },
      isAuthenticated: true,
      logout: jest.fn(),
    });
    render(<Navbar />);
    // The AvatarDropdown renders a button with aria-label "User menu"
    expect(screen.getByLabelText('User menu')).toBeInTheDocument();
  });
});
