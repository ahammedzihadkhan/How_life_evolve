import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Bell,
  CheckCheck,
  Heart,
  MessageSquare,
  ShieldAlert,
  UserPlus,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import {
  apiFetchNotifications,
  apiMarkNotificationsRead,
} from '../db/apiClient';
import type { NotificationItem } from '../types/social';

interface NotificationsViewProps {
  onGoHome: () => void;
  onGoFeed: () => void;
  onOpenProfile: (handle: string) => void;
  onUnreadCountChange?: (count: number) => void;
}

function getNotificationIcon(type: string) {
  switch (type) {
    case 'follow':
      return UserPlus;
    case 'reaction':
    case 'like':
      return Heart;
    case 'comment':
    case 'reply':
      return MessageSquare;
    case 'moderation':
    case 'report':
      return ShieldAlert;
    default:
      return Bell;
  }
}

function formatNotificationText(item: NotificationItem, isBn: boolean): string {
  const actorName = String(
    item.payload.actorDisplayName ??
      item.payload.actorHandle ??
      item.payload.fromHandle ??
      (isBn ? 'একজন সদস্য' : 'Someone')
  );
  const message =
    typeof item.payload.message === 'string' && item.payload.message.trim()
      ? item.payload.message.trim()
      : '';
  if (message) return message;

  switch (item.type) {
    case 'follow':
      return isBn
        ? `${actorName} আপনাকে অনুসরণ করা শুরু করেছেন।`
        : `${actorName} started following you.`;
    case 'comment':
      return isBn
        ? `${actorName} আপনার পোস্টে মন্তব্য করেছেন।`
        : `${actorName} commented on your post.`;
    case 'reply':
      return isBn
        ? `${actorName} আপনার মন্তব্যের উত্তর দিয়েছেন।`
        : `${actorName} replied to your comment.`;
    case 'reaction':
      return isBn
        ? `${actorName} আপনার পোস্টে রিঅ্যাকশন দিয়েছেন।`
        : `${actorName} reacted to your post.`;
    case 'moderation':
      return isBn
        ? 'আপনার একটি পোস্টের ওপর মডারেটর নোট যুক্ত হয়েছে।'
        : 'A moderator added an update or fact-check note to your post.';
    default:
      return isBn ? 'নতুন বিজ্ঞপ্তি এসেছে।' : 'You have a new notification.';
  }
}

