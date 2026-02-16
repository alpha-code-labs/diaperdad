'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  FiHome,
  FiMessageSquare,
  FiUsers,
  FiUser,
} from 'react-icons/fi';
import { FiGrid } from 'react-icons/fi';

/* ── Types ─────────────────────────────────────────────────────── */

interface MobileNavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
}

/* ── Nav items ─────────────────────────────────────────────────── */

const navItems: MobileNavItem[] = [
  { label: 'Home', href: '/dashboard', icon: FiGrid },
  { label: 'Forums', href: '/forums', icon: FiHome },
  { label: 'Groups', href: '/groups', icon: FiUsers },
  { label: 'Messages', href: '/messages', icon: FiMessageSquare },
  { label: 'Profile', href: '/profile', icon: FiUser },
];

/* ── MobileNav ─────────────────────────────────────────────────── */

export default function MobileNav() {
  const pathname = usePathname();

  const isActive = (href: string): boolean => {
    if (href === '/dashboard') return pathname === '/dashboard';
    return pathname.startsWith(href);
  };

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-40 bg-white dark:bg-night-800 border-t border-gray-200 dark:border-night-600 shadow-nav lg:hidden"
      aria-label="Mobile navigation"
    >
      <div className="flex items-center justify-around h-16 px-2">
        {navItems.map((item) => {
          const active = isActive(item.href);
          const Icon = item.icon;

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`
                flex flex-col items-center justify-center gap-0.5 flex-1 py-1 rounded-lg transition-colors
                ${active ? 'text-dad-600 dark:text-violet-400' : 'text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-400'}
              `}
              aria-current={active ? 'page' : undefined}
            >
              <div className="relative">
                <Icon size={22} className={active ? 'text-dad-600 dark:text-violet-400' : ''} />
                {/* Active indicator dot */}
                {active && (
                  <span
                    className="absolute -bottom-1 left-1/2 -translate-x-1/2 h-1 w-1 rounded-full bg-dad-500"
                    aria-hidden="true"
                  />
                )}
              </div>
              <span
                className={`text-[10px] font-medium mt-0.5 ${
                  active ? 'text-dad-700 dark:text-violet-300 font-semibold' : ''
                }`}
              >
                {item.label}
              </span>
            </Link>
          );
        })}
      </div>

      {/* Safe-area inset for notched devices */}
      <div className="h-[env(safe-area-inset-bottom)]" />
    </nav>
  );
}
