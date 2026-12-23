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
    const video = await Video.findByIdAndUpdate(id, { $inc: { sharesCount: 1 } }, { new: true });
    if (!video) return NextResponse.json({ error: "Video not found" }, { status: 404 });
    return NextResponse.json({ sharesCount: video.sharesCount });
  } catch (err) {
    return NextResponse.json({ error: err?.message || "Failed to record share" }, { status: 500 });
  }
}
