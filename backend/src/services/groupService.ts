// =============================================================================
// Group Service
// Group listing, membership management, group posts, announcements, and
// member retrieval.
// =============================================================================

import prisma from '../config/database';
import { AppError } from '../middleware/errorHandler';
import { paginate, slugify, generateInviteToken, INVITE_TOKEN_EXPIRY_DAYS } from '../utils/helpers';
import * as statsService from './statsService';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface CreateGroupData {
  name: string;
  description: string;
  guidelines?: string;
  visibility?: 'PUBLIC' | 'PRIVATE';
  imageUrl?: string;
}

interface UpdateGroupData {
  name?: string;
  description?: string;
  guidelines?: string;
  visibility?: 'PUBLIC' | 'PRIVATE';
}

interface CreateGroupPostData {
  title: string;
  body: string;
  isAnonymous?: boolean;
  isAnnouncement?: boolean;
}

interface CreateAnnouncementData {
  title: string;
  body: string;
  isPinned?: boolean;
}

// ---------------------------------------------------------------------------
// Common selects
// ---------------------------------------------------------------------------

const MEMBER_USER_SELECT = {
  id: true,
  displayName: true,
  avatarUrl: true,
  dadType: true,
  city: true,
} as const;

const POST_AUTHOR_SELECT = {
  id: true,
  displayName: true,
  avatarUrl: true,
} as const;

// ---------------------------------------------------------------------------
// Service Functions
// ---------------------------------------------------------------------------

/**
 * Get a paginated list of groups. Public groups are always shown.
 * Private groups are only shown if the requesting user is a member.
 */
export async function getGroups(page: number = 1, limit: number = 20, userId?: string) {
  const { skip, take } = paginate(page, limit);

  // Build visibility filter: all PUBLIC groups + PRIVATE groups the user belongs to
  const whereClause = userId
    ? {
        OR: [
          { visibility: 'PUBLIC' as const },
          { visibility: 'PRIVATE' as const, memberships: { some: { userId } } },
        ],
      }
    : { visibility: 'PUBLIC' as const };

  const [groups, total] = await Promise.all([
    prisma.group.findMany({
      where: whereClause,
      skip,
      take,
      orderBy: { memberCount: 'desc' },
      // memberCount is a denormalised INT column on the Group table, maintained
      // by join/leave transaction deltas. It is NOT derived from _count.memberships.
      // The frontend uses memberCount for both the member pill and the "online"
      // label (shown when memberCount >= 500, online = round(memberCount * 0.4)).
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
        imageUrl: true,
        visibility: true,
        memberCount: true,
        createdAt: true,
      },
    }),
    prisma.group.count({ where: whereClause }),
  ]);

  return {
    data: groups,
    meta: {
      page,
      limit: take,
      total,
      totalPages: Math.ceil(total / take),
    },
  };
}

/**
 * Create a new group. The creator becomes the owner and first ADMIN member.
 */
export async function createGroup(userId: string, data: CreateGroupData) {
  // Generate a unique slug from the group name
  let slug = slugify(data.name);
  const existing = await prisma.group.findUnique({ where: { slug } });
  if (existing) {
    const suffix = Date.now().toString(36);
    slug = `${slug}-${suffix}`;
  }

  // Create the group with a nested ADMIN membership for the owner
  const group = await prisma.group.create({
    data: {
      name: data.name,
      slug,
      description: data.description,
      guidelines: data.guidelines || null,
      visibility: data.visibility || 'PUBLIC',
      imageUrl: data.imageUrl || null,
      ownerId: userId,
      memberCount: 1,
      memberships: {
        create: {
          userId,
          role: 'ADMIN',
        },
      },
    },
    select: {
      id: true,
      name: true,
      slug: true,
      description: true,
      guidelines: true,
      visibility: true,
      imageUrl: true,
      memberCount: true,
      createdAt: true,
      owner: { select: { id: true, displayName: true, avatarUrl: true } },
    },
  });

  try { await statsService.awardCreateGroup(userId); } catch (e) { console.error('[Stats]', e); }

  return group;
}

