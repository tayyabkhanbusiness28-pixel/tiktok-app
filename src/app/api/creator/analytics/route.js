import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Video from "@/models/Video";
import { requireAuth } from "@/lib/session";

export async function GET() {
  const { user, error } = await requireAuth();
  if (error) return error;

  try {
    await connectDB();
    const videos = await Video.find({ author: user._id }).sort({ createdAt: -1 }).lean();

    const totals = videos.reduce(
      (acc, v) => {
        acc.views += v.viewsCount || 0;
        acc.likes += v.likesCount || 0;
        acc.comments += v.commentsCount || 0;
        acc.shares += v.sharesCount || 0;
        acc.watchTime += v.watchTimeSeconds || 0;
        acc.completionSum += v.completionRate || 0;
        return acc;
      },
      { views: 0, likes: 0, comments: 0, shares: 0, watchTime: 0, completionSum: 0 }
    );

    const avgCompletion = videos.length ? Math.round((totals.completionSum / videos.length) * 100) : 0;

    return NextResponse.json({
      summary: {
        totalVideos: videos.length,
        totalViews: totals.views,
        totalLikes: totals.likes,
        totalComments: totals.comments,
        totalShares: totals.shares,
        watchTimeMinutes: Math.round(totals.watchTime / 60),
        avgCompletionRate: avgCompletion,
        followersCount: user.followersCount || 0,
        earningsDollars: ((user.earningsCents || 0) / 100).toFixed(2),
      },
      topVideos: [...videos]
        .sort((a, b) => (b.viewsCount || 0) - (a.viewsCount || 0))
        .slice(0, 10)
        .map((v) => ({ ...v, _id: String(v._id) })),
    });
  } catch (err) {
    return NextResponse.json({ error: err?.message }, { status: 500 });
  }
}
