import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import User from "@/models/User";
import { requireAuth } from "@/lib/session";
import { profileUpdateSchema } from "@/validators";

export async function PATCH(req) {
  const { user, error } = await requireAuth();
  if (error) return error;

  try {
    const body = await req.json();
    const parsed = profileUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid profile fields" }, { status: 400 });
    }

    await connectDB();
    const updated = await User.findByIdAndUpdate(
      user._id,
      { $set: parsed.data },
      { returnDocument: "after" }
    )
      .select("-passwordHash")
      .lean();

    return NextResponse.json({ user: { ...updated, _id: String(updated._id), id: String(updated._id) } });
  } catch (err) {
    return NextResponse.json({ error: err?.message || "Failed to update profile" }, { status: 500 });
  }
}
