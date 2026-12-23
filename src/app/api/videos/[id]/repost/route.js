import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Video from "@/models/Video";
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
    const video = await Video.collection.findOne({ _id: new (await import("mongoose")).default.Types.ObjectId(id) });
    if (!video) return NextResponse.json({ error: "Video not found" }, { status: 404 });

    const existingList = Array.isArray(video.repostedBy) ? video.repostedBy : [];
    const alreadyReposted = existingList.some((r) => String(r.user) === String(user._id));

    let nextList;
    if (alreadyReposted) {
      nextList = existingList.filter((r) => String(r.user) !== String(user._id));
    } else {
      nextList = [
        {
          user: user._id,
          username: user.username,
          avatar: user.avatar || user.image || "",
          createdAt: new Date(),
        },
        ...existingList,
      ].slice(0, 50);
    }

    await Video.collection.updateOne(
      { _id: video._id },
      {
        $set: {
          repostedBy: nextList,
          repostsCount: nextList.length,
        },
      }
    );

    return NextResponse.json({
      reposted: !alreadyReposted,
      repostsCount: nextList.length,
      repostedBy: nextList,
    });
  } catch (err) {
    return NextResponse.json({ error: err?.message || "Failed to repost video" }, { status: 500 });
  }
}
