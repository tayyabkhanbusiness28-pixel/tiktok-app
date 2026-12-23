import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import User from "@/models/User";
import Video from "@/models/Video";
import Post from "@/models/Post";
import Comment from "@/models/Comment";
import Report from "@/models/Report";
import LiveStream from "@/models/LiveStream";
import Transaction from "@/models/Transaction";
import { requireRole } from "@/lib/session";

export async function GET() {
  const { error } = await requireRole(["admin", "moderator"]);
  if (error) return error;

  try {
    await connectDB();
    const [
      totalUsers,
      activeUsers,
      totalVideos,
      totalPosts,
      totalComments,
      openReports,
      liveStreams,
      revenueAgg,
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ isOnline: true }),
      Video.countDocuments(),
      Post.countDocuments(),
      Comment.countDocuments(),
      Report.countDocuments({ status: "open" }),
      LiveStream.countDocuments({ status: "live" }),
      Transaction.aggregate([
        { $match: { status: "completed" } },
        { $group: { _id: null, totalCents: { $sum: "$amountCents" } } },
      ]),
    ]);

    return NextResponse.json({
      metrics: {
        totalUsers,
        activeUsers,
        totalVideos,
        totalPosts,
        totalComments,
        openReports,
        liveStreams,
        revenueDollars: ((revenueAgg[0]?.totalCents || 0) / 100).toFixed(2),
      },
    });
  } catch (err) {
    return NextResponse.json({ error: err?.message || "Failed to load admin metrics" }, { status: 500 });
  }
}
