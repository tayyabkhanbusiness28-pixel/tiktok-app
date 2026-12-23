import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Video from "@/models/Video";
import Follow from "@/models/Follow";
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

    const [iFollow, followsMe] = await Promise.all([
      Follow.find({ follower: user._id }).select("following").lean(),
      Follow.find({ following: user._id }).select("follower").lean(),
    ]);

    const iFollowSet = new Set(iFollow.map((f) => String(f.following)));
    const mutualIds = followsMe
      .map((f) => String(f.follower))
      .filter((id) => iFollowSet.has(id));

    if (mutualIds.length === 0) {
      return NextResponse.json({ videos: [], page, hasMore: false });
    }

    const videos = await Video.find({
      author: { $in: mutualIds },
      status: "published",
      privacy: { $in: ["public", "friends"] },
    })
      .populate("author", "name username displayName avatar image isVerified followersCount")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean();

    return NextResponse.json({
      videos: videos.map((v) => ({
        ...v,
        _id: String(v._id),
        author: v.author ? { ...v.author, _id: String(v.author._id), isFollowing: true } : null,
      })),
      page,
      hasMore: videos.length === limit,
    });
  } catch (err) {
    return NextResponse.json({ error: err?.message || "Failed to load friends feed" }, { status: 500 });
  }
}
