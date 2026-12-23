"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Bell, CheckCheck } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import AppShell from "@/components/layout/AppShell";
import { useAppStore } from "@/store/useAppStore";
import { toast } from "sonner";

export default function NotificationsPage() {
  const user = useAppStore((s) => s.user);
  const setUnreadNotifications = useAppStore((s) => s.setUnreadNotifications);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }
    fetch("/api/notifications")
      .then((r) => r.json())
      .then((data) => {
        setItems(data.notifications || []);
        setUnreadNotifications(data.unreadCount || 0);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [user, setUnreadNotifications]);

  async function markAllRead() {
    await fetch("/api/notifications", { method: "PATCH" });
    setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnreadNotifications(0);
    toast.success("All notifications marked as read");
  }

  return (
    <AppShell>
      <div className="max-w-3xl mx-auto space-y-5">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <Bell className="h-6 w-6 text-[#FE2C55]" /> Notifications
          </h1>
          {items.length > 0 && (
            <button
              onClick={markAllRead}
              className="px-3.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold text-white flex items-center gap-1.5 cursor-pointer"
            >
              <CheckCheck className="h-4 w-4 text-[#25F4EE]" /> Mark all read
            </button>
          )}
        </div>

        {!user ? (
          <div className="rounded-2xl bg-[#111111] border border-white/10 p-10 text-center space-y-3">
            <p className="text-sm text-zinc-400">Log in to view your likes, comments, follows, and gift alerts.</p>
            <Link href="/login" className="inline-block px-5 py-2 rounded-xl bg-[#FE2C55] text-white text-sm font-semibold">
              Log in
            </Link>
          </div>
        ) : loading ? (
          <div className="space-y-3">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-16 rounded-xl skeleton-shimmer" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-2xl bg-[#111111] border border-white/10 p-12 text-center text-sm text-zinc-400">
            You&apos;re all caught up! No notifications yet.
          </div>
        ) : (
          <div className="rounded-2xl bg-[#111111] border border-white/10 divide-y divide-white/5">
            {items.map((n) => (
              <div
                key={n._id}
                className={`p-4 flex items-center justify-between gap-4 ${!n.isRead ? "bg-[#FE2C55]/5" : ""}`}
              >
                <div className="min-w-0">
                  <p className="text-sm text-white">{n.message}</p>
                  <p className="text-xs text-zinc-500 mt-0.5">
                    {n.createdAt ? formatDistanceToNow(new Date(n.createdAt), { addSuffix: true }) : ""}
                  </p>
                </div>
                {!n.isRead && <span className="h-2.5 w-2.5 rounded-full bg-[#FE2C55] shrink-0" />}
              </div>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
