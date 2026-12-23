import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Conversation from "@/models/Conversation";
import { requireAuth } from "@/lib/session";
import { isValidObjectId } from "@/lib/utils";

export async function GET() {
  const { user, error } = await requireAuth();
  if (error) return error;

  try {
    await connectDB();
    const conversations = await Conversation.find({ participants: user._id })
      .populate("participants", "name username displayName avatar image isOnline lastSeen isVerified")
      .sort({ lastMessageAt: -1 })
      .limit(50)
      .lean();

    return NextResponse.json({
      conversations: conversations.map((c) => ({ ...c, _id: String(c._id) })),
    });
  } catch (err) {
    return NextResponse.json({ conversations: [], error: err?.message }, { status: 500 });
  }
}

export async function POST(req) {
  const { user, error } = await requireAuth();
  if (error) return error;

  try {
    const { participantId, name, type = "direct" } = await req.json();
    if (!participantId || !isValidObjectId(participantId)) {
      return NextResponse.json({ error: "Invalid participantId" }, { status: 400 });
    }

    await connectDB();

    if (type === "direct") {
      const existing = await Conversation.findOne({
        type: "direct",
        participants: { $all: [user._id, participantId], $size: 2 },
      })
        .populate("participants", "name username displayName avatar image isOnline lastSeen")
        .lean();

      if (existing) {
        return NextResponse.json({ conversation: { ...existing, _id: String(existing._id) } });
      }
    }

    const created = await Conversation.create({
      type,
      name: name || "",
      participants: [user._id, participantId],
      admins: [user._id],
      lastMessageAt: new Date(),
    });

    const populated = await Conversation.findById(created._id)
      .populate("participants", "name username displayName avatar image isOnline lastSeen")
      .lean();

    return NextResponse.json({ conversation: { ...populated, _id: String(populated._id) } }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: err?.message || "Failed to create conversation" }, { status: 500 });
  }
}