/**
 * Get a single group with its announcements and member count.
 * Private groups are only accessible to their members.
 */
export async function getGroupById(id: string, userId?: string) {
  const group = await prisma.group.findUnique({
    where: { id },
    include: {
      owner: { select: { id: true, displayName: true, avatarUrl: true } },
      announcements: {
        orderBy: [{ isPinned: 'desc' }, { createdAt: 'desc' }],
        take: 10,
      },
      _count: { select: { memberships: true, posts: true } },
    },
  });

  if (!group) {
    throw new AppError('Group not found', 404);
  }

  const isOwner = !!userId && group.ownerId === userId;

  // Check membership if user is logged in
  let isMember = false;
  let isAdmin = false;
  if (userId) {
    const membership = await prisma.groupMembership.findUnique({
      where: { userId_groupId: { userId, groupId: id } },
    });
    isMember = !!membership;
    isAdmin = isOwner || membership?.role === 'ADMIN';
  }

  // Enforce private group visibility — owner and members can access
  if (group.visibility === 'PRIVATE' && !isOwner && !isMember) {
    throw new AppError('Group not found', 404);
  }

  return { ...group, isMember: isMember || isOwner, isOwner, isAdmin };
}

/**
 * Join a group. Creates a membership record and increments memberCount.
 * Throws if the user is already a member.
 * Private groups cannot be joined directly — only the owner is auto-added on creation.
 */
export async function joinGroup(groupId: string, userId: string, inviteToken?: string) {
  const group = await prisma.group.findUnique({ where: { id: groupId } });
  if (!group) {
    throw new AppError('Group not found', 404);
  }

  if (group.visibility === 'PRIVATE') {
    if (!inviteToken) {
      throw new AppError('This is a private group. You cannot join without an invitation.', 403);
    }
    // Validate invite token matches this group and is not expired
    const invite = await prisma.groupInvite.findUnique({ where: { token: inviteToken } });
    if (!invite || invite.groupId !== groupId) {
      throw new AppError('Invalid invite token.', 400);
    }
    if (invite.expiresAt < new Date()) {
      throw new AppError('This invite link has expired.', 410);
    }
  }

  // Check for existing membership
  const existingMembership = await prisma.groupMembership.findUnique({
    where: { userId_groupId: { userId, groupId } },
  });

  if (existingMembership) {
    throw new AppError('You are already a member of this group', 409);
  }

  // Create membership and increment count atomically
  const [membership] = await prisma.$transaction([
    prisma.groupMembership.create({
      data: {
        userId,
        groupId,
        role: 'MEMBER',
      },
      include: {
        user: { select: MEMBER_USER_SELECT },
        group: { select: { id: true, name: true, slug: true } },
      },
    }),
    prisma.group.update({
      where: { id: groupId },
      data: { memberCount: { increment: 1 } },
    }),
  ]);

  try { await statsService.awardJoinGroup(userId); } catch (e) { console.error('[Stats]', e); }

  return membership;
}

/**
 * Leave a group. Deletes the membership and decrements memberCount.
 */
export async function leaveGroup(groupId: string, userId: string): Promise<void> {
  const group = await prisma.group.findUnique({ where: { id: groupId } });
  if (!group) {
    throw new AppError('Group not found', 404);
  }

  const membership = await prisma.groupMembership.findUnique({
    where: { userId_groupId: { userId, groupId } },
  });

  if (!membership) {
    throw new AppError('You are not a member of this group', 400);
  }

  await prisma.$transaction([
    prisma.groupMembership.delete({
      where: { id: membership.id },
    }),
    prisma.group.update({
      where: { id: groupId },
      data: { memberCount: { decrement: 1 } },
    }),
  ]);
}

/**
 * Get paginated posts that belong to a specific group.
 */
