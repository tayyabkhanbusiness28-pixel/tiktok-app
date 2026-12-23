import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Video from "@/models/Video";
import Like from "@/models/Like";
import SavedVideo from "@/models/SavedVideo";
import Follow from "@/models/Follow";
import { requireAuth, getSessionUser } from "@/lib/session";
import { isValidObjectId } from "@/lib/utils";

export async function GET(req, { params }) {
  try {
    const { id } = await params;
    if (!isValidObjectId(id)) {
      return NextResponse.json({ error: "Invalid video id" }, { status: 400 });
    }
    await connectDB();
    const video = await Video.findById(id)
      .populate("author", "name username displayName avatar image isVerified followersCount")
      .lean();

    if (!video) return NextResponse.json({ error: "Video not found" }, { status: 404 });

    const sessionUser = await getSessionUser();
    let isLiked = false;
    let isBookmarked = false;
    let isFollowing = false;

    if (sessionUser?._id) {
      const [like, save, follow] = await Promise.all([
        Like.findOne({ user: sessionUser._id, targetType: "video", targetId: video._id }).lean(),
        SavedVideo.findOne({ user: sessionUser._id, video: video._id }).lean(),
        video.author
          ? Follow.findOne({ follower: sessionUser._id, following: video.author._id }).lean()
          : null,
      ]);
      isLiked = Boolean(like);
      isBookmarked = Boolean(save);
      isFollowing = Boolean(follow);
    }

    return NextResponse.json({
      video: {
        ...video,
        _id: String(video._id),
        author: video.author
          ? { ...video.author, _id: String(video.author._id), isFollowing }
          : null,
        isLiked,
        isBookmarked,
      },
    });
  } catch (err) {
    return NextResponse.json({ error: err?.message || "Failed to load video" }, { status: 500 });
  }
}

export async function PATCH(req, { params }) {
  const { user, error } = await requireAuth();
  if (error) return error;

  try {
    const { id } = await params;
    if (!isValidObjectId(id)) {
      return NextResponse.json({ error: "Invalid video id" }, { status: 400 });
    }
    await connectDB();
    const video = await Video.findById(id);
    if (!video) return NextResponse.json({ error: "Video not found" }, { status: 404 });

    if (String(video.author) !== String(user._id) && !["admin", "moderator"].includes(user.role)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await req.json();
    const allowed = ["title", "caption", "privacy", "allowComments", "status", "location"];
    for (const key of allowed) {
      if (body[key] !== undefined) video[key] = body[key];
    }
    await video.save();

    return NextResponse.json({ video });
  } catch (err) {
    return NextResponse.json({ error: err?.message || "Failed to update video" }, { status: 500 });
  }
}

export async function DELETE(req, { params }) {
  const { user, error } = await requireAuth();
  if (error) return error;

  try {
    const { id } = await params;
    if (!isValidObjectId(id)) {
      return NextResponse.json({ error: "Invalid video id" }, { status: 400 });
    }
    await connectDB();
    const video = await Video.findById(id);
    if (!video) return NextResponse.json({ error: "Video not found" }, { status: 404 });

    const isOwner = String(video.author) === String(user._id);
    const isAdmin = ["admin", "moderator"].includes(user.role);
    if (!isOwner && !isAdmin) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const authorId = video.author;
    await video.deleteOne();

    // Keep user's video count accurate
    const User = (await import("@/models/User")).default;
    await User.findOneAndUpdate(
      { _id: authorId, videosCount: { $gt: 0 } },
      { $inc: { videosCount: -1 } }
    );

    return NextResponse.json({ ok: true, deletedId: id });
  } catch (err) {
    return NextResponse.json({ error: err?.message || "Failed to delete video" }, { status: 500 });
  }
}
