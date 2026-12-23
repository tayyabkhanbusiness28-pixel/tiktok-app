import { NextResponse } from "next/server";
import crypto from "crypto";
import { z } from "zod";
import { connectDB } from "@/lib/db";
import LiveStream from "@/models/LiveStream";
import { requireAuth } from "@/lib/session";

const createSchema = z.object({
  title: z.string().min(2).max(120),
  description: z.string().max(500).optional().default(""),
  category: z.string().max(40).optional().default("Chatting"),
  coverImage: z.string().optional().default(""),
  visibility: z.enum(["public", "followers", "private"]).optional().default("public"),
  commentsEnabled: z.boolean().optional().default(true),
  giftsEnabled: z.boolean().optional().default(true),
  slowModeSeconds: z.number().min(0).max(60).optional().default(0),
  maxGuests: z.number().min(0).max(8).optional().default(4),
  recordingEnabled: z.boolean().optional().default(false),
});

export async function POST(req) {
  const { user, error } = await requireAuth();
  if (error) return error;

  try {
    const body = await req.json();
    const parsed = createSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid live stream settings", details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    await connectDB();
    const roomName = `vs-live-${user.username}-${crypto.randomBytes(5).toString("hex")}`;

    const stream = await LiveStream.create({
      host: user._id,
      roomName,
      ...parsed.data,
      thumbnailUrl: parsed.data.coverImage || "",
      status: "scheduled",
    });

    return NextResponse.json(
      { stream: { ...stream.toObject(), _id: String(stream._id) } },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json({ error: err?.message || "Failed to create live room" }, { status: 500 });
  }
}
