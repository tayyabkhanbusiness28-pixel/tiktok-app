import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Video from "@/models/Video";
import User from "@/models/User";
import Hashtag from "@/models/Hashtag";
import Sound from "@/models/Sound";
import LiveStream from "@/models/LiveStream";

export async function GET() {
  try {
    await connectDB();
    const [videos, creators, hashtags, sounds, liveStreams] = await Promise.all([
      Video.find({ status: "published", privacy: "public" })
        .populate("author", "username displayName avatar isVerified")
        .sort({ viewsCount: -1, likesCount: -1 })
        .limit(12)
        .lean(),
      User.find({ isBanned: false })
        .select("name username displayName avatar bio isVerified followersCount")
        .sort({ followersCount: -1 })
        .limit(8)
        .lean(),
      Hashtag.find().sort({ viewsCount: -1 }).limit(10).lean(),
      Sound.find().sort({ usesCount: -1 }).limit(8).lean(),
      LiveStream.find({ status: "live" })
        .populate("host", "username displayName avatar isVerified")
        .sort({ viewerCount: -1 })
        .limit(6)
        .lean(),
    ]);

    return NextResponse.json({
      videos: videos.map((v) => ({ ...v, _id: String(v._id) })),
      creators: creators.map((u) => ({ ...u, _id: String(u._id) })),
      hashtags: hashtags.map((h) => ({ ...h, _id: String(h._id) })),
      sounds: sounds.map((s) => ({ ...s, _id: String(s._id) })),
      liveStreams: liveStreams.map((l) => ({ ...l, _id: String(l._id) })),
    });
  } catch (err) {
    return NextResponse.json(
      { videos: [], creators: [], hashtags: [], sounds: [], liveStreams: [], error: err?.message },
      { status: 500 }
    );
  }
}
