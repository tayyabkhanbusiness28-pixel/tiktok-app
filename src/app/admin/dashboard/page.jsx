"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Shield, Users, Video, Flag, Radio, DollarSign, Lock } from "lucide-react";
import AppShell from "@/components/layout/AppShell";

export default function AdminDashboardPage() {
  const [metrics, setMetrics] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/admin/dashboard")
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "Forbidden");
        return json;
      })
      .then((json) => {
        setMetrics(json.metrics);
        setLoading(false);
      })
      .catch((err) => {
        setError(err.message);
        setLoading(false);
      });
  }, []);

  return (
    <AppShell>
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white flex items-center gap-2">
              <Shield className="h-6 w-6 text-[#FE2C55]" /> Admin Dashboard
            </h1>
            <p className="text-sm text-zinc-400">Server-side role-protected platform moderation and analytics.</p>
          </div>
          <div className="flex flex-wrap gap-2 text-xs">
            <Link href="/admin/users" className="px-3.5 py-2 rounded-xl bg-[#191919] border border-white/10 text-white hover:border-[#25F4EE]">Users</Link>
            <Link href="/admin/videos" className="px-3.5 py-2 rounded-xl bg-[#191919] border border-white/10 text-white hover:border-[#25F4EE]">Videos</Link>
            <Link href="/admin/reports" className="px-3.5 py-2 rounded-xl bg-[#191919] border border-white/10 text-white hover:border-[#FE2C55]">Reports</Link>
            <Link href="/admin/analytics" className="px-3.5 py-2 rounded-xl bg-[#191919] border border-white/10 text-white hover:border-[#8B5CF6]">Analytics</Link>
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="h-28 rounded-2xl skeleton-shimmer" />
            ))}
          </div>
        ) : error ? (
          <div className="rounded-2xl bg-[#111111] border border-[#FE2C55]/30 p-10 text-center space-y-3">
            <Lock className="h-9 w-9 text-[#FE2C55] mx-auto" />
            <h2 className="text-lg font-bold text-white">Admin Access Required</h2>
            <p className="text-sm text-zinc-400">{error}</p>
            <Link href="/login" className="inline-block px-5 py-2 rounded-xl bg-[#FE2C55] text-white text-sm font-semibold">
              Sign in as Admin
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
            {[
              { label: "Total Users", value: metrics.totalUsers, icon: Users, color: "text-[#25F4EE]" },
              { label: "Online Now", value: metrics.activeUsers, icon: Users, color: "text-emerald-400" },
              { label: "Total Videos", value: metrics.totalVideos, icon: Video, color: "text-[#8B5CF6]" },
              { label: "Open Reports", value: metrics.openReports, icon: Flag, color: "text-[#FE2C55]" },
              { label: "LIVE Streams", value: metrics.liveStreams, icon: Radio, color: "text-[#FE2C55]" },
              { label: "Revenue", value: `$${metrics.revenueDollars}`, icon: DollarSign, color: "text-emerald-400" },
            ].map((card) => {
              const Icon = card.icon;
              return (
                <div key={card.label} className="rounded-2xl bg-[#111111] border border-white/10 p-5 space-y-2">
                  <div className="flex items-center justify-between text-xs text-zinc-400">
                    <span>{card.label}</span>
                    <Icon className={`h-4 w-4 ${card.color}`} />
                  </div>
                  <p className="text-2xl font-extrabold text-white">{card.value}</p>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}
