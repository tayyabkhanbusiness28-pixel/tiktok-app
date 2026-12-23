"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Hls from "hls.js";
import {
  Heart,
  MessageCircle,
  Bookmark,
  Share2,
  Music2,
  Volume2,
  VolumeX,
  Play,
  Plus,
  Check,
  BadgeCheck,
  Languages,
  Repeat2,
} from "lucide-react";
import { cn, formatCompactNumber, getInitials, isImageUrl } from "@/lib/utils";
import { useAppStore } from "@/store/useAppStore";
import { toast } from "sonner";

export default function VideoCard({ video, isActive, shouldPreload, onEnded }) {
  const videoRef = useRef(null);
  const audioRef = useRef(null);
  const hlsRef = useRef(null);
  const lastTapRef = useRef(0);
  const viewRecordedRef = useRef(false);

  const user = useAppStore((s) => s.user);
  const isMuted = useAppStore((s) => s.isMuted);
  const toggleMuted = useAppStore((s) => s.toggleMuted);
  const openComments = useAppStore((s) => s.openComments);
  const openShare = useAppStore((s) => s.openShare);

  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [liked, setLiked] = useState(Boolean(video.isLiked));
  const [likesCount, setLikesCount] = useState(Number(video.likesCount || 0));
  const [bookmarked, setBookmarked] = useState(Boolean(video.isBookmarked));
  const [bookmarksCount, setBookmarksCount] = useState(Number(video.bookmarksCount || 0));
  const [following, setFollowing] = useState(Boolean(video.author?.isFollowing));
  const [hearts, setHearts] = useState([]);
  const [showTranslated, setShowTranslated] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [repostedBy, setRepostedBy] = useState(Array.isArray(video.repostedBy) ? video.repostedBy : []);

  // Listen for live repost updates from ShareModal
  useEffect(() => {
    function onRepost(e) {
      if (e.detail && String(e.detail.videoId) === String(video._id)) {
        setRepostedBy(e.detail.repostedBy || []);
      }
    }
    window.addEventListener("vibesphere:repost", onRepost);
    return () => window.removeEventListener("vibesphere:repost", onRepost);
  }, [video._id]);

  const isImagePost = isImageUrl(video.videoUrl) && !video.hlsUrl;

  // Sync attached sound track (works for both image posts and videos!)
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !video.soundUrl) return;
    audio.muted = isMuted;
    if (isActive && isPlaying) {
      audio.play().catch(() => {});
    } else {
      audio.pause();
    }
  }, [isActive, isPlaying, isMuted, video.soundUrl]);

  // Attach HLS or native MP4 stream
  useEffect(() => {
    if (isImagePost) {
      setIsLoading(false);
      return;
    }
    const el = videoRef.current;
    if (!el) return;

    const src = video.hlsUrl || video.videoUrl;
    if (!src) return;

    if (video.hlsUrl && video.hlsUrl.endsWith(".m3u8") && Hls.isSupported()) {
      const hls = new Hls({ enableWorker: true });
      hls.loadSource(video.hlsUrl);
      hls.attachMedia(el);
      hlsRef.current = hls;
      return () => {
        hls.destroy();
        hlsRef.current = null;
      };
    } else {
      el.src = src;
    }
  }, [video.hlsUrl, video.videoUrl]);

  // Play only when active
  useEffect(() => {
    if (isImagePost) {
      setIsPlaying(Boolean(isActive));
      if (isActive && !viewRecordedRef.current && video._id && /^[a-fA-F0-9]{24}$/.test(video._id)) {
        viewRecordedRef.current = true;
        fetch(`/api/videos/${video._id}/view`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ watchSeconds: 3 }),
        }).catch(() => {});
      }
      return;
    }

    const el = videoRef.current;
    if (!el) return;
    el.muted = isMuted;

    if (isActive) {
      el.play()
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false));

      if (!viewRecordedRef.current && video._id && /^[a-fA-F0-9]{24}$/.test(video._id)) {
        viewRecordedRef.current = true;
        fetch(`/api/videos/${video._id}/view`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ watchSeconds: 3 }),
        }).catch(() => {});
      }
    } else {
      el.pause();
      setIsPlaying(false);
    }
  }, [isActive, isMuted, isImagePost, video._id]);

  function togglePlay() {
    if (isImagePost) {
      const next = !isPlaying;
      setIsPlaying(next);
      const audio = audioRef.current;
      if (audio) {
        if (next) audio.play().catch(() => {});
        else audio.pause();
      }
      return;
    }

    const el = videoRef.current;
    if (!el) return;
    if (el.paused) {
      el.play().then(() => setIsPlaying(true)).catch(() => {});
      audioRef.current?.play().catch(() => {});
    } else {
      el.pause();
      audioRef.current?.pause();
      setIsPlaying(false);
    }
  }

  function handleVideoTap(e) {
    const now = Date.now();
    const isDoubleTap = now - lastTapRef.current < 280;
    lastTapRef.current = now;

    if (isDoubleTap) {
      const rect = e.currentTarget.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const id = `${now}-${Math.random()}`;
      setHearts((prev) => [...prev, { id, x, y }]);
      setTimeout(() => setHearts((prev) => prev.filter((h) => h.id !== id)), 900);
      if (!liked) handleLike();
    } else {
      togglePlay();
    }
  }

  async function handleLike() {
    if (!user) {
      toast.info("Log in to like videos");
      return;
    }
    const next = !liked;
    setLiked(next);
    setLikesCount((c) => Math.max(0, c + (next ? 1 : -1)));
    try {
      const res = await fetch(`/api/videos/${video._id}/like`, { method: "POST" });
      if (!res.ok) throw new Error();
      const data = await res.json();
      setLiked(data.liked);
      setLikesCount(data.likesCount);
    } catch {
      setLiked(!next);
      setLikesCount((c) => Math.max(0, c + (next ? -1 : 1)));
      toast.error("Could not update like");
    }
  }

  async function handleBookmark() {
    if (!user) {
      toast.info("Log in to save videos");
      return;
    }
    const next = !bookmarked;
    setBookmarked(next);
    setBookmarksCount((c) => Math.max(0, c + (next ? 1 : -1)));
    try {
      const res = await fetch(`/api/videos/${video._id}/bookmark`, { method: "POST" });
      if (!res.ok) throw new Error();
      const data = await res.json();
      setBookmarked(data.bookmarked);
      setBookmarksCount(data.bookmarksCount);
      toast.success(data.bookmarked ? "Saved to bookmarks" : "Removed from bookmarks");
    } catch {
      setBookmarked(!next);
      setBookmarksCount((c) => Math.max(0, c + (next ? -1 : 1)));
      toast.error("Could not update bookmark");
    }
  }

  async function handleFollow() {
    if (!user) {
      toast.info("Log in to follow creators");
      return;
    }
    const authorId = video.author?._id;
    if (!authorId) return;
    const next = !following;
    setFollowing(next);
    try {
      const res = await fetch("/api/users/follow", {
        method: next ? "POST" : "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetUserId: authorId }),
      });
      if (!res.ok) throw new Error();
      toast.success(next ? `Following @${video.author.username}` : `Unfollowed @${video.author.username}`);
    } catch {
      setFollowing(!next);
      toast.error("Could not update follow");
    }
  }

  const author = video.author || { username: "creator", displayName: "VibeSphere Creator" };

  return (
    <div className="relative h-full w-full flex items-center justify-center bg-black snap-start snap-always select-none">
      {/* Centered 9:16 video stage */}
      <div className="relative h-full w-full md:h-[calc(100vh-2rem)] md:max-w-[440px] md:rounded-2xl overflow-hidden bg-[#111111] shadow-2xl shadow-black">
        {video.soundUrl && (
          <audio ref={audioRef} src={video.soundUrl} loop muted={isMuted} preload="auto" />
        )}

        {isImagePost ? (
          <img
            src={video.videoUrl}
            alt={video.title || video.caption}
            onClick={handleVideoTap}
            className="h-full w-full object-cover cursor-pointer"
          />
        ) : (
          <video
            ref={videoRef}
            poster={video.thumbnailUrl || undefined}
            loop={!onEnded}
            playsInline
            muted={isMuted}
            preload={isActive ? "auto" : shouldPreload ? "metadata" : "none"}
            onLoadedData={() => setIsLoading(false)}
            onWaiting={() => setIsLoading(true)}
            onPlaying={() => {
              setIsLoading(false);
              setIsPlaying(true);
            }}
            onError={() => {
              setIsLoading(false);
              setHasError(true);
            }}
            onTimeUpdate={(e) => {
              const el = e.currentTarget;
              if (el.duration > 0) {
                setProgress((el.currentTime / el.duration) * 100);
              }
            }}
            onEnded={() => {
              if (onEnded) onEnded();
            }}
            onClick={handleVideoTap}
            className="h-full w-full object-cover cursor-pointer"
          />
        )}

        {/* Fallback cover if video stream fails */}
        {hasError && video.thumbnailUrl && (
          <img
            src={video.thumbnailUrl}
            alt={video.title || video.caption}
            onClick={handleVideoTap}
            className="absolute inset-0 h-full w-full object-cover cursor-pointer"
          />
        )}

        {/* Top & bottom subtle gradient readability scrims */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-black/70 to-transparent" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-56 bg-gradient-to-t from-black/85 via-black/40 to-transparent" />

        {/* Loading spinner */}
        {isLoading && isActive && !hasError && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div className="h-10 w-10 rounded-full border-2 border-white/20 border-t-[#FE2C55] animate-spin" />
          </div>
        )}

        {/* Paused play indicator (videos AND image posts with sound) */}
        {!isPlaying && !isLoading && (!isImagePost || Boolean(video.soundUrl)) && (
          <button
            onClick={togglePlay}
            className="absolute inset-0 flex items-center justify-center bg-black/15 cursor-pointer"
            aria-label="Play video"
          >
            <div className="h-16 w-16 rounded-full bg-black/50 backdrop-blur-sm flex items-center justify-center border border-white/15">
              <Play className="h-8 w-8 text-white fill-white ml-1" />
            </div>
          </button>
        )}

        {/* Double-tap heart burst animations */}
        {hearts.map((h) => (
          <div
            key={h.id}
            style={{ left: h.x, top: h.y }}
            className="pointer-events-none absolute animate-heart-burst z-30"
          >
            <Heart className="h-24 w-24 text-[#FE2C55] fill-[#FE2C55] drop-shadow-2xl" />
          </div>
        ))}

        {/* Right-side vertical interaction rail */}
        <div className="absolute right-2.5 bottom-20 md:bottom-6 z-20 flex flex-col items-center gap-4">
          {/* Creator avatar + follow button */}
          <div className="relative mb-1">
            <Link
              href={`/profile/${author.username}`}
              className="block h-12 w-12 rounded-full overflow-hidden border-2 border-white bg-[#191919] shadow-lg"
            >
              {author.avatar || author.image ? (
                <img
                  src={author.avatar || author.image}
                  alt={author.username}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="h-full w-full flex items-center justify-center text-sm font-bold">
                  {getInitials(author.displayName || author.username)}
                </div>
              )}
            </Link>
            {user?._id !== author._id && (
              <button
                onClick={handleFollow}
                aria-label={following ? "Unfollow" : "Follow"}
                className={cn(
                  "absolute -bottom-2 left-1/2 -translate-x-1/2 h-5 w-5 rounded-full flex items-center justify-center transition-transform hover:scale-110 cursor-pointer",
                  following ? "bg-white text-black" : "bg-[#FE2C55] text-white"
                )}
              >
                {following ? <Check className="h-3 w-3 stroke-[3]" /> : <Plus className="h-3 w-3 stroke-[3]" />}
              </button>
            )}
          </div>

          {/* Like */}
          <button
            onClick={handleLike}
            className="flex flex-col items-center gap-1 group cursor-pointer"
          >
            <div className="h-11 w-11 rounded-full bg-black/35 backdrop-blur-sm flex items-center justify-center group-hover:scale-110 transition-transform">
              <Heart
                className={cn(
                  "h-6 w-6 transition-colors",
                  liked ? "text-[#FE2C55] fill-[#FE2C55]" : "text-white"
                )}
              />
            </div>
            <span className="text-[11px] font-semibold text-white drop-shadow">
              {formatCompactNumber(likesCount)}
            </span>
          </button>

          {/* Comment */}
          <button
            onClick={() => openComments(video._id)}
            className="flex flex-col items-center gap-1 group cursor-pointer"
          >
            <div className="h-11 w-11 rounded-full bg-black/35 backdrop-blur-sm flex items-center justify-center group-hover:scale-110 transition-transform">
              <MessageCircle className="h-6 w-6 text-white fill-white/10" />
            </div>
            <span className="text-[11px] font-semibold text-white drop-shadow">
              {formatCompactNumber(video.commentsCount || 0)}
            </span>
          </button>

          {/* Bookmark */}
          <button
            onClick={handleBookmark}
            className="flex flex-col items-center gap-1 group cursor-pointer"
          >
            <div className="h-11 w-11 rounded-full bg-black/35 backdrop-blur-sm flex items-center justify-center group-hover:scale-110 transition-transform">
              <Bookmark
                className={cn(
                  "h-6 w-6 transition-colors",
                  bookmarked ? "text-[#25F4EE] fill-[#25F4EE]" : "text-white"
                )}
              />
            </div>
            <span className="text-[11px] font-semibold text-white drop-shadow">
              {formatCompactNumber(bookmarksCount)}
            </span>
          </button>

          {/* Share */}
          <button
            onClick={() => openShare(video)}
            className="flex flex-col items-center gap-1 group cursor-pointer"
          >
            <div className="h-11 w-11 rounded-full bg-black/35 backdrop-blur-sm flex items-center justify-center group-hover:scale-110 transition-transform">
              <Share2 className="h-6 w-6 text-white" />
            </div>
            <span className="text-[11px] font-semibold text-white drop-shadow">
              {formatCompactNumber(video.sharesCount || 0)}
            </span>
          </button>

          {/* Spinning Sound Artwork Disc */}
          <Link
            href={`/sounds/detail?title=${encodeURIComponent(video.soundTitle || "Original Sound")}&artist=${encodeURIComponent(video.soundArtist || author.displayName || author.username)}`}
            className={cn(
              "mt-1 h-11 w-11 rounded-full p-2 bg-gradient-to-tr from-zinc-900 via-zinc-700 to-zinc-900 border border-white/20 flex items-center justify-center shadow-lg",
              isPlaying && "animate-spin-slow"
            )}
            aria-label="View sound"
          >
            {video.soundArtwork ? (
              <img
                src={video.soundArtwork}
                alt={video.soundTitle || "Sound"}
                className="h-full w-full rounded-full object-cover"
              />
            ) : (
              <Music2 className="h-4 w-4 text-[#25F4EE]" />
            )}
          </Link>
        </div>

        {/* Bottom creator & caption overlay */}
        <div className="absolute left-3 right-16 bottom-20 md:bottom-5 z-20 space-y-1.5">
          {/* TikTok-style Repost badge right above @username — visible to everyone */}
          {repostedBy.length > 0 && (() => {
            const latest = repostedBy[repostedBy.length - 1];
            const isMe = user && String(latest?.user) === String(user._id);
            const others = repostedBy.length - 1;
            const text =
              others > 0
                ? `${isMe ? "You" : `@${latest?.username || "user"}`} +${others}`
                : "Repost";

            return (
              <div className="flex items-center gap-2">
                <div className="h-8 w-8 rounded-full overflow-hidden border border-white/25 bg-[#191919] shrink-0 flex items-center justify-center text-[10px] font-bold text-white shadow-md">
                  {latest?.avatar ? (
                    <img
                      src={latest.avatar}
                      alt={latest.username || "Reposter"}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    getInitials(latest?.username || "R")
                  )}
                </div>

                <button
                  type="button"
                  onClick={async (e) => {
                    e.stopPropagation();
                    if (!user) {
                      toast.info("Log in to repost videos");
                      return;
                    }
                    try {
                      const res = await fetch(`/api/videos/${video._id}/repost`, { method: "POST" });
                      const data = await res.json();
                      if (!res.ok) throw new Error(data.error || "Could not update repost");
                      setRepostedBy(data.repostedBy || []);
                      toast.success(data.reposted ? "Reposted!" : "Repost removed");
                    } catch (err) {
                      toast.error(err.message);
                    }
                  }}
                  title={isMe ? "Tap to remove your repost" : `Reposted by @${latest?.username || "user"}`}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-black/55 hover:bg-black/75 backdrop-blur-md text-xs font-bold text-white shadow-md transition-colors cursor-pointer"
                >
                  <Repeat2 className="h-4 w-4 text-white stroke-[2.25]" />
                  <span>{text}</span>
                </button>
              </div>
            );
          })()}

          <div className="flex items-center gap-1.5">
            <Link
              href={`/profile/${author.username}`}
              className="text-sm font-bold text-white hover:underline drop-shadow flex items-center gap-1"
            >
              @{author.username}
              {author.isVerified && <BadgeCheck className="h-4 w-4 text-[#25F4EE] fill-[#25F4EE]/20" />}
            </Link>
            <span className="text-xs text-zinc-300 truncate">• {author.displayName || author.name}</span>
          </div>

          <p className="text-sm text-white/95 leading-snug line-clamp-3 drop-shadow">
            {showTranslated ? `[Translated] ${video.caption}` : video.caption}
          </p>

          {video.hashtags?.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {video.hashtags.slice(0, 4).map((tag) => (
                <Link
                  key={tag}
                  href={`/explore?q=${encodeURIComponent(tag)}`}
                  className="text-xs font-semibold text-white hover:text-[#25F4EE] transition-colors"
                >
                  #{tag}
                </Link>
              ))}
            </div>
          )}

          <button
            onClick={() => setShowTranslated((s) => !s)}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-zinc-300 hover:text-white cursor-pointer"
          >
            <Languages className="h-3 w-3" />
            {showTranslated ? "Show original" : "See translation"}
          </button>

          {/* Sound ticker */}
          <Link
            href={`/sounds/detail?title=${encodeURIComponent(video.soundTitle || "Original Sound")}&artist=${encodeURIComponent(video.soundArtist || author.displayName || author.username)}`}
            className="flex items-center gap-2 pt-0.5 text-xs text-white/90 hover:text-[#25F4EE] transition-colors overflow-hidden max-w-[240px]"
          >
            <Music2 className="h-3.5 w-3.5 shrink-0 text-[#25F4EE]" />
            <div className="overflow-hidden whitespace-nowrap">
              <div className={cn("inline-flex gap-6", isPlaying && "animate-marquee")}>
                <span>
                  {video.soundTitle || "Original Sound"} — {video.soundArtist || author.displayName || author.username}
                </span>
                <span>
                  {video.soundTitle || "Original Sound"} — {video.soundArtist || author.displayName || author.username}
                </span>
              </div>
            </div>
          </Link>
        </div>

        {/* Thin video progress bar */}
        <div className="absolute bottom-16 md:bottom-0 left-0 right-0 h-[2.5px] bg-white/15 z-30">
          <div
            className="h-full bg-gradient-to-r from-[#FE2C55] via-[#8B5CF6] to-[#25F4EE] transition-all duration-100"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>
    </div>
  );
}
