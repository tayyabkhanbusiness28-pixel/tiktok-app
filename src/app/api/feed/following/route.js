import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Video from "@/models/Video";
import Follow from "@/models/Follow";
import Like from "@/models/Like";
import SavedVideo from "@/models/SavedVideo";
import { requireAuth } from "@/lib/session";

export async function GET(req) {
  const { user, error } = await requireAuth();
  if (error) return error;

  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const page = Math.max(1, Number(searchParams.get("page") || 1));
    const limit = Math.min(20, Math.max(1, Number(searchParams.get("limit") || 10)));
    const skip = (page - 1) * limit;

    const follows = await Follow.find({ follower: user._id }).select("following").lean();
    const followingIds = follows.map((f) => f.following);

    if (followingIds.length === 0) {
      return NextResponse.json({ videos: [], page, hasMore: false });
    }

    const videos = await Video.find({
      author: { $in: followingIds },
      status: "published",
      privacy: { $in: ["public", "friends"] },
    })
      .populate("author", "name username displayName avatar image isVerified followersCount")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean();

    const videoIds = videos.map((v) => v._id);
    const [likes, saves] = await Promise.all([
      Like.find({ user: user._id, targetType: "video", targetId: { $in: videoIds } }).lean(),
      SavedVideo.find({ user: user._id, video: { $in: videoIds } }).lean(),
    ]);
    const likedSet = new Set(likes.map((l) => String(l.targetId)));
    const savedSet = new Set(saves.map((s) => String(s.video)));

    return NextResponse.json({
      videos: videos.map((v) => ({
        ...v,
        _id: String(v._id),
        author: v.author ? { ...v.author, _id: String(v.author._id), isFollowing: true } : null,
        isLiked: likedSet.has(String(v._id)),
        isBookmarked: savedSet.has(String(v._id)),
      })),
      page,
      hasMore: videos.length === limit,
    });
  } catch (err) {
    return NextResponse.json({ error: err?.message || "Failed to load following feed" }, { status: 500 });
  }
}
