import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import LiveStream from "@/models/LiveStream";
import LiveViewer from "@/models/LiveViewer";
import LiveGuest from "@/models/LiveGuest";
import { requireAuth } from "@/lib/session";
import { isValidObjectId } from "@/lib/utils";

export async function POST(req) {
  const { user, error } = await requireAuth();
  if (error) return error;

  try {
    const body = await req.json();
    const id = body.liveId || body.streamId;
    if (!id || !isValidObjectId(id)) {
      return NextResponse.json({ error: "Invalid liveId" }, { status: 400 });
    }

    await connectDB();
    const stream = await LiveStream.findById(id);
    if (!stream) return NextResponse.json({ error: "Stream not found" }, { status: 404 });

    if (String(stream.host) !== String(user._id) && !["admin", "moderator"].includes(user.role)) {
      return NextResponse.json({ error: "Forbidden: only the host can end this live stream" }, { status: 403 });
    }

    const endedAt = new Date();
    stream.status = "ended";
    stream.endedAt = endedAt;
    stream.viewerCount = 0;
    await stream.save();

    await Promise.all([
      LiveViewer.updateMany({ liveId: stream._id, isActive: true }, { $set: { isActive: false, leftAt: endedAt } }),
      LiveGuest.updateMany({ liveId: stream._id, status: { $in: ["invited", "requested", "accepted"] } }, { $set: { status: "removed" } }),
    ]);

    const durationSeconds = stream.startedAt
      ? Math.max(0, Math.round((endedAt.getTime() - new Date(stream.startedAt).getTime()) / 1000))
      : 0;

    return NextResponse.json({
      ok: true,
      summary: {
        liveId: String(stream._id),
        title: stream.title,
        totalViewers: stream.totalViewers || 0,
        peakViewers: stream.peakViewers || 0,
        totalComments: stream.totalComments || 0,
        totalGifts: stream.totalGifts || 0,
        giftsValueCoins: stream.giftsValueCoins || 0,
        newFollowersCount: stream.newFollowersCount || 0,
        durationSeconds,
        endedAt,
      },
    });
  } catch (err) {
    return NextResponse.json({ error: err?.message || "Failed to end stream" }, { status: 500 });
  }
}
