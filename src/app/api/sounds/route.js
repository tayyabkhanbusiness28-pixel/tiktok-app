import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Sound from "@/models/Sound";

export async function GET(req) {
  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const language = (searchParams.get("language") || searchParams.get("lang") || "").toLowerCase();
    const filter = { licenseStatus: { $ne: "removed" } };
    if (language && language !== "all") {
      filter.lang = language;
    }
    const sounds = await Sound.find(filter)
      .sort({ usesCount: -1 })
      .limit(60)
      .lean();
    return NextResponse.json({ sounds: sounds.map((s) => ({ ...s, _id: String(s._id) })) });
  } catch (err) {
    return NextResponse.json({ sounds: [], error: err?.message }, { status: 500 });
  }
}
