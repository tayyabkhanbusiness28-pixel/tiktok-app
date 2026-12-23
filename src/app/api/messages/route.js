import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Message from "@/models/Message";
import Conversation from "@/models/Conversation";
import Notification from "@/models/Notification";
import { requireAuth } from "@/lib/session";
import { messageCreateSchema } from "@/validators";
import { isValidObjectId } from "@/lib/utils";

export async function GET(req) {
  const { user, error } = await requireAuth();
  if (error) return error;

  try {
    const { searchParams } = new URL(req.url);
    const conversationId = searchParams.get("conversationId");
    if (!conversationId || !isValidObjectId(conversationId)) {
      return NextResponse.json({ messages: [] });
    }

    await connectDB();
    const conv = await Conversation.findOne({ _id: conversationId, participants: user._id }).lean();
    if (!conv) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const messages = await Message.find({ conversation: conversationId, isDeleted: false })
      .populate("sender", "name username displayName avatar image")
      .sort({ createdAt: 1 })
      .limit(100)
      .lean();

    return NextResponse.json({
      messages: messages.map((m) => ({ ...m, _id: String(m._id) })),
    });
  } catch (err) {
    return NextResponse.json({ messages: [], error: err?.message }, { status: 500 });
  }
}

export async function POST(req) {
  const { user, error } = await requireAuth();
  if (error) return error;

  try {
    const body = await req.json();
    const parsed = messageCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid message" }, { status: 400 });
    }

    const { conversationId, type, text, mediaUrl, replyToId } = parsed.data;
    if (!isValidObjectId(conversationId)) {
      return NextResponse.json({ error: "Invalid conversationId" }, { status: 400 });
    }

    await connectDB();
    const conv = await Conversation.findOne({ _id: conversationId, participants: user._id });
    if (!conv) return NextResponse.json({ error: "Conversation not found" }, { status: 404 });

    const message = await Message.create({
      conversation: conv._id,
      sender: user._id,
      type,
      text: text || "",
      mediaUrl: mediaUrl || "",
      replyTo: replyToId && isValidObjectId(replyToId) ? replyToId : null,
      deliveredTo: [user._id],
      readBy: [user._id],
    });

    conv.lastMessage = message._id;
    conv.lastMessageText = text || `[${type}]`;
    conv.lastMessageAt = new Date();
    await conv.save();

    const recipients = conv.participants.filter((p) => String(p) !== String(user._id));
    if (recipients.length > 0) {
      await Notification.insertMany(
        recipients.map((recipient) => ({
          recipient,
          actor: user._id,
          type: "message",
          message: `${user.displayName || user.username} sent a message`,
          targetType: "conversation",
          targetId: conv._id,
        }))
      );
    }

    const populated = await Message.findById(message._id)
      .populate("sender", "name username displayName avatar image")
      .lean();

    return NextResponse.json({ message: { ...populated, _id: String(populated._id) } }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: err?.message || "Failed to send message" }, { status: 500 });
  }
}
