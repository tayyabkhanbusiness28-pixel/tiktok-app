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
  Check,
  Loader2,
} from "lucide-react";
import { useAppStore } from "@/store/useAppStore";
import { cn, getInitials, isImageUrl } from "@/lib/utils";
import { toast } from "sonner";

const QUICK_EMOJIS = ["🥰", "👍", "😂", "😎", "🥺", "🙏", "😁"];

export default function ShareModal() {
  const router = useRouter();
  const video = useAppStore((s) => s.shareModalVideo);
  const closeShare = useAppStore((s) => s.closeShare);
  const user = useAppStore((s) => s.user);

  const [friends, setFriends] = useState([]);
  const [loadingFriends, setLoadingFriends] = useState(false);
  const [selectedFriends, setSelectedFriends] = useState([]);
  const [note, setNote] = useState("");
  const [createGroup, setCreateGroup] = useState(false);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (!video) {
      setSelectedFriends([]);
      setNote("");
      setCreateGroup(false);
      return;
    }
    setLoadingFriends(true);
    fetch("/api/users?limit=6")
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
  const thumbUrl = video.thumbnailUrl || video.videoUrl || "";

  async function recordShare() {
    if (video._id && /^[a-fA-F0-9]{24}$/.test(video._id)) {
      fetch(`/api/videos/${video._id}/share`, { method: "POST" }).catch(() => {});
    }
  }

  function toggleFriend(friend) {
    if (!user) {
      toast.info("Log in to send videos to friends");
      return;
    }
    setSelectedFriends((prev) => {
      const exists = prev.some((f) => f._id === friend._id);
      if (exists) return prev.filter((f) => f._id !== friend._id);
      return [...prev, friend];
    });
  }

  async function handleSendSelected() {
    if (!user || selectedFriends.length === 0) return;
    setSending(true);
    try {
      const messageText = `${note.trim() || video.caption || "Shared a video"}\n${shareUrl}`;

      await Promise.all(
        selectedFriends.map(async (friend) => {
          const convRes = await fetch("/api/conversations", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              participantId: friend._id,
              type: createGroup && selectedFriends.length > 1 ? "group" : "direct",
            }),
          });
          const convData = await convRes.json();
          if (!convRes.ok || !convData?.conversation?._id) {
            throw new Error(convData.error || `Could not open chat with @${friend.username}`);
          }
          const msgRes = await fetch("/api/messages", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              conversationId: convData.conversation._id,
              type: "video",
              text: messageText,
              mediaUrl: thumbUrl,
            }),
          });
          if (!msgRes.ok) {
            const msgData = await msgRes.json().catch(() => ({}));
            throw new Error(msgData.error || `Could not send to @${friend.username}`);
          }
        })
      );

      await recordShare();
      toast.success(
        selectedFriends.length === 1
          ? `Sent to @${selectedFriends[0].username}!`
          : `Sent to ${selectedFriends.length} friends!`
      );
      closeShare();
    } catch (err) {
      toast.error(err.message || "Could not send video");
    } finally {
      setSending(false);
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

      {/* TikTok-style "Send to" bottom sheet */}
      <div className="relative z-10 w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-[#1c1c1e] border-t sm:border border-white/10 px-5 pt-4 pb-6 space-y-4 shadow-2xl">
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

        {/* Row 1: Repost + Multi-select Friend Avatars + More */}
        <div className="grid grid-cols-5 gap-2 pb-4 border-b border-white/10">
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
            : friends.map((f) => {
                const isSelected = selectedFriends.some((sf) => sf._id === f._id);
                return (
                  <button
                    key={f._id}
                    type="button"
                    onClick={() => toggleFriend(f)}
                    className="flex flex-col items-center gap-1.5 group cursor-pointer"
                  >
                    <div className="relative">
                      <div
                        className={cn(
                          "h-12 w-12 rounded-full overflow-hidden bg-[#2c2c2e] border-2 flex items-center justify-center text-xs font-bold text-white transition-all",
                          isSelected ? "border-[#FE2C55] scale-95" : "border-white/10 group-hover:scale-105"
                        )}
                      >
                        {f.avatar ? (
                          <img src={f.avatar} alt={f.username} className="h-full w-full object-cover" />
                        ) : (
                          getInitials(f.displayName || f.username)
                        )}
                      </div>
                      {isSelected && (
                        <span className="absolute -bottom-0.5 -right-0.5 h-5 w-5 rounded-full bg-[#FE2C55] border-2 border-[#1c1c1e] flex items-center justify-center text-white">
                          <Check className="h-3 w-3 stroke-[3]" />
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] text-zinc-300 truncate max-w-[60px]">
                      {f.username}
                    </span>
                  </button>
                );
              })}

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

        {/* When friend(s) selected: Show exact TikTok "Write a message... + Emoji + Send (N)" composer */}
        {selectedFriends.length > 0 ? (
          <div className="space-y-4 pt-1">
            {/* Message input + video thumbnail preview */}
            <div className="flex items-start gap-3">
              <textarea
                rows={2}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Write a message..."
                className="flex-1 bg-transparent text-sm text-white placeholder:text-zinc-500 focus:outline-none resize-none py-1"
              />
              <div className="h-16 w-12 rounded-lg overflow-hidden bg-black border border-white/10 shrink-0">
                {thumbUrl ? (
                  isImageUrl(thumbUrl) ? (
                    <img src={thumbUrl} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <video src={thumbUrl} muted playsInline preload="metadata" className="h-full w-full object-cover" />
                  )
                ) : null}
              </div>
            </div>

            {/* Quick Emoji Reaction Bar */}
            <div className="flex items-center justify-between px-1">
              {QUICK_EMOJIS.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => setNote((prev) => `${prev}${emoji}`)}
                  className="text-2xl hover:scale-125 active:scale-95 transition-transform cursor-pointer"
                >
                  {emoji}
                </button>
              ))}
            </div>

            {/* Create group chat toggle */}
            <button
              type="button"
              onClick={() => setCreateGroup((g) => !g)}
              className="flex items-center gap-2.5 text-xs text-zinc-300 hover:text-white cursor-pointer"
            >
              <span
                className={cn(
                  "h-4 w-4 rounded-full border flex items-center justify-center transition-colors",
                  createGroup ? "bg-[#FE2C55] border-[#FE2C55]" : "border-zinc-500"
                )}
              >
                {createGroup && <Check className="h-2.5 w-2.5 text-white stroke-[3]" />}
              </span>
              Create group chat with friends
            </button>

            {/* Full-width Pink Send (N) Button */}
            <button
              type="button"
              disabled={sending}
              onClick={handleSendSelected}
              className="w-full py-3 rounded-xl bg-[#FE2C55] hover:bg-[#e5234b] disabled:opacity-60 text-white text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              {sending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Sending...
                </>
              ) : (
                `Send (${selectedFriends.length})`
              )}
            </button>
          </div>
        ) : (
          <>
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
          </>
        )}
      </div>
    </div>
  );
}
