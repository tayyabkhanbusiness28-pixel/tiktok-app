import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import LiveStream from "@/models/LiveStream";
import LiveGuest from "@/models/LiveGuest";
import { requireAuth } from "@/lib/session";
import { createLiveKitToken } from "@/lib/livekit";
import { isValidObjectId } from "@/lib/utils";

export async function POST(req) {
  const { user, error } = await requireAuth();
  if (error) return error;

  try {
    const { liveId, roomName: rawRoomName } = await req.json();
    await connectDB();

    let stream = null;
    if (liveId && isValidObjectId(liveId)) {
      stream = await LiveStream.findById(liveId).lean();
    } else if (rawRoomName) {
      stream = await LiveStream.findOne({ roomName: rawRoomName }).lean();
    }

    if (!stream) {
      return NextResponse.json({ error: "Live room not found" }, { status: 404 });
    }

    // Check if user is blocked from this stream
    const blocked = (stream.blockedViewers || []).map(String);
    if (blocked.includes(String(user._id))) {
      return NextResponse.json({ error: "You have been removed from this live stream" }, { status: 403 });
    }

    const isHost = String(stream.host) === String(user._id);
    let isAcceptedGuest = false;

    if (!isHost) {
      const guest = await LiveGuest.findOne({
        liveId: stream._id,
        userId: user._id,
        status: "accepted",
      }).lean();
      isAcceptedGuest = Boolean(guest);
    }

    // Strict permission scoping:
    // - Host & accepted guests can publish video/audio
    // - Regular viewers get subscribe-only access
    const canPublish = isHost || isAcceptedGuest;

    const livekit = await createLiveKitToken({
      roomName: stream.roomName,
      participantIdentity: user._id,
      participantName: user.displayName || user.username,
      canPublish,
      canSubscribe: true,
      canPublishData: true,
    });

    if (!livekit.configured) {
      return NextResponse.json(livekit, { status: 503 });
    }

    return NextResponse.json({
      ...livekit,
      isHost,
      isGuest: isAcceptedGuest,
      liveId: String(stream._id),
    });
  } catch (err) {
    return NextResponse.json({ error: err?.message || "Failed to generate LiveKit token" }, { status: 500 });
  }
}
