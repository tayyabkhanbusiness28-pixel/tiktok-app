import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Notification from "@/models/Notification";
import { requireAuth } from "@/lib/session";

export async function GET() {
  const { user, error } = await requireAuth();
  if (error) return error;

  try {
    await connectDB();
    const notifications = await Notification.find({ recipient: user._id })
      .populate("actor", "name username displayName avatar image isVerified")
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();

    const unreadCount = notifications.filter((n) => !n.isRead).length;

    return NextResponse.json({
      notifications: notifications.map((n) => ({ ...n, _id: String(n._id) })),
      unreadCount,
    });
  } catch (err) {
    return NextResponse.json({ notifications: [], unreadCount: 0, error: err?.message }, { status: 500 });
  }
}

export async function PATCH() {
  const { user, error } = await requireAuth();
  if (error) return error;

  try {
    await connectDB();
    await Notification.updateMany({ recipient: user._id, isRead: false }, { $set: { isRead: true } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: err?.message }, { status: 500 });
  }
}
