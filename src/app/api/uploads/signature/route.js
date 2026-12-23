import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/session";
import { createUploadSignature } from "@/lib/cloudinary";

export async function POST(req) {
  const { error } = await requireAuth();
  if (error) return error;

  try {
    const body = await req.json().catch(() => ({}));
    const folder = body.folder || "vibesphere/videos";
    const resourceType = body.resourceType || "video";

    const signed = createUploadSignature({ folder, resourceType });
    if (!signed) {
      return NextResponse.json(
        {
          configured: false,
          error: "Cloudinary credentials are not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET.",
        },
        { status: 503 }
      );
    }

    return NextResponse.json({ configured: true, ...signed });
  } catch (err) {
    return NextResponse.json({ error: err?.message || "Failed to sign upload" }, { status: 500 });
  }
}
