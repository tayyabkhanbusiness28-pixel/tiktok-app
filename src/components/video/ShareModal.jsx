"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  X,
  Repeat2,
  ChevronRight,
  Link2,
  MessageCircle,
  Send,
  Flag,
  HeartCrack,
  Download,
  Subtitles,
  Layers,
} from "lucide-react";
import { useAppStore } from "@/store/useAppStore";
import { getInitials } from "@/lib/utils";
import { toast } from "sonner";

export default function ShareModal() {
  const router = useRouter();
  const video = useAppStore((s) => s.shareModalVideo);
  const closeShare = useAppStore((s) => s.closeShare);
  const user = useAppStore((s) => s.user);

  const [friends, setFriends] = useState([]);
  const [loadingFriends, setLoadingFriends] = useState(false);

  useEffect(() => {
    if (!video) return;
    setLoadingFriends(true);
    fetch("/api/users?limit=4")
      .then((r) => (r.ok ? r.json() : { users: [] }))
      .then((d) => setFriends((d.users || []).filter((u) => u._id !== user?._id).slice(0, 3)))
      .catch(() => setFriends([]))
      .finally(() => setLoadingFriends(false));
  }, [video, user?._id]);

  if (!video) return null;

  const shareUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/for-you?video=${video._id}`
      : "";
  const shareText = `${video.caption || "Check this out on VibeSphere"} ${shareUrl}`;

  async function recordShare() {
    if (video._id && /^[a-fA-F0-9]{24}$/.test(video._id)) {
      fetch(`/api/videos/${video._id}/share`, { method: "POST" }).catch(() => {});
    }
  }

  async function handleCopy(customMsg = "Link copied!") {
    try {
      await navigator.clipboard.writeText(shareUrl);
      await recordShare();
      toast.success(customMsg);
      closeShare();
    } catch {
      toast.error("Could not copy link");
    }
  }

  async function handleSendToFriend(friend) {
    if (!user) {
      toast.info("Log in to send videos to friends");
      return;
    }
    try {
      const convRes = await fetch("/api/conversations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ participantId: friend._id }),
      });
      const convData = await convRes.json();
      if (!convRes.ok || !convData?.conversation?._id) {
        throw new Error(convData.error || "Could not open chat");
      }

      const msgRes = await fetch("/api/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          conversationId: convData.conversation._id,
          type: "video",
          text: `${video.caption || "Shared a video"}\n${shareUrl}`,
          mediaUrl: video.thumbnailUrl || video.videoUrl || "",
        }),
      });
      const msgData = await msgRes.json();
      if (!msgRes.ok) {
        throw new Error(msgData.error || "Could not send message");
      }

      await recordShare();
      toast.success(`Video sent to @${friend.username}'s inbox!`);
      closeShare();
    } catch (err) {
      toast.error(err.message || "Could not send to friend");
    }
  }

  async function handleReport() {
    if (!user) {
      toast.info("Log in to report content");
      return;
    }
    try {
      const res = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetType: "video",
          targetId: video._id,
          reason: "Inappropriate content",
        }),
      });
      if (!res.ok) throw new Error();
      toast.success("Report submitted for review");
      closeShare();
    } catch {
      toast.error("Could not submit report");
    }
  }

  function handleDownload() {
    if (!video.videoUrl) return;
    const a = document.createElement("a");
    a.href = video.videoUrl;
    a.download = `vibesphere-${video._id}`;
    a.target = "_blank";
    document.body.appendChild(a);
    a.click();
    a.remove();
    toast.success("Downloading media...");
    closeShare();
  }

  function handleDuet() {
    closeShare();
    router.push(
      `/create?sound=${encodeURIComponent(video.soundTitle || "Original Sound")}&artist=${encodeURIComponent(
        video.soundArtist || ""
      )}&audioUrl=${encodeURIComponent(video.soundUrl || "")}`
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={closeShare} />

      {/* TikTok-style dark "Send to" bottom sheet */}
      <div className="relative z-10 w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-[#1c1c1e] border-t sm:border border-white/10 px-5 pt-4 pb-7 space-y-5 shadow-2xl">
        {/* Header */}
        <div className="relative flex items-center justify-center">
          <h3 className="text-sm font-bold text-white">Send to</h3>
          <button
            type="button"
            onClick={closeShare}
            className="absolute right-0 h-7 w-7 rounded-full hover:bg-white/10 flex items-center justify-center text-zinc-400 hover:text-white cursor-pointer"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Row 1: Repost + Friend Avatars + More */}
        <div className="grid grid-cols-5 gap-2 pb-4 border-b border-white/8">
          <button
            type="button"
            onClick={async () => {
              if (!user) {
                toast.info("Log in to repost videos");
                return;
              }
              try {
                const res = await fetch(`/api/videos/${video._id}/repost`, { method: "POST" });
                const data = await res.json();
                if (!res.ok) throw new Error(data.error || "Could not repost");
                window.dispatchEvent(
                  new CustomEvent("vibesphere:repost", {
                    detail: {
                      videoId: String(video._id),
                      reposted: data.reposted,
                      repostedBy: data.repostedBy,
                      repostsCount: data.repostsCount,
                    },
                  })
                );
                toast.success(data.reposted ? "Reposted! Visible to everyone" : "Repost removed");
                closeShare();
              } catch (err) {
                toast.error(err.message);
              }
            }}
            className="flex flex-col items-center gap-1.5 group cursor-pointer"
          >
            <div className="h-12 w-12 rounded-full bg-[#facc15] flex items-center justify-center text-black shadow-md group-hover:scale-105 transition-transform">
              <Repeat2 className="h-6 w-6 stroke-[2.5]" />
            </div>
            <span className="text-[11px] text-zinc-200 truncate max-w-[60px]">Repost</span>
          </button>

          {loadingFriends
            ? [1, 2, 3].map((i) => (
                <div key={i} className="flex flex-col items-center gap-1.5">
                  <div className="h-12 w-12 rounded-full bg-[#2c2c2e] animate-pulse" />
                  <div className="h-2.5 w-10 rounded bg-[#2c2c2e] animate-pulse" />
                </div>
              ))
            : friends.map((f) => (
                <button
                  key={f._id}
                  type="button"
                  onClick={() => handleSendToFriend(f)}
                  className="flex flex-col items-center gap-1.5 group cursor-pointer"
                >
                  <div className="h-12 w-12 rounded-full overflow-hidden bg-[#2c2c2e] border border-white/10 flex items-center justify-center text-xs font-bold text-white group-hover:scale-105 transition-transform">
                    {f.avatar ? (
                      <img src={f.avatar} alt={f.username} className="h-full w-full object-cover" />
                    ) : (
                      getInitials(f.displayName || f.username)
                    )}
                  </div>
                  <span className="text-[11px] text-zinc-300 truncate max-w-[60px]">
                    {f.username}
                  </span>
                </button>
              ))}

          <button
            type="button"
            onClick={() => {
              closeShare();
              router.push("/friends");
            }}
            className="flex flex-col items-center gap-1.5 group cursor-pointer"
          >
            <div className="h-12 w-12 rounded-full bg-[#2c2c2e] flex items-center justify-center text-white group-hover:bg-[#3a3a3c] transition-colors">
              <ChevronRight className="h-5 w-5" />
            </div>
            <span className="text-[11px] text-zinc-200">More</span>
          </button>
        </div>

        {/* Row 2: Copy link, WhatsApp, Status, Instagram, Friends */}
        <div className="grid grid-cols-5 gap-2">
          <button
            type="button"
            onClick={() => handleCopy("Link copied to clipboard")}
            className="flex flex-col items-center gap-1.5 group cursor-pointer"
          >
            <div className="h-12 w-12 rounded-full bg-[#5b86f6] flex items-center justify-center text-white shadow-md group-hover:scale-105 transition-transform">
              <Link2 className="h-5 w-5" />
            </div>
            <span className="text-[11px] text-zinc-200 text-center leading-tight">Copy link</span>
          </button>

          <a
            href={`https://wa.me/?text=${encodeURIComponent(shareText)}`}
            target="_blank"
            rel="noreferrer"
            onClick={() => {
              recordShare();
              closeShare();
            }}
            className="flex flex-col items-center gap-1.5 group"
          >
            <div className="h-12 w-12 rounded-full bg-[#25D366] flex items-center justify-center text-white shadow-md group-hover:scale-105 transition-transform">
              <MessageCircle className="h-5 w-5 fill-white" />
            </div>
            <span className="text-[11px] text-zinc-200 text-center leading-tight">WhatsApp</span>
          </a>

          <a
            href={`https://wa.me/?text=${encodeURIComponent(shareText)}`}
            target="_blank"
            rel="noreferrer"
            onClick={() => {
              recordShare();
              closeShare();
            }}
            className="flex flex-col items-center gap-1.5 group"
          >
            <div className="h-12 w-12 rounded-full bg-[#22c55e] flex items-center justify-center text-white shadow-md group-hover:scale-105 transition-transform">
              <MessageCircle className="h-5 w-5" />
            </div>
            <span className="text-[11px] text-zinc-200 text-center leading-tight">Status</span>
          </a>

          <button
            type="button"
            onClick={() => handleCopy("Link copied! Open Instagram to share.")}
            className="flex flex-col items-center gap-1.5 group cursor-pointer"
          >
            <div className="h-12 w-12 rounded-full bg-gradient-to-tr from-[#feda75] via-[#d62976] to-[#4f5bd5] flex items-center justify-center text-white shadow-md group-hover:scale-105 transition-transform">
              <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
                <circle cx="12" cy="12" r="4" />
                <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
              </svg>
            </div>
            <span className="text-[11px] text-zinc-200 text-center leading-tight">Instagram</span>
          </button>

          <button
            type="button"
            onClick={() => {
              closeShare();
              router.push(`/inbox?share=${encodeURIComponent(video._id)}`);
            }}
            className="flex flex-col items-center gap-1.5 group cursor-pointer"
          >
            <div className="h-12 w-12 rounded-full bg-[#FE2C55] flex items-center justify-center text-white shadow-md group-hover:scale-105 transition-transform">
              <Send className="h-5 w-5" />
            </div>
            <span className="text-[11px] text-zinc-200 text-center leading-tight">Friends</span>
          </button>
        </div>

        {/* Row 3: Report, Not interested, Save video, Captions, Duet */}
        <div className="grid grid-cols-5 gap-2 pt-1">
          <button
            type="button"
            onClick={handleReport}
            className="flex flex-col items-center gap-1.5 group cursor-pointer"
          >
            <div className="h-12 w-12 rounded-full bg-[#2c2c2e] flex items-center justify-center text-zinc-200 group-hover:bg-[#3a3a3c] transition-colors">
              <Flag className="h-5 w-5" />
            </div>
            <span className="text-[11px] text-zinc-300 text-center leading-tight">Report</span>
          </button>

          <button
            type="button"
            onClick={() => {
              toast.info("We'll show fewer videos like this");
              closeShare();
            }}
            className="flex flex-col items-center gap-1.5 group cursor-pointer"
          >
            <div className="h-12 w-12 rounded-full bg-[#2c2c2e] flex items-center justify-center text-zinc-200 group-hover:bg-[#3a3a3c] transition-colors">
              <HeartCrack className="h-5 w-5" />
            </div>
            <span className="text-[11px] text-zinc-300 text-center leading-tight">Not interested</span>
          </button>

          <button
            type="button"
            onClick={handleDownload}
            className="flex flex-col items-center gap-1.5 group cursor-pointer"
          >
            <div className="h-12 w-12 rounded-full bg-[#2c2c2e] flex items-center justify-center text-zinc-200 group-hover:bg-[#3a3a3c] transition-colors">
              <Download className="h-5 w-5" />
            </div>
            <span className="text-[11px] text-zinc-300 text-center leading-tight">Save video</span>
          </button>

          <button
            type="button"
            onClick={() => {
              toast.info("Captions preference updated");
              closeShare();
            }}
            className="flex flex-col items-center gap-1.5 group cursor-pointer"
          >
            <div className="h-12 w-12 rounded-full bg-[#2c2c2e] flex items-center justify-center text-zinc-200 group-hover:bg-[#3a3a3c] transition-colors">
              <Subtitles className="h-5 w-5" />
            </div>
            <span className="text-[11px] text-zinc-300 text-center leading-tight">Captions</span>
          </button>

          <button
            type="button"
            onClick={handleDuet}
            className="flex flex-col items-center gap-1.5 group cursor-pointer"
          >
            <div className="h-12 w-12 rounded-full bg-[#2c2c2e] flex items-center justify-center text-zinc-200 group-hover:bg-[#3a3a3c] transition-colors">
              <Layers className="h-5 w-5" />
            </div>
            <span className="text-[11px] text-zinc-300 text-center leading-tight">Duet</span>
          </button>
        </div>
      </div>
    </div>
  );
}
