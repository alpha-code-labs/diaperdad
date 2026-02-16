'use client';

import React, { useState } from 'react';
import {
  FiAlertCircle,
  FiCheck,
  FiX,
  FiUser,
  FiMessageSquare,
  FiFileText,
  FiClock,
} from 'react-icons/fi';
import api from '@/lib/api';
import { formatRelativeTime, truncateText } from '@/lib/utils';
import Badge from '@/components/ui/Badge';
import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';

/* ── Types ──────────────────────────────────────────────────────── */

export type ReportStatus = 'PENDING' | 'REVIEWED' | 'RESOLVED' | 'DISMISSED';

export interface ReportedPost {
  id: string;
  title: string;
  body: string;
}

export interface ReportedComment {
  id: string;
  body: string;
}

export interface ReportedUser {
  id: string;
  displayName: string;
}

export interface Reporter {
  id: string;
  displayName: string;
  avatar?: string;
}

export interface Report {
  id: string;
  reporter: Reporter;
  reason: string;
  status: ReportStatus;
  post?: ReportedPost;
  comment?: ReportedComment;
  targetUser?: ReportedUser;
  createdAt: string;
}

interface ReportItemProps {
  report: Report;
  onStatusChange?: (id: string, newStatus: ReportStatus) => void;
}

/* ── Status badge config ────────────────────────────────────────── */

const statusConfig: Record<
  ReportStatus,
  { label: string; variant: 'default' | 'warning' | 'success' | 'danger' | 'info' }
> = {
  PENDING: { label: 'Pending', variant: 'warning' },
  REVIEWED: { label: 'Reviewed', variant: 'info' },
  RESOLVED: { label: 'Resolved', variant: 'success' },
  DISMISSED: { label: 'Dismissed', variant: 'default' },
};

/* ── Component ──────────────────────────────────────────────────── */

export default function ReportItem({ report, onStatusChange }: ReportItemProps) {
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  /* ── Determine what was reported ─────────────────────────────── */

  let reportedType: string;
  let reportedContent: string;

  if (report.post) {
    reportedType = 'Post';
    reportedContent = report.post.title || truncateText(report.post.body, 100);
  } else if (report.comment) {
    reportedType = 'Comment';
    reportedContent = truncateText(report.comment.body, 100);
  } else if (report.targetUser) {
    reportedType = 'User';
    reportedContent = report.targetUser.displayName;
  } else {
    reportedType = 'Content';
    reportedContent = 'Unknown content';
  }

  /* ── Handle actions ──────────────────────────────────────────── */

  const handleAction = async (action: 'RESOLVED' | 'DISMISSED') => {
    setActionLoading(action);
    try {
      await api.put(`/moderation/reports/${report.id}`, { status: action });
      onStatusChange?.(report.id, action);
    } catch {
      // Silently fail
    } finally {
      setActionLoading(null);
    }
  };

  /* ── Type icon ───────────────────────────────────────────────── */

  const typeIcon =
    report.post ? (
      <FiFileText size={16} className="text-blue-500" />
    ) : report.comment ? (
      <FiMessageSquare size={16} className="text-violet-500" />
    ) : (
      <FiUser size={16} className="text-amber-500" />
    );

  const { label: statusLabel, variant: statusVariant } = statusConfig[report.status];

  return (
    <Card className="p-5">
      {/* Header row */}
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex items-center gap-2">
          <FiAlertCircle size={18} className="text-red-400 flex-shrink-0" />
          <div>
            <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">
              {report.reason}
            </p>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5 flex items-center gap-1">
              <FiClock size={12} />
              Reported {formatRelativeTime(report.createdAt)}
            </p>
          </div>
        </div>
        <Badge variant={statusVariant}>{statusLabel}</Badge>
      </div>

      {/* Reported content */}
      <div className="rounded-lg bg-gray-50 dark:bg-night-700 border border-gray-100 dark:border-night-600 p-3 mb-3">
        <div className="flex items-center gap-1.5 mb-1.5">
          {typeIcon}
          <span className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
            {reportedType}
          </span>
        </div>
        <p className="text-sm text-gray-700 dark:text-gray-300">{reportedContent}</p>
      </div>

      {/* Reporter info */}
      <p className="text-xs text-gray-500 dark:text-gray-400 mb-3">
        Reported by{' '}
        <span className="font-medium text-gray-700 dark:text-gray-300">
          {report.reporter.displayName}
        </span>
      </p>

      {/* Actions */}
      {report.status === 'PENDING' && (
        <div className="flex items-center gap-2 pt-2 border-t border-gray-100 dark:border-night-600">
          <Button
            variant="primary"
            size="sm"
            onClick={() => handleAction('RESOLVED')}
            loading={actionLoading === 'RESOLVED'}
            disabled={actionLoading !== null}
          >
            <FiCheck size={14} className="mr-1" />
            Resolve
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => handleAction('DISMISSED')}
            loading={actionLoading === 'DISMISSED'}
            disabled={actionLoading !== null}
          >
            <FiX size={14} className="mr-1" />
            Dismiss
          </Button>
        </div>
      )}
    </Card>
  );
}
