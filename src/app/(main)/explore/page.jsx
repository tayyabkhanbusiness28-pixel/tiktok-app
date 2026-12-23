"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Search, Flame, Hash, Music2, Radio, Play } from "lucide-react";
import AppShell from "@/components/layout/AppShell";
import { formatCompactNumber, isImageUrl } from "@/lib/utils";

const CATEGORIES = ["All", "Music", "Dance", "Tech", "Food", "Travel", "Comedy", "Gaming"];

export default function ExplorePage() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [trending, setTrending] = useState({ videos: [], creators: [], hashtags: [], sounds: [], liveStreams: [] });
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/search/trending")
      .then((r) => r.json())
      .then((data) => {
        setTrending(data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!query.trim()) {
      setResults(null);
      return;
    }
    const timer = setTimeout(() => {
      fetch(`/api/search?q=${encodeURIComponent(query)}`)
        .then((r) => r.json())
        .then((data) => setResults(data))
        .catch(() => {});
    }, 300);
    return () => clearTimeout(timer);
  }, [query]);

  const videosToShow = results ? results.videos : trending.videos || [];

  return (
    <AppShell>
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row gap-4 sm:items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white flex items-center gap-2">
              <Flame className="h-6 w-6 text-[#FE2C55]" /> Explore & Search
            </h1>
            <p className="text-sm text-zinc-400">Trending videos, hashtags, sounds, and creators.</p>
          </div>
          <div className="relative w-full sm:w-80">
            <Search className="h-4 w-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search videos, users, #hashtags, sounds..."
              className="w-full bg-[#191919] border border-white/10 rounded-full pl-10 pr-4 py-2.5 text-sm text-white focus:outline-none focus:border-[#25F4EE]"
            />
          </div>
        </div>

        {/* Categories */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => {
                setCategory(cat);
                setQuery(cat === "All" ? "" : cat.toLowerCase());
              }}
              className={
                category === cat
                  ? "px-4 py-1.5 rounded-full bg-white text-black text-xs font-bold shrink-0 cursor-pointer"
                  : "px-4 py-1.5 rounded-full bg-[#191919] text-zinc-300 hover:text-white text-xs font-semibold shrink-0 border border-white/8 cursor-pointer"
              }
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Trending Hashtags */}
        {(trending.hashtags?.length > 0 || results?.hashtags?.length > 0) && (
          <section className="space-y-3">
            <h2 className="text-sm font-bold text-zinc-300 flex items-center gap-1.5">
              <Hash className="h-4 w-4 text-[#25F4EE]" /> Trending Hashtags
            </h2>
            <div className="flex flex-wrap gap-2">
              {(results?.hashtags || trending.hashtags || []).map((h) => (
                <button
                  key={h._id || h.name}
                  onClick={() => setQuery(h.name)}
                  className="px-3.5 py-2 rounded-xl bg-[#111111] border border-white/10 hover:border-[#25F4EE] text-xs font-semibold text-white cursor-pointer"
                >
                  #{h.name}{" "}
                  <span className="text-zinc-500 ml-1">{formatCompactNumber(h.viewsCount)} views</span>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Trending Videos Grid */}
        <section className="space-y-3">
          <h2 className="text-sm font-bold text-zinc-300">
            {results ? `Search Results (${videosToShow.length})` : "Trending Videos"}
          </h2>
          {loading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="aspect-[9/16] rounded-2xl skeleton-shimmer" />
              ))}
            </div>
          ) : videosToShow.length === 0 ? (
            <div className="rounded-2xl bg-[#111111] border border-white/10 p-10 text-center text-sm text-zinc-400">
              No videos matched your search.
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {videosToShow.map((v) => (
                <Link
                  key={v._id}
                  href={`/for-you?video=${v._id}`}
                  className="group relative aspect-[9/16] rounded-2xl overflow-hidden bg-[#191919] border border-white/8"
                >
                  {v.thumbnailUrl || isImageUrl(v.videoUrl) ? (
                    <img
                      src={v.thumbnailUrl || v.videoUrl}
                      alt={v.caption}
                      className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  ) : (
                    <video src={v.videoUrl} muted playsInline preload="metadata" className="h-full w-full object-cover" />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-transparent" />
                  <div className="absolute bottom-3 left-3 right-3 space-y-1">
                    <p className="text-xs text-white font-semibold line-clamp-2">{v.caption}</p>
                    <div className="flex items-center justify-between text-[11px] text-zinc-300">
                      <span>@{v.author?.username || "creator"}</span>
                      <span className="flex items-center gap-1">
                        <Play className="h-3 w-3 fill-white" /> {formatCompactNumber(v.viewsCount)}
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>

        {/* Trending Sounds & Live preview */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <section className="rounded-2xl bg-[#111111] border border-white/8 p-5 space-y-3">
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <Music2 className="h-4 w-4 text-[#8B5CF6]" /> Trending Sounds
            </h2>
            {(trending.sounds || []).length === 0 ? (
              <p className="text-xs text-zinc-500">No sounds indexed yet.</p>
            ) : (
              (trending.sounds || []).map((s) => (
                <div key={s._id} className="flex items-center justify-between py-2 border-b border-white/5 last:border-0">
                  <div>
                    <p className="text-sm font-semibold text-white">{s.title}</p>
                    <p className="text-xs text-zinc-400">{s.artist}</p>
                  </div>
                  <span className="text-xs text-zinc-400">{formatCompactNumber(s.usesCount)} videos</span>
                </div>
              ))
            )}
          </section>

          <section className="rounded-2xl bg-[#111111] border border-white/8 p-5 space-y-3">
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <Radio className="h-4 w-4 text-[#FE2C55]" /> Popular LIVE Streams
            </h2>
            {(trending.liveStreams || []).length === 0 ? (
              <p className="text-xs text-zinc-500">No live streams right now. Start one from the LIVE page!</p>
            ) : (
              (trending.liveStreams || []).map((l) => (
                <Link
                  key={l._id}
                  href="/live"
                  className="flex items-center justify-between py-2 border-b border-white/5 last:border-0 hover:bg-white/5 rounded-lg px-2"
                >
                  <div>
                    <p className="text-sm font-semibold text-white">{l.title}</p>
                    <p className="text-xs text-zinc-400">@{l.host?.username}</p>
                  </div>
                  <span className="px-2 py-0.5 rounded bg-[#FE2C55] text-[10px] font-bold text-white">
                    {formatCompactNumber(l.viewerCount)} watching
                  </span>
                </Link>
              ))
            )}
          </section>
        </div>
      </div>
    </AppShell>
  );
}
