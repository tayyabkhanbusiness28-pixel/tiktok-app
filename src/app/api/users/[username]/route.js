import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import User from "@/models/User";
import Video from "@/models/Video";
import Follow from "@/models/Follow";
import SavedVideo from "@/models/SavedVideo";
import { getSessionUser } from "@/lib/session";

export async function GET(req, { params }) {
  try {
    const { username } = await params;
    await connectDB();
    const user = await User.findOne({ username: username.toLowerCase() })
      .select("name username displayName avatar image coverImage bio website isVerified isPrivate isOnline followersCount followingCount likesCount videosCount role createdAt")
      .lean();

    if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

    const sessionUser = await getSessionUser();
    const isOwner = sessionUser && String(sessionUser._id) === String(user._id);

    let isFollowing = false;
    if (sessionUser && !isOwner) {
      const rel = await Follow.findOne({ follower: sessionUser._id, following: user._id }).lean();
      isFollowing = Boolean(rel);
    }

    const videos = await Video.find({
      author: user._id,
      status: "published",
      ...(isOwner ? {} : { privacy: "public" }),
    })
      .sort({ createdAt: -1 })
      .limit(36)
      .lean();

    let savedVideos = [];
    if (isOwner) {
      const saves = await SavedVideo.find({ user: user._id })
        .populate({ path: "video", populate: { path: "author", select: "username displayName avatar" } })
        .sort({ createdAt: -1 })
        .limit(24)
        .lean();
      savedVideos = saves.map((s) => s.video).filter(Boolean);
    }

    return NextResponse.json({
      user: { ...user, _id: String(user._id), isFollowing, isOwner },
      videos: videos.map((v) => ({ ...v, _id: String(v._id) })),
      savedVideos: savedVideos.map((v) => ({ ...v, _id: String(v._id) })),
    });
  } catch (err) {
    return NextResponse.json({ error: err?.message || "Failed to load profile" }, { status: 500 });
  }
}
