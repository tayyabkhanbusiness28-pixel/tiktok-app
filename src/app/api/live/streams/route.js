import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import LiveStream from "@/models/LiveStream";

export async function GET() {
  try {
    await connectDB();
    const streams = await LiveStream.find({ status: "live" })
      .populate("host", "name username displayName avatar isVerified followersCount")
      .sort({ viewerCount: -1, createdAt: -1 })
      .limit(30)
      .lean();

    return NextResponse.json({
      streams: streams.map((s) => ({ ...s, _id: String(s._id) })),
    });
  } catch (err) {
    return NextResponse.json({ streams: [], error: err?.message }, { status: 500 });
  }
}
