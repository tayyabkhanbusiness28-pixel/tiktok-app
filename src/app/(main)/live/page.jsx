"use client";

import { useEffect, useState } from "react";
import {
  Radio,
  Users,
  Gift,
  Plus,
  Loader2,
  X,
  Search,
  Trophy,
  Clock,
  MessageCircle,
} from "lucide-react";
import AppShell from "@/components/layout/AppShell";
import SafeCamera from "@/components/video/SafeCamera";
import LiveRoomView from "@/components/live/LiveRoomView";
import { cn, formatCompactNumber, formatDuration } from "@/lib/utils";
import { useAppStore } from "@/store/useAppStore";
import { toast } from "sonner";

const CATEGORIES = ["All", "Chatting", "Music", "Gaming", "Dance", "Art", "Education"];
const TABS = [
  { id: "all", label: "Recommended" },
  { id: "following", label: "Following" },
  { id: "trending", label: "Trending" },
];

export default function LivePage() {
  const user = useAppStore((s) => s.user);
  const setUser = useAppStore((s) => s.setUser);

  const [tab, setTab] = useState("all");
  const [category, setCategory] = useState("All");
  const [query, setQuery] = useState("");
  const [streams, setStreams] = useState([]);
  const [loading, setLoading] = useState(true);

  // Setup modal state
  const [showSetup, setShowSetup] = useState(false);
  const [setupForm, setSetupForm] = useState({
    title: "",
    description: "",
    category: "Chatting",
    visibility: "public",
    commentsEnabled: true,
    giftsEnabled: true,
    maxGuests: 4,
    recordingEnabled: false,
  });
  const [starting, setStarting] = useState(false);

  // Active LiveKit Room & End Summary
  const [activeStream, setActiveStream] = useState(null);
  const [summary, setSummary] = useState(null);

  async function loadStreams() {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        tab,
        category,
        ...(query.trim() ? { q: query.trim() } : {}),
      });
      const res = await fetch(`/api/live/active?${params.toString()}`);
      const data = await res.json();
      setStreams(data.streams || []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const timer = setTimeout(loadStreams, 200);
    return () => clearTimeout(timer);
  }, [tab, category, query]);

  async function handleStartLive(e) {
    e.preventDefault();
    if (!user) {
      toast.info("Log in to start a LIVE stream");
      return;
    }
    setStarting(true);
    try {
      const res = await fetch("/api/live/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(setupForm),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to start LIVE");

      setShowSetup(false);
      setActiveStream({ ...data.stream, host: user });
      toast.success(
        data.livekit?.configured
          ? "You are LIVE on LiveKit!"
          : "LIVE room created — add LiveKit keys for WebRTC media."
      );
      loadStreams();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setStarting(false);
    }
  }

  return (
    <AppShell>
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-white flex items-center gap-2">
              <Radio className="h-6 w-6 text-[#FE2C55] animate-live-pulse" /> VibeSphere LIVE
            </h1>
            <p className="text-sm text-zinc-400">
              Real-time WebRTC live streaming powered by LiveKit Cloud, live chat & virtual gifts.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowSetup(true)}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#FE2C55] hover:opacity-95 text-white text-sm font-bold inline-flex items-center gap-2 shadow-lg shadow-[#8B5CF6]/25 cursor-pointer"
          >
            <Plus className="h-4 w-4" /> Go LIVE
          </button>
        </div>

        {/* Search + Tabs */}
        <div className="flex flex-col md:flex-row gap-3 md:items-center justify-between">
          <div className="flex items-center gap-2">
            {TABS.map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={cn(
                  "px-4 py-1.5 rounded-full text-xs font-bold cursor-pointer transition-colors",
                  tab === t.id ? "bg-[#8B5CF6] text-white" : "bg-[#191919] text-zinc-300 hover:text-white border border-white/10"
                )}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-72">
            <Search className="h-4 w-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search live streams..."
              className="w-full bg-[#191919] border border-white/10 rounded-full pl-9 pr-4 py-2 text-xs text-white focus:outline-none focus:border-[#8B5CF6]"
            />
          </div>
        </div>

        {/* Category Filter Pills */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategory(cat)}
              className={cn(
                "px-3.5 py-1.5 rounded-xl text-xs font-semibold shrink-0 cursor-pointer transition-colors",
                category === cat ? "bg-white text-black" : "bg-[#111111] text-zinc-300 border border-white/10 hover:border-white/25"
              )}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Live Grid */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1, 2, 3].map((i) => (
              <div key={i} className="aspect-video rounded-2xl skeleton-shimmer" />
            ))}
          </div>
        ) : streams.length === 0 ? (
          <div className="rounded-2xl bg-[#111111] border border-white/10 p-12 text-center space-y-3">
            <Radio className="h-10 w-10 text-zinc-600 mx-auto" />
            <h3 className="text-lg font-bold text-white">No active LIVE streams</h3>
            <p className="text-sm text-zinc-400">Tap Go LIVE to launch the first broadcast in this category.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {streams.map((s) => (
              <button
                key={s._id}
                onClick={() => setActiveStream(s)}
                className="group text-left rounded-2xl overflow-hidden bg-[#111111] border border-white/10 hover:border-[#8B5CF6] transition-all cursor-pointer"
              >
                <div className="relative aspect-video bg-[#191919]">
                  {s.coverImage || s.thumbnailUrl ? (
                    <img
                      src={s.coverImage || s.thumbnailUrl}
                      alt={s.title}
                      className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  ) : (
                    <div className="h-full w-full flex items-center justify-center bg-gradient-to-br from-[#8B5CF6]/25 via-[#111111] to-[#FE2C55]/25">
                      <Radio className="h-10 w-10 text-white/70" />
                    </div>
                  )}
                  <span className="absolute top-3 left-3 px-2 py-0.5 rounded-full bg-[#FE2C55] text-[10px] font-bold text-white">
                    LIVE
                  </span>
                  <span className="absolute top-3 right-3 px-2.5 py-0.5 rounded-full bg-black/70 text-[11px] font-semibold text-white flex items-center gap-1">
                    <Users className="h-3 w-3" /> {formatCompactNumber(s.viewerCount)}
                  </span>
                </div>
                <div className="p-4 space-y-2">
                  <h3 className="font-bold text-white text-sm line-clamp-1">{s.title}</h3>
                  <div className="flex items-center justify-between text-xs text-zinc-400">
                    <span>@{s.host?.username || "host"} • {s.category}</span>
                    <span className="flex items-center gap-1 text-[#25F4EE]">
                      <Gift className="h-3.5 w-3.5" /> {formatCompactNumber(s.giftsValueCoins || 0)}
                    </span>
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}

        {/* Go LIVE Setup Screen */}
        {showSetup && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={() => setShowSetup(false)} />
            <form
              onSubmit={handleStartLive}
              className="relative z-10 w-full max-w-2xl rounded-3xl bg-[#141416] border border-white/10 p-6 grid grid-cols-1 md:grid-cols-2 gap-6"
            >
              <div className="aspect-[9/14] rounded-2xl overflow-hidden bg-black border border-white/10">
                <SafeCamera audio={false} facingMode="user" />
              </div>

              <div className="flex flex-col space-y-3.5">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-extrabold text-white">Live Setup</h2>
                  <button type="button" onClick={() => setShowSetup(false)} className="text-zinc-400 hover:text-white cursor-pointer">
                    <X className="h-5 w-5" />
                  </button>
                </div>

                <input
                  required
                  value={setupForm.title}
                  onChange={(e) => setSetupForm({ ...setupForm, title: e.target.value })}
                  placeholder="Enter a live title..."
                  className="w-full bg-[#1c1c1e] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white"
                />

                <textarea
                  rows={2}
                  value={setupForm.description}
                  onChange={(e) => setSetupForm({ ...setupForm, description: e.target.value })}
                  placeholder="Description (optional)"
                  className="w-full bg-[#1c1c1e] border border-white/10 rounded-xl px-3.5 py-2 text-xs text-white resize-none"
                />

                <div className="grid grid-cols-2 gap-2.5">
                  <select
                    value={setupForm.category}
                    onChange={(e) => setSetupForm({ ...setupForm, category: e.target.value })}
                    className="bg-[#1c1c1e] border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
                  >
                    {CATEGORIES.filter((c) => c !== "All").map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                  <select
                    value={setupForm.visibility}
                    onChange={(e) => setSetupForm({ ...setupForm, visibility: e.target.value })}
                    className="bg-[#1c1c1e] border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
                  >
                    <option value="public">Public</option>
                    <option value="followers">Followers only</option>
                    <option value="private">Private</option>
                  </select>
                </div>

                <div className="space-y-2 text-xs text-zinc-300">
                  <label className="flex items-center justify-between">
                    <span>Allow comments</span>
                    <input
                      type="checkbox"
                      checked={setupForm.commentsEnabled}
                      onChange={(e) => setSetupForm({ ...setupForm, commentsEnabled: e.target.checked })}
                      className="accent-[#8B5CF6]"
                    />
                  </label>
                  <label className="flex items-center justify-between">
                    <span>Allow virtual gifts</span>
                    <input
                      type="checkbox"
                      checked={setupForm.giftsEnabled}
                      onChange={(e) => setSetupForm({ ...setupForm, giftsEnabled: e.target.checked })}
                      className="accent-[#8B5CF6]"
                    />
                  </label>
                  <label className="flex items-center justify-between">
                    <span>Record live stream</span>
                    <input
                      type="checkbox"
                      checked={setupForm.recordingEnabled}
                      onChange={(e) => setSetupForm({ ...setupForm, recordingEnabled: e.target.checked })}
                      className="accent-[#8B5CF6]"
                    />
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={starting}
                  className="mt-auto w-full py-3 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#FE2C55] text-white font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
                >
                  {starting ? <Loader2 className="h-4 w-4 animate-spin" /> : "Start LIVE"}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Active LiveKit Room */}
        {activeStream && (
          <LiveRoomView
            stream={activeStream}
            user={user}
            setUser={setUser}
            isHost={Boolean(user && String(activeStream.host?._id || activeStream.host) === String(user._id))}
            onClose={() => {
              setActiveStream(null);
              loadStreams();
            }}
            onEnded={(stats) => {
              setActiveStream(null);
              setSummary(stats);
              loadStreams();
            }}
          />
        )}

        {/* End Live Summary Screen */}
        {summary && (
          <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
            <div className="w-full max-w-sm rounded-3xl bg-[#161618] border border-white/10 p-6 space-y-5 text-center">
              <Trophy className="h-10 w-10 text-[#facc15] mx-auto" />
              <div>
                <h2 className="text-xl font-extrabold text-white">LIVE Ended</h2>
                <p className="text-xs text-zinc-400 mt-1">{summary.title}</p>
              </div>
              <div className="grid grid-cols-2 gap-3 text-left">
                <div className="p-3 rounded-2xl bg-black/40 border border-white/5">
                  <p className="text-[11px] text-zinc-400 flex items-center gap-1"><Users className="h-3 w-3" /> Total Viewers</p>
                  <p className="text-lg font-extrabold text-white">{summary.totalViewers}</p>
                </div>
                <div className="p-3 rounded-2xl bg-black/40 border border-white/5">
                  <p className="text-[11px] text-zinc-400">Peak Viewers</p>
                  <p className="text-lg font-extrabold text-white">{summary.peakViewers}</p>
                </div>
                <div className="p-3 rounded-2xl bg-black/40 border border-white/5">
                  <p className="text-[11px] text-zinc-400 flex items-center gap-1"><MessageCircle className="h-3 w-3" /> Comments</p>
                  <p className="text-lg font-extrabold text-white">{summary.totalComments}</p>
                </div>
                <div className="p-3 rounded-2xl bg-black/40 border border-white/5">
                  <p className="text-[11px] text-zinc-400 flex items-center gap-1"><Gift className="h-3 w-3" /> Gift Coins</p>
                  <p className="text-lg font-extrabold text-[#25F4EE]">{summary.giftsValueCoins}</p>
                </div>
              </div>
              <p className="text-xs text-zinc-400 flex items-center justify-center gap-1">
                <Clock className="h-3.5 w-3.5" /> Duration: {formatDuration(summary.durationSeconds)}
              </p>
              <button
                onClick={() => setSummary(null)}
                className="w-full py-2.5 rounded-xl bg-[#8B5CF6] text-white text-sm font-bold cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
