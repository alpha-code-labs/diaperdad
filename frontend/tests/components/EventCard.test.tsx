import React from 'react';
import { render, screen } from '@testing-library/react';
import EventCard from '@/components/events/EventCard';
import { mockEvent } from '../helpers/fixtures';

describe('EventCard', () => {
  it('renders event title', () => {
    render(<EventCard event={mockEvent} />);
    expect(screen.getByText(mockEvent.title)).toBeInTheDocument();
  });

  it('shows type badge for online event', () => {
    render(<EventCard event={mockEvent} />);
    expect(screen.getByText('Online')).toBeInTheDocument();
  });

  it('shows "In Person" badge for in-person event', () => {
    const inPersonEvent = {
      ...mockEvent,
      id: 'event-2',
      type: 'IN_PERSON' as const,
      location: 'Central Park, NYC',
    };
    render(<EventCard event={inPersonEvent} />);
    expect(screen.getByText('In Person')).toBeInTheDocument();
    expect(screen.getByText('Central Park, NYC')).toBeInTheDocument();
  });
});