export async function getGroupPosts(groupId: string, page: number = 1, limit: number = 20) {
  const group = await prisma.group.findUnique({ where: { id: groupId } });
  if (!group) {
    throw new AppError('Group not found', 404);
  }

  const { skip, take } = paginate(page, limit);

  const [posts, total] = await Promise.all([
    prisma.post.findMany({
      where: { groupId },
      skip,
      take,
      orderBy: [{ isPinned: 'desc' }, { createdAt: 'desc' }],
      include: {
        author: { select: POST_AUTHOR_SELECT },
        _count: { select: { comments: true, votes: true } },
      },
    }),
    prisma.post.count({ where: { groupId } }),
  ]);

  return {
    data: posts,
    meta: {
      page,
      limit: take,
      total,
      totalPages: Math.ceil(total / take),
    },
  };
}

/**
 * Create a post within a group. The user must be a member of the group.
 */
export async function createGroupPost(
  groupId: string,
  userId: string,
  data: CreateGroupPostData,
) {
  const group = await prisma.group.findUnique({ where: { id: groupId } });
  if (!group) {
    throw new AppError('Group not found', 404);
  }

  // Verify the user is a group member
  const membership = await prisma.groupMembership.findUnique({
    where: { userId_groupId: { userId, groupId } },
  });

  if (!membership) {
    throw new AppError('You must be a member of this group to post', 403);
  }

  // Owner or admin may mark a post as an announcement
  const isAnnouncement = data.isAnnouncement && (group.ownerId === userId || membership.role === 'ADMIN');

  const post = await prisma.post.create({
    data: {
      title: data.title,
      body: data.body,
      authorId: userId,
      groupId,
      isAnonymous: data.isAnonymous ?? false,
      isAnnouncement: isAnnouncement ?? false,
    },
    include: {
      author: { select: POST_AUTHOR_SELECT },
      group: { select: { id: true, name: true, slug: true } },
    },
  });

  return post;
}

/**
 * Create an announcement in a group.
 * Only group admins or platform admins / moderators may do this.
 */
export async function createAnnouncement(
  groupId: string,
  userId: string,
  data: CreateAnnouncementData,
) {
  const group = await prisma.group.findUnique({ where: { id: groupId } });
  if (!group) {
    throw new AppError('Group not found', 404);
  }

  // Only the group owner or a group admin can create announcements
  const isOwner = group.ownerId === userId;
  if (!isOwner) {
    const membership = await prisma.groupMembership.findUnique({
      where: { userId_groupId: { userId, groupId } },
    });
    if (membership?.role !== 'ADMIN') {
      throw new AppError('You are not authorised to create announcements in this group', 403);
    }
  }

  const announcement = await prisma.groupAnnouncement.create({
    data: {
      groupId,
      title: data.title,
      body: data.body,
      isPinned: data.isPinned ?? false,
    },
  });

  return announcement;
}

/**
 * Get all members of a group with basic user info.
 * Only the group owner or an admin may call this endpoint.
 */
export async function getGroupMembers(groupId: string, requesterId: string) {
  const group = await prisma.group.findUnique({ where: { id: groupId } });
  if (!group) {
    throw new AppError('Group not found', 404);
  }

  if (group.ownerId !== requesterId) {
    const requesterMembership = await prisma.groupMembership.findUnique({
      where: { userId_groupId: { userId: requesterId, groupId } },
    });
    if (requesterMembership?.role !== 'ADMIN') {
      throw new AppError('Only the group owner or admins can view the member list', 403);
    }
  }

  const members = await prisma.groupMembership.findMany({
    where: { groupId },
    orderBy: [{ role: 'asc' }, { joinedAt: 'asc' }],
    include: {
      user: { select: MEMBER_USER_SELECT },
    },
  });

  return { members, ownerId: group.ownerId };
}

/**
 * Remove a member from a group. Owner or admin may do this.
 * The owner cannot be removed by anyone.
 */
