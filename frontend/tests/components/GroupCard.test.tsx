import React from 'react';
import { render, screen } from '@testing-library/react';
import GroupCard from '@/components/groups/GroupCard';
import { mockGroup } from '../helpers/fixtures';

// GroupCard uses api for WhatsApp share invite — mock it
jest.mock('@/lib/api', () => ({
  __esModule: true,
  default: {
    post: jest.fn(),
  },
}));

describe('GroupCard', () => {
  it('renders group name and description', () => {
    render(<GroupCard group={mockGroup} />);
    expect(screen.getByText(mockGroup.name)).toBeInTheDocument();
    expect(screen.getByText(mockGroup.description)).toBeInTheDocument();
  });

  it('shows member count', () => {
    render(<GroupCard group={mockGroup} />);
    expect(screen.getByText(String(mockGroup.memberCount))).toBeInTheDocument();
  });

  it('shows visibility badge', () => {
    render(<GroupCard group={mockGroup} />);
    expect(screen.getByText('Public')).toBeInTheDocument();
  });
});
