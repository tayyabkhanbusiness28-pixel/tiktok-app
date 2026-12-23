import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import SavedVideo from "@/models/SavedVideo";
import Video from "@/models/Video";
import { requireAuth } from "@/lib/session";
import { isValidObjectId } from "@/lib/utils";

export async function POST(req, { params }) {
  const { user, error } = await requireAuth();
  if (error) return error;

  try {
    const { id } = await params;
    if (!isValidObjectId(id)) {
      return NextResponse.json({ error: "Invalid video id" }, { status: 400 });
    }

    await connectDB();
    const video = await Video.findById(id);
    if (!video) return NextResponse.json({ error: "Video not found" }, { status: 404 });

    const existing = await SavedVideo.findOne({ user: user._id, video: video._id });
    let bookmarked = false;
    if (existing) {
      await existing.deleteOne();
      video.bookmarksCount = Math.max(0, video.bookmarksCount - 1);
    } else {
      await SavedVideo.create({ user: user._id, video: video._id });
      video.bookmarksCount += 1;
      bookmarked = true;
    }

    await video.save();
    return NextResponse.json({ bookmarked, bookmarksCount: video.bookmarksCount });
  } catch (err) {
    return NextResponse.json({ error: err?.message || "Failed to toggle bookmark" }, { status: 500 });
  }
}