export async function removeMember(groupId: string, targetUserId: string, requesterId: string): Promise<void> {
  const group = await prisma.group.findUnique({ where: { id: groupId } });
  if (!group) {
    throw new AppError('Group not found', 404);
  }

  const isOwner = group.ownerId === requesterId;
  if (!isOwner) {
    const requesterMembership = await prisma.groupMembership.findUnique({
      where: { userId_groupId: { userId: requesterId, groupId } },
    });
    if (requesterMembership?.role !== 'ADMIN') {
      throw new AppError('Only the group owner or admins can remove members', 403);
    }
  }

  if (targetUserId === group.ownerId) {
    throw new AppError('The group owner cannot be removed', 400);
  }

  const membership = await prisma.groupMembership.findUnique({
    where: { userId_groupId: { userId: targetUserId, groupId } },
  });

  if (!membership) {
    throw new AppError('User is not a member of this group', 404);
  }

  await prisma.$transaction([
    prisma.groupMembership.delete({ where: { id: membership.id } }),
    prisma.group.update({
      where: { id: groupId },
      data: { memberCount: { decrement: 1 } },
    }),
  ]);
}

/**
 * Toggle pin state on a group post. Owner or admin may pin/unpin.
 * Reuses the existing `isPinned` / `pinnedAt` fields on the Post model.
 */
export async function togglePinGroupPost(
  groupId: string,
  postId: string,
  isPinned: boolean,
  requesterId: string,
) {
  const group = await prisma.group.findUnique({ where: { id: groupId } });
  if (!group) {
    throw new AppError('Group not found', 404);
  }

  if (group.ownerId !== requesterId) {
    const requesterMembership = await prisma.groupMembership.findUnique({
      where: { userId_groupId: { userId: requesterId, groupId } },
    });
    if (requesterMembership?.role !== 'ADMIN') {
      throw new AppError('Only the group owner or admins can pin or unpin posts', 403);
    }
  }

  const post = await prisma.post.findUnique({ where: { id: postId } });
  if (!post) {
    throw new AppError('Post not found', 404);
  }

  if (post.groupId !== groupId) {
    throw new AppError('This post does not belong to this group', 400);
  }

  const updatedPost = await prisma.post.update({
    where: { id: postId },
    data: {
      isPinned,
      pinnedAt: isPinned ? new Date() : null,
    },
    include: {
      author: { select: POST_AUTHOR_SELECT },
      _count: { select: { comments: true, votes: true } },
    },
  });

  return updatedPost;
}

/**
 * Update a group. Only the owner may do this.
 */
export async function updateGroup(groupId: string, userId: string, data: UpdateGroupData) {
  const group = await prisma.group.findUnique({ where: { id: groupId } });
  if (!group) {
    throw new AppError('Group not found', 404);
  }
  if (group.ownerId !== userId) {
    throw new AppError('Only the group owner can edit this group', 403);
  }

  const updateData: Record<string, unknown> = {};
  if (data.name !== undefined) {
    updateData.name = data.name;
    // Regenerate slug if name changed
    let newSlug = slugify(data.name);
    const existing = await prisma.group.findUnique({ where: { slug: newSlug } });
    if (existing && existing.id !== groupId) {
      newSlug = `${newSlug}-${Date.now().toString(36)}`;
    }
    updateData.slug = newSlug;
  }
  if (data.description !== undefined) updateData.description = data.description;
  if (data.guidelines !== undefined) updateData.guidelines = data.guidelines || null;
  if (data.visibility !== undefined) updateData.visibility = data.visibility;

  const updated = await prisma.group.update({
    where: { id: groupId },
    data: updateData,
    include: {
      owner: { select: { id: true, displayName: true, avatarUrl: true } },
    },
  });

  return updated;
}

/**
 * Grant or revoke admin role on a group member. Owner-only.
 * Cannot toggle admin on the owner themselves.
 */
