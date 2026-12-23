import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import LiveGuest from "@/models/LiveGuest";
import { requireAuth } from "@/lib/session";
import { isValidObjectId } from "@/lib/utils";

export async function POST(req, { params }) {
  const { user, error } = await requireAuth();
  if (error) return error;

  try {
    const { id } = await params;
    if (!isValidObjectId(id)) return NextResponse.json({ error: "Invalid liveId" }, { status: 400 });

    await connectDB();
    await LiveGuest.findOneAndUpdate(
      { liveId: id, userId: user._id },
      { $set: { status: "rejected" } }
    );

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: err?.message || "Failed to reject invite" }, { status: 500 });
  }
}
