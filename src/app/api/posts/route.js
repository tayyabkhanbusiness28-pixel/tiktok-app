import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Post from "@/models/Post";
import { requireAuth } from "@/lib/session";
import { postCreateSchema } from "@/validators";
import { extractHashtags, extractMentions } from "@/lib/utils";

export async function GET(req) {
  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const limit = Math.min(30, Math.max(1, Number(searchParams.get("limit") || 12)));

    const posts = await Post.find({ privacy: "public" })
      .populate("author", "name username displayName avatar isVerified")
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();

    return NextResponse.json({ posts: posts.map((p) => ({ ...p, _id: String(p._id) })) });
  } catch (err) {
    return NextResponse.json({ posts: [], error: err?.message }, { status: 500 });
  }
}

export async function POST(req) {
  const { user, error } = await requireAuth();
  if (error) return error;

  try {
    const body = await req.json();
    const parsed = postCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid post payload" }, { status: 400 });
    }

    await connectDB();
    const post = await Post.create({
      author: user._id,
      caption: parsed.data.caption,
      mediaType: parsed.data.mediaType,
      mediaUrls: parsed.data.mediaUrls,
      hashtags: [...new Set([...parsed.data.hashtags, ...extractHashtags(parsed.data.caption)])],
      mentions: extractMentions(parsed.data.caption),
      location: parsed.data.location,
      privacy: parsed.data.privacy,
    });

    return NextResponse.json({ post }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: err?.message || "Failed to create post" }, { status: 500 });
  }
}
