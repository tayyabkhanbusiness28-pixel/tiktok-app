import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Video from "@/models/Video";
import User from "@/models/User";
import Hashtag from "@/models/Hashtag";
import Sound from "@/models/Sound";

export async function GET(req) {
  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const q = (searchParams.get("q") || "").trim();
    const type = searchParams.get("type") || "all";

    if (!q) {
      return NextResponse.json({ users: [], videos: [], hashtags: [], sounds: [] });
    }

    const regex = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");

    const [users, videos, hashtags, sounds] = await Promise.all([
      type === "all" || type === "users"
        ? User.find({ $or: [{ username: regex }, { displayName: regex }, { name: regex }] })
            .select("name username displayName avatar isVerified followersCount")
            .limit(12)
            .lean()
        : [],
      type === "all" || type === "videos"
        ? Video.find({
            status: "published",
            privacy: "public",
            $or: [{ caption: regex }, { title: regex }, { hashtags: regex }],
          })
            .populate("author", "username displayName avatar isVerified")
            .limit(16)
            .lean()
        : [],
      type === "all" || type === "hashtags"
        ? Hashtag.find({ name: regex }).sort({ viewsCount: -1 }).limit(12).lean()
        : [],
      type === "all" || type === "sounds"
        ? Sound.find({ $or: [{ title: regex }, { artist: regex }] }).limit(12).lean()
        : [],
    ]);

    return NextResponse.json({
      users: users.map((u) => ({ ...u, _id: String(u._id) })),
      videos: videos.map((v) => ({ ...v, _id: String(v._id) })),
      hashtags: hashtags.map((h) => ({ ...h, _id: String(h._id) })),
      sounds: sounds.map((s) => ({ ...s, _id: String(s._id) })),
    });
  } catch (err) {
    return NextResponse.json(
      { users: [], videos: [], hashtags: [], sounds: [], error: err?.message },
      { status: 500 }
    );
  }
}
