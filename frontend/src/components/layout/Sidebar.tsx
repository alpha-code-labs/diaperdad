'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  FiGrid,
  FiHome,
  FiUsers,
  FiMessageSquare,
  FiBookOpen,
  FiStar,
  FiCalendar,
  FiFlag,
  FiUserCheck,
  FiFileText,
} from 'react-icons/fi';
import { useAuthContext } from '@/context/AuthContext';

/* ── Types ─────────────────────────────────────────────────────── */

interface SidebarLink {
  label: string;
  href: string;
  icon: React.ReactNode;
}

/* ── Link data ─────────────────────────────────────────────────── */

const mainLinks: SidebarLink[] = [
  { label: 'Dashboard', href: '/dashboard', icon: <FiGrid size={18} /> },
  { label: 'Forums', href: '/forums', icon: <FiHome size={18} /> },
  { label: 'Groups', href: '/groups', icon: <FiUsers size={18} /> },
  { label: 'Messages', href: '/messages', icon: <FiMessageSquare size={18} /> },
  { label: 'Articles', href: '/articles', icon: <FiBookOpen size={18} /> },
  { label: 'Reviews', href: '/reviews', icon: <FiStar size={18} /> },
  { label: 'Events', href: '/events', icon: <FiCalendar size={18} /> },
];

const adminLinks: SidebarLink[] = [
  { label: 'Reports', href: '/admin/reports', icon: <FiFlag size={18} /> },
  { label: 'Users', href: '/admin/users', icon: <FiUserCheck size={18} /> },
  { label: 'Audit Log', href: '/admin/audit-log', icon: <FiFileText size={18} /> },
];

/* ── SidebarItem ───────────────────────────────────────────────── */

interface SidebarItemProps {
  link: SidebarLink;
  isActive: boolean;
}

function SidebarItem({ link, isActive }: SidebarItemProps) {
  return (
    <Link
      href={link.href}
      className={`
        group flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors duration-150
        ${
          isActive
            ? 'bg-dad-50 dark:bg-violet-900/30 text-dad-700 dark:text-violet-300 border-l-0'
            : 'text-gray-600 dark:text-gray-400 hover:bg-warm-50 dark:hover:bg-night-700 hover:text-gray-900 dark:hover:text-gray-100'
        }
      `}
      aria-current={isActive ? 'page' : undefined}
    >
      <span
        className={`shrink-0 transition-colors ${
          isActive ? 'text-dad-600 dark:text-violet-400' : 'text-gray-400 dark:text-gray-500 group-hover:text-gray-600 dark:group-hover:text-gray-300'
        }`}
      >
        {link.icon}
      </span>
      <span className="truncate">{link.label}</span>
      {isActive && (
        <span className="ml-auto h-1.5 w-1.5 rounded-full bg-dad-500" aria-hidden="true" />
      )}
    </Link>
  );
}

/* ── Sidebar ───────────────────────────────────────────────────── */

export default function Sidebar() {
  const pathname = usePathname();
  const { user } = useAuthContext();

  const isActive = (href: string): boolean => {
    if (href === '/dashboard') return pathname === '/dashboard';
    return pathname.startsWith(href);
  };

  const isAdminOrMod = user?.role === 'admin' || user?.role === 'moderator';

  return (
    <aside className="hidden lg:flex lg:flex-col lg:w-60 lg:shrink-0 lg:border-r lg:border-warm-200 dark:lg:border-night-600 lg:bg-warm-50/50 dark:lg:bg-night-900/50 h-[calc(100vh-4rem)] sticky top-16 overflow-y-auto">
      {/* Main navigation */}
      <nav className="flex-1 px-3 py-4 space-y-1" aria-label="Main navigation">
        <p className="px-3 mb-2 text-[11px] font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500">
          Navigate
        </p>
        {mainLinks.map((link) => (
          <SidebarItem key={link.href} link={link} isActive={isActive(link.href)} />
        ))}
      </nav>

      {/* Admin section */}
      {isAdminOrMod && (
        <nav className="px-3 pb-4 space-y-1 border-t border-warm-100 dark:border-night-700 pt-4" aria-label="Admin navigation">
          <p className="px-3 mb-2 text-[11px] font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500">
            Admin
          </p>
          {adminLinks.map((link) => (
            <SidebarItem key={link.href} link={link} isActive={isActive(link.href)} />
          ))}
        </nav>
      )}

      {/* Footer branding */}
      <div className="px-4 py-3 border-t border-warm-100 dark:border-night-700">
        <p className="text-[11px] text-gray-400 dark:text-gray-500">DiaperDad v1.0</p>
      </div>
    </aside>
  );
}
