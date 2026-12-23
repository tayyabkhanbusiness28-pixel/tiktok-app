import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Video from "@/models/Video";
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
    const video = await Video.findById(id).lean();
    if (!video) return NextResponse.json({ error: "Video not found" }, { status: 404 });

    const existingList = Array.isArray(video.repostedBy) ? video.repostedBy : [];
    const alreadyReposted = existingList.some(
      (r) => String(r.user || r) === String(user._id)
    );

    let updatedDoc;
    let reposted = false;

    if (alreadyReposted) {
      const nextList = existingList.filter(
        (r) => String(r.user || r) !== String(user._id)
      );
      const res = await Video.collection.findOneAndUpdate(
        { _id: video._id },
        {
          $set: {
            repostedBy: nextList,
            repostsCount: nextList.length,
          },
        },
        { returnDocument: "after" }
      );
      updatedDoc = res?.value || res;
      reposted = false;
    } else {
      const entry = {
        user: user._id,
        username: user.username,
        avatar: user.avatar || user.image || "",
        createdAt: new Date(),
      };
      const res = await Video.collection.findOneAndUpdate(
        { _id: video._id },
        {
          $push: { repostedBy: entry },
          $inc: { repostsCount: 1 },
        },
        { returnDocument: "after" }
      );
      updatedDoc = res?.value || res;
      reposted = true;

      if (String(video.author) !== String(user._id)) {
        await Notification.create({
          recipient: video.author,
          actor: user._id,
          type: "like",
          message: `${user.displayName || user.username} reposted your video`,
          targetType: "video",
          targetId: video._id,
        }).catch(() => {});
      }
    }

    const repostedBy = (updatedDoc?.repostedBy || []).map((r) => ({
      ...r,
      user: String(r.user || ""),
    }));

    return NextResponse.json({
      reposted,
      repostsCount: repostedBy.length,
      repostedBy,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err?.message || "Failed to toggle repost" },
      { status: 500 }
    );
  }
}
