"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Plus,
  Search,
  ChevronRight,
  ArrowLeft,
  Flag,
  MoreHorizontal,
  Smile,
  Send,
  Play,
  Users,
  Bell,
  Lock,
  Forward,
  Phone,
  Video,
  Inbox as InboxIcon,
  UserPlus,
  Heart,
} from "lucide-react";
import { format } from "date-fns";
import AppShell from "@/components/layout/AppShell";
import { useAppStore } from "@/store/useAppStore";
import { cn, getInitials, isImageUrl } from "@/lib/utils";
import { toast } from "sonner";

const QUICK_EMOJIS = ["🥰", "👍", "😂", "😎", "🥺", "🙏", "🔥", "❤️"];

function extractVideoId(text = "") {
  const match = String(text).match(/[?&]video=([a-fA-F0-9]{24})/);
  return match ? match[1] : null;
}

export default function InboxPage() {
  const user = useAppStore((s) => s.user);
  const openShare = useAppStore((s) => s.openShare);
  const messagesEndRef = useRef(null);

  const [conversations, setConversations] = useState([]);
  const [selected, setSelected] = useState(null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(true);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);

  // Stories / Active users row at top of Inbox
  const [stories, setStories] = useState([]);
  const [searchOpen, setSearchOpen] = useState(false);
  const [convSearch, setConvSearch] = useState("");

  // New Chat modal state (Middle panel from reference)
  const [showNewChat, setShowNewChat] = useState(false);
  const [friends, setFriends] = useState([]);
  const [friendSearch, setFriendSearch] = useState("");

  // Pending shared video from ShareModal -> "Friends"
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
    fetch("/api/stories")
      .then((r) => (r.ok ? r.json() : { stories: [] }))
      .then((d) => setStories(d.stories || []))
      .catch(() => {});

    fetch("/api/users?limit=20")
      .then((r) => (r.ok ? r.json() : { users: [] }))
      .then((d) => setFriends(d.users || []))
      .catch(() => {});
  }, []);

  async function loadConversations() {
    if (!user) {
      setLoading(false);
      return;
    }
    try {
      const r = await fetch("/api/conversations");
      const data = await r.json();
      setConversations(data.conversations || []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadConversations();
  }, [user]);

  useEffect(() => {
    if (!selected?._id) return;
    fetch(`/api/messages?conversationId=${selected._id}`)
      .then((r) => r.json())
      .then((data) => setMessages(data.messages || []))
      .catch(() => {});
  }, [selected]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  async function startChatWith(targetUser) {
    if (!user) {
      toast.info("Log in to start a chat");
      return;
    }
    try {
      const res = await fetch("/api/conversations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ participantId: targetUser._id }),
      });
      const data = await res.json();
      if (!res.ok || !data.conversation) throw new Error(data.error || "Could not start chat");
      setShowNewChat(false);
      setSelected(data.conversation);
      loadConversations();
    } catch (err) {
      toast.error(err.message);
    }
  }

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
      setShowEmojiPicker(false);
      if (pendingShareVideo) {
        setPendingShareVideo(null);
        toast.success("Video shared!");
      }
      loadConversations();
    } catch (err) {
      toast.error(err.message);
    }
  }

  const otherParticipant = selected
    ? selected.participants?.find((p) => String(p._id) !== String(user?._id)) || selected.participants?.[0]
    : null;

  const filteredConvs = conversations.filter((c) => {
    if (!convSearch.trim()) return true;
    const other = c.participants?.find((p) => String(p._id) !== String(user?._id)) || c.participants?.[0];
    const name = `${c.name || ""} ${other?.displayName || ""} ${other?.username || ""}`.toLowerCase();
    return name.includes(convSearch.trim().toLowerCase());
  });

  const filteredFriends = friends.filter((f) => {
    if (user && String(f._id) === String(user._id)) return false;
    if (!friendSearch.trim()) return true;
    return `${f.displayName || ""} ${f.username || ""}`
      .toLowerCase()
      .includes(friendSearch.trim().toLowerCase());
  });

  return (
    <AppShell>
      <div className="max-w-6xl mx-auto h-[calc(100vh-6.5rem)] rounded-2xl bg-[#111111] border border-white/10 overflow-hidden flex relative">
        {!user ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-4">
            <Lock className="h-10 w-10 text-[#FE2C55]" />
            <h2 className="text-xl font-bold text-white">Sign in to access Inbox</h2>
            <p className="text-sm text-zinc-400 max-w-sm">
              Private chats, shared video cards, and notifications require an account.
            </p>
            <Link href="/login" className="px-6 py-2.5 rounded-xl bg-[#FE2C55] text-white text-sm font-semibold">
              Log in
            </Link>
          </div>
        ) : (
          <>
            {/* PANEL 1: INBOX LIST */}
            <aside
              className={cn(
                "w-full md:w-80 lg:w-96 border-r border-white/10 flex flex-col bg-[#0e0e0e]",
                selected && "hidden md:flex"
              )}
            >
              {/* Header: + | Inbox • | Search */}
              <div className="px-4 py-3.5 border-b border-white/8 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setShowNewChat(true)}
                  title="New chat"
                  className="h-8 w-8 rounded-full border border-white/25 hover:bg-white/10 flex items-center justify-center text-white cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                </button>
                <div className="flex items-center gap-1.5">
                  <h1 className="text-base font-extrabold text-white">Inbox</h1>
                  <span className="h-2 w-2 rounded-full bg-emerald-400" />
                </div>
                <button
                  type="button"
                  onClick={() => setSearchOpen((s) => !s)}
                  title="Search chats"
                  className="h-8 w-8 rounded-full hover:bg-white/10 flex items-center justify-center text-white cursor-pointer"
                >
                  <Search className="h-4 w-4" />
                </button>
              </div>

              {searchOpen && (
                <div className="px-3 py-2 border-b border-white/8">
                  <input
                    autoFocus
                    value={convSearch}
                    onChange={(e) => setConvSearch(e.target.value)}
                    placeholder="Search conversations..."
                    className="w-full bg-[#191919] rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none"
                  />
                </div>
              )}

              <div className="flex-1 overflow-y-auto custom-scrollbar">
                {/* Stories / Active Friends Strip */}
                <div className="px-3 py-3 flex items-center gap-3 overflow-x-auto no-scrollbar border-b border-white/5">
                  <Link href="/create" className="flex flex-col items-center gap-1 shrink-0">
                    <div className="relative">
                      <div className="h-14 w-14 rounded-full overflow-hidden bg-[#191919] border border-white/15 flex items-center justify-center font-bold text-sm">
                        {user.avatar ? (
                          <img src={user.avatar} alt="" className="h-full w-full object-cover" />
                        ) : (
                          getInitials(user.displayName || user.username)
                        )}
                      </div>
                      <span className="absolute -bottom-0.5 -right-0.5 h-5 w-5 rounded-full bg-[#25F4EE] border-2 border-[#0e0e0e] flex items-center justify-center text-black">
                        <Plus className="h-3 w-3 stroke-[3]" />
                      </span>
                    </div>
                    <span className="text-[11px] text-zinc-300">Create</span>
                  </Link>

                  {friends
                    .filter((f) => String(f._id) !== String(user._id))
                    .slice(0, 8)
                    .map((f) => (
                      <button
                        key={f._id}
                        type="button"
                        onClick={() => startChatWith(f)}
                        className="flex flex-col items-center gap-1 shrink-0 cursor-pointer group"
                      >
                        <div className="relative p-[2px] rounded-full story-ring">
                          <div className="h-13 w-13 rounded-full overflow-hidden bg-black border-2 border-[#0e0e0e] flex items-center justify-center text-xs font-bold">
                            {f.avatar ? (
                              <img src={f.avatar} alt="" className="h-full w-full object-cover" />
                            ) : (
                              getInitials(f.displayName || f.username)
                            )}
                          </div>
                          {f.isOnline && (
                            <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full bg-emerald-400 border-2 border-[#0e0e0e]" />
                          )}
                        </div>
                        <span className="text-[11px] text-zinc-300 truncate max-w-[60px]">
                          {f.username}
                        </span>
                      </button>
                    ))}
                </div>

                {/* New followers & Activity quick rows */}
                <div className="divide-y divide-white/5">
                  <Link
                    href="/notifications"
                    className="px-4 py-3 flex items-center gap-3 hover:bg-white/5 transition-colors"
                  >
                    <div className="h-12 w-12 rounded-full bg-[#38bdf8] flex items-center justify-center text-white shrink-0">
                      <UserPlus className="h-5 w-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-white">New followers</p>
                      <p className="text-xs text-zinc-400 truncate">See who started following you</p>
                    </div>
                    <ChevronRight className="h-4 w-4 text-zinc-500" />
                  </Link>

                  <Link
                    href="/notifications"
                    className="px-4 py-3 flex items-center gap-3 hover:bg-white/5 transition-colors"
                  >
                    <div className="h-12 w-12 rounded-full bg-[#FE2C55] flex items-center justify-center text-white shrink-0">
                      <Heart className="h-5 w-5 fill-white" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-white">Activity</p>
                      <p className="text-xs text-zinc-400 truncate">Likes, comments & reposts</p>
                    </div>
                    <ChevronRight className="h-4 w-4 text-zinc-500" />
                  </Link>

                  {/* Real Conversations */}
                  {loading ? (
                    <div className="p-4 space-y-2">
                      {[1, 2, 3].map((i) => (
                        <div key={i} className="h-14 rounded-xl skeleton-shimmer" />
                      ))}
                    </div>
                  ) : (
                    filteredConvs.map((c) => {
                      const other =
                        c.participants?.find((p) => String(p._id) !== String(user._id)) ||
                        c.participants?.[0];
                      const preview = String(c.lastMessageText || "No messages yet").split("\n")[0];
                      return (
                        <button
                          key={c._id}
                          type="button"
                          onClick={() => setSelected(c)}
                          className={cn(
                            "w-full px-4 py-3 flex items-center gap-3 text-left hover:bg-white/5 cursor-pointer transition-colors",
                            selected?._id === c._id && "bg-white/10"
                          )}
                        >
                          <div className="relative h-12 w-12 rounded-full bg-[#191919] overflow-hidden flex items-center justify-center text-xs font-bold shrink-0">
                            {other?.avatar ? (
                              <img src={other.avatar} alt="" className="h-full w-full object-cover" />
                            ) : (
                              getInitials(other?.displayName || other?.username)
                            )}
                            {other?.isOnline && (
                              <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full bg-emerald-400 border-2 border-[#0e0e0e]" />
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-bold text-white truncate">
                              {c.name || other?.displayName || other?.username || "Chat"}
                            </p>
                            <p className="text-xs text-zinc-400 truncate">{preview}</p>
                          </div>
                          {c.lastMessageAt && (
                            <span className="text-[10px] text-zinc-500 shrink-0">
                              {format(new Date(c.lastMessageAt), "MMM d")}
                            </span>
                          )}
                        </button>
                      );
                    })
                  )}

                  {/* System Notifications row */}
                  <Link
                    href="/notifications"
                    className="px-4 py-3 flex items-center gap-3 hover:bg-white/5 transition-colors"
                  >
                    <div className="h-12 w-12 rounded-full bg-[#1e293b] flex items-center justify-center text-white shrink-0">
                      <Bell className="h-5 w-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-white">System notifications</p>
                      <p className="text-xs text-zinc-400 truncate">VibeSphere updates & LIVE alerts</p>
                    </div>
                    <ChevronRight className="h-4 w-4 text-zinc-500" />
                  </Link>
                </div>
              </div>
            </aside>

            {/* PANEL 3: ACTIVE CHAT VIEW */}
            <section
              className={cn(
                "flex-1 flex flex-col bg-[#111111]",
                !selected && "hidden md:flex"
              )}
            >
              {selected ? (
                <>
                  {/* Chat Header */}
                  <header className="px-4 py-3 border-b border-white/10 flex items-center justify-between bg-[#0e0e0e]">
                    <div className="flex items-center gap-3 min-w-0">
                      <button
                        type="button"
                        onClick={() => setSelected(null)}
                        className="md:hidden h-8 w-8 rounded-full hover:bg-white/10 flex items-center justify-center text-white cursor-pointer"
                      >
                        <ArrowLeft className="h-5 w-5" />
                      </button>
                      <Link
                        href={otherParticipant ? `/profile/${otherParticipant.username}` : "#"}
                        className="flex items-center gap-2.5 min-w-0"
                      >
                        <div className="h-10 w-10 rounded-full overflow-hidden bg-[#191919] flex items-center justify-center text-xs font-bold shrink-0">
                          {otherParticipant?.avatar ? (
                            <img src={otherParticipant.avatar} alt="" className="h-full w-full object-cover" />
                          ) : (
                            getInitials(otherParticipant?.displayName || otherParticipant?.username)
                          )}
                        </div>
                        <div className="min-w-0">
                          <h2 className="text-sm font-bold text-white truncate">
                            {selected.name ||
                              otherParticipant?.displayName ||
                              otherParticipant?.username ||
                              "Chat"}
                          </h2>
                          <p className="text-[11px] text-zinc-400">
                            {otherParticipant?.isOnline ? "Active now" : "Active recently"}
                          </p>
                        </div>
                      </Link>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => toast.info("Audio call signaling ready via LiveKit")}
                        className="h-8 w-8 rounded-full hover:bg-white/10 flex items-center justify-center text-zinc-300 cursor-pointer"
                        title="Call"
                      >
                        <Phone className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => toast.info("Video call signaling ready via LiveKit")}
                        className="h-8 w-8 rounded-full hover:bg-white/10 flex items-center justify-center text-zinc-300 cursor-pointer"
                        title="Video call"
                      >
                        <Video className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => toast.info("Report chat options available in Settings")}
                        className="h-8 w-8 rounded-full hover:bg-white/10 flex items-center justify-center text-zinc-300 cursor-pointer"
                        title="Report"
                      >
                        <Flag className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowNewChat(true)}
                        className="h-8 w-8 rounded-full hover:bg-white/10 flex items-center justify-center text-zinc-300 cursor-pointer"
                        title="More"
                      >
                        <MoreHorizontal className="h-4 w-4" />
                      </button>
                    </div>
                  </header>

                  {/* Messages Feed */}
                  <div className="flex-1 overflow-y-auto custom-scrollbar px-4 py-5 space-y-4">
                    {messages.map((m, i) => {
                      const mine = String(m.sender?._id || m.sender) === String(user._id);
                      const sharedVideoId = extractVideoId(m.text);
                      const isVideoMsg = m.type === "video" || Boolean(sharedVideoId);
                      const captionText = String(m.text || "").split("\n")[0];
                      const showTimestamp = i === 0;

                      return (
                        <div key={m._id} className="space-y-2">
                          {showTimestamp && m.createdAt && (
                            <p className="text-center text-[11px] text-zinc-500">
                              {format(new Date(m.createdAt), "EEEE h:mm a")}
                            </p>
                          )}

                          <div className={cn("flex items-end gap-2", mine ? "justify-end" : "justify-start")}>
                            {/* Subtle forward button next to shared video card */}
                            {isVideoMsg && sharedVideoId && mine && (
                              <button
                                type="button"
                                onClick={() =>
                                  openShare({
                                    _id: sharedVideoId,
                                    caption: captionText,
                                    videoUrl: m.mediaUrl,
                                    thumbnailUrl: m.mediaUrl,
                                  })
                                }
                                className="h-7 w-7 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-zinc-300 mb-6 cursor-pointer"
                                title="Forward"
                              >
                                <Forward className="h-3.5 w-3.5" />
                              </button>
                            )}

                            <div className={cn("flex flex-col", mine ? "items-end" : "items-start")}>
                              {isVideoMsg && sharedVideoId ? (
                                <Link
                                  href={`/for-you?video=${sharedVideoId}`}
                                  className="relative w-44 sm:w-48 aspect-[9/13] rounded-2xl overflow-hidden bg-black border border-white/10 shadow-xl group block"
                                >
                                  {m.mediaUrl ? (
                                    isImageUrl(m.mediaUrl) ? (
                                      <img
                                        src={m.mediaUrl}
                                        alt=""
                                        className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
                                      />
                                    ) : (
                                      <video
                                        src={m.mediaUrl}
                                        muted
                                        playsInline
                                        preload="metadata"
                                        className="h-full w-full object-cover"
                                      />
                                    )
                                  ) : (
                                    <div className="h-full w-full bg-[#191919]" />
                                  )}
                                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/20" />
                                  <div className="absolute inset-0 flex items-center justify-center">
                                    <div className="h-10 w-10 rounded-full bg-black/55 backdrop-blur-sm flex items-center justify-center">
                                      <Play className="h-5 w-5 text-white fill-white ml-0.5" />
                                    </div>
                                  </div>
                                  <div className="absolute bottom-2.5 left-2.5 right-2.5">
                                    <p className="text-[11px] font-bold text-white line-clamp-2 drop-shadow">
                                      {captionText}
                                    </p>
                                  </div>
                                </Link>
                              ) : (
                                <div
                                  className={cn(
                                    "max-w-[75%] px-4 py-2.5 rounded-2xl text-sm whitespace-pre-wrap",
                                    mine ? "bg-[#FE2C55] text-white" : "bg-[#191919] text-zinc-100"
                                  )}
                                >
                                  {m.text}
                                </div>
                              )}
                              {mine && i === messages.length - 1 && (
                                <span className="text-[10px] text-zinc-500 mt-1 mr-1">Sent</span>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                    <div ref={messagesEndRef} />
                  </div>

                  {/* Pending Share Banner */}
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

                  {/* Quick Emoji Row */}
                  {showEmojiPicker && (
                    <div className="mx-3 mb-1 px-3 py-2 rounded-2xl bg-[#191919] border border-white/10 flex items-center justify-between">
                      {QUICK_EMOJIS.map((em) => (
                        <button
                          key={em}
                          type="button"
                          onClick={() => setText((prev) => `${prev}${em}`)}
                          className="text-xl hover:scale-125 transition-transform cursor-pointer"
                        >
                          {em}
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Bottom Rounded Composer */}
                  <form onSubmit={handleSend} className="p-3 border-t border-white/10 flex items-center gap-2 bg-[#0e0e0e]">
                    <div className="flex-1 flex items-center bg-[#1c1c1e] rounded-full px-4 py-1 border border-white/10">
                      <input
                        value={text}
                        onChange={(e) => setText(e.target.value)}
                        placeholder="Send a message..."
                        className="flex-1 bg-transparent py-2 text-sm text-white placeholder:text-zinc-500 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowEmojiPicker((s) => !s)}
                        className="text-zinc-400 hover:text-white ml-2 cursor-pointer"
                      >
                        <Smile className="h-5 w-5" />
                      </button>
                    </div>
                    <button
                      type="submit"
                      className={cn(
                        "h-10 w-10 rounded-full flex items-center justify-center transition-colors shrink-0 cursor-pointer",
                        text.trim() || pendingShareVideo
                          ? "bg-[#FE2C55] text-white"
                          : "bg-[#2c2c2e] text-zinc-400"
                      )}
                    >
                      <Send className="h-4 w-4" />
                    </button>
                  </form>
                </>
              ) : (
                <div className="flex-1 flex flex-col items-center justify-center text-center p-8 space-y-3">
                  <div className="h-14 w-14 rounded-full bg-white/5 flex items-center justify-center">
                    <InboxIcon className="h-7 w-7 text-zinc-500" />
                  </div>
                  <p className="text-sm font-semibold text-white">Your Messages</p>
                  <p className="text-xs text-zinc-500 max-w-xs">
                    Select a chat on the left or tap the <strong className="text-zinc-300">+</strong> button to start a new chat.
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowNewChat(true)}
                    className="px-4 py-2 rounded-full bg-[#FE2C55] text-white text-xs font-bold cursor-pointer"
                  >
                    New chat
                  </button>
                </div>
              )}
            </section>

            {/* PANEL 2: NEW CHAT MODAL (Middle panel from reference) */}
            {showNewChat && (
              <div className="absolute inset-0 z-40 bg-[#111111] flex flex-col">
                <div className="px-4 py-3.5 border-b border-white/10 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => setShowNewChat(false)}
                    className="text-sm font-semibold text-zinc-300 hover:text-white cursor-pointer"
                  >
                    Close
                  </button>
                  <h2 className="text-base font-extrabold text-white">New chat</h2>
                  <div className="w-10" />
                </div>

                <div className="px-4 py-3 border-b border-white/8">
                  <div className="relative">
                    <Search className="h-4 w-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      autoFocus
                      value={friendSearch}
                      onChange={(e) => setFriendSearch(e.target.value)}
                      placeholder="Search"
                      className="w-full bg-[#1c1c1e] rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto custom-scrollbar px-4 py-3">
                  <p className="text-xs font-semibold text-zinc-400 mb-2 flex items-center gap-1.5">
                    <Users className="h-3.5 w-3.5" /> Friends
                  </p>
                  <div className="divide-y divide-white/5">
                    {filteredFriends.map((f) => (
                      <button
                        key={f._id}
                        type="button"
                        onClick={() => startChatWith(f)}
                        className="w-full py-3 flex items-center gap-3 text-left hover:bg-white/5 rounded-xl px-2 cursor-pointer transition-colors"
                      >
                        <div className="h-12 w-12 rounded-full overflow-hidden bg-[#191919] flex items-center justify-center font-bold text-sm shrink-0">
                          {f.avatar ? (
                            <img src={f.avatar} alt="" className="h-full w-full object-cover" />
                          ) : (
                            getInitials(f.displayName || f.username)
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-bold text-white truncate">
                            {f.displayName || f.name}
                          </p>
                          <p className="text-xs text-zinc-400 truncate">@{f.username}</p>
                        </div>
                        <UserPlus className="h-4 w-4 text-zinc-400 shrink-0" />
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </AppShell>
  );
}
