'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Card from '@/components/ui/Card';
import api from '@/lib/api';

const API_BASE = process.env.NEXT_PUBLIC_API_URL?.replace(/\/api$/, '') || 'http://localhost:4000';

export interface GroupCardData {
  id: string;
  name: string;
  slug: string;
  description: string;
  imageUrl?: string | null;
  memberCount: number;
  visibility?: string;
}

interface GroupCardProps {
  group: GroupCardData;
}

const placeholderGradients = [
  'from-dad-500 to-dad-700',
  'from-sage-500 to-sage-700',
  'from-gold-500 to-gold-700',
  'from-warm-400 to-warm-600',
  'from-dad-400 to-sage-600',
  'from-gold-400 to-dad-600',
];

function getGradient(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return placeholderGradients[Math.abs(hash) % placeholderGradients.length];
}

export default function GroupCard({ group }: GroupCardProps) {
  const gradient = getGradient(group.name);
  const [shareLoading, setShareLoading] = useState(false);
  const [shareError, setShareError] = useState('');
  const [imageError, setImageError] = useState(false);

  const hasImage = !!group.imageUrl && !imageError;
  const imgSrc = group.imageUrl?.startsWith('/uploads')
    ? `${API_BASE}${group.imageUrl}`
    : group.imageUrl;

  const handleWhatsAppShare = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setShareError('');

    const origin = typeof window !== 'undefined' ? window.location.origin : '';

    if (group.visibility === 'PRIVATE') {
      // Private group — request invite token from API
      setShareLoading(true);
      try {
        const res = await api.post(`/groups/${group.id}/invite`);
        const token = res.data?.data?.invite?.token;
        if (!token) throw new Error('No token returned');
        const inviteUrl = `${origin}/invite/${token}`;
        const message = `You're invited to a private group on DiaperDad: ${group.name}\n${inviteUrl}`;
        window.open(`https://wa.me/?text=${encodeURIComponent(message)}`, '_blank');
      } catch (err: unknown) {
        const status = (err as { response?: { status?: number } })?.response?.status;
        if (status === 403) {
          setShareError('Only owner/admins can share private groups');
        } else {
          setShareError('Failed to generate invite link');
        }
        setTimeout(() => setShareError(''), 3000);
      } finally {
        setShareLoading(false);
      }
    } else {
      // Public group — share direct URL
      const groupUrl = `${origin}/groups/${group.id}`;
      const message = `Join my group on DiaperDad: ${group.name}\n${groupUrl}`;
      window.open(`https://wa.me/?text=${encodeURIComponent(message)}`, '_blank');
    }
  };

  return (
    <Link href={`/groups/${group.id}`} className="block">
      <Card hover className="overflow-hidden h-full">
        {/* Group Image / Placeholder */}
        <div className="relative h-36 w-full overflow-hidden">
          {hasImage ? (
            <img
              src={imgSrc!}
              alt={group.name}
              className="h-full w-full object-cover"
              onError={() => setImageError(true)}
            />
          ) : (
            <div
              className={`h-full w-full bg-gradient-to-br ${gradient} flex items-center justify-center`}
            >
              <span className="text-4xl font-bold text-white/80">
                {group.name.charAt(0).toUpperCase()}
              </span>
            </div>
          )}
          {/*
            Online count overlay (large groups only).
            Source: group.memberCount — a denormalised INT column on the Group table,
            incremented/decremented by join/leave operations. NOT derived from
            _count.memberships or relation length. Requires reseed if seed value changes.
            Online estimate: 40% of memberCount, displayed when memberCount >= 500.
          */}
          {(group.memberCount ?? 0) >= 500 && (
            <div className="absolute top-2 right-2 bg-emerald-600/90 text-white text-xs font-medium px-2 py-1 rounded-full flex items-center gap-1">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-300 inline-block" />
              <span>{Math.round((group.memberCount ?? 0) * 0.4).toLocaleString()} online</span>
            </div>
          )}

          {/* Member count overlay — uses denormalised group.memberCount column */}
          <div className="absolute bottom-2 right-2 bg-black/60 text-white text-xs font-medium px-2 py-1 rounded-full flex items-center gap-1">
            <svg
              className="h-3.5 w-3.5"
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
            <span>{(group.memberCount ?? 0).toLocaleString()}</span>
          </div>
        </div>

        {/* Content */}
        <div className="p-4">
          <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100 truncate">
            {group.name}
          </h3>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400 line-clamp-2 leading-relaxed">
            {group.description}
          </p>

          {/* Footer: visibility badge + WhatsApp share */}
          <div className="mt-3 flex items-center justify-between">
            {group.visibility === 'PRIVATE' ? (
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-700">
                Private
              </span>
            ) : (
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-warm-100 text-warm-700">
                Public
              </span>
            )}

            <button
              onClick={handleWhatsAppShare}
              disabled={shareLoading}
              className="inline-flex items-center gap-1 text-xs font-medium text-green-600 hover:text-green-700 transition-colors disabled:opacity-50"
              title="Share on WhatsApp"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
              </svg>
              {shareLoading ? 'Sharing...' : 'Share'}
            </button>
          </div>

          {/* Share error */}
          {shareError && (
            <p className="mt-1 text-xs text-red-500 dark:text-red-400">{shareError}</p>
          )}
        </div>
      </Card>
    </Link>
  );
}
