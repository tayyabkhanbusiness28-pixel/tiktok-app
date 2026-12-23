"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Search, UserPlus, Check, BadgeCheck, Users } from "lucide-react";
import AppShell from "@/components/layout/AppShell";
import StoriesTray from "@/components/stories/StoriesTray";
import { formatCompactNumber, getInitials } from "@/lib/utils";
import { useAppStore } from "@/store/useAppStore";
import { toast } from "sonner";

export default function FriendsPage() {
  const currentUser = useAppStore((s) => s.user);
  const [users, setUsers] = useState([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setLoading(true);
      fetch(`/api/users?q=${encodeURIComponent(query)}`)
        .then((r) => r.json())
        .then((data) => {
          setUsers(data.users || []);
          setLoading(false);
        })
        .catch(() => setLoading(false));
    }, 250);
    return () => clearTimeout(timer);
  }, [query]);

  async function toggleFollow(target) {
    if (!currentUser) {
      toast.info("Log in to follow creators");
      return;
    }
    const next = !target.isFollowing;
    setUsers((prev) =>
      prev.map((u) => (u._id === target._id ? { ...u, isFollowing: next } : u))
    );
    try {
      const res = await fetch("/api/users/follow", {
        method: next ? "POST" : "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetUserId: target._id }),
      });
      if (!res.ok) throw new Error();
      toast.success(next ? `Following @${target.username}` : `Unfollowed @${target.username}`);
    } catch {
      setUsers((prev) =>
        prev.map((u) => (u._id === target._id ? { ...u, isFollowing: !next } : u))
      );
      toast.error("Action failed");
    }
  }

  return (
    <AppShell>
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white flex items-center gap-2">
              <Users className="h-6 w-6 text-[#25F4EE]" /> Friends & Suggested Creators
            </h1>
            <p className="text-sm text-zinc-400">Discover mutual friends and active creators on VibeSphere.</p>
          </div>
          <div className="relative w-full sm:w-72">
            <Search className="h-4 w-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search users..."
              className="w-full bg-[#191919] border border-white/10 rounded-xl pl-9 pr-4 py-2 text-sm text-white focus:outline-none focus:border-[#FE2C55]"
            />
          </div>
        </div>

        <section className="rounded-2xl bg-[#111111] border border-white/8 p-4">
          <p className="text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-3">Stories</p>
          <StoriesTray />
        </section>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="h-40 rounded-2xl skeleton-shimmer" />
            ))}
          </div>
        ) : users.length === 0 ? (
          <div className="rounded-2xl bg-[#111111] border border-white/10 p-12 text-center text-zinc-400 text-sm">
            No users found. Connect MongoDB and run the seed script to populate creators.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {users.map((u) => (
              <div
                key={u._id}
                className="rounded-2xl bg-[#111111] border border-white/8 p-5 flex flex-col justify-between gap-4 hover:border-white/20 transition-colors"
              >
                <div className="flex items-start gap-3">
                  <Link href={`/profile/${u.username}`} className="relative shrink-0">
                    <div className="h-12 w-12 rounded-full overflow-hidden bg-[#191919] border border-white/10 flex items-center justify-center font-bold text-sm">
                      {u.avatar ? (
                        <img src={u.avatar} alt={u.username} className="h-full w-full object-cover" />
                      ) : (
                        getInitials(u.displayName || u.name)
                      )}
                    </div>
                    {u.isOnline && (
                      <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full bg-emerald-400 border-2 border-[#111111]" />
                    )}
                  </Link>
                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/profile/${u.username}`}
                      className="text-sm font-bold text-white hover:underline flex items-center gap-1 truncate"
                    >
                      {u.displayName || u.name}
                      {u.isVerified && <BadgeCheck className="h-4 w-4 text-[#25F4EE] shrink-0" />}
                    </Link>
                    <p className="text-xs text-zinc-400 truncate">@{u.username}</p>
                    <p className="text-xs text-zinc-500 mt-1 line-clamp-2">{u.bio || "VibeSphere creator"}</p>
                  </div>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-white/5">
                  <span className="text-xs text-zinc-400">
                    <strong className="text-white">{formatCompactNumber(u.followersCount)}</strong> followers
                  </span>
                  {currentUser?._id !== u._id && (
                    <button
                      onClick={() => toggleFollow(u)}
                      className={
                        u.isFollowing
                          ? "px-3.5 py-1.5 rounded-lg bg-white/10 text-white text-xs font-semibold flex items-center gap-1 cursor-pointer"
                          : "px-3.5 py-1.5 rounded-lg bg-[#FE2C55] hover:bg-[#e5234b] text-white text-xs font-semibold flex items-center gap-1 cursor-pointer"
                      }
                    >
                      {u.isFollowing ? <><Check className="h-3.5 w-3.5" /> Following</> : <><UserPlus className="h-3.5 w-3.5" /> Follow</>}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
