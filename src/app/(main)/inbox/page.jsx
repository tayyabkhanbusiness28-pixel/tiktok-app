"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { MessageCircle, Send, Phone, Video, Lock, Play } from "lucide-react";
import AppShell from "@/components/layout/AppShell";
import { useAppStore } from "@/store/useAppStore";
import { getInitials, isImageUrl } from "@/lib/utils";
import { toast } from "sonner";

function extractVideoId(text = "") {
  const match = String(text).match(/[?&]video=([a-fA-F0-9]{24})/);
  return match ? match[1] : null;
}

export default function InboxPage() {
  const user = useAppStore((s) => s.user);
  const [conversations, setConversations] = useState([]);
  const [selected, setSelected] = useState(null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(true);
  const [pendingShareVideo, setPendingShareVideo] = useState(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const shareId = new URLSearchParams(window.location.search).get("share");
    if (shareId) {
      fetch(`/api/videos/${encodeURIComponent(shareId)}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (d?.video) setPendingShareVideo(d.video);
        })
        .catch(() => {});
    }
  }, []);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }
    fetch("/api/conversations")
      .then((r) => r.json())
      .then((data) => {
        setConversations(data.conversations || []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [user]);

  useEffect(() => {
    if (!selected?._id) return;
    fetch(`/api/messages?conversationId=${selected._id}`)
      .then((r) => r.json())
      .then((data) => setMessages(data.messages || []))
      .catch(() => {});
  }, [selected]);

  async function handleSend(e) {
    e.preventDefault();
    if (!selected) return;
    if (!text.trim() && !pendingShareVideo) return;
    try {
      const shareUrl = pendingShareVideo
        ? `${window.location.origin}/for-you?video=${pendingShareVideo._id}`
        : "";
      const payload = pendingShareVideo
        ? {
            conversationId: selected._id,
            type: "video",
            text: `${text.trim() || pendingShareVideo.caption || "Shared a video"}\n${shareUrl}`,
            mediaUrl: pendingShareVideo.thumbnailUrl || pendingShareVideo.videoUrl || "",
          }
        : { conversationId: selected._id, text: text.trim() };

      const res = await fetch("/api/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to send");
      setMessages((prev) => [...prev, data.message]);
      setText("");
      if (pendingShareVideo) {
        setPendingShareVideo(null);
        toast.success("Video shared!");
      }
    } catch (err) {
      toast.error(err.message);
    }
  }

  return (
    <AppShell>
      <div className="max-w-6xl mx-auto h-[calc(100vh-7rem)] rounded-2xl bg-[#111111] border border-white/10 overflow-hidden flex">
        {!user ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-4">
            <Lock className="h-10 w-10 text-[#FE2C55]" />
            <h2 className="text-xl font-bold text-white">Sign in to access Inbox</h2>
            <p className="text-sm text-zinc-400 max-w-sm">
              Private chats, group messaging, voice notes, and WebRTC/LiveKit audio & video calls require an account.
            </p>
            <Link href="/login" className="px-6 py-2.5 rounded-xl bg-[#FE2C55] text-white text-sm font-semibold">
              Log in
            </Link>
          </div>
        ) : (
          <>
            {/* Conversation List */}
            <aside className="w-72 sm:w-80 border-r border-white/10 flex flex-col bg-[#0e0e0e]">
              <div className="p-4 border-b border-white/10 flex items-center justify-between">
                <h1 className="text-base font-bold text-white flex items-center gap-2">
                  <MessageCircle className="h-4 w-4 text-[#25F4EE]" /> Messages
                </h1>
              </div>
              <div className="flex-1 overflow-y-auto custom-scrollbar divide-y divide-white/5">
                {loading ? (
                  <div className="p-4 space-y-2">
                    {[1, 2, 3].map((i) => (
                      <div key={i} className="h-14 rounded-xl skeleton-shimmer" />
                    ))}
                  </div>
                ) : conversations.length === 0 ? (
                  <div className="p-6 text-center text-xs text-zinc-500">
                    No conversations yet. Visit a creator&apos;s profile to start chatting!
                  </div>
                ) : (
                  conversations.map((c) => {
                    const other = c.participants?.find((p) => String(p._id) !== String(user._id)) || c.participants?.[0];
                    return (
                      <button
                        key={c._id}
                        onClick={() => setSelected(c)}
                        className={`w-full p-3.5 flex items-center gap-3 text-left hover:bg-white/5 cursor-pointer ${
                          selected?._id === c._id ? "bg-white/10" : ""
                        }`}
                      >
                        <div className="h-10 w-10 rounded-full bg-[#191919] overflow-hidden flex items-center justify-center text-xs font-bold shrink-0">
                          {other?.avatar ? (
                            <img src={other.avatar} alt="" className="h-full w-full object-cover" />
                          ) : (
                            getInitials(other?.displayName || other?.username)
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold text-white truncate">
                            {c.name || other?.displayName || other?.username || "Conversation"}
                          </p>
                          <p className="text-xs text-zinc-400 truncate">{c.lastMessageText || "No messages yet"}</p>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </aside>

            {/* Chat Panel */}
            <section className="flex-1 flex flex-col">
              {selected ? (
                <>
                  <header className="px-5 py-3.5 border-b border-white/10 flex items-center justify-between">
                    <h2 className="text-sm font-bold text-white">
                      {selected.name ||
                        selected.participants?.find((p) => String(p._id) !== String(user._id))?.displayName ||
                        "Chat"}
                    </h2>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => toast.info("Audio call signaling ready via LiveKit / Socket.IO")}
                        className="h-9 w-9 rounded-full bg-[#191919] hover:bg-white/10 flex items-center justify-center text-zinc-300 cursor-pointer"
                        aria-label="Audio call"
                      >
                        <Phone className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => toast.info("Video call signaling ready via LiveKit / Socket.IO")}
                        className="h-9 w-9 rounded-full bg-[#191919] hover:bg-white/10 flex items-center justify-center text-zinc-300 cursor-pointer"
                        aria-label="Video call"
                      >
                        <Video className="h-4 w-4" />
                      </button>
                    </div>
                  </header>

                  <div className="flex-1 overflow-y-auto custom-scrollbar p-5 space-y-3">
                    {messages.map((m) => {
                      const mine = String(m.sender?._id || m.sender) === String(user._id);
                      const sharedVideoId = extractVideoId(m.text);
                      const isVideoMsg = m.type === "video" || Boolean(sharedVideoId);
                      const captionText = String(m.text || "").split("\n")[0];

                      return (
                        <div key={m._id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                          {isVideoMsg && sharedVideoId ? (
                            <Link
                              href={`/for-you?video=${sharedVideoId}`}
                              className={`block max-w-[240px] rounded-2xl overflow-hidden border border-white/10 hover:border-[#25F4EE] transition-colors ${
                                mine ? "bg-[#1f1f22]" : "bg-[#191919]"
                              }`}
                            >
                              {m.mediaUrl ? (
                                <div className="relative aspect-[9/12] bg-black">
                                  {isImageUrl(m.mediaUrl) ? (
                                    <img src={m.mediaUrl} alt="" className="h-full w-full object-cover" />
                                  ) : (
                                    <video src={m.mediaUrl} muted playsInline preload="metadata" className="h-full w-full object-cover" />
                                  )}
                                  <div className="absolute inset-0 bg-black/20 flex items-center justify-center">
                                    <div className="h-10 w-10 rounded-full bg-black/60 backdrop-blur-sm flex items-center justify-center">
                                      <Play className="h-5 w-5 text-white fill-white ml-0.5" />
                                    </div>
                                  </div>
                                </div>
                              ) : null}
                              <div className="p-2.5 space-y-1">
                                <p className="text-xs text-white font-semibold line-clamp-2">{captionText}</p>
                                <p className="text-[11px] text-[#25F4EE] font-semibold">Tap to watch video →</p>
                              </div>
                            </Link>
                          ) : (
                            <div
                              className={`max-w-[70%] px-4 py-2.5 rounded-2xl text-sm whitespace-pre-wrap ${
                                mine ? "bg-[#FE2C55] text-white" : "bg-[#191919] text-zinc-100"
                              }`}
                            >
                              {m.text}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {pendingShareVideo && (
                    <div className="mx-3 mb-1 px-3 py-2 rounded-xl bg-[#191919] border border-[#25F4EE]/40 flex items-center justify-between gap-3">
                      <p className="text-xs text-zinc-200 truncate">
                        Sharing video: <strong className="text-white">{pendingShareVideo.caption}</strong>
                      </p>
                      <button
                        type="button"
                        onClick={() => setPendingShareVideo(null)}
                        className="text-xs text-[#FE2C55] font-semibold shrink-0 cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  )}

                  <form onSubmit={handleSend} className="p-3 border-t border-white/10 flex items-center gap-2">
                    <input
                      value={text}
                      onChange={(e) => setText(e.target.value)}
                      placeholder="Write a message..."
                      className="flex-1 bg-[#191919] border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-[#25F4EE]"
                    />
                    <button
                      type="submit"
                      className="h-10 w-10 rounded-xl bg-[#FE2C55] hover:bg-[#e5234b] flex items-center justify-center text-white cursor-pointer"
                    >
                      <Send className="h-4 w-4" />
                    </button>
                  </form>
                </>
              ) : (
                <div className="flex-1 flex items-center justify-center text-sm text-zinc-500">
                  Select a conversation to start messaging
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </AppShell>
  );
}
