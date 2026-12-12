import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Activity,
  Bell,
  BookOpen,
  CalendarCheck2,
  CheckCheck,
  CreditCard,
  MessageSquare,
  Star,
  UserPlus,
  UtensilsCrossed,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/src/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/src/components/ui/popover';
import { API, adminApi } from '@/src/lib/api';
import { cn } from '@/src/lib/utils';

interface AdminNotificationItem {
  id: number | string;
  _id?: string;
  type:
    | 'booking'
    | 'food_order'
    | 'client_account'
    | 'payment_proof'
    | 'enquiry'
    | 'feedback'
    | 'blog'
    | 'system';
  title: string;
  message: string;
  link: string;
  referenceId?: string;
  isRead: boolean;
  createdAt: string;
}

const SOUND_MUTE_KEY = 'oasis_admin_sound_muted';

function playAlertChime() {
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const notes = [587.33, 880]; // D5 -> A5 gentle chime
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.11);
      gain.gain.setValueAtTime(0.001, now + idx * 0.11);
      gain.gain.exponentialRampToValueAtTime(0.08, now + idx * 0.11 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.11 + 0.25);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.11);
      osc.stop(now + idx * 0.11 + 0.27);
    });
    setTimeout(() => {
      ctx.close().catch(() => {});
    }, 600);
  } catch {
    /* audio blocked until user interaction */
  }
}

