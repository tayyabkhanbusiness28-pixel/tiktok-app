"use client";

import { X, Link2, Share2, MessageCircle } from "lucide-react";
import { useAppStore } from "@/store/useAppStore";
import { toast } from "sonner";

export default function ShareModal() {
  const video = useAppStore((s) => s.shareModalVideo);
  const closeShare = useAppStore((s) => s.closeShare);

  if (!video) return null;

  const shareUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/for-you?video=${video._id}`
      : "";

  async function recordShare() {
    if (video._id) {
      fetch(`/api/videos/${video._id}/share`, { method: "POST" }).catch(() => {});
    }
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(shareUrl);
      await recordShare();
      toast.success("Link copied to clipboard");
      closeShare();
    } catch {
      toast.error("Could not copy link");
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={closeShare} />
      <div className="relative z-10 w-full max-w-sm rounded-2xl bg-[#191919] border border-white/10 p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <Share2 className="h-4 w-4 text-[#25F4EE]" />
            Share video
          </h3>
          <button
            onClick={closeShare}
            className="h-8 w-8 rounded-full hover:bg-white/10 flex items-center justify-center text-zinc-400 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="text-xs text-zinc-400 line-clamp-2">{video.caption}</p>

        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={handleCopy}
            className="flex flex-col items-center gap-2 p-4 rounded-xl bg-[#111111] border border-white/10 hover:border-[#25F4EE] transition-colors cursor-pointer"
          >
            <Link2 className="h-5 w-5 text-[#25F4EE]" />
            <span className="text-xs font-semibold text-white">Copy link</span>
          </button>
          <a
            href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(video.caption || "Check out this VibeSphere video")}&url=${encodeURIComponent(shareUrl)}`}
            target="_blank"
            rel="noreferrer"
            onClick={recordShare}
            className="flex flex-col items-center gap-2 p-4 rounded-xl bg-[#111111] border border-white/10 hover:border-[#FE2C55] transition-colors"
          >
            <MessageCircle className="h-5 w-5 text-[#FE2C55]" />
            <span className="text-xs font-semibold text-white">Share to X</span>
          </a>
        </div>
      </div>
    </div>
  );
}
