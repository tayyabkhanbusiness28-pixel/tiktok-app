"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Disc3, Music2, Play, Sparkles } from "lucide-react";
import AppShell from "@/components/layout/AppShell";
import { formatCompactNumber, isImageUrl } from "@/lib/utils";

export default function SoundDetailPage() {
  const [title, setTitle] = useState("");
  const [artist, setArtist] = useState("");
  const [sound, setSound] = useState(null);
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const t = params.get("title") || "Original Sound";
    const a = params.get("artist") || "";
    setTitle(t);
    setArtist(a);

    setLoading(true);
    fetch(`/api/sounds/detail?title=${encodeURIComponent(t)}&artist=${encodeURIComponent(a)}`)
      .then((r) => r.json())
      .then((data) => {
        setSound(data.sound || { title: t, artist: a || "Original Creator" });
        setVideos(data.videos || []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const createHref = `/create?sound=${encodeURIComponent(sound?.title || title)}&artist=${encodeURIComponent(
    sound?.artist || artist
  )}`;

  return (
    <AppShell>
      <div className="max-w-5xl mx-auto space-y-6">
        <Link
          href="/sounds"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-zinc-400 hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Sounds
        </Link>

        {/* Sound Header */}
        <section className="rounded-2xl bg-[#111111] border border-white/10 p-6 flex flex-col sm:flex-row sm:items-center gap-6">
          <div className="h-28 w-28 rounded-2xl overflow-hidden bg-gradient-to-br from-[#FE2C55]/25 via-[#8B5CF6]/25 to-[#25F4EE]/25 border border-white/15 shrink-0 flex items-center justify-center">
            {sound?.artworkUrl ? (
              <img src={sound.artworkUrl} alt={sound.title} className="h-full w-full object-cover" />
            ) : (
              <Disc3 className="h-12 w-12 text-[#25F4EE] animate-spin-slow" />
            )}
          </div>

          <div className="flex-1 min-w-0 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-extrabold text-white truncate">
                {sound?.title || title}
              </h1>
              {sound?.lang && (
                <span className="px-2.5 py-0.5 rounded-full bg-[#25F4EE]/15 text-[#25F4EE] text-[10px] font-bold uppercase">
                  {sound.lang}
                </span>
              )}
            </div>
            <p className="text-sm text-zinc-400 flex items-center gap-1.5">
              <Music2 className="h-4 w-4 text-[#8B5CF6]" />
              {sound?.artist || artist || "Original Creator"}
            </p>
            <p className="text-xs text-zinc-500">
              <strong className="text-white">{formatCompactNumber(videos.length)}</strong> videos posted here
              {sound?.usesCount ? ` • ${formatCompactNumber(sound.usesCount)} total uses` : ""}
            </p>
            <div className="pt-2">
              <Link
                href={createHref}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#FE2C55] hover:bg-[#e5234b] text-white text-sm font-bold shadow-lg shadow-[#FE2C55]/25 transition-colors"
              >
                <Sparkles className="h-4 w-4" /> Use this sound
              </Link>
            </div>
          </div>
        </section>

        {/* Videos Using This Sound */}
        <section className="space-y-3">
          <h2 className="text-sm font-bold text-zinc-300">
            Videos using this sound ({videos.length})
          </h2>

          {loading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="aspect-[9/16] rounded-xl skeleton-shimmer" />
              ))}
            </div>
          ) : videos.length === 0 ? (
            <div className="rounded-2xl bg-[#111111] border border-white/10 p-12 text-center space-y-3">
              <Music2 className="h-10 w-10 text-zinc-600 mx-auto" />
              <p className="text-sm text-zinc-400">
                No videos have used this sound yet. Be the first!
              </p>
              <Link
                href={createHref}
                className="inline-block px-5 py-2 rounded-xl bg-[#FE2C55] text-white text-sm font-semibold"
              >
                Create with this sound
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {videos.map((v) => (
                <Link
                  key={v._id}
                  href={`/for-you?video=${v._id}`}
                  className="relative aspect-[9/16] rounded-xl overflow-hidden bg-[#191919] border border-white/8 group"
                >
                  {v.thumbnailUrl || isImageUrl(v.videoUrl) ? (
                    <img
                      src={v.thumbnailUrl || v.videoUrl}
                      alt={v.caption}
                      className="h-full w-full object-cover group-hover:scale-105 transition-transform"
                    />
                  ) : (
                    <video
                      src={v.videoUrl}
                      muted
                      playsInline
                      preload="metadata"
                      className="h-full w-full object-cover"
                    />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                  <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between text-[11px] text-white font-semibold">
                    <span className="truncate">@{v.author?.username || "creator"}</span>
                    <span className="flex items-center gap-1 shrink-0">
                      <Play className="h-3 w-3 fill-white" /> {formatCompactNumber(v.viewsCount)}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}
