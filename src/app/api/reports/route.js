import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Report from "@/models/Report";
import { requireAuth } from "@/lib/session";
import { reportCreateSchema } from "@/validators";
import { isValidObjectId } from "@/lib/utils";

export async function POST(req) {
  const { user, error } = await requireAuth();
  if (error) return error;

  try {
    const body = await req.json();
    const parsed = reportCreateSchema.safeParse(body);
    if (!parsed.success || !isValidObjectId(parsed.data.targetId)) {
      return NextResponse.json({ error: "Invalid report payload" }, { status: 400 });
    }

    await connectDB();
    const report = await Report.create({
      reporter: user._id,
      targetType: parsed.data.targetType,
      targetId: parsed.data.targetId,
      reason: parsed.data.reason,
      details: parsed.data.details,
    });

    return NextResponse.json({ report }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: err?.message || "Failed to submit report" }, { status: 500 });
  }
}
