import React from 'react';
import { render, screen } from '@testing-library/react';
import ReviewCard from '@/components/reviews/ReviewCard';
import { mockReview } from '../helpers/fixtures';

describe('ReviewCard', () => {
  // The ReviewCard expects `author.avatar` but our fixture has `author.avatarUrl`.
  // Build a conforming review object.
  const review = {
    ...mockReview,
    author: {
      id: mockReview.author.id,
      displayName: mockReview.author.displayName,
      avatar: undefined,
    },
    category: null,
  };

  it('renders review title and product name', () => {
    render(<ReviewCard review={review} />);
    expect(screen.getByText(review.title)).toBeInTheDocument();
    expect(screen.getByText(review.productName)).toBeInTheDocument();
  });

  it('shows rating as star display', () => {
    render(<ReviewCard review={review} />);
    // StarRating renders with role="img" and an aria-label showing the rating
    expect(
      screen.getByLabelText(`Rating: ${review.rating} out of 5 stars`)
    ).toBeInTheDocument();
  });

  it('shows author name', () => {
    render(<ReviewCard review={review} />);
    expect(screen.getByText(review.author.displayName)).toBeInTheDocument();
  });
});
