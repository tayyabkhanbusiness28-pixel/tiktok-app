import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import LiveStream from "@/models/LiveStream";
import LiveComment from "@/models/LiveComment";
import { requireAuth } from "@/lib/session";
import { isValidObjectId } from "@/lib/utils";

export async function GET(req, { params }) {
  try {
    const { id } = await params;
    if (!isValidObjectId(id)) return NextResponse.json({ comments: [] });

    await connectDB();
    const comments = await LiveComment.find({ liveId: id, isDeleted: false })
      .sort({ createdAt: 1 })
      .limit(100)
      .lean();

    return NextResponse.json({
      comments: comments.map((c) => ({ ...c, _id: String(c._id) })),
    });
  } catch (err) {
    return NextResponse.json({ comments: [], error: err?.message }, { status: 500 });
  }
}

export async function POST(req, { params }) {
  const { user, error } = await requireAuth();
  if (error) return error;

  try {
    const { id } = await params;
    if (!isValidObjectId(id)) return NextResponse.json({ error: "Invalid liveId" }, { status: 400 });

    const { text } = await req.json();
    const clean = String(text || "").trim().slice(0, 300);
    if (!clean) return NextResponse.json({ error: "Comment cannot be empty" }, { status: 400 });

    await connectDB();
    const stream = await LiveStream.findById(id).lean();
    if (!stream) return NextResponse.json({ error: "Stream not found" }, { status: 404 });

    if (stream.commentsEnabled === false) {
      return NextResponse.json({ error: "Comments are disabled for this live stream" }, { status: 403 });
    }
    if ((stream.blockedViewers || []).map(String).includes(String(user._id))) {
      return NextResponse.json({ error: "You are blocked from commenting" }, { status: 403 });
    }

    const comment = await LiveComment.create({
      liveId: id,
      userId: user._id,
      username: user.username,
      displayName: user.displayName || user.name || user.username,
      avatar: user.avatar || user.image || "",
      text: clean,
      type: "chat",
    });

    await LiveStream.findByIdAndUpdate(id, { $inc: { totalComments: 1 } });

    return NextResponse.json(
      { comment: { ...comment.toObject(), _id: String(comment._id) } },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json({ error: err?.message || "Failed to post comment" }, { status: 500 });
  }
}

export async function PATCH(req, { params }) {
  const { user, error } = await requireAuth();
  if (error) return error;

  try {
    const { id } = await params;
    const { commentId, action } = await req.json();
    if (!isValidObjectId(id) || !isValidObjectId(commentId)) {
      return NextResponse.json({ error: "Invalid id" }, { status: 400 });
    }

    await connectDB();
    const stream = await LiveStream.findById(id).lean();
    if (!stream) return NextResponse.json({ error: "Stream not found" }, { status: 404 });

    const isHost = String(stream.host) === String(user._id);
    const isMod = (stream.moderators || []).map(String).includes(String(user._id));
    if (!isHost && !isMod && user.role !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    if (action === "pin") {
      await LiveComment.updateMany({ liveId: id }, { $set: { isPinned: false } });
      await LiveComment.findByIdAndUpdate(commentId, { $set: { isPinned: true } });
      await LiveStream.findByIdAndUpdate(id, { $set: { pinnedCommentId: commentId } });
    } else if (action === "delete") {
      await LiveComment.findByIdAndUpdate(commentId, { $set: { isDeleted: true } });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: err?.message }, { status: 500 });
  }
}
