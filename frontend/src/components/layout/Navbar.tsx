'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import {
  FiHome,
  FiMessageSquare,
  FiUsers,
  FiBell,
  FiSearch,
  FiMenu,
  FiX,
  FiLogOut,
  FiSettings,
  FiUser,
  FiBookOpen,
  FiStar,
  FiCalendar,
  FiGrid,
  FiSend,
  FiTool,
  FiMoon,
  FiSun,
} from 'react-icons/fi';
import { useAuthContext } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { useNotifications } from '@/hooks/useNotifications';

/* ── Nav link data ─────────────────────────────────────────────── */

interface NavLink {
  label: string;
  href: string;
  icon: React.ReactNode;
}

const navLinks: NavLink[] = [
  { label: 'Dashboard', href: '/dashboard', icon: <FiGrid size={18} /> },
  { label: 'Forums', href: '/forums', icon: <FiHome size={18} /> },
  { label: 'Groups', href: '/groups', icon: <FiUsers size={18} /> },
  { label: 'Messages', href: '/messages', icon: <FiMessageSquare size={18} /> },
  { label: 'Articles', href: '/articles', icon: <FiBookOpen size={18} /> },
  { label: 'Reviews', href: '/reviews', icon: <FiStar size={18} /> },
  { label: 'Events', href: '/events', icon: <FiCalendar size={18} /> },
];

/* ── NotificationBell ──────────────────────────────────────────── */

function NotificationBell() {
  const { unreadCount, markAllAsRead } = useNotifications();

  const handleClick = () => {
    if (unreadCount > 0) {
      markAllAsRead();
    }
  };

  return (
    <Link
      href="/notifications"
      onClick={handleClick}
      className="relative p-2 text-gray-600 dark:text-gray-300 hover:text-dad-600 dark:hover:text-violet-400 hover:bg-warm-50 dark:hover:bg-night-700 rounded-lg transition-colors"
      aria-label={`Notifications${unreadCount > 0 ? ` (${unreadCount} unread)` : ''}`}
    >
      <FiBell size={20} />
      {unreadCount > 0 && (
        <span className="absolute -top-0.5 -right-0.5 flex h-4.5 w-4.5 items-center justify-center rounded-full bg-alert-500 text-[10px] font-bold text-white min-w-[18px] h-[18px] px-1">
          {unreadCount > 99 ? '99+' : unreadCount}
        </span>
      )}
    </Link>
  );
}

/* ── Avatar Dropdown ───────────────────────────────────────────── */

interface AvatarDropdownProps {
  user: { displayName: string; avatar?: string; role?: string };
  onLogout: () => void;
}

