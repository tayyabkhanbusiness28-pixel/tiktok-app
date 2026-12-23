"use client";

import { useEffect, useRef, useState } from "react";
import {
  LiveKitRoom,
  RoomAudioRenderer,
  VideoTrack,
  useConnectionState,
  useLocalParticipant,
  useParticipants,
  useTracks,
} from "@livekit/components-react";
import "@livekit/components-styles";
import { ConnectionState, Track } from "livekit-client";
import {
  X,
  Radio,
  Users,
  Heart,
  Send,
  Gift,
  Mic,
  MicOff,
  Video,
  VideoOff,
  StopCircle,
  BadgeCheck,
  Pin,
  Trash2,
  Share2,
  Flag,
  UserPlus,
  AlertTriangle,
} from "lucide-react";
import { cn, formatCompactNumber, getInitials } from "@/lib/utils";
import { toast } from "sonner";

const GIFT_ITEMS = [
  { key: "rose", name: "Rose", emoji: "🌹", coinCost: 1 },
  { key: "heart", name: "Heart", emoji: "❤️", coinCost: 5 },
  { key: "star", name: "Star", emoji: "⭐", coinCost: 15 },
  { key: "diamond", name: "Diamond", emoji: "💎", coinCost: 100 },
  { key: "crown", name: "Crown", emoji: "👑", coinCost: 250 },
  { key: "rocket", name: "Rocket", emoji: "🚀", coinCost: 500 },
];

function LiveVideoStage({ stream, isHost }) {
  const tracks = useTracks([{ source: Track.Source.Camera, withPlaceholder: false }], {
    onlySubscribed: false,
  });
  const participants = useParticipants();
  const connectionState = useConnectionState();

  if (tracks.length === 0) {
    return (
      <div className="absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-br from-[#8B5CF6]/20 via-[#0d0d0f] to-[#FE2C55]/20 text-center px-6">
        <div className="h-20 w-20 rounded-full bg-white/10 flex items-center justify-center mb-3">
          <Radio className="h-10 w-10 text-[#FE2C55] animate-live-pulse" />
        </div>
        <p className="text-sm font-bold text-white">
          {connectionState === ConnectionState.Connecting
            ? "Connecting to LiveKit Cloud..."
            : isHost
            ? "Publishing camera to LiveKit..."
            : "Connected — waiting for host video"}
        </p>
        <p className="text-xs text-zinc-400 mt-1">
          Status: {connectionState} • {participants.length} participant{participants.length === 1 ? "" : "s"}
        </p>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "absolute inset-0 grid gap-1 bg-black",
        tracks.length === 1 && "grid-cols-1",
        tracks.length === 2 && "grid-cols-1 sm:grid-cols-2",
        tracks.length >= 3 && "grid-cols-2"
      )}
    >
      {tracks.map((trackRef) => (
        <div key={`${trackRef.participant.identity}-${trackRef.source}`} className="relative h-full w-full overflow-hidden bg-zinc-950">
          <VideoTrack trackRef={trackRef} className="h-full w-full object-cover" />
          <span className="absolute bottom-24 left-2.5 px-2 py-0.5 rounded-full bg-black/55 text-[10px] font-semibold text-white">
            {trackRef.participant.name || trackRef.participant.identity}
          </span>
        </div>
      ))}
    </div>
  );
}

