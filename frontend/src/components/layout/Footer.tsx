import React from 'react';
import Link from 'next/link';

/* ── Footer links ──────────────────────────────────────────────── */

interface FooterLink {
  label: string;
  href: string;
}

const footerLinks: FooterLink[] = [
  { label: 'About', href: '/about' },
  { label: 'Guidelines', href: '/guidelines' },
  { label: 'Contact', href: '/contact' },
  { label: 'Privacy', href: '/privacy' },
];

/* ── Footer ────────────────────────────────────────────────────── */

export default function Footer() {
  return (
    <footer className="border-t border-gray-200 dark:border-night-600 bg-white dark:bg-night-800">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-6">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          {/* Copyright */}
          <p className="text-sm text-gray-500 dark:text-gray-400">
            &copy; 2024 DiaperDad. Built for dads, by dads.
          </p>

          {/* Links */}
          <nav className="flex items-center gap-6" aria-label="Footer navigation">
            {footerLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="text-sm text-gray-500 dark:text-gray-400 hover:text-dad-600 dark:hover:text-violet-400 transition-colors"
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </div>
      </div>
    </footer>
  );
}