function AvatarDropdown({ user, onLogout }: AvatarDropdownProps) {
  const [open, setOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close on outside click
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Close on Escape
  useEffect(() => {
    function handleEscape(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false);
    }
    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, []);

  const initials = user.displayName
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setOpen((prev) => !prev)}
        className="flex items-center gap-2 p-1 rounded-lg hover:bg-warm-50 dark:hover:bg-night-700 transition-colors"
        aria-expanded={open}
        aria-haspopup="true"
        aria-label="User menu"
      >
        {user.avatar ? (
          <img
            src={user.avatar}
            alt={user.displayName}
            className="h-8 w-8 rounded-full object-cover ring-2 ring-warm-200 dark:ring-night-600"
          />
        ) : (
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-dad-500 dark:bg-violet-600 text-white text-xs font-semibold ring-2 ring-dad-200 dark:ring-violet-400/30">
            {initials}
          </div>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-56 origin-top-right rounded-xl bg-white dark:bg-night-800 shadow-lg ring-1 ring-black/5 dark:ring-night-600 animate-scale-in z-50">
          <div className="px-4 py-3 border-b border-gray-100 dark:border-night-600">
            <p className="text-sm font-semibold text-gray-900 dark:text-gray-100 truncate">
              {user.displayName}
            </p>
          </div>

          <div className="py-1">
            <Link
              href="/profile"
              onClick={() => setOpen(false)}
              className="flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 dark:text-gray-300 hover:bg-warm-50 dark:hover:bg-night-700 transition-colors"
            >
              <FiUser size={16} />
              Profile
            </Link>
            <Link
              href="/profile/settings"
              onClick={() => setOpen(false)}
              className="flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 dark:text-gray-300 hover:bg-warm-50 dark:hover:bg-night-700 transition-colors"
            >
              <FiSettings size={16} />
              Settings
            </Link>
            <Link
              href="/feature-requests/new"
              onClick={() => setOpen(false)}
              className="flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 dark:text-gray-300 hover:bg-warm-50 dark:hover:bg-night-700 transition-colors"
            >
              <FiSend size={16} />
              Submit Product Feature
            </Link>
            {user.role === 'admin' && (
              <Link
                href="/admin/cleanup"
                onClick={() => setOpen(false)}
                className="flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 dark:text-gray-300 hover:bg-warm-50 dark:hover:bg-night-700 transition-colors"
              >
                <FiTool size={16} />
                Perform Cleanup
              </Link>
            )}
            {user.role === 'admin' && (
              <Link
                href="/admin"
                onClick={() => setOpen(false)}
                className="flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 dark:text-gray-300 hover:bg-warm-50 dark:hover:bg-night-700 transition-colors"
              >
                <FiGrid size={16} />
                Go to Dashboard
              </Link>
            )}
          </div>

          <div className="border-t border-gray-100 dark:border-night-600 py-1">
            <button
              onClick={() => {
                setOpen(false);
                onLogout();
              }}
              className="flex w-full items-center gap-3 px-4 py-2.5 text-sm text-alert-600 dark:text-alert-400 hover:bg-alert-50 dark:hover:bg-alert-900/30 transition-colors"
            >
              <FiLogOut size={16} />
              Logout
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ── Mobile Menu Overlay ───────────────────────────────────────── */

interface MobileMenuProps {
  isOpen: boolean;
  onClose: () => void;
  isAuthenticated: boolean;
  user: { displayName: string; avatar?: string; role?: string } | null;
  onLogout: () => void;
}

function MobileMenu({ isOpen, onClose, isAuthenticated, user, onLogout }: MobileMenuProps) {
  // Prevent scroll when open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 lg:hidden">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/40 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Panel */}
      <div className="fixed inset-y-0 right-0 w-full max-w-xs bg-white dark:bg-night-800 shadow-xl animate-slide-in-right">
        <div className="flex items-center justify-between px-4 py-4 border-b border-gray-100 dark:border-night-600">
          <span className="text-lg font-heading font-bold text-dad-700 dark:text-violet-400">DiaperDad</span>
          <button
            onClick={onClose}
            className="p-2 text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 rounded-lg hover:bg-gray-100 dark:hover:bg-night-700 transition-colors"
            aria-label="Close menu"
          >
            <FiX size={22} />
          </button>
        </div>

        {/* User info */}
        {isAuthenticated && user && (
          <div className="px-4 py-4 border-b border-gray-100 dark:border-night-600 bg-warm-50 dark:bg-night-900">
            <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">{user.displayName}</p>
          </div>
        )}

        {/* Nav links */}
        <nav className="px-2 py-3 space-y-1 overflow-y-auto max-h-[calc(100vh-200px)]">
          {navLinks.filter((link) => isAuthenticated || (link.href !== '/forums' && link.href !== '/groups')).map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={onClose}
              className="flex items-center gap-3 px-3 py-2.5 text-sm font-medium text-gray-700 dark:text-gray-300 rounded-lg hover:bg-dad-50 dark:hover:bg-night-700 hover:text-dad-700 dark:hover:text-violet-400 transition-colors"
            >
              {link.icon}
              {link.label}
            </Link>
          ))}
        </nav>

        {/* Auth actions */}
        <div className="absolute bottom-0 left-0 right-0 border-t border-gray-100 dark:border-night-600 p-4 bg-white dark:bg-night-800">
          {isAuthenticated ? (
            <div className="space-y-2">
              <Link
                href="/profile"
                onClick={onClose}
                className="flex items-center gap-3 px-3 py-2.5 text-sm font-medium text-gray-700 dark:text-gray-300 rounded-lg hover:bg-warm-50 dark:hover:bg-night-700 transition-colors"
              >
                <FiUser size={16} />
                Profile
              </Link>
              <Link
                href="/profile/settings"
                onClick={onClose}
                className="flex items-center gap-3 px-3 py-2.5 text-sm font-medium text-gray-700 dark:text-gray-300 rounded-lg hover:bg-warm-50 dark:hover:bg-night-700 transition-colors"
              >
                <FiSettings size={16} />
                Settings
              </Link>
              {user?.role === 'admin' && (
                <Link
                  href="/admin/cleanup"
                  onClick={onClose}
                  className="flex items-center gap-3 px-3 py-2.5 text-sm font-medium text-gray-700 dark:text-gray-300 rounded-lg hover:bg-warm-50 dark:hover:bg-night-700 transition-colors"
                >
                  <FiTool size={16} />
                  Perform Cleanup
                </Link>
              )}
              {user?.role === 'admin' && (
                <Link
                  href="/admin"
                  onClick={onClose}
                  className="flex items-center gap-3 px-3 py-2.5 text-sm font-medium text-gray-700 dark:text-gray-300 rounded-lg hover:bg-warm-50 dark:hover:bg-night-700 transition-colors"
                >
                  <FiGrid size={16} />
                  Go to Dashboard
                </Link>
              )}
              <button
                onClick={() => {
                  onClose();
                  onLogout();
                }}
                className="flex w-full items-center gap-3 px-3 py-2.5 text-sm font-medium text-alert-600 dark:text-alert-400 rounded-lg hover:bg-alert-50 dark:hover:bg-alert-900/30 transition-colors"
              >
                <FiLogOut size={16} />
                Logout
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              <Link
                href="/login"
                onClick={onClose}
                className="block w-full text-center px-4 py-2.5 text-sm font-medium text-dad-700 dark:text-violet-300 border border-dad-300 dark:border-violet-500/30 rounded-lg hover:bg-dad-50 dark:hover:bg-night-700 transition-colors"
              >
                Log In
              </Link>
              <Link
                href="/signup"
                onClick={onClose}
                className="block w-full text-center px-4 py-2.5 text-sm font-medium text-white bg-dad-600 dark:bg-violet-600 rounded-lg hover:bg-dad-700 dark:hover:bg-violet-700 transition-colors"
              >
                Sign Up
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ── Navbar ────────────────────────────────────────────────────── */

export default function Navbar() {
  const { user, isAuthenticated, logout } = useAuthContext();
  const { isDark, toggleTheme } = useTheme();
  const router = useRouter();
  const pathname = usePathname();
  const isAuthPage = pathname === '/login' || pathname === '/signup';
  const hideSearch = pathname === '/dashboard' || pathname === '/' || isAuthPage;
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const handleLogout = async () => {
    await logout();
    router.push('/login');
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
      setSearchQuery('');
    }
  };

  return (
    <>
      <header className="fixed top-0 left-0 right-0 z-40 bg-white/95 dark:bg-night-900/95 backdrop-blur-md border-b border-warm-200 dark:border-night-600 shadow-nav">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex h-16 items-center justify-between gap-4">
            {/* ── Left: Logo ──────────────────────────────────── */}
            <div className="flex items-center gap-2 shrink-0">
              <Link href={isAuthenticated ? '/dashboard' : '/'} className="flex items-center gap-2 group">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-dad-600 dark:bg-violet-600 text-white font-heading font-bold text-sm group-hover:bg-dad-700 dark:group-hover:bg-violet-700 transition-colors">
                  DD
                </div>
                <span className="text-xl font-heading font-bold text-dad-800 dark:text-violet-300 hidden sm:block">
                  DiaperDad
                </span>
              </Link>
            </div>

            {/* ── Center: Search (md+, hidden on dashboard) ──── */}
            {!hideSearch && (
              <div className="hidden md:flex flex-1 max-w-md mx-4">
                <form onSubmit={handleSearch} className="relative w-full">
                  <FiSearch
                    size={16}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                  />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search DiaperDad..."
                    className="w-full rounded-lg border border-gray-200 dark:border-night-600 bg-warm-50 dark:bg-night-800 py-2 pl-9 pr-4 text-sm text-gray-900 dark:text-gray-100 placeholder:text-gray-400 dark:placeholder:text-gray-500 focus:border-dad-400 dark:focus:border-violet-500 focus:ring-2 focus:ring-dad-200 dark:focus:ring-violet-500/30 focus:bg-white dark:focus:bg-night-700 focus:outline-none transition-all"
                  />
                </form>
              </div>
            )}

            {/* ── Nav links (logged-out, md+, hidden on home) ── */}
            {!isAuthenticated && pathname !== '/' && !isAuthPage && (
              <div className="hidden md:flex items-center gap-5 text-sm font-medium text-gray-600 dark:text-gray-300">
                <Link href="/articles" className="hover:text-dad-600 dark:hover:text-violet-400 transition-colors">Articles</Link>
                <Link href="/guidelines" className="hover:text-dad-600 dark:hover:text-violet-400 transition-colors">Guidelines</Link>
              </div>
            )}

            {/* ── Right: Actions ──────────────────────────────── */}
            <div className="flex items-center gap-1 sm:gap-2 shrink-0">
              {isAuthenticated ? (
                <>
                  {/* Search icon for mobile */}
                  <Link
                    href="/search"
                    className="p-2 text-gray-600 dark:text-gray-300 hover:text-dad-600 dark:hover:text-violet-400 hover:bg-warm-50 dark:hover:bg-night-700 rounded-lg transition-colors md:hidden"
                    aria-label="Search"
                  >
                    <FiSearch size={20} />
                  </Link>

                  <NotificationBell />

                  {/* Dark mode toggle */}
                  <button
                    onClick={toggleTheme}
                    className="p-2 text-gray-600 dark:text-gray-300 hover:text-dad-600 dark:hover:text-violet-400 hover:bg-warm-50 dark:hover:bg-night-700 rounded-lg transition-colors"
                    aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
                  >
                    {isDark ? <FiSun size={20} /> : <FiMoon size={20} />}
                  </button>

                  <div className="hidden sm:block">
                    <AvatarDropdown
                      user={{
                        displayName: user?.displayName || 'Dad',
                        avatar: user?.avatar,
                        role: user?.role,
                      }}
                      onLogout={handleLogout}
                    />
                  </div>
                </>
              ) : (
                <div className="hidden sm:flex items-center gap-2">
                  {/* Dark mode toggle (logged out) */}
                  <button
                    onClick={toggleTheme}
                    className="p-2 text-gray-600 dark:text-gray-300 hover:text-dad-600 dark:hover:text-violet-400 hover:bg-warm-50 dark:hover:bg-night-700 rounded-lg transition-colors"
                    aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
                  >
                    {isDark ? <FiSun size={20} /> : <FiMoon size={20} />}
                  </button>
                  <Link
                    href="/login"
                    className="px-4 py-2 text-sm font-medium text-dad-700 dark:text-violet-300 hover:text-dad-800 dark:hover:text-violet-200 hover:bg-dad-50 dark:hover:bg-night-700 rounded-lg transition-colors"
                  >
                    Log In
                  </Link>
                  <Link
                    href="/signup"
                    className="px-4 py-2 text-sm font-medium text-white bg-dad-600 dark:bg-violet-600 hover:bg-dad-700 dark:hover:bg-violet-700 rounded-lg shadow-sm transition-colors"
                  >
                    Sign Up
                  </Link>
                </div>
              )}

              {/* Mobile hamburger */}
              <button
                onClick={() => setMobileMenuOpen(true)}
                className="p-2 text-gray-600 dark:text-gray-300 hover:text-gray-800 dark:hover:text-gray-100 hover:bg-gray-100 dark:hover:bg-night-700 rounded-lg transition-colors lg:hidden"
                aria-label="Open menu"
              >
                <FiMenu size={22} />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile menu overlay */}
      <MobileMenu
        isOpen={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        isAuthenticated={isAuthenticated}
        user={user ? { displayName: user.displayName, avatar: user.avatar, role: user.role } : null}
        onLogout={handleLogout}
      />
    </>
  );
}
