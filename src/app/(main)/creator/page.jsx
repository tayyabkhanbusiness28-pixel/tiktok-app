"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  BarChart3,
  Eye,
  Heart,
  Share2,
  DollarSign,
  TrendingUp,
  Sparkles,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import AppShell from "@/components/layout/AppShell";
import { useAppStore } from "@/store/useAppStore";
import { formatCompactNumber } from "@/lib/utils";
import { toast } from "sonner";

export default function CreatorStudioPage() {
  const user = useAppStore((s) => s.user);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }
    fetch("/api/creator/analytics")
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        setData(json);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [user]);

  async function handleBuyCoins() {
    try {
      const res = await fetch("/api/monetization/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "coin_purchase", amountCents: 499, coins: 500 }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Checkout unavailable");
      if (json.url) window.location.href = json.url;
    } catch (err) {
      toast.info(err.message);
    }
  }

  const summary = data?.summary || {
    totalVideos: 0,
    totalViews: 0,
    totalLikes: 0,
    totalShares: 0,
    avgCompletionRate: 0,
    earningsDollars: "0.00",
  };

  const chartData = (data?.topVideos || []).slice(0, 6).map((v, i) => ({
    name: v.title?.slice(0, 12) || `Video ${i + 1}`,
    views: v.viewsCount || 0,
    likes: v.likesCount || 0,
  }));

  return (
    <AppShell>
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white flex items-center gap-2">
              <BarChart3 className="h-6 w-6 text-[#8B5CF6]" /> Creator Studio
            </h1>
            <p className="text-sm text-zinc-400">Analytics, audience retention, and Stripe monetization.</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleBuyCoins}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#25F4EE] text-black text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Sparkles className="h-4 w-4" /> Buy 500 Coins ($4.99)
            </button>
            <Link
              href="/create"
              className="px-4 py-2 rounded-xl bg-[#FE2C55] text-white text-xs font-bold"
            >
              + Upload Video
            </Link>
          </div>
        </div>

        {!user ? (
          <div className="rounded-2xl bg-[#111111] border border-white/10 p-10 text-center space-y-3">
            <p className="text-sm text-zinc-400">Log in to view your creator metrics and earnings.</p>
            <Link href="/login" className="inline-block px-5 py-2 rounded-xl bg-[#FE2C55] text-white text-sm font-semibold">
              Log in
            </Link>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { label: "Total Views", value: formatCompactNumber(summary.totalViews), icon: Eye, color: "text-[#25F4EE]" },
                { label: "Total Likes", value: formatCompactNumber(summary.totalLikes), icon: Heart, color: "text-[#FE2C55]" },
                { label: "Completion Rate", value: `${summary.avgCompletionRate}%`, icon: TrendingUp, color: "text-[#8B5CF6]" },
                { label: "Creator Earnings", value: `$${summary.earningsDollars}`, icon: DollarSign, color: "text-emerald-400" },
              ].map((stat) => {
                const Icon = stat.icon;
                return (
                  <div key={stat.label} className="rounded-2xl bg-[#111111] border border-white/10 p-5 space-y-2">
                    <div className="flex items-center justify-between text-xs text-zinc-400">
                      <span>{stat.label}</span>
                      <Icon className={`h-4 w-4 ${stat.color}`} />
                    </div>
                    <p className="text-2xl font-extrabold text-white">{loading ? "—" : stat.value}</p>
                  </div>
                );
              })}
            </div>

            <div className="rounded-2xl bg-[#111111] border border-white/10 p-6">
              <h2 className="text-sm font-bold text-white mb-4">Top Videos Performance</h2>
              {chartData.length === 0 ? (
                <p className="text-sm text-zinc-500 py-10 text-center">
                  Publish your first video to see view and like performance charts.
                </p>
              ) : (
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#262626" />
                      <XAxis dataKey="name" stroke="#8a8a8e" fontSize={12} />
                      <YAxis stroke="#8a8a8e" fontSize={12} />
                      <Tooltip
                        contentStyle={{ backgroundColor: "#191919", border: "1px solid #333", borderRadius: "12px" }}
                      />
                      <Bar dataKey="views" fill="#25F4EE" radius={[6, 6, 0, 0]} />
                      <Bar dataKey="likes" fill="#FE2C55" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </AppShell>
  );
}
