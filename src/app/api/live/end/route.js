import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import LiveStream from "@/models/LiveStream";
import { requireAuth } from "@/lib/session";
import { isValidObjectId } from "@/lib/utils";

export async function POST(req) {
  const { user, error } = await requireAuth();
  if (error) return error;

  try {
    const { streamId } = await req.json();
    if (!isValidObjectId(streamId)) {
      return NextResponse.json({ error: "Invalid streamId" }, { status: 400 });
    }

    await connectDB();
    const stream = await LiveStream.findById(streamId);
    if (!stream) return NextResponse.json({ error: "Stream not found" }, { status: 404 });

    if (String(stream.host) !== String(user._id) && !["admin", "moderator"].includes(user.role)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    stream.status = "ended";
    stream.endedAt = new Date();
    await stream.save();

    return NextResponse.json({ ok: true, stream });
  } catch (err) {
    return NextResponse.json({ error: err?.message || "Failed to end stream" }, { status: 500 });
  }
}
