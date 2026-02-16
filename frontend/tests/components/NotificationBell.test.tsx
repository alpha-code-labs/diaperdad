import React from 'react';
import { render, screen } from '@testing-library/react';
import NotificationBell from '@/components/notifications/NotificationBell';

// Mock dependencies
jest.mock('@/context/AuthContext', () => ({
  useAuthContext: jest.fn(),
}));
jest.mock('@/lib/api', () => ({
  __esModule: true,
  default: {
    get: jest.fn().mockResolvedValue({ data: { data: { count: 0, notifications: [] } } }),
    put: jest.fn().mockResolvedValue({}),
  },
}));

import { useAuthContext } from '@/context/AuthContext';

const mockUseAuthContext = useAuthContext as jest.Mock;

describe('NotificationBell', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders nothing when not authenticated', () => {
    mockUseAuthContext.mockReturnValue({ isAuthenticated: false });
    const { container } = render(<NotificationBell />);
    expect(container.innerHTML).toBe('');
  });

  it('renders bell button when authenticated', () => {
    mockUseAuthContext.mockReturnValue({ isAuthenticated: true });
    render(<NotificationBell />);
    expect(screen.getByLabelText(/notifications/i)).toBeInTheDocument();
  });

  it('shows unread badge when count is returned from API', async () => {
    const mockApi = require('@/lib/api').default;
    mockApi.get.mockResolvedValueOnce({
      data: { data: { count: 3 } },
    });

    mockUseAuthContext.mockReturnValue({ isAuthenticated: true });
    render(<NotificationBell />);

    // The count badge appears after the async fetch
    const badge = await screen.findByText('3');
    expect(badge).toBeInTheDocument();
  });
});
