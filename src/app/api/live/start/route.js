import { NextResponse } from "next/server";
import crypto from "crypto";
import { connectDB } from "@/lib/db";
import LiveStream from "@/models/LiveStream";
import { requireAuth } from "@/lib/session";
import { createLiveKitToken } from "@/lib/livekit";
import { isValidObjectId } from "@/lib/utils";

export async function POST(req) {
  const { user, error } = await requireAuth();
  if (error) return error;

  try {
    const body = await req.json();
    await connectDB();

    let stream = null;
    if (body.liveId && isValidObjectId(body.liveId)) {
      stream = await LiveStream.findById(body.liveId);
      if (!stream) return NextResponse.json({ error: "Live stream not found" }, { status: 404 });
      if (String(stream.host) !== String(user._id)) {
        return NextResponse.json({ error: "Forbidden: only the host can start this room" }, { status: 403 });
      }
      stream.status = "live";
      stream.startedAt = stream.startedAt || new Date();
      stream.viewerCount = Math.max(1, stream.viewerCount || 0);
      stream.peakViewers = Math.max(1, stream.peakViewers || 0);
      await stream.save();
    } else {
      const roomName = `vs-live-${user.username}-${crypto.randomBytes(5).toString("hex")}`;
      stream = await LiveStream.create({
        host: user._id,
        title: String(body.title || "VibeSphere LIVE").trim().slice(0, 120),
        description: String(body.description || "").trim().slice(0, 500),
        category: String(body.category || "Chatting"),
        coverImage: body.coverImage || body.thumbnailUrl || "",
        thumbnailUrl: body.coverImage || body.thumbnailUrl || "",
        visibility: body.visibility || "public",
        commentsEnabled: body.commentsEnabled !== false,
        giftsEnabled: body.giftsEnabled !== false,
        slowModeSeconds: Number(body.slowModeSeconds || 0),
        maxGuests: Number(body.maxGuests ?? 4),
        recordingEnabled: Boolean(body.recordingEnabled),
        roomName,
        status: "live",
        viewerCount: 1,
        totalViewers: 1,
        peakViewers: 1,
        startedAt: new Date(),
      });
    }

    const livekit = await createLiveKitToken({
      roomName: stream.roomName,
      participantIdentity: user._id,
      participantName: user.displayName || user.username,
      canPublish: true,
      canSubscribe: true,
      canPublishData: true,
    });

    return NextResponse.json(
      {
        stream: { ...stream.toObject(), _id: String(stream._id) },
        livekit,
      },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json({ error: err?.message || "Failed to start live stream" }, { status: 500 });
  }
}
