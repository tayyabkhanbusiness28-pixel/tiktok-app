import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import LiveStream from "@/models/LiveStream";
import LiveGuest from "@/models/LiveGuest";
import { requireAuth } from "@/lib/session";
import { createLiveKitToken } from "@/lib/livekit";
import { isValidObjectId } from "@/lib/utils";

export async function POST(req, { params }) {
  const { user, error } = await requireAuth();
  if (error) return error;

  try {
    const { id } = await params;
    if (!isValidObjectId(id)) return NextResponse.json({ error: "Invalid liveId" }, { status: 400 });

    await connectDB();
    const stream = await LiveStream.findById(id).lean();
    if (!stream) return NextResponse.json({ error: "Stream not found" }, { status: 404 });

    const guest = await LiveGuest.findOneAndUpdate(
      { liveId: id, userId: user._id },
      { $set: { status: "accepted", joinedAt: new Date() } },
      { returnDocument: "after" }
    );

    if (!guest) {
      return NextResponse.json({ error: "No invitation found for this live stream" }, { status: 404 });
    }

    const livekit = await createLiveKitToken({
      roomName: stream.roomName,
      participantIdentity: user._id,
      participantName: user.displayName || user.username,
      canPublish: true,
      canSubscribe: true,
      canPublishData: true,
    });

    return NextResponse.json({ guest, livekit });
  } catch (err) {
    return NextResponse.json({ error: err?.message || "Failed to accept invite" }, { status: 500 });
  }
}
