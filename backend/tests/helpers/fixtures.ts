import { prisma } from './prisma';

export async function createForumCategory(name?: string) {
  const slug = `cat-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  return prisma.forumCategory.create({
    data: {
      name: name || 'Test Category',
      slug,
      description: 'Test category description',
      sortOrder: 0,
    },
  });
}

export async function createPost(authorId: string, overrides?: Record<string, unknown>) {
  return prisma.post.create({
    data: {
      title: 'Test Post Title',
      body: 'This is a test post body with enough characters for validation.',
      authorId,
      ...overrides,
    },
  });
}

export async function createGroup(ownerId: string, overrides?: Record<string, unknown>) {
  const slug = `group-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const group = await prisma.group.create({
    data: {
      name: 'Test Group',
      slug,
      description: 'A test group description that is long enough for validation.',
      ownerId,
      memberCount: 1,
      ...overrides,
    },
  });

  // Auto-create ownership membership
  await prisma.groupMembership.create({
    data: {
      userId: ownerId,
      groupId: group.id,
      role: 'ADMIN',
    },
  });

  return group;
}

export async function createArticleCategory(name?: string) {
  const slug = `art-cat-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  return prisma.articleCategory.create({
    data: {
      name: name || 'Test Article Category',
      slug,
    },
  });
}

export async function createArticle(authorId: string, categoryId: string, overrides?: Record<string, unknown>) {
  const slug = `test-article-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  return prisma.article.create({
    data: {
      title: 'Test Article',
      slug,
      body: 'Test article body content that is long enough for validation.',
      excerpt: 'Test excerpt',
      authorId,
      categoryId,
      publishedAt: new Date(),
      ...overrides,
    },
  });
}

export async function createReviewCategory(name?: string) {
  const slug = `rev-cat-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  return prisma.reviewCategory.create({
    data: {
      name: name || 'Test Review Category',
      slug,
    },
  });
}

export async function createReview(authorId: string, overrides?: Record<string, unknown>) {
  return prisma.review.create({
    data: {
      title: 'Test Review',
      body: 'Test review body content that is long enough for validation.',
      rating: 4,
      productName: 'Test Product',
      authorId,
      ...overrides,
    },
  });
}

export async function createEvent(createdBy: string, overrides?: Record<string, unknown>) {
  const startDate = new Date(Date.now() + 86400000);
  const endDate = new Date(Date.now() + 172800000);
  return prisma.event.create({
    data: {
      title: 'Test Event',
      description: 'Test event description that is long enough for validation.',
      type: 'ONLINE',
      startDate,
      endDate,
      createdBy,
      ...overrides,
    },
  });
}

export async function createNotification(userId: string, overrides?: Record<string, unknown>) {
  return prisma.notification.create({
    data: {
      userId,
      type: 'SYSTEM',
      title: 'Test Notification',
      body: 'Test notification body',
      linkUrl: '/dashboard',
      ...overrides,
    },
  });
}