export function NotificationsView({
  onGoHome,
  onGoFeed,
  onOpenProfile,
  onUnreadCountChange,
}: NotificationsViewProps) {
  const { lang } = useLanguage();
  const isBn = lang === 'bn';
  const { actor, dbMode } = useAuth();

  const [items, setItems] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [marking, setMarking] = useState(false);

  const loadNotifications = async () => {
    setLoading(true);
    try {
      if (dbMode === 'api' && actor.role !== 'visitor') {
        const res = await apiFetchNotifications();
        setItems(res.items);
        setUnreadCount(res.unreadCount);
        onUnreadCountChange?.(res.unreadCount);
      } else {
        setItems([]);
        setUnreadCount(0);
        onUnreadCountChange?.(0);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadNotifications();
  }, [dbMode, actor.id]);

  const handleMarkAllRead = async () => {
    if (marking || unreadCount === 0) return;
    setMarking(true);
    try {
      const ok = await apiMarkNotificationsRead();
      if (ok) {
        const now = new Date().toISOString();
        setItems((prev) => prev.map((item) => ({ ...item, readAt: item.readAt ?? now })));
        setUnreadCount(0);
        onUnreadCountChange?.(0);
      }
    } finally {
      setMarking(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-[780px] px-2.5 py-4 sm:px-6 sm:py-7 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3 pb-4 hairline-b">
        <div className="space-y-1">
          <button
            type="button"
            onClick={onGoHome}
            className="btn-transition inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent-ink)] hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.7} />
            <span>{isBn ? 'হোম পেজে ফিরুন' : 'Back to Home'}</span>
          </button>
          <div className="flex items-center gap-2">
            <h1 className="font-display text-2xl sm:text-3xl text-[var(--ink-primary)]">
              {isBn ? 'বিজ্ঞপ্তি' : 'Notifications'}
            </h1>
            {unreadCount > 0 && (
              <span
                className="rounded-full px-2 py-0.5 font-code text-xs font-medium tabular-nums"
                style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
              >
                {unreadCount}
              </span>
            )}
          </div>
          <p className="text-xs sm:text-sm text-[var(--ink-secondary)]">
            {isBn
              ? 'নতুন অনুসারী, মন্তব্য, রিঅ্যাকশন ও ফ্যাক্ট-চেক আপডেট এখানে দেখুন।'
              : 'Follows, comments, replies, and moderation notes appear here.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onGoFeed}
            className="btn-transition inline-flex h-9 items-center gap-1.5 rounded-[10px] border border-[var(--hairline)] bg-[var(--bg-card)] px-3.5 text-xs font-medium text-[var(--ink-primary)] hover:border-[var(--accent)]"
          >
            <span>{isBn ? 'ফিডে যান' : 'Open Feed'}</span>
          </button>
          {actor.role !== 'visitor' && unreadCount > 0 && (
            <button
              type="button"
              disabled={marking}
              onClick={handleMarkAllRead}
              className="btn-transition inline-flex h-9 items-center gap-1.5 rounded-[10px] px-3.5 text-xs font-medium disabled:opacity-60"
              style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
            >
              <CheckCheck className="h-3.5 w-3.5" strokeWidth={1.8} />
              <span>{isBn ? 'সব পড়া হয়েছে' : 'Mark all read'}</span>
            </button>
          )}
        </div>
      </div>

      {actor.role === 'visitor' ? (
        <div className="surface-card rounded-[16px] p-8 text-center space-y-2">
          <Bell className="mx-auto h-7 w-7 text-[var(--ink-muted)]" strokeWidth={1.5} />
          <h2 className="font-display text-lg text-[var(--ink-primary)]">
            {isBn ? 'বিজ্ঞপ্তি দেখতে সাইন ইন করুন' : 'Sign in to see your notifications'}
          </h2>
          <p className="text-xs text-[var(--ink-muted)]">
            {isBn
              ? 'কে আপনাকে অনুসরণ করল বা আপনার পোস্টে মন্তব্য করল তা জানতে লগইন করুন।'
              : 'Log in to track follows, threaded replies, and post updates.'}
          </p>
        </div>
      ) : loading ? (
        <div className="surface-card rounded-[16px] p-8 text-center text-xs text-[var(--ink-muted)]">
          {isBn ? 'বিজ্ঞপ্তি লোড হচ্ছে...' : 'Loading notifications...'}
        </div>
      ) : items.length === 0 ? (
        <div className="surface-card rounded-[16px] p-8 text-center space-y-2">
          <Bell className="mx-auto h-7 w-7 text-[var(--ink-muted)]" strokeWidth={1.5} />
          <h2 className="font-display text-lg text-[var(--ink-primary)]">
            {isBn ? 'এখনও কোনো বিজ্ঞপ্তি নেই' : 'All caught up'}
          </h2>
          <p className="text-xs text-[var(--ink-muted)]">
            {isBn
              ? 'নতুন কোনো কার্যকলাপ হলে এখানে দেখা যাবে।'
              : 'When someone follows you, replies, or reacts, you will see it here.'}
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {items.map((item) => {
            const Icon = getNotificationIcon(item.type);
            const isUnread = !item.readAt;
            const handle = String(
              item.payload.actorHandle ?? item.payload.fromHandle ?? ''
            )
              .trim()
              .replace(/^@+/, '');
            return (
              <div
                key={item.id}
                className="surface-card flex items-start gap-3.5 rounded-[14px] p-4"
                style={
                  isUnread
                    ? {
                        borderColor: 'var(--accent)',
                        backgroundColor: 'var(--accent-soft)',
                      }
                    : undefined
                }
              >
                <div
                  className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
                  style={{
                    backgroundColor: isUnread ? 'var(--accent)' : 'var(--bg-raised)',
                    color: isUnread ? 'var(--on-accent)' : 'var(--ink-secondary)',
                  }}
                >
                  <Icon className="h-4 w-4" strokeWidth={1.8} />
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <p className="text-xs sm:text-sm text-[var(--ink-primary)]">
                    {formatNotificationText(item, isBn)}
                  </p>
                  <div className="flex flex-wrap items-center gap-3 text-[11px] text-[var(--ink-muted)]">
                    <span>{item.createdAt.slice(0, 16).replace('T', ' ')}</span>
                    {handle && (
                      <button
                        type="button"
                        onClick={() => onOpenProfile(handle)}
                        className="font-medium text-[var(--accent-ink)] hover:underline"
                      >
                        @{handle}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
