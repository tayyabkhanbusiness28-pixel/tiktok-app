import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Notification from "@/models/Notification";
import { requireAuth } from "@/lib/session";
import { isValidObjectId } from "@/lib/utils";

export async function PATCH(req, { params }) {
  const { user, error } = await requireAuth();
  if (error) return error;

  try {
    const { id } = await params;
    if (!isValidObjectId(id)) return NextResponse.json({ error: "Invalid id" }, { status: 400 });

    await connectDB();
    const updated = await Notification.findOneAndUpdate(
      { _id: id, recipient: user._id },
      { $set: { isRead: true } },
      { new: true }
    );
    if (!updated) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json({ notification: updated });
  } catch (err) {
    return NextResponse.json({ error: err?.message }, { status: 500 });
  }
}
