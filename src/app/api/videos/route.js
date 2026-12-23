import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Video from "@/models/Video";
import Hashtag from "@/models/Hashtag";
import User from "@/models/User";
import { requireAuth } from "@/lib/session";
import { videoCreateSchema } from "@/validators";
import { extractHashtags, extractMentions } from "@/lib/utils";

export async function GET(req) {
  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const page = Math.max(1, Number(searchParams.get("page") || 1));
    const limit = Math.min(30, Math.max(1, Number(searchParams.get("limit") || 12)));
    const username = searchParams.get("username");
    const hashtag = searchParams.get("hashtag");
    const status = searchParams.get("status") || "published";

    const query = { status };
    if (status === "published") query.privacy = "public";
    if (hashtag) query.hashtags = hashtag.toLowerCase();

    if (username) {
      const owner = await User.findOne({ username: username.toLowerCase() }).select("_id").lean();
      if (!owner) return NextResponse.json({ videos: [], page, hasMore: false });
      query.author = owner._id;
    }

    const videos = await Video.find(query)
      .populate("author", "name username displayName avatar image isVerified followersCount")
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean();

    return NextResponse.json({
      videos: videos.map((v) => ({ ...v, _id: String(v._id) })),
      page,
      hasMore: videos.length === limit,
    });
  } catch (err) {
    return NextResponse.json({ error: err?.message || "Failed to load videos", videos: [] }, { status: 500 });
  }
}

export async function POST(req) {
  const { user, error } = await requireAuth();
  if (error) return error;

  try {
    const body = await req.json();
    const parsed = videoCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid video payload", details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    await connectDB();
    const data = parsed.data;
    const autoTags = extractHashtags(data.caption);
    const hashtags = [...new Set([...data.hashtags.map((t) => t.toLowerCase()), ...autoTags])];
    const mentions = [...new Set([...data.mentions, ...extractMentions(data.caption)])];

    const video = await Video.create({
      author: user._id,
      title: data.title,
      caption: data.caption,
      videoUrl: data.videoUrl,
      hlsUrl: data.hlsUrl || "",
      thumbnailUrl: data.thumbnailUrl || "",
      duration: data.duration || 0,
      aspectRatio: data.aspectRatio || "9:16",
      hashtags,
      mentions,
      location: data.location || "",
      soundTitle: data.soundTitle || "Original Sound",
      soundArtist: data.soundArtist || user.displayName || user.username,
      soundUrl: data.soundUrl || "",
      soundArtwork: data.soundArtwork || "",
      privacy: data.privacy,
      allowComments: data.allowComments,
      status: data.status,
      scheduledAt: data.scheduledAt ? new Date(data.scheduledAt) : null,
      processingStatus: "ready",
    });

    await User.findByIdAndUpdate(user._id, { $inc: { videosCount: 1 } });

    if (hashtags.length > 0) {
      await Promise.all(
        hashtags.map((name) =>
          Hashtag.findOneAndUpdate(
            { name },
            { $inc: { videosCount: 1 }, $setOnInsert: { name } },
            { upsert: true }
          )
        )
      );
    }

    return NextResponse.json({ video: { ...video.toObject(), _id: String(video._id) } }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: err?.message || "Failed to publish video" }, { status: 500 });
  }
}
