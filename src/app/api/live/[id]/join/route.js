import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import LiveStream from "@/models/LiveStream";
import LiveViewer from "@/models/LiveViewer";
import { requireAuth } from "@/lib/session";
import { isValidObjectId } from "@/lib/utils";

export async function POST(req, { params }) {
  const { user, error } = await requireAuth();
  if (error) return error;

  try {
    const { id } = await params;
    if (!isValidObjectId(id)) return NextResponse.json({ error: "Invalid liveId" }, { status: 400 });

    await connectDB();
    const stream = await LiveStream.findById(id);
    if (!stream) return NextResponse.json({ error: "Stream not found" }, { status: 404 });

    if ((stream.blockedViewers || []).map(String).includes(String(user._id))) {
      return NextResponse.json({ error: "You are blocked from this stream" }, { status: 403 });
    }

    const existing = await LiveViewer.findOne({ liveId: id, userId: user._id });
    if (!existing) {
      await LiveViewer.create({ liveId: id, userId: user._id, isActive: true, joinedAt: new Date() });
      stream.totalViewers = (stream.totalViewers || 0) + 1;
    } else if (!existing.isActive) {
      existing.isActive = true;
      existing.joinedAt = new Date();
      existing.leftAt = null;
      await existing.save();
    }

    const activeCount = await LiveViewer.countDocuments({ liveId: id, isActive: true });
    stream.viewerCount = Math.max(1, activeCount);
    if (stream.viewerCount > (stream.peakViewers || 0)) {
      stream.peakViewers = stream.viewerCount;
    }
    await stream.save();

    return NextResponse.json({
      viewerCount: stream.viewerCount,
      peakViewers: stream.peakViewers,
      totalViewers: stream.totalViewers,
    });
  } catch (err) {
    return NextResponse.json({ error: err?.message || "Failed to join stream" }, { status: 500 });
  }
}
