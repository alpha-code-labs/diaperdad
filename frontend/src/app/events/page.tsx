'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { format, isSameDay, parseISO } from 'date-fns';
import Link from 'next/link';
import api from '@/lib/api';
import { useAuthContext } from '@/context/AuthContext';
import EventCard, { DadEvent } from '@/components/events/EventCard';
import Button from '@/components/ui/Button';
import LoadingSpinner from '@/components/ui/LoadingSpinner';

type EventFilter = 'all' | 'IN_PERSON' | 'ONLINE';

export default function EventsPage() {
  const { isAuthenticated } = useAuthContext();
  const [events, setEvents] = useState<DadEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<EventFilter>('all');

  const fetchEvents = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params: Record<string, string | number> = {
        limit: 50,
        sort: 'startDate',
        order: 'asc',
      };
      if (filter !== 'all') {
        params.type = filter;
      }

      const res = await api.get('/events', { params });
      const raw = res.data?.data;
      const items = Array.isArray(raw) ? raw : Array.isArray(raw?.data) ? raw.data : [];

      setEvents(items);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to load events.';
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    fetchEvents();
  }, [fetchEvents]);


  // Group events by date for calendar-style display
  const groupedEvents = useMemo(() => {
    const groups: { date: Date; dateLabel: string; events: DadEvent[] }[] = [];

    events.forEach((event) => {
      const eventDate = parseISO(event.startDate);
      const existingGroup = groups.find((g) => isSameDay(g.date, eventDate));

      if (existingGroup) {
        existingGroup.events.push(event);
      } else {
        groups.push({
          date: eventDate,
          dateLabel: format(eventDate, 'EEEE, MMMM d, yyyy'),
          events: [event],
        });
      }
    });

    // Sort groups by date
    groups.sort((a, b) => a.date.getTime() - b.date.getTime());

    return groups;
  }, [events]);

  const filterOptions: { label: string; value: EventFilter }[] = [
    { label: 'All Events', value: 'all' },
    { label: 'In Person', value: 'IN_PERSON' },
    { label: 'Online', value: 'ONLINE' },
  ];

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Page Header */}
      <div className="mb-8 flex items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-heading font-bold text-gray-900 dark:text-gray-100">Upcoming Events</h1>
          <p className="mt-2 text-gray-600 dark:text-gray-400">
            Connect with other dads at meetups, workshops, and online events.
          </p>
        </div>
        {isAuthenticated && (
          <Link href="/events/new" className="flex-shrink-0">
            <Button variant="primary" size="sm">
              <svg
                className="h-4 w-4 mr-1.5"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M12 4.5v15m7.5-7.5h-15"
                />
              </svg>
              Create Event
            </Button>
          </Link>
        )}
      </div>

      {/* Filter Controls */}
      <div className="flex items-center gap-2 mb-8">
        {filterOptions.map((option) => (
          <button
            key={option.value}
            onClick={() => setFilter(option.value)}
            className={`
              px-4 py-2 text-sm font-medium rounded-lg transition-colors
              ${filter === option.value
                ? 'bg-dad-600 dark:bg-violet-600 text-white shadow-sm'
                : 'bg-white dark:bg-night-800 text-gray-600 dark:text-gray-400 border border-warm-200 dark:border-night-600 hover:bg-warm-50 dark:hover:bg-night-700'
              }
            `.trim()}
          >
            {option.label}
          </button>
        ))}
      </div>

      {/* Loading State */}
      {loading && (
        <div className="py-20">
          <LoadingSpinner size="lg" />
        </div>
      )}

      {/* Error State */}
      {error && !loading && (
        <div className="py-12 text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-red-100 mb-4">
            <svg
              className="w-8 h-8 text-red-500"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z"
              />
            </svg>
          </div>
          <p className="text-gray-700 dark:text-gray-300 font-medium">{error}</p>
          <button onClick={fetchEvents} className="mt-4 btn-primary">
            Try Again
          </button>
        </div>
      )}

      {/* Empty State */}
      {!loading && !error && events.length === 0 && (
        <div className="py-16 text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-gray-100 dark:bg-night-700 mb-4">
            <svg
              className="w-8 h-8 text-gray-400"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={1.5}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5"
              />
            </svg>
          </div>
          <p className="text-gray-500 dark:text-gray-400 text-lg">No upcoming events.</p>
          <p className="mt-1 text-gray-400 dark:text-gray-500 text-sm">
            Check back soon for new events in the dad community.
          </p>
        </div>
      )}

      {/* Calendar-style Date Groups */}
      {!loading && !error && groupedEvents.length > 0 && (
        <div className="space-y-8">
          {groupedEvents.map((group) => (
            <div key={group.dateLabel}>
              {/* Date Header */}
              <div className="flex items-center gap-3 mb-4">
                <div className="h-px flex-1 bg-warm-200 dark:bg-night-600" />
                <h2 className="text-sm font-heading font-semibold text-dad-600 dark:text-violet-400 whitespace-nowrap">
                  {group.dateLabel}
                </h2>
                <div className="h-px flex-1 bg-warm-200 dark:bg-night-600" />
              </div>

              {/* Events for this date */}
              <div className="space-y-3">
                {group.events.map((event) => (
                  <EventCard key={event.id} event={event} canCreateAnnouncement={isAuthenticated} />
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
