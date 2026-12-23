"use client";

import { useEffect, useRef, useState } from "react";
import SafeCamera from "@/components/video/SafeCamera";
import {
  Radio,
  Users,
  Gift,
  Plus,
  Loader2,
  X,
  Heart,
  Send,
  Mic,
  MicOff,
  Video,
  VideoOff,
  StopCircle,
  BadgeCheck,
} from "lucide-react";
import AppShell from "@/components/layout/AppShell";
import { cn, formatCompactNumber, getInitials } from "@/lib/utils";
import { useAppStore } from "@/store/useAppStore";
import { toast } from "sonner";

const GIFT_ITEMS = [
  { name: "Rose 🌹", coins: 1 },
  { name: "Sparkle ✨", coins: 5 },
  { name: "Fire ❤️‍🔥", coins: 15 },
  { name: "Crown 👑", coins: 50 },
  { name: "Diamond 💎", coins: 100 },
];

export default function LivePage() {
  const user = useAppStore((s) => s.user);
  const setUser = useAppStore((s) => s.setUser);
  const chatEndRef = useRef(null);
  const hostWebcamRef = useRef(null);

  const [streams, setStreams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showStartModal, setShowStartModal] = useState(false);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("Chatting");
  const [starting, setStarting] = useState(false);

  // Active LIVE Room state (either host broadcast or viewer watching)
  const [activeStream, setActiveStream] = useState(null);
  const [isHost, setIsHost] = useState(false);
  const [comments, setComments] = useState([]);
  const [commentText, setCommentText] = useState("");
  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(true);
  const [showGifts, setShowGifts] = useState(false);

  async function loadStreams() {
    try {
      const res = await fetch("/api/live/streams");
      const data = await res.json();
      setStreams(data.streams || []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadStreams();
  }, []);

  // Poll active stream comments, viewer count, likes, gifts & live video frame
  useEffect(() => {
    if (!activeStream?._id) return;
    let active = true;

    async function sync() {
      try {
        const res = await fetch(`/api/live/${activeStream._id}`);
        if (!res.ok) return;
        const data = await res.json();
        if (!active || !data.stream) return;
        setActiveStream((prev) =>
          prev
            ? {
                ...prev,
                viewerCount: data.stream.viewerCount,
                likesCount: data.stream.likesCount,
                giftsValueCoins: data.stream.giftsValueCoins,
                status: data.stream.status,
                latestFrame: data.stream.latestFrame || prev.latestFrame,
                frameUpdatedAt: data.stream.frameUpdatedAt || prev.frameUpdatedAt,
              }
            : null
        );
        setComments(data.stream.comments || []);
      } catch {}
    }

    sync();
    const id = setInterval(sync, isHost ? 2500 : 1200);
    return () => {
      active = false;
      clearInterval(id);
    };
  }, [activeStream?._id, isHost]);

  // Host: broadcast live compressed JPEG frames so viewers can watch immediately
  // (works on localhost & Vercel even without LiveKit Cloud keys configured)
  useEffect(() => {
    if (!activeStream?._id || !isHost || !camOn) return;
    let stopped = false;

    async function pushFrame() {
      if (stopped || !hostWebcamRef.current?.getScreenshot) return;
      try {
        const frame = hostWebcamRef.current.getScreenshot({ width: 360, height: 640 });
        if (!frame || frame.length > 340_000) return;
        await fetch(`/api/live/${activeStream._id}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "frame", frame }),
        });
      } catch {}
    }

    const initial = setTimeout(pushFrame, 900);
    const id = setInterval(pushFrame, 1200);
    return () => {
      stopped = true;
      clearTimeout(initial);
      clearInterval(id);
    };
  }, [activeStream?._id, isHost, camOn]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [comments.length]);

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
        body: JSON.stringify({ title, category }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to start live");

      setShowStartModal(false);
      setTitle("");
      setIsHost(true);
      setCamOn(true);
      setMicOn(true);
      setComments([]);
      setActiveStream({ ...data.stream, host: user });
      toast.success("You are LIVE!");
      loadStreams();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setStarting(false);
    }
  }

  async function openViewerRoom(stream) {
    setIsHost(user && String(stream.host?._id) === String(user._id));
    setActiveStream(stream);
    setComments(stream.comments || []);
    setShowGifts(false);
    fetch(`/api/live/${stream._id}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "join" }),
    }).catch(() => {});
  }

  async function closeRoom() {
    if (!activeStream) return;
    if (isHost) {
      await fetch("/api/live/end", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ streamId: activeStream._id }),
      }).catch(() => {});
      toast.success("LIVE stream ended");
    } else {
      fetch(`/api/live/${activeStream._id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "leave" }),
      }).catch(() => {});
    }
    setActiveStream(null);
    setIsHost(false);
    setShowGifts(false);
    loadStreams();
  }

  async function sendComment(e) {
    e.preventDefault();
    if (!user) {
      toast.info("Log in to chat in LIVE");
      return;
    }
    if (!commentText.trim() || !activeStream) return;
    const text = commentText.trim();
    setCommentText("");
    const res = await fetch(`/api/live/${activeStream._id}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "comment", text }),
    });
    const data = await res.json();
    if (res.ok) setComments(data.comments || []);
    else toast.error(data.error || "Could not send comment");
  }

  async function sendLike() {
    if (!activeStream) return;
    setActiveStream((s) => (s ? { ...s, likesCount: (s.likesCount || 0) + 1 } : null));
    fetch(`/api/live/${activeStream._id}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "like" }),
    }).catch(() => {});
  }

  async function sendGift(gift) {
    if (!user) {
      toast.info("Log in to send gifts");
      return;
    }
    const res = await fetch(`/api/live/${activeStream._id}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "gift", giftName: gift.name, coins: gift.coins }),
    });
    const data = await res.json();
    if (!res.ok) {
      toast.error(data.error || "Could not send gift");
      return;
    }
    setComments(data.comments || []);
    setActiveStream((s) => (s ? { ...s, giftsValueCoins: data.giftsValueCoins } : null));
    if (typeof data.coinsBalance === "number") {
      setUser({ ...user, coinsBalance: data.coinsBalance });
    }
    toast.success(`Sent ${gift.name}!`);
    setShowGifts(false);
  }

  return (
    <AppShell>
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white flex items-center gap-2">
              <Radio className="h-6 w-6 text-[#FE2C55] animate-live-pulse" /> VibeSphere LIVE
            </h1>
            <p className="text-sm text-zinc-400">
              Start a live camera broadcast, watch active streams, chat in real time, and send virtual gifts.
            </p>
          </div>
          <button
            onClick={() => setShowStartModal(true)}
            className="px-5 py-2.5 rounded-xl bg-[#FE2C55] hover:bg-[#e5234b] text-white text-sm font-bold inline-flex items-center gap-2 cursor-pointer"
          >
            <Plus className="h-4 w-4" /> Go LIVE
          </button>
        </div>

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
            <p className="text-sm text-zinc-400">Be the first creator to go live and connect with your audience.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {streams.map((s) => (
              <button
                key={s._id}
                onClick={() => openViewerRoom(s)}
                className="group text-left rounded-2xl overflow-hidden bg-[#111111] border border-white/10 hover:border-[#FE2C55]/70 transition-all cursor-pointer"
              >
                <div className="relative aspect-video bg-[#191919]">
                  {s.thumbnailUrl ? (
                    <img
                      src={s.thumbnailUrl}
                      alt={s.title}
                      className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  ) : (
                    <div className="h-full w-full flex items-center justify-center bg-gradient-to-br from-[#FE2C55]/25 via-[#8B5CF6]/25 to-[#25F4EE]/25">
                      <Radio className="h-10 w-10 text-white/70" />
                    </div>
                  )}
                  <span className="absolute top-3 left-3 px-2 py-0.5 rounded bg-[#FE2C55] text-[10px] font-bold text-white animate-live-pulse">
                    LIVE
                  </span>
                  <span className="absolute top-3 right-3 px-2 py-0.5 rounded bg-black/70 text-[11px] font-semibold text-white flex items-center gap-1">
                    <Users className="h-3 w-3" /> {formatCompactNumber(s.viewerCount)}
                  </span>
                </div>
                <div className="p-4 space-y-2">
                  <h3 className="font-bold text-white text-sm line-clamp-1">{s.title}</h3>
                  <div className="flex items-center justify-between text-xs text-zinc-400">
                    <span>@{s.host?.username || "host"}</span>
                    <span className="flex items-center gap-1 text-[#25F4EE]">
                      <Gift className="h-3.5 w-3.5" /> {formatCompactNumber(s.giftsValueCoins || 0)} coins
                    </span>
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}

        {/* Go LIVE Setup Modal */}
        {showStartModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/75 backdrop-blur-sm" onClick={() => setShowStartModal(false)} />
            <form
              onSubmit={handleStartLive}
              className="relative z-10 w-full max-w-md rounded-2xl bg-[#191919] border border-white/10 p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-white">Start a LIVE stream</h2>
                <button
                  type="button"
                  onClick={() => setShowStartModal(false)}
                  className="text-zinc-400 hover:text-white cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-zinc-300">Stream Title</label>
                <input
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Late-night Q&A & music"
                  className="w-full bg-[#111111] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-zinc-300">Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full bg-[#111111] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white"
                >
                  <option>Chatting</option>
                  <option>Music</option>
                  <option>Gaming</option>
                  <option>Art</option>
                  <option>Education</option>
                </select>
              </div>
              <button
                type="submit"
                disabled={starting}
                className="w-full py-2.5 rounded-xl bg-[#FE2C55] hover:bg-[#e5234b] text-white font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                {starting ? <Loader2 className="h-4 w-4 animate-spin" /> : "Go LIVE Now"}
              </button>
            </form>
          </div>
        )}

        {/* Active LIVE Broadcast / Viewer Room */}
        {activeStream && (
          <div className="fixed inset-0 z-50 bg-black flex items-center justify-center sm:p-4">
            <div className="relative w-full h-full sm:h-[92vh] sm:max-w-[460px] sm:rounded-3xl overflow-hidden bg-[#111111] border border-white/15 flex flex-col">
              {/* Video stage: host live webcam OR viewer stage */}
              <div className="absolute inset-0 bg-zinc-950">
                {isHost && camOn ? (
                  <SafeCamera
                    webcamRef={hostWebcamRef}
                    audio={micOn}
                    facingMode="user"
                    className="h-full w-full object-cover"
                  />
                ) : activeStream.latestFrame ? (
                  <img
                    src={activeStream.latestFrame}
                    alt={activeStream.title}
                    className="h-full w-full object-cover"
                  />
                ) : activeStream.thumbnailUrl ? (
                  <img
                    src={activeStream.thumbnailUrl}
                    alt={activeStream.title}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="h-full w-full flex flex-col items-center justify-center bg-gradient-to-br from-[#FE2C55]/25 via-[#111111] to-[#25F4EE]/20 text-center px-6">
                    <div className="h-20 w-20 rounded-full bg-white/10 flex items-center justify-center mb-3">
                      <Radio className="h-10 w-10 text-[#FE2C55] animate-live-pulse" />
                    </div>
                    <p className="text-sm font-bold text-white">{isHost ? "Camera is turned off" : activeStream.title}</p>
                    <p className="text-xs text-zinc-400 mt-1">
                      {isHost ? "Tap the camera button below to show your video." : "Live interactive room connected"}
                    </p>
                  </div>
                )}
                <div className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-black/75 to-transparent" />
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-72 bg-gradient-to-t from-black/95 via-black/55 to-transparent" />
              </div>

              {/* Top Bar */}
              <div className="relative z-20 flex items-center justify-between px-4 pt-4">
                <div className="flex items-center gap-2 bg-black/55 backdrop-blur-md rounded-full pl-1.5 pr-3 py-1 border border-white/10">
                  <div className="h-8 w-8 rounded-full overflow-hidden bg-zinc-800 flex items-center justify-center text-xs font-bold">
                    {activeStream.host?.avatar ? (
                      <img src={activeStream.host.avatar} alt="" className="h-full w-full object-cover" />
                    ) : (
                      getInitials(activeStream.host?.displayName || activeStream.host?.username)
                    )}
                  </div>
                  <div className="leading-tight">
                    <p className="text-xs font-bold text-white flex items-center gap-1">
                      @{activeStream.host?.username || "host"}
                      {activeStream.host?.isVerified && <BadgeCheck className="h-3.5 w-3.5 text-[#25F4EE]" />}
                    </p>
                    <p className="text-[10px] text-zinc-300 flex items-center gap-1">
                      <Heart className="h-2.5 w-2.5 text-[#FE2C55] fill-[#FE2C55]" />
                      {formatCompactNumber(activeStream.likesCount || 0)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-1 rounded-full bg-[#FE2C55] text-[10px] font-bold text-white">
                    LIVE
                  </span>
                  <span className="px-2.5 py-1 rounded-full bg-black/55 text-xs font-semibold text-white flex items-center gap-1">
                    <Users className="h-3 w-3" /> {formatCompactNumber(activeStream.viewerCount || 1)}
                  </span>
                  <button
                    onClick={closeRoom}
                    className="h-8 w-8 rounded-full bg-black/55 hover:bg-black/80 flex items-center justify-center text-white cursor-pointer"
                    title={isHost ? "End LIVE" : "Leave"}
                  >
                    {isHost ? <StopCircle className="h-4 w-4 text-[#FE2C55]" /> : <X className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {/* Bottom Chat + Controls */}
              <div className="mt-auto relative z-20 p-4 space-y-3">
                {/* Real-time chat messages */}
                <div className="max-h-48 overflow-y-auto no-scrollbar space-y-1.5">
                  {comments.length === 0 ? (
                    <p className="text-xs text-zinc-400 bg-black/40 inline-block px-3 py-1 rounded-full">
                      Welcome to LIVE! Say hello in the chat 👋
                    </p>
                  ) : (
                    comments.map((c, idx) => (
                      <div
                        key={c._id || idx}
                        className={cn(
                          "px-3 py-1.5 rounded-2xl text-xs max-w-[85%] backdrop-blur-sm",
                          c.type === "gift"
                            ? "bg-gradient-to-r from-[#FE2C55]/80 to-[#8B5CF6]/80 text-white font-semibold"
                            : "bg-black/45 text-white"
                        )}
                      >
                        <span className="font-bold text-[#25F4EE] mr-1.5">@{c.username}</span>
                        <span>{c.text}</span>
                      </div>
                    ))
                  )}
                  <div ref={chatEndRef} />
                </div>

                {/* Gift picker */}
                {showGifts && (
                  <div className="flex items-center gap-2 overflow-x-auto no-scrollbar bg-black/80 backdrop-blur-md p-2.5 rounded-2xl border border-white/10">
                    {GIFT_ITEMS.map((g) => (
                      <button
                        key={g.name}
                        onClick={() => sendGift(g)}
                        className="px-3 py-2 rounded-xl bg-white/10 hover:bg-[#FE2C55]/30 text-center shrink-0 cursor-pointer"
                      >
                        <p className="text-xs font-bold text-white whitespace-nowrap">{g.name}</p>
                        <p className="text-[10px] text-[#25F4EE]">{g.coins} coins</p>
                      </button>
                    ))}
                  </div>
                )}

                {/* Input & Action Buttons */}
                <div className="flex items-center gap-2">
                  <form onSubmit={sendComment} className="flex-1 flex items-center gap-2">
                    <input
                      value={commentText}
                      onChange={(e) => setCommentText(e.target.value)}
                      placeholder="Say something..."
                      className="flex-1 bg-black/60 backdrop-blur-md border border-white/15 rounded-full px-4 py-2 text-xs text-white placeholder:text-zinc-400 focus:outline-none focus:border-[#FE2C55]"
                    />
                    <button
                      type="submit"
                      className="h-9 w-9 rounded-full bg-[#FE2C55] flex items-center justify-center text-white shrink-0 cursor-pointer"
                    >
                      <Send className="h-4 w-4" />
                    </button>
                  </form>

                  {isHost ? (
                    <>
                      <button
                        onClick={() => setMicOn((m) => !m)}
                        className="h-9 w-9 rounded-full bg-black/60 border border-white/15 flex items-center justify-center text-white cursor-pointer"
                      >
                        {micOn ? <Mic className="h-4 w-4" /> : <MicOff className="h-4 w-4 text-[#FE2C55]" />}
                      </button>
                      <button
                        onClick={() => setCamOn((c) => !c)}
                        className="h-9 w-9 rounded-full bg-black/60 border border-white/15 flex items-center justify-center text-white cursor-pointer"
                      >
                        {camOn ? <Video className="h-4 w-4" /> : <VideoOff className="h-4 w-4 text-[#FE2C55]" />}
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        onClick={() => setShowGifts((g) => !g)}
                        className="h-9 w-9 rounded-full bg-gradient-to-br from-[#FE2C55] to-[#8B5CF6] flex items-center justify-center text-white shrink-0 cursor-pointer"
                        title="Send gift"
                      >
                        <Gift className="h-4 w-4" />
                      </button>
                      <button
                        onClick={sendLike}
                        className="h-9 w-9 rounded-full bg-black/60 border border-white/15 flex items-center justify-center text-[#FE2C55] shrink-0 cursor-pointer active:scale-125 transition-transform"
                        title="Like stream"
                      >
                        <Heart className="h-4 w-4 fill-[#FE2C55]" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
