import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import LiveReport from "@/models/LiveReport";
import { requireAuth } from "@/lib/session";
import { isValidObjectId } from "@/lib/utils";

export async function POST(req, { params }) {
  const { user, error } = await requireAuth();
  if (error) return error;

  try {
    const { id } = await params;
    if (!isValidObjectId(id)) return NextResponse.json({ error: "Invalid liveId" }, { status: 400 });

    const { reason = "Inappropriate content", details = "" } = await req.json();
    await connectDB();

    const report = await LiveReport.create({
      liveId: id,
      reporterId: user._id,
      reason: String(reason).slice(0, 120),
      details: String(details).slice(0, 1000),
    });

    return NextResponse.json({ report }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: err?.message || "Failed to submit report" }, { status: 500 });
  }
}
