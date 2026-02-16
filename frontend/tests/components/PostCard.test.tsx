import React from 'react';
import { render, screen } from '@testing-library/react';
import PostCard from '@/components/forums/PostCard';
import { mockPost } from '../helpers/fixtures';

describe('PostCard', () => {
  it('renders post title and body', () => {
    render(<PostCard post={mockPost} />);
    expect(screen.getByText(mockPost.title)).toBeInTheDocument();
    expect(screen.getByText(mockPost.body)).toBeInTheDocument();
  });

  it('shows author name', () => {
    render(<PostCard post={mockPost} />);
    expect(screen.getByText(mockPost.author.displayName)).toBeInTheDocument();
  });

  it('shows "Anonymous Dad" for anonymous posts', () => {
    const anonPost = { ...mockPost, id: 'anon-1', isAnonymous: true };
    render(<PostCard post={anonPost} />);
    expect(screen.getByText('Anonymous Dad')).toBeInTheDocument();
  });

  it('shows vote and comment counts', () => {
    render(<PostCard post={mockPost} />);
    expect(screen.getByText(String(mockPost.upvoteCount))).toBeInTheDocument();
    expect(screen.getByText(`${mockPost.commentCount} comments`)).toBeInTheDocument();
  });
});
