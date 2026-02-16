'use client';

import React, { useState } from 'react';
import { FiStar } from 'react-icons/fi';

interface StarRatingProps {
  rating: number;
  editable?: boolean;
  onChange?: (rating: number) => void;
  size?: 'sm' | 'md' | 'lg';
}

const sizeMap = {
  sm: 16,
  md: 20,
  lg: 28,
};

export default function StarRating({
  rating,
  editable = false,
  onChange,
  size = 'md',
}: StarRatingProps) {
  const [hoverRating, setHoverRating] = useState(0);

  const displayRating = editable && hoverRating > 0 ? hoverRating : rating;
  const iconSize = sizeMap[size];

  const handleClick = (starValue: number) => {
    if (editable && onChange) {
      onChange(starValue);
    }
  };

  const handleMouseEnter = (starValue: number) => {
    if (editable) {
      setHoverRating(starValue);
    }
  };

  const handleMouseLeave = () => {
    if (editable) {
      setHoverRating(0);
    }
  };

  return (
    <div
      className="inline-flex items-center gap-0.5"
      role={editable ? 'radiogroup' : 'img'}
      aria-label={editable ? 'Select a rating' : `Rating: ${rating} out of 5 stars`}
    >
      {[1, 2, 3, 4, 5].map((star) => {
        const isFilled = star <= displayRating;

        return (
          <button
            key={star}
            type="button"
            onClick={() => handleClick(star)}
            onMouseEnter={() => handleMouseEnter(star)}
            onMouseLeave={handleMouseLeave}
            disabled={!editable}
            className={`
              transition-colors duration-100 focus:outline-none
              ${editable ? 'cursor-pointer hover:scale-110 transform transition-transform' : 'cursor-default'}
              ${!editable ? 'pointer-events-none' : ''}
            `.trim()}
            role={editable ? 'radio' : undefined}
            aria-checked={editable ? star === rating : undefined}
            aria-label={editable ? `${star} star${star !== 1 ? 's' : ''}` : undefined}
          >
            {isFilled ? (
              <svg
                width={iconSize}
                height={iconSize}
                viewBox="0 0 24 24"
                fill="#F59E0B"
                stroke="#F59E0B"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
              </svg>
            ) : (
              <FiStar
                size={iconSize}
                className="text-gray-300 dark:text-gray-600"
                aria-hidden="true"
              />
            )}
          </button>
        );
      })}
    </div>
  );
}
