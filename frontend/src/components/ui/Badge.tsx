import React from 'react';

interface BadgeProps {
  children: React.ReactNode;
  variant?: 'default' | 'success' | 'warning' | 'danger' | 'info';
  size?: 'sm' | 'md';
}

const variantClasses: Record<string, string> = {
  default: 'bg-warm-100 text-warm-700 ring-warm-200 dark:bg-night-700 dark:text-gray-300 dark:ring-night-600',
  success: 'bg-sage-50 text-sage-700 ring-sage-200 dark:bg-sage-900/30 dark:text-sage-300 dark:ring-sage-700/30',
  warning: 'bg-gold-50 text-gold-700 ring-gold-200 dark:bg-gold-900/30 dark:text-gold-300 dark:ring-gold-700/30',
  danger: 'bg-alert-50 text-alert-700 ring-alert-200 dark:bg-alert-900/30 dark:text-alert-300 dark:ring-alert-700/30',
  info: 'bg-dad-50 text-dad-700 ring-dad-200 dark:bg-violet-900/30 dark:text-violet-300 dark:ring-violet-700/30',
};

const sizeClasses: Record<string, string> = {
  sm: 'px-2 py-0.5 text-xs',
  md: 'px-2.5 py-1 text-xs',
};

export default function Badge({
  children,
  variant = 'default',
  size = 'sm',
}: BadgeProps) {
  return (
    <span
      className={`
        inline-flex items-center font-medium rounded-full
        ring-1 ring-inset
        ${variantClasses[variant]}
        ${sizeClasses[size]}
      `.trim()}
    >
      {children}
    </span>
  );
}
