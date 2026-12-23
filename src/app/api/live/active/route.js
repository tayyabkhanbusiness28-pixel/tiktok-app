import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import LiveStream from "@/models/LiveStream";
import Follow from "@/models/Follow";
import { getSessionUser } from "@/lib/session";

export async function GET(req) {
  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const category = (searchParams.get("category") || "").trim();
    const q = (searchParams.get("q") || "").trim();
    const tab = (searchParams.get("tab") || "all").toLowerCase();

    const filter = { status: "live", visibility: "public" };
    if (category && category !== "All") filter.category = category;
    if (q) {
      filter.$or = [
        { title: { $regex: q, $options: "i" } },
        { description: { $regex: q, $options: "i" } },
        { category: { $regex: q, $options: "i" } },
      ];
    }

    if (tab === "following") {
      const user = await getSessionUser();
      if (!user) return NextResponse.json({ streams: [] });
      const follows = await Follow.find({ follower: user._id }).select("following").lean();
      const ids = follows.map((f) => f.following);
      if (ids.length === 0) return NextResponse.json({ streams: [] });
      filter.host = { $in: ids };
    }

    const sort = tab === "trending" ? { peakViewers: -1, giftsValueCoins: -1 } : { viewerCount: -1, startedAt: -1 };

    const streams = await LiveStream.find(filter)
      .populate("host", "name username displayName avatar image isVerified followersCount")
      .sort(sort)
      .limit(40)
      .lean();

    return NextResponse.json({
      streams: streams.map((s) => ({
        ...s,
        _id: String(s._id),
        host: s.host ? { ...s.host, _id: String(s.host._id) } : null,
      })),
    });
  } catch (err) {
    return NextResponse.json({ streams: [], error: err?.message }, { status: 500 });
  }
}
