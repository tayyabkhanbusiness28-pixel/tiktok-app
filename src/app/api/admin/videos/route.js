import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Video from "@/models/Video";
import { requireRole } from "@/lib/session";

export async function GET() {
  const { error } = await requireRole(["admin", "moderator"]);
  if (error) return error;

  try {
    await connectDB();
    const videos = await Video.find()
      .populate("author", "username displayName avatar")
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();

    return NextResponse.json({ videos: videos.map((v) => ({ ...v, _id: String(v._id) })) });
  } catch (err) {
    return NextResponse.json({ videos: [], error: err?.message }, { status: 500 });
  }
}
