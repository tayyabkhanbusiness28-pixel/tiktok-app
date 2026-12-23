import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import LiveStream from "@/models/LiveStream";
import GiftTransaction from "@/models/GiftTransaction";
import LiveComment from "@/models/LiveComment";
import { isValidObjectId } from "@/lib/utils";

export async function GET(req, { params }) {
  try {
    const { id } = await params;
    if (!isValidObjectId(id)) return NextResponse.json({ error: "Invalid liveId" }, { status: 400 });

    await connectDB();
    const stream = await LiveStream.findById(id)
      .populate("host", "username displayName avatar isVerified")
      .lean();

    if (!stream) return NextResponse.json({ error: "Stream not found" }, { status: 404 });

    const [commentsCount, giftAgg] = await Promise.all([
      LiveComment.countDocuments({ liveId: id, isDeleted: false }),
      GiftTransaction.aggregate([
        { $match: { liveId: stream._id } },
        { $group: { _id: null, count: { $sum: "$quantity" }, coins: { $sum: "$totalCoins" } } },
      ]),
    ]);

    const endMs = stream.endedAt ? new Date(stream.endedAt).getTime() : Date.now();
    const startMs = stream.startedAt ? new Date(stream.startedAt).getTime() : endMs;

    return NextResponse.json({
      statistics: {
        liveId: String(stream._id),
        title: stream.title,
        status: stream.status,
        totalViewers: stream.totalViewers || 0,
        peakViewers: stream.peakViewers || 0,
        viewerCount: stream.viewerCount || 0,
        totalComments: Math.max(stream.totalComments || 0, commentsCount),
        totalGifts: Math.max(stream.totalGifts || 0, giftAgg[0]?.count || 0),
        giftsValueCoins: Math.max(stream.giftsValueCoins || 0, giftAgg[0]?.coins || 0),
        newFollowersCount: stream.newFollowersCount || 0,
        durationSeconds: Math.max(0, Math.round((endMs - startMs) / 1000)),
        recordingUrl: stream.recordingUrl || "",
      },
    });
  } catch (err) {
    return NextResponse.json({ error: err?.message || "Failed to load statistics" }, { status: 500 });
  }
}
