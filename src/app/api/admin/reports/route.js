import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Report from "@/models/Report";
import AuditLog from "@/models/AuditLog";
import { requireRole } from "@/lib/session";
import { isValidObjectId } from "@/lib/utils";

export async function GET() {
  const { error } = await requireRole(["admin", "moderator"]);
  if (error) return error;

  try {
    await connectDB();
    const reports = await Report.find()
      .populate("reporter", "username displayName")
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();

    return NextResponse.json({ reports: reports.map((r) => ({ ...r, _id: String(r._id) })) });
  } catch (err) {
    return NextResponse.json({ reports: [], error: err?.message }, { status: 500 });
  }
}

export async function PATCH(req) {
  const { user: moderator, error } = await requireRole(["admin", "moderator"]);
  if (error) return error;

  try {
    const { reportId, status, resolutionNote = "" } = await req.json();
    if (!isValidObjectId(reportId)) return NextResponse.json({ error: "Invalid reportId" }, { status: 400 });

    await connectDB();
    const report = await Report.findByIdAndUpdate(
      reportId,
      { $set: { status, resolutionNote, reviewedBy: moderator._id } },
      { new: true }
    );

    await AuditLog.create({
      actor: moderator._id,
      action: "admin.report.update",
      targetType: "report",
      targetId: reportId,
      metadata: { status, resolutionNote },
    });

    return NextResponse.json({ report });
  } catch (err) {
    return NextResponse.json({ error: err?.message }, { status: 500 });
  }
}