export async function toggleMemberAdmin(
  groupId: string,
  targetUserId: string,
  grant: boolean,
  requesterId: string,
) {
  const group = await prisma.group.findUnique({ where: { id: groupId } });
  if (!group) {
    throw new AppError('Group not found', 404);
  }

  if (group.ownerId !== requesterId) {
    throw new AppError('Only the group owner can manage admin roles', 403);
  }

  if (targetUserId === group.ownerId) {
    throw new AppError('Cannot change admin role of the group owner', 400);
  }

  const membership = await prisma.groupMembership.findUnique({
    where: { userId_groupId: { userId: targetUserId, groupId } },
  });

  if (!membership) {
    throw new AppError('User is not a member of this group', 404);
  }

  const updatedMembership = await prisma.groupMembership.update({
    where: { id: membership.id },
    data: { role: grant ? 'ADMIN' : 'MEMBER' },
    include: {
      user: { select: MEMBER_USER_SELECT },
    },
  });

  return updatedMembership;
}

/**
 * Create (or reuse) an invite token for a private group.
 * Only group owner or admin may create invites.
 * Reuses an existing non-expired token if one exists.
 */
export async function createOrReuseInvite(groupId: string, userId: string) {
  const group = await prisma.group.findUnique({ where: { id: groupId } });
  if (!group) {
    throw new AppError('Group not found', 404);
  }

  if (group.visibility !== 'PRIVATE') {
    throw new AppError('Invites are only needed for private groups', 400);
  }

  // Check requester is owner or admin
  if (group.ownerId !== userId) {
    const membership = await prisma.groupMembership.findUnique({
      where: { userId_groupId: { userId, groupId } },
    });
    if (membership?.role !== 'ADMIN') {
      throw new AppError('Only the group owner or admins can create invites', 403);
    }
  }

  // Reuse existing non-expired invite if available
  const existing = await prisma.groupInvite.findFirst({
    where: { groupId, expiresAt: { gt: new Date() } },
    orderBy: { createdAt: 'desc' },
  });

  if (existing) {
    return existing;
  }

  // Create new invite
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + INVITE_TOKEN_EXPIRY_DAYS);

  const invite = await prisma.groupInvite.create({
    data: {
      groupId,
      token: generateInviteToken(),
      createdBy: userId,
      expiresAt,
    },
  });

  return invite;
}

/**
 * Resolve an invite token. Returns the group info and membership status.
 * Used by the invite landing page.
 */
export async function resolveInviteToken(token: string, userId?: string) {
  const invite = await prisma.groupInvite.findUnique({
    where: { token },
    include: {
      group: {
        select: {
          id: true,
          name: true,
          slug: true,
          description: true,
          imageUrl: true,
          memberCount: true,
          visibility: true,
        },
      },
    },
  });

  if (!invite) {
    throw new AppError('Invite not found', 404);
  }

  if (invite.expiresAt < new Date()) {
    throw new AppError('This invite link has expired', 410);
  }

  let isMember = false;
  if (userId) {
    const membership = await prisma.groupMembership.findUnique({
      where: { userId_groupId: { userId, groupId: invite.groupId } },
    });
    isMember = !!membership;
  }

  return { group: invite.group, isMember };
}

/**
 * Delete a group. Only the owner may do this.
 * Cleans up memberships, announcements, and detaches posts.
 */
export async function deleteGroup(groupId: string, userId: string): Promise<void> {
  const group = await prisma.group.findUnique({ where: { id: groupId } });
  if (!group) {
    throw new AppError('Group not found', 404);
  }
  if (group.ownerId !== userId) {
    throw new AppError('Only the group owner can delete this group', 403);
  }

  await prisma.$transaction([
    // Remove invites
    prisma.groupInvite.deleteMany({ where: { groupId } }),
    // Remove announcements
    prisma.groupAnnouncement.deleteMany({ where: { groupId } }),
    // Remove memberships
    prisma.groupMembership.deleteMany({ where: { groupId } }),
    // Detach posts (keep them, just unlink from group)
    prisma.post.updateMany({ where: { groupId }, data: { groupId: null } }),
    // Detach events (keep them, just unlink from group)
    prisma.event.updateMany({ where: { groupId }, data: { groupId: null } }),
    // Delete the group itself
    prisma.group.delete({ where: { id: groupId } }),
  ]);
}
