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
    await LiveViewer.findOneAndUpdate(
      { liveId: id, userId: user._id },
      { $set: { isActive: false, leftAt: new Date() } }
    );

    const activeCount = await LiveViewer.countDocuments({ liveId: id, isActive: true });
    const stream = await LiveStream.findByIdAndUpdate(
      id,
      { $set: { viewerCount: activeCount } },
      { returnDocument: "after" }
    );

    return NextResponse.json({ viewerCount: stream?.viewerCount ?? activeCount });
  } catch (err) {
    return NextResponse.json({ error: err?.message || "Failed to leave stream" }, { status: 500 });
  }
}
