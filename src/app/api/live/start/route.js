import { NextResponse } from "next/server";
import crypto from "crypto";
import { connectDB } from "@/lib/db";
import LiveStream from "@/models/LiveStream";
import { requireAuth } from "@/lib/session";
import { liveStartSchema } from "@/validators";
import { createLiveKitToken } from "@/lib/livekit";

export async function POST(req) {
  const { user, error } = await requireAuth();
  if (error) return error;

  try {
    const body = await req.json();
    const parsed = liveStartSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid live stream payload" }, { status: 400 });
    }

    await connectDB();
    const roomName = `live-${user.username}-${crypto.randomBytes(4).toString("hex")}`;

    const stream = await LiveStream.create({
      host: user._id,
      title: parsed.data.title,
      category: parsed.data.category,
      thumbnailUrl: parsed.data.thumbnailUrl || "",
      roomName,
      status: "live",
      viewerCount: 1,
      peakViewers: 1,
      startedAt: new Date(),
    });

    const livekit = createLiveKitToken({
      roomName,
      participantIdentity: user._id,
      participantName: user.displayName || user.username,
      canPublish: true,
      canSubscribe: true,
    });

    return NextResponse.json(
      { stream: { ...stream.toObject(), _id: String(stream._id) }, livekit },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json({ error: err?.message || "Failed to start live stream" }, { status: 500 });
  }
}
