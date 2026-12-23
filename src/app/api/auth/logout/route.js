import { NextResponse } from "next/server";
import { clearSessionCookie, getSessionUser } from "@/lib/session";
import { connectDB } from "@/lib/db";
import User from "@/models/User";

export async function POST() {
  try {
    const user = await getSessionUser();
    if (user?._id) {
      await connectDB();
      await User.findByIdAndUpdate(user._id, { isOnline: false, lastSeen: new Date() });
    }
    await clearSessionCookie();
    return NextResponse.json({ ok: true });
  } catch {
    await clearSessionCookie();
    return NextResponse.json({ ok: true });
  }
}
