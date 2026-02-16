export const mockPost = {
  id: 'post-1',
  title: 'Test Post Title',
  body: 'This is a test post body with enough text.',
  authorId: 'user-1',
  author: {
    id: 'user-1',
    displayName: 'Test Dad',
    avatarUrl: null,
  },
  isAnonymous: false,
  isAnnouncement: false,
  isPinned: false,
  upvoteCount: 5,
  downvoteCount: 1,
  commentCount: 3,
  createdAt: '2024-01-15T10:00:00Z',
  updatedAt: '2024-01-15T10:00:00Z',
};

export const mockAnonymousPost = {
  ...mockPost,
  id: 'post-2',
  isAnonymous: true,
};

export const mockGroup = {
  id: 'group-1',
  name: 'Test Group',
  slug: 'test-group',
  description: 'A test group for dads.',
  imageUrl: null,
  visibility: 'PUBLIC',
  memberCount: 12,
  ownerId: 'user-1',
  createdAt: '2024-01-01T00:00:00Z',
};

export const mockEvent = {
  id: 'event-1',
  title: 'Test Event',
  description: 'A test event description.',
  type: 'ONLINE' as const,
  location: null,
  eventUrl: 'https://zoom.us/j/123',
  startDate: '2025-06-01T10:00:00Z',
  endDate: '2025-06-01T12:00:00Z',
  maxAttendees: null,
  createdBy: 'user-1',
  creator: { id: 'user-1', displayName: 'Test Dad', avatarUrl: null },
  _count: { registrations: 5 },
  createdAt: '2024-01-01T00:00:00Z',
};

export const mockReview = {
  id: 'review-1',
  title: 'Great Product',
  body: 'This product is amazing for new dads.',
  rating: 4,
  productName: 'Baby Monitor X100',
  productImageUrl: null,
  imageUrl: null,
  affiliateLink: null,
  authorId: 'user-1',
  author: { id: 'user-1', displayName: 'Test Dad', avatarUrl: null },
  createdAt: '2024-01-01T00:00:00Z',
};

export const mockNotification = {
  id: 'notif-1',
  type: 'SYSTEM',
  title: 'Welcome!',
  body: 'Welcome to DadPlatform',
  linkUrl: '/dashboard',
  isRead: false,
  createdAt: '2024-01-15T10:00:00Z',
};

export const mockReadNotification = {
  ...mockNotification,
  id: 'notif-2',
  isRead: true,
};
