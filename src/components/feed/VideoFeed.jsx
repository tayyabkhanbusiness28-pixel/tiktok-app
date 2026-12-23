"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Radio, Search, ChevronUp, ChevronDown, Upload } from "lucide-react";
import VideoCard from "@/components/video/VideoCard";
import StoriesTray from "@/components/stories/StoriesTray";
import { cn } from "@/lib/utils";

export default function VideoFeed({ feedType = "for-you", initialTab }) {
  const [tab, setTab] = useState(initialTab || feedType);
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const containerRef = useRef(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    setActiveIndex(0);

    const requestedVideoId =
      typeof window !== "undefined"
        ? new URLSearchParams(window.location.search).get("video")
        : null;

    const endpoint =
      tab === "following"
        ? "/api/feed/following"
        : tab === "friends"
        ? "/api/feed/friends"
        : "/api/feed/for-you";

    Promise.all([
      fetch(endpoint).then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || `Failed to load ${tab} feed`);
        return data;
      }),
      requestedVideoId
        ? fetch(`/api/videos/${encodeURIComponent(requestedVideoId)}`)
            .then((r) => (r.ok ? r.json() : null))
            .catch(() => null)
        : Promise.resolve(null),
    ])
      .then(([data, targetData]) => {
        if (!active) return;
        let list = data.videos || [];
        if (targetData?.video) {
          const targetId = String(targetData.video._id);
          list = [targetData.video, ...list.filter((v) => String(v._id) !== targetId)];
        }
        setVideos(list);
        setLoading(false);
        if (containerRef.current) containerRef.current.scrollTop = 0;
      })
      .catch((err) => {
        if (!active) return;
        setError(err.message);
        setVideos([]);
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [tab]);

  // IntersectionObserver for active vertical video detection
  useEffect(() => {
    const container = containerRef.current;
    if (!container || videos.length === 0) return;

    const slides = container.querySelectorAll("[data-video-index]");
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.6) {
            const idx = Number(entry.target.getAttribute("data-video-index"));
            if (!Number.isNaN(idx)) setActiveIndex(idx);
          }
        }
      },
      { root: container, threshold: [0.6] }
    );

    slides.forEach((s) => observer.observe(s));
    return () => observer.disconnect();
  }, [videos]);

  function scrollToIndex(idx) {
    const container = containerRef.current;
    if (!container) return;
    const clamped = Math.max(0, Math.min(videos.length - 1, idx));
    const slide = container.querySelector(`[data-video-index="${clamped}"]`);
    if (slide) {
      slide.scrollIntoView({ behavior: "smooth" });
      setActiveIndex(clamped);
    }
  }

  return (
    <div className="relative h-screen w-full bg-black overflow-hidden">
      {/* Top immersive overlay tabs matching TikTok reference */}
      <header className="absolute top-0 left-0 right-0 z-30 flex items-center justify-between px-4 pt-3 pb-2 pointer-events-none">
        <Link
          href="/live"
          className="pointer-events-auto inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-black/45 backdrop-blur-md border border-white/10 text-xs font-bold text-white hover:bg-black/70 transition-colors"
        >
          <Radio className="h-3.5 w-3.5 text-[#FE2C55] animate-live-pulse" />
          LIVE
        </Link>

        <div className="pointer-events-auto flex items-center gap-5 bg-black/35 backdrop-blur-md px-4 py-1.5 rounded-full border border-white/10">
          {[
            { id: "following", label: "Following" },
            { id: "for-you", label: "For You" },
            { id: "friends", label: "Friends" },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => setTab(item.id)}
              className={cn(
                "relative text-sm font-bold transition-colors cursor-pointer",
                tab === item.id ? "text-white" : "text-zinc-400 hover:text-zinc-200"
              )}
            >
              {item.label}
              {tab === item.id && (
                <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 h-0.5 w-6 rounded-full bg-white" />
              )}
            </button>
          ))}
        </div>

        <Link
          href="/explore"
          className="pointer-events-auto h-9 w-9 rounded-full bg-black/45 backdrop-blur-md border border-white/10 flex items-center justify-center text-white hover:bg-black/70 transition-colors"
          aria-label="Search"
        >
          <Search className="h-4 w-4" />
        </Link>
      </header>

      {/* Stories strip floats cleanly below top bar on desktop/mobile */}
      <div className="hidden lg:block absolute top-14 left-4 z-20 max-w-[260px]">
        <StoriesTray compact />
      </div>

      {/* Scroll-snap vertical video container */}
      {loading ? (
        <div className="h-full w-full flex items-center justify-center p-4">
          <div className="h-[85vh] w-full max-w-[440px] rounded-2xl skeleton-shimmer border border-white/10" />
        </div>
      ) : videos.length === 0 ? (
        <div className="h-full w-full flex flex-col items-center justify-center px-6 text-center">
          <div className="max-w-md rounded-2xl bg-[#191919] border border-white/10 p-8 space-y-4">
            <div className="h-14 w-14 mx-auto rounded-2xl bg-gradient-to-br from-[#FE2C55] to-[#8B5CF6] flex items-center justify-center">
              <Upload className="h-7 w-7 text-white" />
            </div>
            <h2 className="text-xl font-bold text-white">
              {tab === "for-you" ? "No videos in the feed yet" : `No ${tab} videos yet`}
            </h2>
            <p className="text-sm text-zinc-400">
              {error
                ? error
                : "Connect MongoDB and run the seed script (or upload your first video in Creator Studio) to see live videos here."}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <Link
                href="/create"
                className="px-5 py-2.5 rounded-xl bg-[#FE2C55] hover:bg-[#e5234b] text-white text-sm font-semibold transition-colors"
              >
                Upload video
              </Link>
              {tab !== "for-you" && (
                <button
                  onClick={() => setTab("for-you")}
                  className="px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-white text-sm font-semibold transition-colors cursor-pointer"
                >
                  Back to For You
                </button>
              )}
              <Link
                href="/login"
                className="px-5 py-2.5 rounded-xl border border-white/15 hover:bg-white/5 text-white text-sm font-semibold transition-colors"
              >
                Sign in
              </Link>
            </div>
          </div>
        </div>
      ) : (
        <div
          ref={containerRef}
          className="h-full w-full overflow-y-scroll snap-y snap-mandatory no-scrollbar md:py-4"
        >
          {videos.map((video, idx) => (
            <div
              key={video._id || idx}
              data-video-index={idx}
              className="h-full w-full snap-start snap-always"
            >
              <VideoCard
                video={video}
                isActive={idx === activeIndex}
                shouldPreload={Math.abs(idx - activeIndex) <= 1}
                onEnded={() => {
                  if (idx < videos.length - 1) scrollToIndex(idx + 1);
                }}
              />
            </div>
          ))}
        </div>
      )}

      {/* Desktop prev/next video arrow controls */}
      {videos.length > 1 && (
        <div className="hidden md:flex fixed right-6 top-1/2 -translate-y-1/2 z-30 flex-col gap-3">
          <button
            onClick={() => scrollToIndex(activeIndex - 1)}
            disabled={activeIndex === 0}
            className="h-11 w-11 rounded-full bg-[#191919]/90 border border-white/10 flex items-center justify-center text-white hover:bg-[#242424] disabled:opacity-30 transition-all cursor-pointer"
            aria-label="Previous video"
          >
            <ChevronUp className="h-5 w-5" />
          </button>
          <button
            onClick={() => scrollToIndex(activeIndex + 1)}
            disabled={activeIndex === videos.length - 1}
            className="h-11 w-11 rounded-full bg-[#191919]/90 border border-white/10 flex items-center justify-center text-white hover:bg-[#242424] disabled:opacity-30 transition-all cursor-pointer"
            aria-label="Next video"
          >
            <ChevronDown className="h-5 w-5" />
          </button>
        </div>
      )}
    </div>
  );
}
