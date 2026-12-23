import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/session";
import { createLiveKitToken } from "@/lib/livekit";

export async function POST(req) {
  const { user, error } = await requireAuth();
  if (error) return error;

  try {
    const { roomName, isHost = false } = await req.json();
    if (!roomName) return NextResponse.json({ error: "roomName required" }, { status: 400 });

    const livekit = createLiveKitToken({
      roomName,
      participantIdentity: user._id,
      participantName: user.displayName || user.username,
      canPublish: Boolean(isHost),
      canSubscribe: true,
    });

    return NextResponse.json(livekit);
  } catch (err) {
    return NextResponse.json({ error: err?.message || "Failed to generate token" }, { status: 500 });
  }
}
