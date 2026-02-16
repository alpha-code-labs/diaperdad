'use client';

import React from 'react';

interface ButtonProps {
  children: React.ReactNode;
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  disabled?: boolean;
  className?: string;
  type?: 'button' | 'submit' | 'reset';
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
}

const variantClasses: Record<string, string> = {
  primary:
    'bg-dad-600 text-white hover:bg-dad-700 active:bg-dad-800 focus:ring-dad-200 shadow-sm dark:bg-violet-600 dark:hover:bg-violet-700 dark:active:bg-violet-800 dark:focus:ring-violet-500/30',
  secondary:
    'bg-warm-50 text-gray-700 border border-warm-200 hover:bg-warm-100 active:bg-warm-200 focus:ring-warm-300 dark:bg-night-800 dark:text-gray-300 dark:border-night-600 dark:hover:bg-night-700 dark:active:bg-night-600 dark:focus:ring-night-500',
  danger:
    'bg-alert-500 text-white hover:bg-alert-600 active:bg-alert-700 focus:ring-alert-300 shadow-sm dark:bg-alert-600 dark:hover:bg-alert-700 dark:focus:ring-alert-500/30',
  ghost:
    'bg-transparent text-gray-600 hover:bg-warm-50 active:bg-warm-100 focus:ring-warm-200 dark:text-gray-400 dark:hover:bg-night-700 dark:active:bg-night-600 dark:focus:ring-night-500',
};

const sizeClasses: Record<string, string> = {
  sm: 'px-3 py-1.5 text-sm rounded-md',
  md: 'px-4 py-2 text-sm rounded-lg',
  lg: 'px-6 py-3 text-base rounded-lg',
};

function Spinner({ size }: { size: string }) {
  const spinnerSize = size === 'sm' ? 'h-3.5 w-3.5' : size === 'lg' ? 'h-5 w-5' : 'h-4 w-4';
  return (
    <svg
      className={`animate-spin ${spinnerSize} mr-2`}
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <circle
        className="opacity-25"
        cx="12"
        cy="12"
        r="10"
        stroke="currentColor"
        strokeWidth="4"
      />
      <path
        className="opacity-75"
        fill="currentColor"
        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
      />
    </svg>
  );
}

export default function Button({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  className = '',
  type = 'button',
  onClick,
}: ButtonProps) {
  const isDisabled = disabled || loading;

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={isDisabled}
      className={`
        inline-flex items-center justify-center font-medium
        transition-colors duration-150 ease-in-out
        focus:outline-none focus:ring-2 focus:ring-offset-2 dark:focus:ring-offset-night-900
        disabled:opacity-50 disabled:cursor-not-allowed
        ${variantClasses[variant]}
        ${sizeClasses[size]}
        ${className}
      `.trim()}
    >
      {loading && <Spinner size={size} />}
      {children}
    </button>
  );
}
