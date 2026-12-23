"use client";

import { useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  BadgeCheck,
  UserPlus,
  Check,
  MessageCircle,
  Share2,
  Grid3x3,
  Bookmark,
  Play,
  Settings,
  Camera,
  Loader2,
  Trash2,
} from "lucide-react";
import AppShell from "@/components/layout/AppShell";
import { formatCompactNumber, getInitials, isImageUrl } from "@/lib/utils";
import { useAppStore } from "@/store/useAppStore";
import { toast } from "sonner";

export default function ProfilePage() {
  const { username } = useParams();
  const router = useRouter();
  const currentUser = useAppStore((s) => s.user);
  const setUser = useAppStore((s) => s.setUser);
  const avatarInputRef = useRef(null);
  const coverInputRef = useRef(null);
  const [profile, setProfile] = useState(null);
  const [videos, setVideos] = useState([]);
  const [savedVideos, setSavedVideos] = useState([]);
  const [tab, setTab] = useState("videos");
  const [loading, setLoading] = useState(true);
  const [uploadingKind, setUploadingKind] = useState(null);

  useEffect(() => {
    if (!username) return;
    setLoading(true);
    fetch(`/api/users/${encodeURIComponent(username)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.user) {
          setProfile(data.user);
          setVideos(data.videos || []);
          setSavedVideos(data.savedVideos || []);
        } else {
          setProfile(null);
        }
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [username]);

  async function handleFollow() {
    if (!currentUser) {
      toast.info("Log in to follow creators");
      return;
    }
    const next = !profile.isFollowing;
    setProfile((p) => ({
      ...p,
      isFollowing: next,
      followersCount: Math.max(0, (p.followersCount || 0) + (next ? 1 : -1)),
    }));
    const res = await fetch("/api/users/follow", {
      method: next ? "POST" : "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ targetUserId: profile._id }),
    });
    if (!res.ok) toast.error("Could not update follow");
  }

  async function handleMessage() {
    if (!currentUser) {
      toast.info("Log in to send messages");
      return;
    }
    const res = await fetch("/api/conversations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ participantId: profile._id }),
    });
    if (res.ok) router.push("/inbox");
    else toast.error("Could not open conversation");
  }

  async function handleImageUpload(file, kind) {
    if (!file) return;
    setUploadingKind(kind);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("kind", kind);
      const res = await fetch("/api/users/avatar", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Upload failed");
      setProfile((p) => ({
        ...p,
        ...(kind === "cover" ? { coverImage: data.url } : { avatar: data.url, image: data.url }),
      }));
      if (data.user) setUser(data.user);
      toast.success(kind === "cover" ? "Cover image updated!" : "Profile image updated!");
    } catch (err) {
      toast.error(err.message);
    } finally {
      setUploadingKind(null);
    }
  }

  if (loading) {
    return (
      <AppShell>
        <div className="max-w-4xl mx-auto space-y-6">
          <div className="h-44 rounded-2xl skeleton-shimmer" />
          <div className="grid grid-cols-3 gap-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="aspect-[9/16] rounded-xl skeleton-shimmer" />
            ))}
          </div>
        </div>
      </AppShell>
    );
  }

  if (!profile) {
    return (
      <AppShell>
        <div className="max-w-md mx-auto py-20 text-center space-y-3">
          <h1 className="text-2xl font-bold text-white">Profile not found</h1>
          <p className="text-sm text-zinc-400">@{username} doesn&apos;t exist on VibeSphere yet.</p>
          <Link href="/for-you" className="inline-block px-5 py-2 rounded-xl bg-[#FE2C55] text-white text-sm font-semibold">
            Back to feed
          </Link>
        </div>
      </AppShell>
    );
  }

  async function handleDeleteVideo(e, videoId) {
    e.preventDefault();
    e.stopPropagation();
    if (!window.confirm("Delete this post permanently?")) return;
    try {
      const res = await fetch(`/api/videos/${videoId}`, { method: "DELETE" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Could not delete");
      setVideos((prev) => prev.filter((v) => String(v._id) !== String(videoId)));
      setSavedVideos((prev) => prev.filter((v) => String(v._id) !== String(videoId)));
      toast.success("Post deleted");
    } catch (err) {
      toast.error(err.message);
    }
  }

  const canDelete = profile?.isOwner || ["admin", "moderator"].includes(currentUser?.role);
  const gridItems = tab === "saved" ? savedVideos : videos;

  return (
    <AppShell>
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Profile Header */}
        <section className="rounded-2xl bg-[#111111] border border-white/10 overflow-hidden">
          <div className="relative h-32 sm:h-44 bg-gradient-to-r from-[#FE2C55]/30 via-[#8B5CF6]/30 to-[#25F4EE]/30 overflow-hidden">
            {profile.coverImage && (
              <img src={profile.coverImage} alt="Cover" className="h-full w-full object-cover" />
            )}
            {profile.isOwner && (
              <>
                <input
                  ref={coverInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  className="hidden"
                  onChange={(e) => {
                    handleImageUpload(e.target.files?.[0], "cover");
                    e.target.value = "";
                  }}
                />
                <button
                  type="button"
                  onClick={() => coverInputRef.current?.click()}
                  disabled={uploadingKind === "cover"}
                  className="absolute top-3 right-3 px-3 py-1.5 rounded-xl bg-black/60 hover:bg-black/80 backdrop-blur-md border border-white/15 text-xs font-semibold text-white flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  {uploadingKind === "cover" ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Camera className="h-3.5 w-3.5" />
                  )}
                  Change cover
                </button>
              </>
            )}
          </div>
          <div className="px-6 pb-6 -mt-12 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="flex items-end gap-4">
                <div className="relative shrink-0 group">
                  <div className="h-24 w-24 rounded-full overflow-hidden border-4 border-[#111111] bg-[#191919] flex items-center justify-center text-2xl font-bold">
                    {profile.avatar ? (
                      <img src={profile.avatar} alt={profile.username} className="h-full w-full object-cover" />
                    ) : (
                      getInitials(profile.displayName || profile.name)
                    )}
                  </div>
                  {profile.isOwner && (
                    <>
                      <input
                        ref={avatarInputRef}
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/gif"
                        className="hidden"
                        onChange={(e) => {
                          handleImageUpload(e.target.files?.[0], "avatar");
                          e.target.value = "";
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => avatarInputRef.current?.click()}
                        disabled={uploadingKind === "avatar"}
                        title="Change profile image"
                        className="absolute bottom-0 right-0 h-8 w-8 rounded-full bg-[#FE2C55] hover:bg-[#e5234b] border-2 border-[#111111] flex items-center justify-center text-white shadow-lg transition-transform hover:scale-105 cursor-pointer"
                      >
                        {uploadingKind === "avatar" ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Camera className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </>
                  )}
                </div>
                <div className="pb-1">
                  <h1 className="text-xl font-bold text-white flex items-center gap-1.5">
                    {profile.displayName || profile.name}
                    {profile.isVerified && <BadgeCheck className="h-5 w-5 text-[#25F4EE]" />}
                  </h1>
                  <p className="text-sm text-zinc-400">@{profile.username}</p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {profile.isOwner ? (
                  <Link
                    href="/settings"
                    className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-white text-sm font-semibold flex items-center gap-1.5"
                  >
                    <Settings className="h-4 w-4" /> Edit profile
                  </Link>
                ) : (
                  <>
                    <button
                      onClick={handleFollow}
                      className={
                        profile.isFollowing
                          ? "px-5 py-2 rounded-xl bg-white/10 text-white text-sm font-semibold flex items-center gap-1.5 cursor-pointer"
                          : "px-5 py-2 rounded-xl bg-[#FE2C55] hover:bg-[#e5234b] text-white text-sm font-semibold flex items-center gap-1.5 cursor-pointer"
                      }
                    >
                      {profile.isFollowing ? <><Check className="h-4 w-4" /> Following</> : <><UserPlus className="h-4 w-4" /> Follow</>}
                    </button>
                    <button
                      onClick={handleMessage}
                      className="px-4 py-2 rounded-xl bg-[#191919] border border-white/10 text-white text-sm font-semibold flex items-center gap-1.5 hover:bg-white/10 cursor-pointer"
                    >
                      <MessageCircle className="h-4 w-4" /> Message
                    </button>
                  </>
                )}
                <button
                  onClick={() => {
                    navigator.clipboard?.writeText(window.location.href);
                    toast.success("Profile link copied");
                  }}
                  className="h-10 w-10 rounded-xl bg-[#191919] border border-white/10 flex items-center justify-center text-white hover:bg-white/10 cursor-pointer"
                  aria-label="Share profile"
                >
                  <Share2 className="h-4 w-4" />
                </button>
              </div>
            </div>

            {profile.bio && <p className="text-sm text-zinc-200 max-w-2xl">{profile.bio}</p>}

            <div className="flex items-center gap-6 text-sm">
              <span>
                <strong className="text-white">{formatCompactNumber(profile.followingCount)}</strong>{" "}
                <span className="text-zinc-400">Following</span>
              </span>
              <span>
                <strong className="text-white">{formatCompactNumber(profile.followersCount)}</strong>{" "}
                <span className="text-zinc-400">Followers</span>
              </span>
              <span>
                <strong className="text-white">{formatCompactNumber(profile.likesCount)}</strong>{" "}
                <span className="text-zinc-400">Likes</span>
              </span>
            </div>
          </div>
        </section>

        {/* Tabs */}
        <div className="flex items-center gap-6 border-b border-white/10 px-2">
          <button
            onClick={() => setTab("videos")}
            className={`pb-3 text-sm font-bold flex items-center gap-1.5 border-b-2 transition-colors cursor-pointer ${
              tab === "videos" ? "border-white text-white" : "border-transparent text-zinc-400"
            }`}
          >
            <Grid3x3 className="h-4 w-4" /> Videos ({videos.length})
          </button>
          {profile.isOwner && (
            <button
              onClick={() => setTab("saved")}
              className={`pb-3 text-sm font-bold flex items-center gap-1.5 border-b-2 transition-colors cursor-pointer ${
                tab === "saved" ? "border-white text-white" : "border-transparent text-zinc-400"
              }`}
            >
              <Bookmark className="h-4 w-4" /> Saved ({savedVideos.length})
            </button>
          )}
        </div>

        {/* Grid */}
        {gridItems.length === 0 ? (
          <div className="rounded-2xl bg-[#111111] border border-white/10 p-12 text-center text-sm text-zinc-400">
            No {tab} to display yet.
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {gridItems.map((v) => (
              <Link
                key={v._id}
                href={`/for-you?video=${v._id}`}
                className="relative aspect-[9/16] rounded-xl overflow-hidden bg-[#191919] border border-white/8 group"
              >
                {v.thumbnailUrl || isImageUrl(v.videoUrl) ? (
                  <img
                    src={v.thumbnailUrl || v.videoUrl}
                    alt={v.caption}
                    className="h-full w-full object-cover group-hover:scale-105 transition-transform"
                  />
                ) : (
                  <video src={v.videoUrl} muted playsInline preload="metadata" className="h-full w-full object-cover" />
                )}
                <div className="absolute bottom-2 left-2 flex items-center gap-1 text-xs font-semibold text-white drop-shadow">
                  <Play className="h-3.5 w-3.5 fill-white" /> {formatCompactNumber(v.viewsCount)}
                </div>
                {tab === "videos" && canDelete && (
                  <button
                    type="button"
                    onClick={(e) => handleDeleteVideo(e, v._id)}
                    title="Delete post"
                    className="absolute top-2 right-2 h-8 w-8 rounded-full bg-black/70 hover:bg-[#FE2C55] border border-white/15 flex items-center justify-center text-white opacity-90 sm:opacity-0 sm:group-hover:opacity-100 transition-all cursor-pointer z-10"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </Link>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
