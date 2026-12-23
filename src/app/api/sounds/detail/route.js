import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Sound from "@/models/Sound";
import Video from "@/models/Video";

export async function GET(req) {
  try {
    const { searchParams } = new URL(req.url);
    const title = (searchParams.get("title") || "").trim();
    const artist = (searchParams.get("artist") || "").trim();

    if (!title) {
      return NextResponse.json({ error: "Sound title required" }, { status: 400 });
    }

    await connectDB();
    const escaped = title.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(`^${escaped}$`, "i");

    const [sound, videos] = await Promise.all([
      Sound.findOne({ title: regex }).lean(),
      Video.find({
        soundTitle: regex,
        status: "published",
        privacy: "public",
      })
        .populate("author", "name username displayName avatar image isVerified")
        .sort({ viewsCount: -1, createdAt: -1 })
        .limit(48)
        .lean(),
    ]);

    return NextResponse.json({
      sound: sound
        ? { ...sound, _id: String(sound._id) }
        : {
            title,
            artist: artist || "Original Creator",
            artworkUrl: videos[0]?.soundArtwork || videos[0]?.thumbnailUrl || "",
            usesCount: videos.length,
          },
      videos: videos.map((v) => ({
        ...v,
        _id: String(v._id),
        author: v.author ? { ...v.author, _id: String(v.author._id) } : null,
      })),
    });
  } catch (err) {
    return NextResponse.json({ error: err?.message || "Failed to load sound details" }, { status: 500 });
  }
}
