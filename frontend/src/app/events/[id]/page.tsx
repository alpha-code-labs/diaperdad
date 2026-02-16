'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { format } from 'date-fns';
import api from '@/lib/api';
import { useAuthContext } from '@/context/AuthContext';
import { DadEvent } from '@/components/events/EventCard';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import Avatar from '@/components/ui/Avatar';
import UserLink from '@/components/ui/UserLink';
import LoadingSpinner from '@/components/ui/LoadingSpinner';

const API_BASE = process.env.NEXT_PUBLIC_API_URL?.replace(/\/api$/, '') || 'http://localhost:4000';

interface Attendee {
  id: string;
  user: {
    id: string;
    displayName: string;
    avatar?: string;
  };
}

interface FullEvent extends DadEvent {
  registrations?: Attendee[];
}

export default function EventDetailPage() {
  const params = useParams();
  const id = params?.id as string;
  const { user, isAuthenticated } = useAuthContext();

  const [event, setEvent] = useState<FullEvent | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isRegistered, setIsRegistered] = useState(false);
  const [registerLoading, setRegisterLoading] = useState(false);
  const [registerError, setRegisterError] = useState<string | null>(null);
  const [headerImageError, setHeaderImageError] = useState(false);

  // Fetch event
  const fetchEvent = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const res = await api.get(`/events/${id}`);
      const raw = res.data?.data || res.data;
      const eventData = raw.event || raw;
      setEvent(eventData);

      // Check if current user is registered
      if (user && eventData.registrations) {
        const found = eventData.registrations.some(
          (r: { user: { id: string } }) => r.user.id === user.id
        );
        setIsRegistered(found);
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to load event.';
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [id, user]);

  useEffect(() => {
    fetchEvent();
  }, [fetchEvent]);

  // Register for event
  const handleRegister = async () => {
    if (!isAuthenticated) return;
    setRegisterLoading(true);
    setRegisterError(null);
    try {
      await api.post(`/events/${id}/register`);
      setIsRegistered(true);
      // Refresh event to get updated count and attendee list
      fetchEvent();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to register.';
      setRegisterError(message);
    } finally {
      setRegisterLoading(false);
    }
  };

  // Cancel registration
  const handleCancelRegistration = async () => {
    if (!isAuthenticated) return;
    setRegisterLoading(true);
    setRegisterError(null);
    try {
      await api.delete(`/events/${id}/register`);
      setIsRegistered(false);
      // Refresh event to get updated count and attendee list
      fetchEvent();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to cancel registration.';
      setRegisterError(message);
    } finally {
      setRegisterLoading(false);
    }
  };

  // Loading State
  if (loading) {
    return (
      <div className="py-20">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  // Error State
  if (error || !event) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center">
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
        <p className="text-gray-700 dark:text-gray-300 font-medium">{error || 'Event not found.'}</p>
        <Link href="/events" className="inline-block mt-4 btn-primary">
          Back to Events
        </Link>
      </div>
    );
  }

  const startDate = event.startDate ? new Date(event.startDate) : null;
  const endDate = event.endDate ? new Date(event.endDate) : null;
  const startValid = startDate && !isNaN(startDate.getTime());
  const endValid = endDate && !isNaN(endDate.getTime());

  const formattedFullDate = startValid ? format(startDate, 'EEEE, MMMM d, yyyy') : 'Date TBD';
  const formattedStartTime = startValid ? format(startDate, 'h:mm a') : 'Time TBD';
  const formattedEndTime = endValid ? format(endDate, 'h:mm a') : null;

  const registrations = event._count?.registrations ?? event.registrations?.length ?? 0;
  const spotsRemaining =
    event.maxAttendees != null ? event.maxAttendees - registrations : null;
  const isFull = spotsRemaining !== null && spotsRemaining <= 0;
  const isOnline = event.type === 'ONLINE';

  const attendees = event.registrations || [];

  const descriptionParagraphs = event.description
    .split('\n\n')
    .filter((p) => p.trim().length > 0);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Breadcrumb */}
      <nav className="mb-6 text-sm text-gray-500 dark:text-gray-400" aria-label="Breadcrumb">
        <ol className="flex items-center gap-2">
          <li>
            <Link href="/events" className="hover:text-blue-600 transition-colors">
              Events
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li className="text-gray-900 dark:text-gray-100 font-medium truncate max-w-xs">
            {event.title}
          </li>
        </ol>
      </nav>

      <div className="lg:flex lg:gap-8">
        {/* Main Content */}
        <div className="lg:flex-1 min-w-0">
          <div className="bg-white dark:bg-night-800 rounded-xl border border-gray-200 dark:border-night-600 shadow-sm overflow-hidden">
            {/* Header with image or gradient */}
            <div className="relative overflow-hidden">
              {event.imageUrl && !headerImageError ? (
                <>
                  <img
                    src={event.imageUrl.startsWith('/uploads') ? `${API_BASE}${event.imageUrl}` : event.imageUrl}
                    alt={event.title}
                    className="w-full h-48 md:h-56 object-cover"
                    onError={() => setHeaderImageError(true)}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/30 to-transparent" />
                  <div className="absolute bottom-0 left-0 right-0 px-6 py-6 md:px-8">
                    <div className="flex items-start gap-3 mb-3">
                      <Badge variant={isOnline ? 'info' : 'success'} size="md">
                        {isOnline ? 'Online Event' : 'In Person'}
                      </Badge>
                    </div>
                    <h1 className="text-2xl md:text-3xl font-bold text-white leading-tight">
                      {event.title}
                    </h1>
                  </div>
                </>
              ) : (
                <div className="bg-gradient-to-r from-blue-600 to-indigo-700 px-6 py-8 md:px-8 md:py-10">
                  <div className="flex items-start gap-3 mb-4">
                    <Badge variant={isOnline ? 'info' : 'success'} size="md">
                      {isOnline ? 'Online Event' : 'In Person'}
                    </Badge>
                  </div>
                  <h1 className="text-2xl md:text-3xl font-bold text-white leading-tight">
                    {event.title}
                  </h1>
                </div>
              )}
            </div>

            <div className="p-6 md:p-8">
              {/* Event Details Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
                {/* Date */}
                <div className="flex items-start gap-3 p-4 bg-gray-50 dark:bg-night-700 rounded-lg">
                  <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center">
                    <svg
                      className="w-5 h-5 text-blue-600"
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={2}
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5"
                      />
                    </svg>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">
                      Date
                    </p>
                    <p className="text-sm font-medium text-gray-900 dark:text-gray-100 mt-0.5">
                      {formattedFullDate}
                    </p>
                  </div>
                </div>

                {/* Time */}
                <div className="flex items-start gap-3 p-4 bg-gray-50 dark:bg-night-700 rounded-lg">
                  <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center">
                    <svg
                      className="w-5 h-5 text-blue-600"
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={2}
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z"
                      />
                    </svg>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">
                      Time
                    </p>
                    <p className="text-sm font-medium text-gray-900 dark:text-gray-100 mt-0.5">
                      {formattedStartTime}
                      {formattedEndTime && ` - ${formattedEndTime}`}
                    </p>
                  </div>
                </div>

                {/* Location / Link */}
                <div className="flex items-start gap-3 p-4 bg-gray-50 dark:bg-night-700 rounded-lg">
                  <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center">
                    <svg
                      className="w-5 h-5 text-blue-600"
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={2}
                    >
                      {isOnline ? (
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M13.19 8.688a4.5 4.5 0 011.242 7.244l-4.5 4.5a4.5 4.5 0 01-6.364-6.364l1.757-1.757m13.35-.622l1.757-1.757a4.5 4.5 0 00-6.364-6.364l-4.5 4.5a4.5 4.5 0 001.242 7.244"
                        />
                      ) : (
                        <>
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z"
                          />
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z"
                          />
                        </>
                      )}
                    </svg>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">
                      {isOnline ? 'Event Link' : 'Location'}
                    </p>
                    {isOnline ? (
                      event.eventUrl ? (
                        <a
                          href={event.eventUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-sm font-medium text-blue-600 hover:underline mt-0.5 block truncate"
                        >
                          Join Online
                        </a>
                      ) : (
                        <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">Link will be shared</p>
                      )
                    ) : (
                      <p className="text-sm font-medium text-gray-900 dark:text-gray-100 mt-0.5">
                        {event.location || 'TBA'}
                      </p>
                    )}
                  </div>
                </div>

                {/* Attendees */}
                <div className="flex items-start gap-3 p-4 bg-gray-50 dark:bg-night-700 rounded-lg">
                  <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center">
                    <svg
                      className="w-5 h-5 text-blue-600"
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={2}
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z"
                      />
                    </svg>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">
                      Attendees
                    </p>
                    <p className="text-sm font-medium text-gray-900 dark:text-gray-100 mt-0.5">
                      {registrations} registered
                      {event.maxAttendees && (
                        <span className="text-gray-500 dark:text-gray-400"> / {event.maxAttendees} max</span>
                      )}
                    </p>
                    {spotsRemaining !== null && spotsRemaining > 0 && spotsRemaining <= 10 && (
                      <p className="text-xs text-amber-600 font-medium mt-0.5">
                        Only {spotsRemaining} spot{spotsRemaining !== 1 ? 's' : ''} left
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Organizer */}
              {event.organizer && (
                <div className="mb-6 flex items-center gap-3 pb-6 border-b border-gray-200 dark:border-night-600">
                  <div>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Organized by</p>
                    <UserLink
                      userId={event.organizer.id}
                      displayName={event.organizer.displayName}
                      avatarSize="md"
                      nameClassName="text-sm font-semibold text-gray-900 dark:text-gray-100 group-hover/user:text-dad-600 dark:group-hover/user:text-violet-400 group-hover/user:underline transition-colors"
                    />
                  </div>
                </div>
              )}

              {/* Description */}
              <div>
                <h2 className="text-lg font-bold text-gray-900 dark:text-gray-100 mb-4">About this event</h2>
                <div className="space-y-4">
                  {descriptionParagraphs.map((paragraph, index) => (
                    <p key={index} className="text-gray-700 dark:text-gray-300 leading-relaxed">
                      {paragraph}
                    </p>
                  ))}
                </div>
              </div>

              {/* Register / Cancel Button */}
              <div className="mt-8 pt-6 border-t border-gray-200 dark:border-night-600">
                {registerError && (
                  <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/30 rounded-lg">
                    <p className="text-sm text-red-700 dark:text-red-400">{registerError}</p>
                  </div>
                )}

                {isAuthenticated ? (
                  isRegistered ? (
                    <div className="flex items-center gap-4">
                      <div className="flex items-center gap-2 text-emerald-600">
                        <svg
                          className="w-5 h-5"
                          xmlns="http://www.w3.org/2000/svg"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                          strokeWidth={2}
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                          />
                        </svg>
                        <span className="text-sm font-semibold">You are registered</span>
                      </div>
                      <Button
                        variant="danger"
                        size="sm"
                        onClick={handleCancelRegistration}
                        loading={registerLoading}
                      >
                        Cancel Registration
                      </Button>
                    </div>
                  ) : (
                    <Button
                      onClick={handleRegister}
                      loading={registerLoading}
                      disabled={isFull}
                      size="lg"
                      className="w-full sm:w-auto"
                    >
                      {isFull ? 'Event Full' : 'Register for Event'}
                    </Button>
                  )
                ) : (
                  <div className="p-4 bg-gray-50 dark:bg-night-700 rounded-lg border border-gray-200 dark:border-night-600 text-center">
                    <p className="text-gray-600 dark:text-gray-400 text-sm">
                      <Link href="/login" className="text-blue-600 hover:underline font-medium">
                        Sign in
                      </Link>{' '}
                      to register for this event.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Sidebar: Attendee List */}
        <aside className="mt-8 lg:mt-0 lg:w-72 lg:flex-shrink-0">
          <div className="bg-white dark:bg-night-800 rounded-xl border border-gray-200 dark:border-night-600 shadow-sm p-6 sticky top-8">
            <h3 className="text-sm font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-4">
              Attendees ({registrations})
            </h3>

            {attendees.length === 0 ? (
              <p className="text-sm text-gray-400 dark:text-gray-500">No attendees yet. Be the first to register!</p>
            ) : (
              <div className="space-y-3">
                {attendees.slice(0, 15).map((attendee) => (
                  <UserLink
                    key={attendee.id}
                    userId={attendee.user.id}
                    displayName={attendee.user.displayName}
                    avatarUrl={attendee.user.avatar}
                    avatarSize="sm"
                    nameClassName="text-sm text-gray-700 dark:text-gray-300 font-medium truncate group-hover/user:text-dad-600 dark:group-hover/user:text-violet-400 group-hover/user:underline transition-colors"
                  />
                ))}
                {attendees.length > 15 && (
                  <p className="text-xs text-gray-400 dark:text-gray-500 pt-1">
                    +{attendees.length - 15} more attendees
                  </p>
                )}
              </div>
            )}

            {/* Quick Stats */}
            <div className="mt-6 pt-4 border-t border-gray-200 dark:border-night-600 space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-gray-500 dark:text-gray-400">Type</span>
                <span className="font-medium text-gray-900 dark:text-gray-100">
                  {isOnline ? 'Online' : 'In Person'}
                </span>
              </div>
              {event.maxAttendees && (
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500 dark:text-gray-400">Capacity</span>
                  <span className="font-medium text-gray-900 dark:text-gray-100">
                    {registrations}/{event.maxAttendees}
                  </span>
                </div>
              )}
              <div className="flex justify-between text-sm">
                <span className="text-gray-500 dark:text-gray-400">Date</span>
                <span className="font-medium text-gray-900 dark:text-gray-100">
                  {startValid ? format(startDate, 'MMM d') : 'TBD'}
                </span>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
