import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Video from "@/models/Video";
import { isValidObjectId } from "@/lib/utils";

export async function POST(req, { params }) {
  try {
    const { id } = await params;
    if (!isValidObjectId(id)) {
      return NextResponse.json({ error: "Invalid video id" }, { status: 400 });
    }

    await connectDB();
    const body = await req.json().catch(() => ({}));
    const watchSeconds = Math.max(0, Math.min(600, Number(body.watchSeconds || 0)));

    const video = await Video.findByIdAndUpdate(
      id,
      { $inc: { viewsCount: 1, watchTimeSeconds: watchSeconds } },
      { new: true }
    );

    if (!video) return NextResponse.json({ error: "Video not found" }, { status: 404 });
    return NextResponse.json({ viewsCount: video.viewsCount });
  } catch (err) {
    return NextResponse.json({ error: err?.message || "Failed to record view" }, { status: 500 });
  }
}
