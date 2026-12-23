import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Like from "@/models/Like";
import Video from "@/models/Video";
import User from "@/models/User";
import Notification from "@/models/Notification";
import { requireAuth } from "@/lib/session";
import { isValidObjectId } from "@/lib/utils";

export async function POST(req, { params }) {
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

    const existing = await Like.findOne({
      user: user._id,
      targetType: "video",
      targetId: video._id,
    });

    let liked = false;
    if (existing) {
      await existing.deleteOne();
      video.likesCount = Math.max(0, video.likesCount - 1);
      await User.findByIdAndUpdate(video.author, { $inc: { likesCount: -1 } });
    } else {
      await Like.create({ user: user._id, targetType: "video", targetId: video._id });
      video.likesCount += 1;
      liked = true;
      await User.findByIdAndUpdate(video.author, { $inc: { likesCount: 1 } });

      if (String(video.author) !== String(user._id)) {
        await Notification.create({
          recipient: video.author,
          actor: user._id,
          type: "like",
          message: `${user.displayName || user.username} liked your video`,
          targetType: "video",
          targetId: video._id,
        });
      }
    }

    await video.save();
    return NextResponse.json({ liked, likesCount: video.likesCount });
  } catch (err) {
    return NextResponse.json({ error: err?.message || "Failed to toggle like" }, { status: 500 });
  }
}