function formatRelativeTime(iso: string) {
  const ts = new Date(iso).getTime();
  if (!Number.isFinite(ts)) return '';
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return new Date(ts).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

function TypeIcon({ type }: { type: AdminNotificationItem['type'] }) {
  const map: Record<AdminNotificationItem['type'], { icon: React.ReactNode; bg: string }> = {
    booking: { icon: <CalendarCheck2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />, bg: 'bg-emerald-500/12' },
    food_order: { icon: <UtensilsCrossed className="h-4 w-4 text-amber-600 dark:text-amber-400" />, bg: 'bg-amber-500/12' },
    client_account: { icon: <UserPlus className="h-4 w-4 text-sky-600 dark:text-sky-400" />, bg: 'bg-sky-500/12' },
    payment_proof: { icon: <CreditCard className="h-4 w-4 text-violet-600 dark:text-violet-400" />, bg: 'bg-violet-500/12' },
    enquiry: { icon: <MessageSquare className="h-4 w-4 text-blue-600 dark:text-blue-400" />, bg: 'bg-blue-500/12' },
    feedback: { icon: <Star className="h-4 w-4 text-yellow-600 dark:text-yellow-400" />, bg: 'bg-yellow-500/12' },
    blog: { icon: <BookOpen className="h-4 w-4 text-teal-600 dark:text-teal-400" />, bg: 'bg-teal-500/12' },
    system: { icon: <Activity className="h-4 w-4 text-slate-600 dark:text-slate-300" />, bg: 'bg-muted' },
  };
  const cfg = map[type] || map.system;
  return (
    <span className={cn('mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg', cfg.bg)}>
      {cfg.icon}
    </span>
  );
}

export function AdminNotificationBell() {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<AdminNotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [muted, setMuted] = useState<boolean>(() => {
    try {
      return localStorage.getItem(SOUND_MUTE_KEY) === '1';
    } catch {
      return false;
    }
  });
  const mutedRef = useRef(muted);
  const seenIdsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    mutedRef.current = muted;
  }, [muted]);

  const load = useCallback(async () => {
    try {
      const res = await adminApi<{ unreadCount: number; items: AdminNotificationItem[] }>(
        '/admin/notifications?limit=40',
      );
      const list = Array.isArray(res.items) ? res.items : [];
      for (const item of list) {
        seenIdsRef.current.add(String(item.id ?? item._id));
      }
      setItems(list);
      setUnreadCount(Number(res.unreadCount || 0));
    } catch {
      /* ignore transient fetch issues */
    }
  }, []);

  useEffect(() => {
    load();
    const timer = setInterval(load, 30000);
    return () => clearInterval(timer);
  }, [load]);

  useEffect(() => {
    let source: EventSource | null = null;
    try {
      source = new EventSource(`${API}/admin/notifications/stream`, { withCredentials: true });
      source.onmessage = (event) => {
        try {
          const payload = JSON.parse(event.data);
          if (payload?.type !== 'admin_notification' || !payload?.notification) return;
          const incoming: AdminNotificationItem = payload.notification;
          const key = String(incoming.id ?? incoming._id);
          if (seenIdsRef.current.has(key)) return;
          seenIdsRef.current.add(key);

          setItems((prev) => [incoming, ...prev].slice(0, 40));
          setUnreadCount((c) => c + 1);

          if (!mutedRef.current) {
            playAlertChime();
          }

          toast.info(incoming.title, {
            description: incoming.message,
            action: incoming.link
              ? {
                  label: 'Open',
                  onClick: () => navigate(incoming.link),
                }
              : undefined,
          });
        } catch {
          /* ignore malformed SSE messages */
        }
      };
    } catch {
      /* SSE unavailable in test environments */
    }
    return () => {
      source?.close();
    };
  }, [navigate]);

  function toggleMute() {
    setMuted((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(SOUND_MUTE_KEY, next ? '1' : '0');
      } catch {
        /* ignore */
      }
      return next;
    });
  }

  async function markOneRead(item: AdminNotificationItem) {
    const id = item.id ?? item._id;
    if (!item.isRead && id) {
      setItems((prev) =>
        prev.map((x) => (String(x.id ?? x._id) === String(id) ? { ...x, isRead: true } : x)),
      );
      setUnreadCount((c) => Math.max(0, c - 1));
      adminApi(`/admin/notifications/${id}/read`, { method: 'POST' }).catch(() => {});
    }
    setOpen(false);
    if (item.link) navigate(item.link);
  }

  async function markAllRead() {
    setItems((prev) => prev.map((x) => ({ ...x, isRead: true })));
    setUnreadCount(0);
    try {
      await adminApi('/admin/notifications/read-all', { method: 'POST' });
    } catch {
      /* reload on next poll */
    }
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="relative"
          aria-label={unreadCount > 0 ? `${unreadCount} unread notifications` : 'Notifications'}
        >
          <Bell className="h-4 w-4" />
          <span className="hidden md:inline">Alerts</span>
          {unreadCount > 0 && (
            <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1.5 font-mono text-[11px] font-bold text-white tabular-nums">
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[360px] max-w-[92vw] p-0">
        <div className="flex items-center justify-between border-b border-border px-3.5 py-2.5">
          <div>
            <p className="text-sm font-semibold text-foreground">Live Activity &amp; Alerts</p>
            <p className="text-[11px] text-muted-foreground">
              {unreadCount > 0 ? `${unreadCount} unread` : 'All caught up'}
            </p>
          </div>
          <div className="flex items-center gap-1">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-7 w-7"
              onClick={toggleMute}
              title={muted ? 'Unmute alert chime' : 'Mute alert chime'}
              aria-label={muted ? 'Unmute alert chime' : 'Mute alert chime'}
            >
              {muted ? <VolumeX className="h-3.5 w-3.5 text-muted-foreground" /> : <Volume2 className="h-3.5 w-3.5" />}
            </Button>
            {unreadCount > 0 && (
              <Button type="button" variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={markAllRead}>
                <CheckCheck className="h-3.5 w-3.5" />
                Mark all
              </Button>
            )}
          </div>
        </div>

        <div className="max-h-[380px] overflow-y-auto divide-y divide-border">
          {items.length === 0 ? (
            <div className="px-4 py-8 text-center text-xs text-muted-foreground">
              New client accounts, room bookings, food orders, and payment proofs will appear here live.
            </div>
          ) : (
            items.map((item) => {
              const key = String(item.id ?? item._id);
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => markOneRead(item)}
                  className={cn(
                    'flex w-full items-start gap-3 px-3.5 py-3 text-left transition-colors hover:bg-muted/60 cursor-pointer',
                    !item.isRead && 'bg-accent/5',
                  )}
                >
                  <TypeIcon type={item.type} />
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className={cn('truncate text-xs', item.isRead ? 'font-medium' : 'font-semibold text-foreground')}>
                        {item.title}
                      </p>
                      <span className="shrink-0 text-[10px] text-muted-foreground">
                        {formatRelativeTime(item.createdAt)}
                      </span>
                    </div>
                    {item.message && (
                      <p className="line-clamp-2 text-xs text-muted-foreground">{item.message}</p>
                    )}
                  </div>
                  {!item.isRead && (
                    <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-accent" aria-hidden="true" />
                  )}
                </button>
              );
            })
          )}
        </div>

        <div className="flex items-center justify-between border-t border-border bg-muted/30 px-3.5 py-2 text-[11px]">
          <span className="text-muted-foreground">Email delivery &amp; SMTP setup</span>
          <Link
            to="/admin/system"
            onClick={() => setOpen(false)}
            className="font-medium text-accent hover:underline"
          >
            Configure Email
          </Link>
        </div>
      </PopoverContent>
    </Popover>
  );
}
