import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Story from "@/models/Story";
import StoryView from "@/models/StoryView";
import { requireAuth, getSessionUser } from "@/lib/session";
import { storyCreateSchema } from "@/validators";

export async function GET() {
  try {
    await connectDB();
    const sessionUser = await getSessionUser();

    const stories = await Story.find({ expiresAt: { $gt: new Date() } })
      .populate("author", "name username displayName avatar image isVerified isOnline")
      .sort({ createdAt: -1 })
      .limit(40)
      .lean();

    let viewedSet = new Set();
    if (sessionUser?._id) {
      const views = await StoryView.find({ viewer: sessionUser._id }).select("story").lean();
      viewedSet = new Set(views.map((v) => String(v.story)));
    }

    return NextResponse.json({
      stories: stories.map((s) => ({
        ...s,
        _id: String(s._id),
        isViewed: viewedSet.has(String(s._id)),
      })),
    });
  } catch (err) {
    return NextResponse.json({ stories: [], error: err?.message }, { status: 500 });
  }
}

export async function POST(req) {
  const { user, error } = await requireAuth();
  if (error) return error;

  try {
    const body = await req.json();
    const parsed = storyCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid story data" }, { status: 400 });
    }

    await connectDB();
    const story = await Story.create({
      author: user._id,
      mediaType: parsed.data.mediaType,
      mediaUrl: parsed.data.mediaUrl,
      caption: parsed.data.caption,
      privacy: parsed.data.privacy,
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
    });

    return NextResponse.json({ story }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: err?.message || "Failed to create story" }, { status: 500 });
  }
}
