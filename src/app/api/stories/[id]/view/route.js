import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Story from "@/models/Story";
import StoryView from "@/models/StoryView";
import { requireAuth } from "@/lib/session";
import { isValidObjectId } from "@/lib/utils";

export async function POST(req, { params }) {
  const { user, error } = await requireAuth();
  if (error) return error;

  try {
    const { id } = await params;
    if (!isValidObjectId(id)) return NextResponse.json({ error: "Invalid story id" }, { status: 400 });

    await connectDB();
    const existing = await StoryView.findOne({ story: id, viewer: user._id });
    if (!existing) {
      await StoryView.create({ story: id, viewer: user._id });
      await Story.findByIdAndUpdate(id, { $inc: { viewsCount: 1 } });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: err?.message || "Failed to record story view" }, { status: 500 });
  }
}
