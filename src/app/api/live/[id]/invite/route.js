import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import LiveStream from "@/models/LiveStream";
import LiveGuest from "@/models/LiveGuest";
import Notification from "@/models/Notification";
import { requireAuth } from "@/lib/session";
import { isValidObjectId } from "@/lib/utils";

export async function POST(req, { params }) {
  const { user, error } = await requireAuth();
  if (error) return error;

  try {
    const { id } = await params;
    const { guestUserId } = await req.json();
    if (!isValidObjectId(id) || !isValidObjectId(guestUserId)) {
      return NextResponse.json({ error: "Invalid id" }, { status: 400 });
    }

    await connectDB();
    const stream = await LiveStream.findById(id).lean();
    if (!stream) return NextResponse.json({ error: "Stream not found" }, { status: 404 });
    if (String(stream.host) !== String(user._id)) {
      return NextResponse.json({ error: "Only host can invite guests" }, { status: 403 });
    }

    const acceptedCount = await LiveGuest.countDocuments({ liveId: id, status: "accepted" });
    if (acceptedCount >= (stream.maxGuests || 4)) {
      return NextResponse.json({ error: "Maximum guest limit reached" }, { status: 400 });
    }

    const guest = await LiveGuest.findOneAndUpdate(
      { liveId: id, userId: guestUserId },
      { $set: { invitedBy: user._id, status: "invited" } },
      { upsert: true, returnDocument: "after" }
    );

    await Notification.create({
      recipient: guestUserId,
      actor: user._id,
      type: "live",
      message: `${user.displayName || user.username} invited you to join their LIVE`,
      targetType: "live",
      targetId: stream._id,
    }).catch(() => {});

    return NextResponse.json({ guest: { ...guest.toObject(), _id: String(guest._id) } }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: err?.message || "Failed to invite guest" }, { status: 500 });
  }
}
