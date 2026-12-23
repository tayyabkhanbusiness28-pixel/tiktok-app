import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import User from "@/models/User";
import AuditLog from "@/models/AuditLog";
import { requireRole } from "@/lib/session";
import { isValidObjectId } from "@/lib/utils";

export async function GET() {
  const { error } = await requireRole(["admin", "moderator"]);
  if (error) return error;

  try {
    await connectDB();
    const users = await User.find()
      .select("name username displayName email role isVerified isBanned followersCount videosCount createdAt")
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();

    return NextResponse.json({ users: users.map((u) => ({ ...u, _id: String(u._id) })) });
  } catch (err) {
    return NextResponse.json({ users: [], error: err?.message }, { status: 500 });
  }
}

export async function PATCH(req) {
  const { user: adminUser, error } = await requireRole(["admin"]);
  if (error) return error;

  try {
    const { userId, role, isBanned, isVerified } = await req.json();
    if (!isValidObjectId(userId)) return NextResponse.json({ error: "Invalid userId" }, { status: 400 });

    await connectDB();
    const update = {};
    if (role && ["user", "creator", "moderator", "admin"].includes(role)) update.role = role;
    if (typeof isBanned === "boolean") update.isBanned = isBanned;
    if (typeof isVerified === "boolean") update.isVerified = isVerified;

    const updated = await User.findByIdAndUpdate(userId, { $set: update }, { new: true })
      .select("-passwordHash")
      .lean();

    await AuditLog.create({
      actor: adminUser._id,
      action: "admin.user.update",
      targetType: "user",
      targetId: userId,
      metadata: update,
    });

    return NextResponse.json({ user: updated });
  } catch (err) {
    return NextResponse.json({ error: err?.message }, { status: 500 });
  }
}