function HostMediaControls({ onEnd }) {
  const { localParticipant } = useLocalParticipant();
  const [micOn, setMicOn] = useState(false);
  const [camOn, setCamOn] = useState(true);

  // Gracefully attempt to enable mic without blocking camera if no mic exists
  useEffect(() => {
    if (!localParticipant) return;
    localParticipant
      .setMicrophoneEnabled(true)
      .then(() => setMicOn(true))
      .catch(() => setMicOn(false));
  }, [localParticipant]);

  async function toggleMic() {
    if (!localParticipant) return;
    const next = !micOn;
    try {
      await localParticipant.setMicrophoneEnabled(next);
      setMicOn(next);
    } catch {
      toast.error("Microphone unavailable");
    }
  }

  async function toggleCam() {
    if (!localParticipant) return;
    const next = !camOn;
    await localParticipant.setCameraEnabled(next);
    setCamOn(next);
  }

  return (
    <div className="flex items-center gap-1.5">
      <button
        type="button"
        onClick={toggleMic}
        className="h-9 w-9 rounded-full bg-black/60 border border-white/15 flex items-center justify-center text-white cursor-pointer"
        title={micOn ? "Mute mic" : "Unmute mic"}
      >
        {micOn ? <Mic className="h-4 w-4" /> : <MicOff className="h-4 w-4 text-[#FE2C55]" />}
      </button>
      <button
        type="button"
        onClick={toggleCam}
        className="h-9 w-9 rounded-full bg-black/60 border border-white/15 flex items-center justify-center text-white cursor-pointer"
        title={camOn ? "Turn off camera" : "Turn on camera"}
      >
        {camOn ? <Video className="h-4 w-4" /> : <VideoOff className="h-4 w-4 text-[#FE2C55]" />}
      </button>
      <button
        type="button"
        onClick={onEnd}
        className="h-9 px-3 rounded-full bg-[#FE2C55] hover:bg-[#e5234b] flex items-center gap-1 text-xs font-bold text-white cursor-pointer"
      >
        <StopCircle className="h-4 w-4" /> End
      </button>
    </div>
  );
}

