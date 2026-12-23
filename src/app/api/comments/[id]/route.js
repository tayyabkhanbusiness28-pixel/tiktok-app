import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Comment from "@/models/Comment";
import { requireAuth } from "@/lib/session";
import { isValidObjectId } from "@/lib/utils";

export async function DELETE(req, { params }) {
  const { user, error } = await requireAuth();
  if (error) return error;

  try {
    const { id } = await params;
    if (!isValidObjectId(id)) return NextResponse.json({ error: "Invalid id" }, { status: 400 });

    await connectDB();
    const comment = await Comment.findById(id);
    if (!comment) return NextResponse.json({ error: "Comment not found" }, { status: 404 });

    if (String(comment.author) !== String(user._id) && !["admin", "moderator"].includes(user.role)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    comment.isDeleted = true;
    await comment.save();
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: err?.message || "Failed to delete comment" }, { status: 500 });
  }
}
