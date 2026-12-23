import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Comment from "@/models/Comment";
import Video from "@/models/Video";
import Post from "@/models/Post";
import Notification from "@/models/Notification";
import { requireAuth } from "@/lib/session";
import { commentCreateSchema } from "@/validators";
import { isValidObjectId } from "@/lib/utils";

export async function GET(req) {
  try {
    const { searchParams } = new URL(req.url);
    const targetId = searchParams.get("targetId") || searchParams.get("videoId");
    const targetType = searchParams.get("targetType") || "video";

    if (!targetId || !isValidObjectId(targetId)) {
      return NextResponse.json({ comments: [] });
    }

    await connectDB();
    const comments = await Comment.find({ targetType, targetId, isDeleted: false })
      .populate("author", "name username displayName avatar image isVerified")
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();

    return NextResponse.json({
      comments: comments.map((c) => ({ ...c, _id: String(c._id) })),
    });
  } catch (err) {
    return NextResponse.json({ comments: [], error: err?.message }, { status: 500 });
  }
}

export async function POST(req) {
  const { user, error } = await requireAuth();
  if (error) return error;

  try {
    const body = await req.json();
    const parsed = commentCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid comment payload" }, { status: 400 });
    }

    const { targetType, targetId, text, parentId } = parsed.data;
    if (!isValidObjectId(targetId)) {
      return NextResponse.json({ error: "Invalid targetId" }, { status: 400 });
    }

    await connectDB();

    const comment = await Comment.create({
      author: user._id,
      targetType,
      targetId,
      parentId: parentId && isValidObjectId(parentId) ? parentId : null,
      text: text.trim(),
    });

    if (parentId && isValidObjectId(parentId)) {
      await Comment.findByIdAndUpdate(parentId, { $inc: { repliesCount: 1 } });
    }

    let ownerId = null;
    if (targetType === "video") {
      const updated = await Video.findByIdAndUpdate(targetId, { $inc: { commentsCount: 1 } }, { new: true });
      ownerId = updated?.author;
    } else {
      const updated = await Post.findByIdAndUpdate(targetId, { $inc: { commentsCount: 1 } }, { new: true });
      ownerId = updated?.author;
    }

    if (ownerId && String(ownerId) !== String(user._id)) {
      await Notification.create({
        recipient: ownerId,
        actor: user._id,
        type: parentId ? "reply" : "comment",
        message: `${user.displayName || user.username} commented: "${text.slice(0, 60)}"`,
        targetType,
        targetId,
      });
    }

    const populated = await Comment.findById(comment._id)
      .populate("author", "name username displayName avatar image isVerified")
      .lean();

    return NextResponse.json({ comment: { ...populated, _id: String(populated._id) } }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: err?.message || "Failed to post comment" }, { status: 500 });
  }
}
