'use client';

import React from 'react';

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

function getPageNumbers(current: number, total: number): (number | 'ellipsis')[] {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }

  const pages: (number | 'ellipsis')[] = [];

  // Always show first page
  pages.push(1);

  if (current <= 3) {
    // Near the start: 1 2 3 4 5 ... last
    pages.push(2, 3, 4, 5, 'ellipsis', total);
  } else if (current >= total - 2) {
    // Near the end: 1 ... n-4 n-3 n-2 n-1 n
    pages.push('ellipsis', total - 4, total - 3, total - 2, total - 1, total);
  } else {
    // Middle: 1 ... c-1 c c+1 ... last
    pages.push('ellipsis', current - 1, current, current + 1, 'ellipsis', total);
  }

  return pages;
}

export default function Pagination({
  currentPage,
  totalPages,
  onPageChange,
}: PaginationProps) {
  if (totalPages <= 1) return null;

  const pages = getPageNumbers(currentPage, totalPages);

  return (
    <nav
      className="flex items-center justify-center gap-1"
      role="navigation"
      aria-label="Pagination"
    >
      {/* Previous Button */}
      <button
        onClick={() => onPageChange(currentPage - 1)}
        disabled={currentPage === 1}
        className="
          inline-flex items-center px-3 py-2 text-sm font-medium
          text-gray-600 dark:text-gray-300 bg-white dark:bg-night-800 border border-gray-300 dark:border-night-600 rounded-lg
          hover:bg-gray-50 dark:hover:bg-night-700 hover:text-gray-900 dark:hover:text-gray-100
          disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-white dark:disabled:hover:bg-night-800
          transition-colors duration-150
          focus:outline-none focus:ring-2 focus:ring-dad-200 dark:focus:ring-violet-500/30
        "
        aria-label="Go to previous page"
      >
        <svg
          className="h-4 w-4 mr-1"
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
        </svg>
        Prev
      </button>

      {/* Page Numbers */}
      <div className="flex items-center gap-1">
        {pages.map((page, index) => {
          if (page === 'ellipsis') {
            return (
              <span
                key={`ellipsis-${index}`}
                className="px-2 py-2 text-sm text-gray-400 dark:text-gray-500 select-none"
                aria-hidden="true"
              >
                ...
              </span>
            );
          }

          const isActive = page === currentPage;

          return (
            <button
              key={page}
              onClick={() => onPageChange(page)}
              disabled={isActive}
              aria-label={`Page ${page}`}
              aria-current={isActive ? 'page' : undefined}
              className={`
                inline-flex items-center justify-center
                min-w-[36px] h-9 px-2 text-sm font-medium rounded-lg
                transition-colors duration-150
                focus:outline-none focus:ring-2 focus:ring-dad-200 dark:focus:ring-violet-500/30
                ${
                  isActive
                    ? 'bg-dad-600 dark:bg-violet-600 text-white shadow-sm cursor-default'
                    : 'text-gray-600 dark:text-gray-300 bg-white dark:bg-night-800 border border-warm-200 dark:border-night-600 hover:bg-warm-50 dark:hover:bg-night-700 hover:text-gray-900 dark:hover:text-gray-100'
                }
              `.trim()}
            >
              {page}
            </button>
          );
        })}
      </div>

      {/* Next Button */}
      <button
        onClick={() => onPageChange(currentPage + 1)}
        disabled={currentPage === totalPages}
        className="
          inline-flex items-center px-3 py-2 text-sm font-medium
          text-gray-600 dark:text-gray-300 bg-white dark:bg-night-800 border border-gray-300 dark:border-night-600 rounded-lg
          hover:bg-gray-50 dark:hover:bg-night-700 hover:text-gray-900 dark:hover:text-gray-100
          disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-white dark:disabled:hover:bg-night-800
          transition-colors duration-150
          focus:outline-none focus:ring-2 focus:ring-dad-200 dark:focus:ring-violet-500/30
        "
        aria-label="Go to next page"
      >
        Next
        <svg
          className="h-4 w-4 ml-1"
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
        </svg>
      </button>
    </nav>
  );
}
