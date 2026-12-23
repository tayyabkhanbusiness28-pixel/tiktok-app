"use client";

import { useEffect, useState } from "react";
import { X, ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { cn, getInitials } from "@/lib/utils";
import Link from "next/link";

export default function StoriesTray({ compact = false }) {
  const [stories, setStories] = useState([]);
  const [viewerIdx, setViewerIdx] = useState(null);

  useEffect(() => {
    fetch("/api/stories")
      .then((r) => (r.ok ? r.json() : { stories: [] }))
      .then((data) => setStories(data.stories || []))
      .catch(() => {});
  }, []);

  if (stories.length === 0 && compact) return null;

  const activeStory = viewerIdx !== null ? stories[viewerIdx] : null;

  return (
    <>
      <div className={cn("flex items-center gap-3 overflow-x-auto no-scrollbar", compact && "flex-col items-start gap-2.5")}>
        {!compact && (
          <Link href="/create" className="flex flex-col items-center gap-1.5 shrink-0">
            <div className="h-14 w-14 rounded-full bg-[#191919] border-2 border-dashed border-white/25 flex items-center justify-center hover:border-[#FE2C55] transition-colors">
              <Plus className="h-5 w-5 text-white" />
            </div>
            <span className="text-[11px] text-zinc-400">Your story</span>
          </Link>
        )}

        {stories.slice(0, compact ? 4 : 12).map((story, idx) => (
          <button
            key={story._id}
            onClick={() => {
              setViewerIdx(idx);
              fetch(`/api/stories/${story._id}/view`, { method: "POST" }).catch(() => {});
            }}
            className="flex flex-col items-center gap-1 shrink-0 group cursor-pointer"
          >
            <div
              className={cn(
                "p-[2px] rounded-full transition-transform group-hover:scale-105",
                story.isViewed ? "bg-zinc-700" : "story-ring"
              )}
            >
              <div className="h-12 w-12 rounded-full overflow-hidden bg-black border-2 border-black flex items-center justify-center text-xs font-bold">
                {story.author?.avatar ? (
                  <img
                    src={story.author.avatar}
                    alt={story.author.username}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  getInitials(story.author?.displayName || story.author?.username)
                )}
              </div>
            </div>
            {!compact && (
              <span className="text-[11px] text-zinc-300 truncate max-w-[64px]">
                {story.author?.username || "creator"}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Story Viewer Modal */}
      {activeStory && (
        <div className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center p-4">
          <button
            onClick={() => setViewerIdx(null)}
            className="absolute top-4 right-4 h-10 w-10 rounded-full bg-white/10 flex items-center justify-center text-white hover:bg-white/20 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>

          {viewerIdx > 0 && (
            <button
              onClick={() => setViewerIdx(viewerIdx - 1)}
              className="hidden sm:flex h-10 w-10 rounded-full bg-white/10 items-center justify-center text-white mr-4 cursor-pointer"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
          )}

          <div className="relative w-full max-w-[380px] aspect-[9/16] rounded-2xl overflow-hidden bg-[#191919] border border-white/10">
            <div className="absolute top-3 left-3 right-3 h-1 rounded-full bg-white/25 overflow-hidden z-20">
              <div className="h-full w-2/3 bg-gradient-to-r from-[#FE2C55] to-[#25F4EE]" />
            </div>

            <div className="absolute top-6 left-3 right-3 flex items-center gap-2 z-20">
              <div className="h-8 w-8 rounded-full overflow-hidden bg-black border border-white/30">
                {activeStory.author?.avatar && (
                  <img src={activeStory.author.avatar} alt="" className="h-full w-full object-cover" />
                )}
              </div>
              <span className="text-sm font-bold text-white drop-shadow">
                @{activeStory.author?.username}
              </span>
            </div>

            {activeStory.mediaType === "video" ? (
              <video
                src={activeStory.mediaUrl}
                autoPlay
                playsInline
                controls
                className="h-full w-full object-cover"
              />
            ) : (
              <img
                src={activeStory.mediaUrl}
                alt={activeStory.caption || "Story"}
                className="h-full w-full object-cover"
              />
            )}

            {activeStory.caption && (
              <div className="absolute bottom-4 left-4 right-4 bg-black/50 backdrop-blur-md rounded-xl p-3 text-sm text-white">
                {activeStory.caption}
              </div>
            )}
          </div>

          {viewerIdx < stories.length - 1 && (
            <button
              onClick={() => setViewerIdx(viewerIdx + 1)}
              className="hidden sm:flex h-10 w-10 rounded-full bg-white/10 items-center justify-center text-white ml-4 cursor-pointer"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          )}
        </div>
      )}
    </>
  );
}
