'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { format } from 'date-fns';
import Badge from '@/components/ui/Badge';

const API_BASE = process.env.NEXT_PUBLIC_API_URL?.replace(/\/api$/, '') || 'http://localhost:4000';

const placeholderGradients = [
  'from-dad-500 to-dad-700',
  'from-sage-500 to-sage-700',
  'from-gold-500 to-gold-700',
  'from-warm-400 to-warm-600',
  'from-dad-400 to-sage-600',
  'from-gold-400 to-dad-600',
];

function getGradient(title: string): string {
  let hash = 0;
  for (let i = 0; i < title.length; i++) {
    hash = title.charCodeAt(i) + ((hash << 5) - hash);
  }
  return placeholderGradients[Math.abs(hash) % placeholderGradients.length];
}

export interface DadEvent {
  id: string;
  title: string;
  description: string;
  type: 'IN_PERSON' | 'ONLINE';
  location?: string | null;
  eventUrl?: string | null;
  imageUrl?: string | null;
  startDate: string;
  endDate?: string | null;
  maxAttendees?: number | null;
  groupId?: string | null;
  group?: {
    id: string;
    name: string;
    slug: string;
  } | null;
  organizer?: {
    id: string;
    displayName: string;
  };
  _count?: {
    registrations: number;
  };
}

interface EventCardProps {
  event: DadEvent;
  canCreateAnnouncement?: boolean;
}

export default function EventCard({ event, canCreateAnnouncement = false }: EventCardProps) {
  const router = useRouter();
  const [imageError, setImageError] = useState(false);

  const startDate = event.startDate ? new Date(event.startDate) : null;
  const startValid = startDate && !isNaN(startDate.getTime());
  const monthShort = startValid ? format(startDate, 'MMM').toUpperCase() : '—';
  const dayNum = startValid ? format(startDate, 'd') : '—';
  const timeString = startValid ? format(startDate, 'h:mm a') : 'TBD';
  const endDate = event.endDate ? new Date(event.endDate) : null;
  const endTimeString = endDate && !isNaN(endDate.getTime())
    ? format(endDate, 'h:mm a')
    : null;

  const registrations = event._count?.registrations ?? 0;
  const spotsRemaining =
    event.maxAttendees != null ? event.maxAttendees - registrations : null;

  const isOnline = event.type === 'ONLINE';

  const hasImage = !!event.imageUrl && !imageError;
  const imgSrc = event.imageUrl?.startsWith('/uploads')
    ? `${API_BASE}${event.imageUrl}`
    : event.imageUrl;
  const gradient = getGradient(event.title);

  return (
    <Link href={`/events/${event.id}`} className="block group">
      <div className="bg-white dark:bg-night-800 rounded-xl border border-warm-200 dark:border-night-600 shadow-card overflow-hidden transition-all duration-200 hover:shadow-card-hover hover:-translate-y-0.5 flex">
        {/* Left visual column: image or gradient+letter fallback */}
        <div className="flex-shrink-0 w-24 relative overflow-hidden">
          {hasImage ? (
            <img
              src={imgSrc!}
              alt={event.title}
              className="h-full w-full object-cover"
              onError={() => setImageError(true)}
            />
          ) : (
            <div className={`h-full w-full bg-gradient-to-br ${gradient} flex items-center justify-center`}>
              <span className="text-2xl font-bold text-white/80">
                {event.title.charAt(0).toUpperCase()}
              </span>
            </div>
          )}
          {/* Date chip overlay */}
          <div className="absolute bottom-1.5 left-1.5 bg-white/90 dark:bg-night-800/90 backdrop-blur-sm rounded-lg px-2 py-1 text-center shadow-sm">
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-dad-600 dark:text-violet-400 leading-tight">
              {monthShort}
            </span>
            <span className="block text-sm font-bold text-gray-900 dark:text-gray-100 leading-tight">{dayNum}</span>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 p-4 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <h3 className="text-base font-bold text-gray-900 dark:text-gray-100 group-hover:text-dad-600 dark:group-hover:text-violet-400 transition-colors line-clamp-1">
              {event.title}
            </h3>
            <Badge variant={isOnline ? 'info' : 'success'} size="sm">
              {isOnline ? 'Online' : 'In Person'}
            </Badge>
          </div>

          {/* Location or URL */}
          <div className="mt-1.5 flex items-center gap-1.5 text-sm text-gray-500 dark:text-gray-400">
            {isOnline ? (
              <>
                <svg
                  className="w-3.5 h-3.5 flex-shrink-0"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M13.19 8.688a4.5 4.5 0 011.242 7.244l-4.5 4.5a4.5 4.5 0 01-6.364-6.364l1.757-1.757m13.35-.622l1.757-1.757a4.5 4.5 0 00-6.364-6.364l-4.5 4.5a4.5 4.5 0 001.242 7.244"
                  />
                </svg>
                <span className="truncate">Virtual Event</span>
              </>
            ) : event.location ? (
              <>
                <svg
                  className="w-3.5 h-3.5 flex-shrink-0"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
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
                </svg>
                <span className="truncate">{event.location}</span>
              </>
            ) : null}
          </div>

          {/* Time */}
          <div className="mt-1 flex items-center gap-1.5 text-sm text-gray-500 dark:text-gray-400">
            <svg
              className="w-3.5 h-3.5 flex-shrink-0"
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
            <span>
              {timeString}
              {endTimeString && ` - ${endTimeString}`}
            </span>
          </div>

          {/* Spots remaining */}
          {spotsRemaining !== null && (
            <div className="mt-2">
              {spotsRemaining > 0 ? (
                <span
                  className={`text-xs font-medium ${
                    spotsRemaining <= 5
                      ? 'text-amber-600'
                      : 'text-gray-500 dark:text-gray-400'
                  }`}
                >
                  {spotsRemaining} spot{spotsRemaining !== 1 ? 's' : ''} remaining
                </span>
              ) : (
                <span className="text-xs font-medium text-red-500 dark:text-red-400">
                  Event full
                </span>
              )}
            </div>
          )}

          {/* Create Announcement button (admin-only) */}
          {canCreateAnnouncement && event.groupId && (
            <div className="mt-2">
              <button
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  router.push(`/groups/${event.groupId}?announce=true`);
                }}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-600 hover:text-amber-700 transition-colors"
              >
                <svg
                  className="w-3.5 h-3.5"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M10.34 15.84c-.688-.06-1.386-.09-2.09-.09H7.5a4.5 4.5 0 110-9h.75c.704 0 1.402-.03 2.09-.09m0 9.18c.253.962.584 1.892.985 2.783.247.55.06 1.21-.463 1.511l-.657.38c-.551.318-1.26.117-1.527-.461a20.845 20.845 0 01-1.44-4.282m3.102.069a18.03 18.03 0 01-.59-4.59c0-1.586.205-3.124.59-4.59m0 9.18a23.848 23.848 0 018.835 2.535M10.34 6.66a23.847 23.847 0 008.835-2.535m0 0A23.74 23.74 0 0018.795 3m.38 1.125a23.91 23.91 0 011.014 5.395m-1.014 8.855c-.118.38-.245.754-.38 1.125m.38-1.125a23.91 23.91 0 001.014-5.395m0-3.46c.495.413.811 1.035.811 1.73 0 .695-.316 1.317-.811 1.73m0-3.46a24.347 24.347 0 010 3.46"
                  />
                </svg>
                Create Announcement
              </button>
            </div>
          )}
        </div>
      </div>
    </Link>
  );
}
