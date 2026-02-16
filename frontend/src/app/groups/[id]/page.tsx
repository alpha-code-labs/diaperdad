'use client';

import React, { useState, useEffect, useCallback, FormEvent, Suspense } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { BsPin, BsPinFill } from 'react-icons/bs';
import api from '@/lib/api';
import { useAuthContext } from '@/context/AuthContext';
import GroupHeader, { GroupDetail } from '@/components/groups/GroupHeader';
import Card from '@/components/ui/Card';
import Avatar from '@/components/ui/Avatar';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import Modal from '@/components/ui/Modal';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import { formatDistanceToNow } from 'date-fns';

/* ── Types ───────────────────────────────────────────────────── */

interface PostAuthor {
  id: string;
  displayName: string;
  avatar?: string;
}

interface GroupPost {
  id: string;
  title: string;
  body: string;
  author: PostAuthor;
  isAnonymous?: boolean;
  isAnnouncement?: boolean;
  isPinned?: boolean;
  commentCount?: number;
  likeCount?: number;
  createdAt: string;
}

/* ── Page Component ──────────────────────────────────────────── */

function GroupDetailPageInner() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, isAuthenticated } = useAuthContext();
  const groupId = params.id as string;
  const announceFromQuery = searchParams.get('announce') === 'true';

  const [group, setGroup] = useState<GroupDetail | null>(null);
  const [posts, setPosts] = useState<GroupPost[]>([]);
  const [isMember, setIsMember] = useState(false);
  const [isOwner, setIsOwner] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [postsLoading, setPostsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  /* ── New Post modal state ───────────────────────────────── */
  const [showNewPostModal, setShowNewPostModal] = useState(false);
  const [newPostTitle, setNewPostTitle] = useState('');
  const [newPostBody, setNewPostBody] = useState('');
  const [newPostAnonymous, setNewPostAnonymous] = useState(false);
  const [newPostAnnouncement, setNewPostAnnouncement] = useState(false);
  const [newPostSubmitting, setNewPostSubmitting] = useState(false);
  const [newPostError, setNewPostError] = useState('');

  /* Fetch group detail */
  const fetchGroup = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await api.get(`/groups/${groupId}`);
      const data = res.data?.data || res.data;
      setGroup(data.group || data);
      setIsMember(data.isMember ?? false);
      setIsOwner(data.isOwner ?? false);
      setIsAdmin(data.isAdmin ?? false);
    } catch (err: unknown) {
      console.error('Failed to fetch group:', err);
      const status = (err as { response?: { status?: number } })?.response?.status;
      if (status === 404) {
        setError('Group not found.');
      } else if (status === 403) {
        setError("You don't have access to this group.");
      } else {
        setError('Failed to load group details.');
      }
    } finally {
      setLoading(false);
    }
  }, [groupId]);

  /* Fetch group posts */
  const fetchPosts = useCallback(async () => {
    try {
      setPostsLoading(true);
      const res = await api.get(`/groups/${groupId}/posts`);
      const raw = res.data?.data || res.data || [];
      const items = Array.isArray(raw) ? raw : Array.isArray(raw?.data) ? raw.data : (raw?.posts || []);
      setPosts(items);
    } catch (err) {
      console.error('Failed to fetch group posts:', err);
    } finally {
      setPostsLoading(false);
    }
  }, [groupId]);

  useEffect(() => {
    fetchGroup();
    fetchPosts();
  }, [fetchGroup, fetchPosts]);

  // Auto-open announcement modal when navigated from "Create Announcement" on event card
  useEffect(() => {
    if (announceFromQuery && !loading && group && (isOwner || isAdmin) && isAuthenticated) {
      setNewPostTitle('');
      setNewPostBody('');
      setNewPostAnonymous(false);
      setNewPostAnnouncement(true);
      setNewPostError('');
      setShowNewPostModal(true);
    }
  }, [announceFromQuery, loading, group, isOwner, isAdmin, isAuthenticated]);

  /* Join / Leave handlers */
  const handleJoin = async () => {
    try {
      await api.post(`/groups/${groupId}/join`);
      setIsMember(true);
      setGroup((prev) =>
        prev ? { ...prev, memberCount: prev.memberCount + 1 } : prev
      );
    } catch (err) {
      console.error('Failed to join group:', err);
    }
  };

  const handleLeave = async () => {
    try {
      await api.post(`/groups/${groupId}/leave`);
      setIsMember(false);
      setGroup((prev) =>
        prev ? { ...prev, memberCount: Math.max(0, prev.memberCount - 1) } : prev
      );
    } catch (err) {
      console.error('Failed to leave group:', err);
    }
  };

  /* Edit handler — called from GroupHeader modal */
  const handleEdit = async (data: { name: string; description: string; guidelines: string; visibility: string }) => {
    const res = await api.patch(`/groups/${groupId}`, data);
    const raw = res.data?.data;
    const updated = raw?.group || raw;
    if (updated) {
      setGroup((prev) => prev ? { ...prev, ...updated } : prev);
    }
  };

  /* Delete handler — called from GroupHeader modal */
  const handleDelete = async () => {
    await api.delete(`/groups/${groupId}`);
    router.push('/groups');
  };

  /* ── New Post handler ─────────────────────────────────── */
  const openNewPostModal = () => {
    setNewPostTitle('');
    setNewPostBody('');
    setNewPostAnonymous(false);
    setNewPostAnnouncement(false);
    setNewPostError('');
    setShowNewPostModal(true);
  };

  const handleNewPostSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setNewPostError('');

    if (!newPostTitle.trim()) {
      setNewPostError('Please enter a title for your post.');
      return;
    }
    if (newPostTitle.trim().length < 3) {
      setNewPostError('Title must be at least 3 characters.');
      return;
    }
    if (!newPostBody.trim()) {
      setNewPostError('Please enter some content for your post.');
      return;
    }
    if (newPostBody.trim().length < 10) {
      setNewPostError('Content must be at least 10 characters.');
      return;
    }

    setNewPostSubmitting(true);
    try {
      const res = await api.post(`/groups/${groupId}/posts`, {
        title: newPostTitle.trim(),
        body: newPostBody.trim(),
        isAnonymous: newPostAnonymous,
        isAnnouncement: newPostAnnouncement,
      });
      const raw = res.data?.data;
      const newPost = raw?.post || raw;
      if (newPost) {
        setPosts((prev) => [newPost, ...prev]);
      }
      setShowNewPostModal(false);
    } catch (err: unknown) {
      let message = 'Failed to create post. Please try again.';
      const respData = (err as { response?: { data?: { message?: string } } })?.response?.data;
      if (respData?.message) message = respData.message;
      setNewPostError(message);
    } finally {
      setNewPostSubmitting(false);
    }
  };

  /* Pin / Unpin handler (owner-only). Errors propagate to PostCard for display. */
  const handleTogglePin = async (postId: string, pin: boolean) => {
    await api.patch(`/groups/${groupId}/posts/${postId}/pin`, { isPinned: pin });
    setPosts((prev) =>
      prev.map((p) =>
        p.id === postId ? { ...p, isPinned: pin } : p,
      ),
    );
  };

  /* Separate announcements from regular posts (pinning is independent) */
  const announcements = posts.filter((p) => p.isAnnouncement);
  const regularPosts = posts.filter((p) => !p.isAnnouncement);

  /* ── Loading ──────────────────────────────────────────────── */
  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12">
        <LoadingSpinner size="lg" className="min-h-[400px]" />
      </div>
    );
  }

  /* ── Error ────────────────────────────────────────────────── */
  if (error || !group) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12">
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/30 rounded-xl p-6 text-center">
          <p className="text-red-700 dark:text-red-400 font-medium">
            {error || 'Group not found.'}
          </p>
          <Link
            href="/groups"
            className="mt-3 inline-block text-sm text-red-600 hover:text-red-800 underline"
          >
            Back to Groups
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      {/* Back link */}
      <Link
        href="/groups"
        className="inline-flex items-center gap-1.5 text-sm text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 mb-4 transition-colors"
      >
        <svg
          className="h-4 w-4"
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M15.75 19.5L8.25 12l7.5-7.5"
          />
        </svg>
        All Groups
      </Link>

      {/* Group Header */}
      <GroupHeader
        group={group}
        isMember={isMember}
        isOwner={isOwner}
        isAdmin={isAdmin}
        onJoin={handleJoin}
        onLeave={handleLeave}
        onEdit={handleEdit}
        onDelete={handleDelete}
        onManageMembers={() => router.push(`/groups/${groupId}/members`)}
      />

      {/* New Post Button (members and owner) */}
      {(isMember || isOwner) && isAuthenticated && (
        <div className="mt-6 flex justify-end">
          <Button variant="primary" onClick={openNewPostModal}>
            <svg
              className="h-4 w-4 mr-2"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 4.5v15m7.5-7.5h-15"
              />
            </svg>
            New Post
          </Button>
        </div>
      )}

      {/* Non-member CTA — hidden for owner and members */}
      {!isMember && !isOwner && (
        <div className="mt-6 bg-blue-50 border border-blue-200 rounded-xl p-6 text-center">
          <svg
            className="h-10 w-10 text-blue-400 mx-auto mb-3"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={1.5}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M18 18.72a9.094 9.094 0 003.741-.479 3 3 0 00-4.682-2.72m.94 3.198l.001.031c0 .225-.012.447-.037.666A11.944 11.944 0 0112 21c-2.17 0-4.207-.576-5.963-1.584A6.062 6.062 0 016 18.719m12 0a5.971 5.971 0 00-.941-3.197m0 0A5.995 5.995 0 0012 12.75a5.995 5.995 0 00-5.058 2.772m0 0a3 3 0 00-4.681 2.72 8.986 8.986 0 003.74.477m.94-3.197a5.971 5.971 0 00-.94 3.197M15 6.75a3 3 0 11-6 0 3 3 0 016 0zm6 3a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0zm-13.5 0a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0z"
            />
          </svg>
          <p className="text-blue-800 font-medium">
            Join this group to participate in discussions
          </p>
          <p className="text-blue-600 text-sm mt-1">
            Members can create posts, comment, and interact with the community.
          </p>
        </div>
      )}

      {/* Announcements (Pinned Posts) */}
      {announcements.length > 0 && (
        <section className="mt-8">
          <h2 className="flex items-center gap-2 text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">
            <svg
              className="h-5 w-5 text-amber-500"
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="currentColor"
            >
              <path
                fillRule="evenodd"
                d="M5.25 2.25a3 3 0 00-3 3v4.318a3 3 0 00.879 2.121l9.58 9.581c.92.92 2.39.92 3.31 0l4.318-4.318a2.341 2.341 0 000-3.311l-9.58-9.581a3 3 0 00-2.121-.879H5.25zM6.375 7.5a1.125 1.125 0 100-2.25 1.125 1.125 0 000 2.25z"
                clipRule="evenodd"
              />
            </svg>
            Announcements
          </h2>
          <div className="space-y-3">
            {announcements.map((post) => (
              <PostCard key={post.id} post={post} groupId={groupId} canModerate={isOwner || isAdmin} onTogglePin={handleTogglePin} />
            ))}
          </div>
        </section>
      )}

      {/* Regular Posts */}
      <section className="mt-8">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">
          Recent Posts
        </h2>

        {postsLoading ? (
          <LoadingSpinner size="md" className="py-12" />
        ) : regularPosts.length === 0 ? (
          <div className="bg-white dark:bg-night-800 border border-gray-200 dark:border-night-600 rounded-xl p-10 text-center">
            <svg
              className="h-12 w-12 text-gray-300 dark:text-gray-600 mx-auto mb-3"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={1}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M7.5 8.25h9m-9 3H12m-9.75 1.51c0 1.6 1.123 2.994 2.707 3.227 1.087.16 2.185.283 3.293.369V21l4.076-4.076a1.526 1.526 0 011.037-.443 48.282 48.282 0 005.68-.494c1.584-.233 2.707-1.626 2.707-3.228V6.741c0-1.602-1.123-2.995-2.707-3.228A48.394 48.394 0 0012 3c-2.392 0-4.744.175-7.043.513C3.373 3.746 2.25 5.14 2.25 6.741v6.018z"
              />
            </svg>
            <p className="text-gray-500 dark:text-gray-400">No posts yet in this group.</p>
            {(isMember || isOwner) && (
              <p className="text-sm text-gray-400 dark:text-gray-500 mt-1">
                Be the first to start a conversation!
              </p>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {regularPosts.map((post) => (
              <PostCard key={post.id} post={post} groupId={groupId} canModerate={isOwner || isAdmin} onTogglePin={handleTogglePin} />
            ))}
          </div>
        )}
      </section>

      {/* ── New Post Modal ───────────────────────────────────── */}
      <Modal
        isOpen={showNewPostModal}
        onClose={() => !newPostSubmitting && setShowNewPostModal(false)}
        title="Create a Post"
        size="md"
      >
        <form onSubmit={handleNewPostSubmit}>
          {newPostError && (
            <div className="rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/30 px-4 py-2 text-sm text-red-700 dark:text-red-400 mb-4">
              {newPostError}
            </div>
          )}

          <div className="mb-4">
            <Input
              label="Title"
              placeholder="What's on your mind?"
              value={newPostTitle}
              onChange={(e) => setNewPostTitle(e.target.value)}
              maxLength={300}
              required
            />
          </div>

          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
              Content
            </label>
            <textarea
              value={newPostBody}
              onChange={(e) => setNewPostBody(e.target.value)}
              placeholder="Share your thoughts, ask a question, or start a discussion..."
              rows={6}
              required
              className="
                block w-full rounded-lg border border-gray-300 dark:border-night-500 px-3.5 py-2.5
                text-gray-900 dark:text-gray-100 text-sm placeholder:text-gray-400 dark:placeholder:text-gray-500
                focus:border-blue-500 focus:ring-2 focus:ring-blue-200 focus:outline-none
                transition-colors duration-150 resize-y min-h-[120px] dark:bg-night-800
              "
            />
          </div>

          <label className="flex items-center gap-3 cursor-pointer group mb-4">
            <input
              type="checkbox"
              checked={newPostAnonymous}
              onChange={(e) => setNewPostAnonymous(e.target.checked)}
              className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
            />
            <div>
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300 group-hover:text-gray-900 dark:group-hover:text-gray-100 transition-colors">
                Post anonymously
              </span>
              <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">
                Your name will be shown as &quot;Anonymous Dad&quot;
              </p>
            </div>
          </label>

          {(isOwner || isAdmin) && (
            <label className="flex items-center gap-3 cursor-pointer group mb-6">
              <input
                type="checkbox"
                checked={newPostAnnouncement}
                onChange={(e) => setNewPostAnnouncement(e.target.checked)}
                className="h-4 w-4 rounded border-gray-300 text-amber-600 focus:ring-amber-500 cursor-pointer"
              />
              <div>
                <span className="text-sm font-medium text-gray-700 dark:text-gray-300 group-hover:text-gray-900 dark:group-hover:text-gray-100 transition-colors">
                  Announcement
                </span>
                <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">
                  Post will appear in the Announcements section
                </p>
              </div>
            </label>
          )}

          {!isOwner && !isAdmin && <div className="mb-2" />}

          <div className="flex items-center justify-end gap-3">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setShowNewPostModal(false)}
              disabled={newPostSubmitting}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              type="submit"
              loading={newPostSubmitting}
            >
              Create Post
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

/* ── PostCard for group context ─────────────────────────────── */

function PostCard({
  post,
  groupId,
  canModerate,
  onTogglePin,
}: {
  post: GroupPost;
  groupId: string;
  canModerate: boolean;
  onTogglePin: (postId: string, pin: boolean) => Promise<void>;
}) {
  const authorName = post.isAnonymous ? 'Anonymous Dad' : post.author?.displayName || 'Member';
  const authorAvatar = post.isAnonymous ? undefined : post.author?.avatar;

  const [isPinning, setIsPinning] = useState(false);
  const [pinError, setPinError] = useState('');

  const handleTogglePin = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (isPinning) return;

    setIsPinning(true);
    setPinError('');
    try {
      await onTogglePin(post.id, !post.isPinned);
    } catch {
      setPinError('Failed to update pin');
      setTimeout(() => setPinError(''), 3000);
    } finally {
      setIsPinning(false);
    }
  };

  return (
    <Card hover className="p-5">
      <div className="flex gap-3">
        <Link href={`/groups/${groupId}/post/${post.id}`} className="flex-shrink-0">
          {post.isAnonymous ? (
            <div className="h-10 w-10 rounded-full bg-gray-200 dark:bg-night-700 flex items-center justify-center">
              <svg className="h-5 w-5 text-gray-400 dark:text-gray-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
              </svg>
            </div>
          ) : (
            <Avatar
              src={authorAvatar}
              name={authorName}
              size="md"
            />
          )}
        </Link>
        <div className="flex-1 min-w-0">
          {/* Header row: pinned badge + pin button (same layout as Forum PostCard) */}
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <div className="flex items-center flex-wrap gap-2">
              {post.isPinned && (
                <Badge variant="warning" size="sm">
                  Pinned
                </Badge>
              )}
            </div>

            {canModerate && (
              <button
                onClick={handleTogglePin}
                disabled={isPinning}
                title={post.isPinned ? 'Unpin post' : 'Pin post'}
                className={`
                  flex-shrink-0 p-1.5 rounded-md transition-colors duration-150
                  disabled:opacity-50 disabled:cursor-not-allowed
                  ${
                    post.isPinned
                      ? 'text-amber-600 bg-amber-50 hover:bg-amber-100 dark:bg-amber-900/30 dark:hover:bg-amber-900/50'
                      : 'text-gray-400 dark:text-gray-500 hover:text-gray-600 hover:bg-gray-100 dark:hover:bg-night-700'
                  }
                `}
              >
                {isPinning ? (
                  <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                ) : post.isPinned ? (
                  <BsPinFill className="h-4 w-4" />
                ) : (
                  <BsPin className="h-4 w-4" />
                )}
              </button>
            )}
          </div>

          {/* Pin error */}
          {pinError && (
            <p className="text-xs text-red-500 dark:text-red-400 mb-1">{pinError}</p>
          )}

          {/* Author + timestamp */}
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-sm font-medium text-gray-900 dark:text-gray-100">
              {authorName}
            </span>
            <span className="text-xs text-gray-400 dark:text-gray-500">
              {formatDistanceToNow(new Date(post.createdAt), {
                addSuffix: true,
              })}
            </span>
          </div>

          {/* Title + body */}
          <Link href={`/groups/${groupId}/post/${post.id}`} className="block">
            <h3 className="mt-1 text-base font-semibold text-gray-900 dark:text-gray-100 line-clamp-1 hover:text-blue-600 transition-colors">
              {post.title}
            </h3>
            <p className="mt-1 text-sm text-gray-600 dark:text-gray-400 line-clamp-2">
              {post.body}
            </p>
          </Link>

          {/* Stats */}
          <div className="mt-3 flex items-center gap-4 text-xs text-gray-400 dark:text-gray-500">
            {typeof post.likeCount === 'number' && (
              <span className="flex items-center gap-1">
                <svg
                  className="h-3.5 w-3.5"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M6.633 10.5c.806 0 1.533-.446 2.031-1.08a9.041 9.041 0 012.861-2.4c.723-.384 1.35-.956 1.653-1.715a4.498 4.498 0 00.322-1.672V3a.75.75 0 01.75-.75A2.25 2.25 0 0116.5 4.5c0 1.152-.26 2.243-.723 3.218-.266.558.107 1.282.725 1.282h3.126c1.026 0 1.945.694 2.054 1.715.045.422.068.85.068 1.285a11.95 11.95 0 01-2.649 7.521c-.388.482-.987.729-1.605.729H14.23c-.483 0-.964-.078-1.423-.23l-3.114-1.04a4.501 4.501 0 00-1.423-.23H5.904M14.25 9h2.25M5.904 18.75c.083.205.173.405.27.602.197.4-.078.898-.523.898h-.908c-.889 0-1.713-.518-1.972-1.368a12 12 0 01-.521-3.507c0-1.553.295-3.036.831-4.398C3.387 10.464 4.167 9.75 5.1 9.75h1.053c.472 0 .745.556.5.96a8.958 8.958 0 00-1.302 4.665c0 1.194.232 2.333.654 3.375z"
                  />
                </svg>
                {post.likeCount}
              </span>
            )}
            {typeof post.commentCount === 'number' && (
              <span className="flex items-center gap-1">
                <svg
                  className="h-3.5 w-3.5"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M12 20.25c4.97 0 9-3.694 9-8.25s-4.03-8.25-9-8.25S3 7.444 3 12c0 2.104.859 4.023 2.273 5.48.432.447.74 1.04.586 1.641a4.483 4.483 0 01-.923 1.785A5.969 5.969 0 006 21c1.282 0 2.47-.402 3.445-1.087.81.22 1.668.337 2.555.337z"
                  />
                </svg>
                {post.commentCount}
              </span>
            )}
          </div>
        </div>
      </div>
    </Card>
  );
}

/* ── Suspense wrapper (required for useSearchParams) ──────── */

export default function GroupDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-4xl mx-auto px-4 py-12">
          <LoadingSpinner size="lg" className="min-h-[400px]" />
        </div>
      }
    >
      <GroupDetailPageInner />
    </Suspense>
  );
}