export default function LiveRoomView({ stream, user, setUser, isHost, onClose, onEnded }) {
  const chatEndRef = useRef(null);
  const [livekitConfig, setLivekitConfig] = useState(null);
  const [tokenLoading, setTokenLoading] = useState(true);
  const [connError, setConnError] = useState(null);

  const [viewerCount, setViewerCount] = useState(stream.viewerCount || 1);
  const [likesCount, setLikesCount] = useState(stream.likesCount || 0);
  const [comments, setComments] = useState([]);
  const [commentText, setCommentText] = useState("");
  const [showGifts, setShowGifts] = useState(false);
  const [giftBanner, setGiftBanner] = useState(null);
  const [hearts, setHearts] = useState([]);

  // Fetch server-signed LiveKit AccessToken + join stream in MongoDB
  useEffect(() => {
    let active = true;
    async function joinAndConnect() {
      setTokenLoading(true);
      setConnError(null);
      try {
        if (user) {
          fetch(`/api/live/${stream._id}/join`, { method: "POST" })
            .then((r) => (r.ok ? r.json() : null))
            .then((d) => {
              if (active && d?.viewerCount) setViewerCount(d.viewerCount);
            })
            .catch(() => {});
        }

        const res = await fetch("/api/live/token", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ liveId: stream._id }),
        });
        const data = await res.json();
        if (!active) return;

        if (!res.ok || !data.configured) {
          setLivekitConfig({ configured: false, error: data.error || "LiveKit not configured" });
        } else {
          setLivekitConfig(data);
        }
      } catch (err) {
        if (active) setConnError(err.message);
      } finally {
        if (active) setTokenLoading(false);
      }
    }

    joinAndConnect();
    return () => {
      active = false;
      if (user && !isHost) {
        fetch(`/api/live/${stream._id}/leave`, { method: "POST" }).catch(() => {});
      }
    };
  }, [stream._id, user, isHost]);

  // Sync live comments & viewer count
  useEffect(() => {
    let active = true;
    async function sync() {
      try {
        const [cRes, sRes] = await Promise.all([
          fetch(`/api/live/${stream._id}/comments`),
          fetch(`/api/live/${stream._id}/statistics`),
        ]);
        if (!active) return;
        if (cRes.ok) {
          const cData = await cRes.json();
          setComments(cData.comments || []);
        }
        if (sRes.ok) {
          const sData = await sRes.json();
          if (sData.statistics) {
            setViewerCount(sData.statistics.viewerCount || 0);
            if (sData.statistics.status === "ended" && !isHost) {
              toast.info("This LIVE stream has ended");
              onEnded?.(sData.statistics);
            }
          }
        }
      } catch {}
    }
    sync();
    const id = setInterval(sync, 2000);
    return () => {
      active = false;
      clearInterval(id);
    };
  }, [stream._id, isHost, onEnded]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [comments.length]);

  const pinnedComment = comments.find((c) => c.isPinned);

  async function handleSendComment(e) {
    e.preventDefault();
    if (!user) {
      toast.info("Log in to send comments");
      return;
    }
    const clean = commentText.trim();
    if (!clean) return;
    setCommentText("");
    try {
      const res = await fetch(`/api/live/${stream._id}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: clean }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not send comment");
      setComments((prev) => [...prev, data.comment]);
    } catch (err) {
      toast.error(err.message);
    }
  }

  async function handleModerateComment(commentId, action) {
    const res = await fetch(`/api/live/${stream._id}/comments`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ commentId, action }),
    });
    if (res.ok) {
      if (action === "delete") {
        setComments((prev) => prev.filter((c) => c._id !== commentId));
        toast.success("Comment removed");
      } else {
        setComments((prev) => prev.map((c) => ({ ...c, isPinned: c._id === commentId })));
        toast.success("Comment pinned");
      }
    }
  }

  async function handleSendGift(gift) {
    if (!user) {
      toast.info("Log in to send gifts");
      return;
    }
    try {
      const res = await fetch(`/api/live/${stream._id}/gifts`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ giftKey: gift.key, quantity: 1 }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not send gift");
      if (data.comment) setComments((prev) => [...prev, data.comment]);
      if (typeof data.coinsBalance === "number") {
        setUser({ ...user, coinsBalance: data.coinsBalance });
      }
      setGiftBanner({ sender: user.username, gift });
      setTimeout(() => setGiftBanner(null), 3000);
      setShowGifts(false);
    } catch (err) {
      toast.error(err.message);
    }
  }

  function handleLike() {
    setLikesCount((c) => c + 1);
    const id = `${Date.now()}-${Math.random()}`;
    setHearts((prev) => [...prev.slice(-8), id]);
    setTimeout(() => setHearts((prev) => prev.filter((h) => h !== id)), 1000);
    fetch(`/api/live/${stream._id}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "like" }),
    }).catch(() => {});
  }

  async function handleEndLive() {
    const res = await fetch("/api/live/end", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ liveId: stream._id }),
    });
    const data = await res.json();
    if (res.ok && data.summary) {
      onEnded?.(data.summary);
    } else {
      onClose();
    }
  }

  async function handleReport() {
    if (!user) return toast.info("Log in to report");
    const res = await fetch(`/api/live/${stream._id}/report`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reason: "Inappropriate LIVE content" }),
    });
    if (res.ok) toast.success("Report submitted");
  }

  const roomContent = (
    <div className="relative w-full h-full sm:h-[92vh] sm:max-w-[460px] sm:rounded-3xl overflow-hidden bg-black border border-white/15 flex flex-col">
      {/* Live Video Area */}
      {livekitConfig?.configured ? (
        <>
          <LiveVideoStage stream={stream} isHost={isHost} />
          <RoomAudioRenderer />
        </>
      ) : (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-br from-[#8B5CF6]/20 via-[#0d0d0f] to-[#FE2C55]/20 p-6 text-center">
          <AlertTriangle className="h-10 w-10 text-amber-400 mb-3" />
          <h3 className="text-base font-bold text-white">LiveKit Cloud Not Configured</h3>
          <p className="text-xs text-zinc-300 mt-1.5 max-w-xs leading-relaxed">
            Real WebRTC video & audio streaming requires LiveKit. Add these 3 variables to your{" "}
            <code className="text-[#25F4EE]">.env.local</code> (or Vercel Environment Variables):
          </p>
          <pre className="mt-3 p-3 rounded-xl bg-black/70 border border-white/10 text-[11px] text-[#25F4EE] text-left">
{`LIVEKIT_URL=wss://...livekit.cloud
LIVEKIT_API_KEY=...
LIVEKIT_API_SECRET=...`}
          </pre>
          <p className="text-[11px] text-zinc-400 mt-2">
            Chat, likes, gifts, and room statistics are still live below.
          </p>
        </div>
      )}

      {/* Gradient overlays */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-black/75 to-transparent z-10" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-72 bg-gradient-to-t from-black/95 via-black/55 to-transparent z-10" />

      {/* Animated Gift Banner */}
      {giftBanner && (
        <div className="absolute top-20 left-3 z-30 px-4 py-2 rounded-full bg-gradient-to-r from-[#FE2C55] via-[#8B5CF6] to-[#25F4EE] text-white text-xs font-extrabold shadow-2xl animate-bounce flex items-center gap-2">
          <span className="text-xl">{giftBanner.gift.emoji}</span>
          @{giftBanner.sender} sent {giftBanner.gift.name}!
        </div>
      )}

      {/* Floating Hearts */}
      {hearts.map((id) => (
        <div
          key={id}
          className="pointer-events-none absolute right-6 bottom-24 z-30 animate-heart-burst"
        >
          <Heart className="h-8 w-8 text-[#FE2C55] fill-[#FE2C55]" />
        </div>
      ))}

      {/* Top Header */}
      <div className="relative z-20 flex items-center justify-between px-3.5 pt-4 gap-2">
        <div className="flex items-center gap-2 bg-black/55 backdrop-blur-md rounded-full pl-1.5 pr-3 py-1 border border-white/10 min-w-0">
          <div className="h-8 w-8 rounded-full overflow-hidden bg-zinc-800 flex items-center justify-center text-xs font-bold shrink-0">
            {stream.host?.avatar ? (
              <img src={stream.host.avatar} alt="" className="h-full w-full object-cover" />
            ) : (
              getInitials(stream.host?.displayName || stream.host?.username)
            )}
          </div>
          <div className="min-w-0 leading-tight">
            <p className="text-xs font-bold text-white flex items-center gap-1 truncate">
              @{stream.host?.username || "host"}
              {stream.host?.isVerified && <BadgeCheck className="h-3.5 w-3.5 text-[#25F4EE] shrink-0" />}
            </p>
            <p className="text-[10px] text-zinc-300 flex items-center gap-1">
              <Heart className="h-2.5 w-2.5 text-[#FE2C55] fill-[#FE2C55]" />
              {formatCompactNumber(likesCount)}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <span className="px-2 py-0.5 rounded-full bg-[#FE2C55] text-[10px] font-bold text-white">
            LIVE
          </span>
          <span className="px-2.5 py-0.5 rounded-full bg-black/55 text-xs font-semibold text-white flex items-center gap-1">
            <Users className="h-3 w-3" /> {formatCompactNumber(viewerCount)}
          </span>
          <button
            type="button"
            onClick={isHost ? handleEndLive : onClose}
            className="h-8 w-8 rounded-full bg-black/55 hover:bg-black/80 flex items-center justify-center text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Pinned comment */}
      {pinnedComment && (
        <div className="relative z-20 mx-3.5 mt-2 px-3 py-1.5 rounded-xl bg-[#8B5CF6]/70 backdrop-blur-md text-xs text-white flex items-center gap-1.5">
          <Pin className="h-3 w-3 shrink-0" />
          <span className="font-bold">@{pinnedComment.username}:</span>
          <span className="truncate">{pinnedComment.text}</span>
        </div>
      )}

      {/* Bottom Chat & Controls */}
      <div className="mt-auto relative z-20 p-3.5 space-y-2.5">
        <div className="max-h-48 overflow-y-auto no-scrollbar space-y-1.5">
          {comments.map((c) => (
            <div
              key={c._id}
              className={cn(
                "px-3 py-1.5 rounded-2xl text-xs max-w-[90%] backdrop-blur-sm flex items-start justify-between gap-2 group",
                c.type === "gift"
                  ? "bg-gradient-to-r from-[#FE2C55]/85 to-[#8B5CF6]/85 text-white font-bold"
                  : "bg-black/45 text-white"
              )}
            >
              <div>
                <span className="font-bold text-[#25F4EE] mr-1.5">@{c.username}</span>
                <span>{c.text}</span>
              </div>
              {isHost && (
                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleModerateComment(c._id, "pin")}
                    title="Pin"
                    className="text-zinc-300 hover:text-amber-300 cursor-pointer"
                  >
                    <Pin className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleModerateComment(c._id, "delete")}
                    title="Delete"
                    className="text-zinc-300 hover:text-[#FE2C55] cursor-pointer"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              )}
            </div>
          ))}
          <div ref={chatEndRef} />
        </div>

        {/* Gift Picker */}
        {showGifts && (
          <div className="rounded-2xl bg-[#161618]/95 backdrop-blur-md border border-white/10 p-3 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-white">Send Virtual Gift</span>
              <span className="text-[#25F4EE] font-semibold">
                Wallet: {formatCompactNumber(user?.coinsBalance || 0)} coins
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {GIFT_ITEMS.map((g) => (
                <button
                  key={g.key}
                  type="button"
                  onClick={() => handleSendGift(g)}
                  className="p-2 rounded-xl bg-white/5 hover:bg-[#FE2C55]/25 border border-white/5 text-center cursor-pointer transition-colors"
                >
                  <span className="text-xl block">{g.emoji}</span>
                  <span className="text-[11px] font-bold text-white">{g.name}</span>
                  <span className="text-[10px] text-[#25F4EE] block">{g.coinCost} coins</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Controls Bar */}
        <div className="flex items-center gap-2">
          <form onSubmit={handleSendComment} className="flex-1 flex items-center gap-1.5">
            <input
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              placeholder={stream.commentsEnabled === false ? "Comments disabled" : "Add comment..."}
              disabled={stream.commentsEnabled === false}
              className="flex-1 bg-black/60 backdrop-blur-md border border-white/15 rounded-full px-3.5 py-2 text-xs text-white placeholder:text-zinc-400 focus:outline-none focus:border-[#8B5CF6]"
            />
            <button
              type="submit"
              className="h-9 w-9 rounded-full bg-[#FE2C55] flex items-center justify-center text-white shrink-0 cursor-pointer"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>

          {isHost && livekitConfig?.configured ? (
            <HostMediaControls onEnd={handleEndLive} />
          ) : isHost ? (
            <button
              type="button"
              onClick={handleEndLive}
              className="h-9 px-3 rounded-full bg-[#FE2C55] text-xs font-bold text-white cursor-pointer"
            >
              End
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => setShowGifts((g) => !g)}
                className="h-9 w-9 rounded-full bg-gradient-to-br from-[#FE2C55] to-[#8B5CF6] flex items-center justify-center text-white shrink-0 cursor-pointer"
                title="Gifts"
              >
                <Gift className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={handleLike}
                className="h-9 w-9 rounded-full bg-black/60 border border-white/15 flex items-center justify-center text-[#FE2C55] shrink-0 cursor-pointer"
                title="Like"
              >
                <Heart className="h-4 w-4 fill-[#FE2C55]" />
              </button>
              <button
                type="button"
                onClick={handleReport}
                className="h-9 w-9 rounded-full bg-black/60 border border-white/15 flex items-center justify-center text-zinc-300 shrink-0 cursor-pointer"
                title="Report"
              >
                <Flag className="h-3.5 w-3.5" />
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="fixed inset-0 z-50 bg-black flex items-center justify-center sm:p-4">
      {tokenLoading ? (
        <div className="text-center space-y-2 text-white">
          <Radio className="h-10 w-10 text-[#8B5CF6] animate-pulse mx-auto" />
          <p className="text-sm font-semibold">Connecting to LiveKit room...</p>
        </div>
      ) : connError ? (
        <div className="max-w-sm rounded-2xl bg-[#191919] border border-white/10 p-6 text-center space-y-3">
          <p className="text-sm font-bold text-white">Could not connect</p>
          <p className="text-xs text-zinc-400">{connError}</p>
          <button onClick={onClose} className="px-4 py-2 rounded-xl bg-[#FE2C55] text-xs font-bold text-white cursor-pointer">
            Close
          </button>
        </div>
      ) : livekitConfig?.configured ? (
        <LiveKitRoom
          serverUrl={livekitConfig.url}
          token={livekitConfig.token}
          connect
          audio={false}
          video={Boolean(livekitConfig.isHost || livekitConfig.isGuest)}
          onConnected={async () => {
            toast.success("Connected to LiveKit room!");
          }}
          onError={(err) => {
            setConnError(err?.message || "Failed to connect to LiveKit Cloud");
          }}
          onMediaDeviceFailure={(failure) => {
            toast.error(`Camera/mic error: ${failure}`);
          }}
          onDisconnected={() => {
            if (!isHost) onClose();
          }}
        >
          {roomContent}
        </LiveKitRoom>
      ) : (
        roomContent
      )}
    </div>
  );
}
