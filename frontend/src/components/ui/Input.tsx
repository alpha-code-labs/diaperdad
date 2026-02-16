'use client';

import React, { forwardRef } from 'react';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, type = 'text', className = '', id, ...rest }, ref) => {
    const inputId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);

    return (
      <div className="w-full">
        {label && (
          <label
            htmlFor={inputId}
            className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5"
          >
            {label}
          </label>
        )}
        <input
          ref={ref}
          id={inputId}
          type={type}
          className={`
            block w-full rounded-lg border px-3.5 py-2.5
            text-gray-900 dark:text-gray-100 text-sm placeholder:text-gray-400 dark:placeholder:text-gray-500
            transition-colors duration-150
            ${
              error
                ? 'border-alert-400 focus:border-alert-500 focus:ring-2 focus:ring-alert-200 dark:border-alert-500 dark:focus:border-alert-400 dark:focus:ring-alert-500/30'
                : 'border-warm-300 focus:border-dad-500 focus:ring-2 focus:ring-dad-200 dark:border-night-600 dark:focus:border-violet-500 dark:focus:ring-violet-500/30'
            }
            bg-white dark:bg-night-800
            disabled:bg-gray-50 dark:disabled:bg-night-900 disabled:text-gray-500 dark:disabled:text-gray-600 disabled:cursor-not-allowed
            focus:outline-none
            ${className}
          `.trim()}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={error && inputId ? `${inputId}-error` : undefined}
          {...rest}
        />
        {error && (
          <p
            id={inputId ? `${inputId}-error` : undefined}
            className="mt-1.5 text-sm text-red-500 dark:text-red-400"
            role="alert"
          >
            {error}
          </p>
        )}
      </div>
    );
  }
);

Input.displayName = 'Input';

export default Input;
