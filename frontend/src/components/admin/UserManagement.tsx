'use client';

import React, { useState, useRef, useEffect } from 'react';
import {
  FiMoreVertical,
  FiShield,
  FiAlertTriangle,
  FiSlash,
  FiUserX,
} from 'react-icons/fi';
import api from '@/lib/api';
import { formatDate } from '@/lib/utils';
import Avatar from '@/components/ui/Avatar';
import Badge from '@/components/ui/Badge';

/* ── Types ──────────────────────────────────────────────────────── */

export type UserRole = 'MEMBER' | 'MODERATOR' | 'AUTHOR' | 'ADMIN';

export interface ManagedUser {
  id: string;
  displayName: string;
  email: string;
  avatar?: string;
  role: UserRole;
  createdAt: string;
}

interface UserManagementProps {
  users: ManagedUser[];
  onUserUpdate?: (userId: string, updates: Partial<ManagedUser>) => void;
}

/* ── Role badge config ──────────────────────────────────────────── */

const roleBadgeVariant: Record<UserRole, 'default' | 'info' | 'success' | 'danger' | 'warning'> = {
  MEMBER: 'default',
  AUTHOR: 'info',
  MODERATOR: 'warning',
  ADMIN: 'danger',
};

/* ── Actions Dropdown ───────────────────────────────────────────── */

interface ActionsDropdownProps {
  user: ManagedUser;
  onUserUpdate?: (userId: string, updates: Partial<ManagedUser>) => void;
}

function ActionsDropdown({ user, onUserUpdate }: ActionsDropdownProps) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close on outside click
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Close on Escape
  useEffect(() => {
    function handleEscape(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false);
    }
    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, []);

  /* ── Role change ─────────────────────────────────────────────── */

  const handleRoleChange = async (newRole: UserRole) => {
    setLoading(true);
    try {
      await api.put(`/admin/users/${user.id}/role`, { role: newRole });
      onUserUpdate?.(user.id, { role: newRole });
    } catch {
      // Silently fail
    } finally {
      setLoading(false);
      setOpen(false);
    }
  };

  /* ── Moderation actions ──────────────────────────────────────── */

  const handleModAction = async (action: 'WARN' | 'SUSPEND' | 'BAN') => {
    const confirmed = window.confirm(
      `Are you sure you want to ${action.toLowerCase()} user "${user.displayName}"?`
    );
    if (!confirmed) return;

    setLoading(true);
    try {
      await api.post('/moderation/actions', {
        targetUserId: user.id,
        action,
      });
    } catch {
      // Silently fail
    } finally {
      setLoading(false);
      setOpen(false);
    }
  };

  const availableRoles: UserRole[] = ['MEMBER', 'MODERATOR', 'AUTHOR', 'ADMIN'];
  const otherRoles = availableRoles.filter((r) => r !== user.role);

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setOpen((prev) => !prev)}
        disabled={loading}
        className="p-1.5 text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-night-700 rounded-lg transition-colors disabled:opacity-50"
        aria-label="User actions"
        aria-expanded={open}
        aria-haspopup="true"
      >
        <FiMoreVertical size={16} />
      </button>

      {open && (
        <div className="absolute right-0 mt-1 w-52 origin-top-right rounded-xl bg-white dark:bg-night-800 shadow-lg ring-1 ring-black/5 z-50 py-1">
          {/* Role changes */}
          <div className="px-3 py-2 border-b border-gray-100 dark:border-night-600">
            <p className="text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider">
              Change Role
            </p>
          </div>
          {otherRoles.map((role) => (
            <button
              key={role}
              onClick={() => handleRoleChange(role)}
              className="flex items-center gap-2 w-full px-3 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-night-700 transition-colors"
            >
              <FiShield size={14} className="text-gray-400 dark:text-gray-500" />
              Set as {role.charAt(0) + role.slice(1).toLowerCase()}
            </button>
          ))}

          {/* Moderation actions */}
          <div className="border-t border-gray-100 dark:border-night-600 mt-1 pt-1">
            <button
              onClick={() => handleModAction('WARN')}
              className="flex items-center gap-2 w-full px-3 py-2 text-sm text-amber-600 hover:bg-amber-50 transition-colors"
            >
              <FiAlertTriangle size={14} />
              Warn User
            </button>
            <button
              onClick={() => handleModAction('SUSPEND')}
              className="flex items-center gap-2 w-full px-3 py-2 text-sm text-orange-600 hover:bg-orange-50 transition-colors"
            >
              <FiSlash size={14} />
              Suspend User
            </button>
            <button
              onClick={() => handleModAction('BAN')}
              className="flex items-center gap-2 w-full px-3 py-2 text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
            >
              <FiUserX size={14} />
              Ban User
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ── Main Component ─────────────────────────────────────────────── */

export default function UserManagement({
  users,
  onUserUpdate,
}: UserManagementProps) {
  if (users.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-sm text-gray-500 dark:text-gray-400">No users found.</p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="min-w-full divide-y divide-gray-200 dark:divide-night-600">
        <thead className="bg-gray-50 dark:bg-night-700">
          <tr>
            <th
              scope="col"
              className="px-4 py-3 text-left text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider"
            >
              User
            </th>
            <th
              scope="col"
              className="px-4 py-3 text-left text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider"
            >
              Email
            </th>
            <th
              scope="col"
              className="px-4 py-3 text-left text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider"
            >
              Role
            </th>
            <th
              scope="col"
              className="px-4 py-3 text-left text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider"
            >
              Joined
            </th>
            <th
              scope="col"
              className="px-4 py-3 text-right text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider"
            >
              Actions
            </th>
          </tr>
        </thead>
        <tbody className="bg-white dark:bg-night-800 divide-y divide-gray-200 dark:divide-night-600">
          {users.map((u) => (
            <tr key={u.id} className="hover:bg-gray-50 dark:hover:bg-night-700 transition-colors">
              {/* User */}
              <td className="px-4 py-3 whitespace-nowrap">
                <div className="flex items-center gap-3">
                  <Avatar src={u.avatar} name={u.displayName} size="sm" />
                  <span className="text-sm font-medium text-gray-900 dark:text-gray-100">
                    {u.displayName}
                  </span>
                </div>
              </td>

              {/* Email */}
              <td className="px-4 py-3 whitespace-nowrap">
                <span className="text-sm text-gray-600 dark:text-gray-400">{u.email}</span>
              </td>

              {/* Role */}
              <td className="px-4 py-3 whitespace-nowrap">
                <Badge variant={roleBadgeVariant[u.role]}>
                  {u.role}
                </Badge>
              </td>

              {/* Joined */}
              <td className="px-4 py-3 whitespace-nowrap">
                <span className="text-sm text-gray-500 dark:text-gray-400">
                  {formatDate(u.createdAt)}
                </span>
              </td>

              {/* Actions */}
              <td className="px-4 py-3 whitespace-nowrap text-right">
                <ActionsDropdown user={u} onUserUpdate={onUserUpdate} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
