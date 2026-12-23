import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Video from "@/models/Video";
import Follow from "@/models/Follow";
import Like from "@/models/Like";
import SavedVideo from "@/models/SavedVideo";
import { getSessionUser } from "@/lib/session";
import { rankForYouFeed } from "@/lib/recommendation";

export async function GET(req) {
  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const page = Math.max(1, Number(searchParams.get("page") || 1));
    const limit = Math.min(20, Math.max(1, Number(searchParams.get("limit") || 10)));
    const skip = (page - 1) * limit;

    const sessionUser = await getSessionUser();

    const videos = await Video.find({ status: "published", privacy: "public" })
      .populate("author", "name username displayName avatar image isVerified followersCount")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit * 2)
      .lean();

    let followingIds = [];
    let likedSet = new Set();
    let savedSet = new Set();

    if (sessionUser?._id) {
      const videoIds = videos.map((v) => v._id);
      const [follows, likes, saves] = await Promise.all([
        Follow.find({ follower: sessionUser._id }).select("following").lean(),
        Like.find({ user: sessionUser._id, targetType: "video", targetId: { $in: videoIds } })
          .select("targetId")
          .lean(),
        SavedVideo.find({ user: sessionUser._id, video: { $in: videoIds } })
          .select("video")
          .lean(),
      ]);
      followingIds = follows.map((f) => String(f.following));
      likedSet = new Set(likes.map((l) => String(l.targetId)));
      savedSet = new Set(saves.map((s) => String(s.video)));
    }

    const followingSet = new Set(followingIds);

    const ranked = rankForYouFeed(videos, {
      interests: sessionUser?.interests || [],
      followingIds,
    })
      .slice(0, limit)
      .map((v) => ({
        ...v,
        _id: String(v._id),
        author: v.author
          ? {
              ...v.author,
              _id: String(v.author._id),
              isFollowing: followingSet.has(String(v.author._id)),
            }
          : null,
        isLiked: likedSet.has(String(v._id)),
        isBookmarked: savedSet.has(String(v._id)),
      }));

    return NextResponse.json({
      videos: ranked,
      page,
      hasMore: videos.length >= limit,
    });
  } catch (err) {
    return NextResponse.json(
      { error: "Database unavailable or feed failed", details: err?.message, videos: [] },
      { status: 503 }
    );
  }
}
