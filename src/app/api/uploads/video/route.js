import { NextResponse } from "next/server";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import crypto from "crypto";
import { requireAuth } from "@/lib/session";
import { uploadBufferToCloudinary, isReadOnlyServerless } from "@/lib/cloudinary";

const ALLOWED_TYPES = {
  "video/mp4": ".mp4",
  "video/x-m4v": ".m4v",
  "video/webm": ".webm",
  "video/quicktime": ".mov",
  "video/x-matroska": ".mkv",
  "video/x-msvideo": ".avi",
  "video/3gpp": ".3gp",
  "image/jpeg": ".jpg",
  "image/jpg": ".jpg",
  "image/pjpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
  "image/avif": ".avif",
  "image/bmp": ".bmp",
};

const ALLOWED_EXTS = new Set([
  ".mp4", ".m4v", ".webm", ".mov", ".mkv", ".avi", ".3gp",
  ".jpg", ".jpeg", ".jfif", ".png", ".webp", ".gif", ".avif", ".bmp",
]);

const MAX_BYTES = 100 * 1024 * 1024; // 100 MB

export async function POST(req) {
  const { user, error } = await requireAuth();
  if (error) return error;

  try {
    const formData = await req.formData();
    const file = formData.get("file");

    if (!file || typeof file === "string") {
      return NextResponse.json({ error: "Please select a video file" }, { status: 400 });
    }

    const baseMime = String(file.type || "").split(";")[0].trim().toLowerCase();
    const rawExt = path.extname(file.name || "").toLowerCase();
    const ext = ALLOWED_TYPES[baseMime] || (ALLOWED_EXTS.has(rawExt) ? rawExt : null);

    if (!ext) {
      return NextResponse.json(
        { error: `Unsupported format (${baseMime || rawExt || "unknown"}). Please upload a video or image file.` },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    if (arrayBuffer.byteLength > MAX_BYTES) {
      return NextResponse.json({ error: "File exceeds 100 MB limit" }, { status: 400 });
    }

    const buffer = Buffer.from(arrayBuffer);

    // 1. Prefer Cloudinary in production (required on Vercel read-only filesystem)
    const isImg = baseMime.startsWith("image/") || [".jpg", ".jpeg", ".jfif", ".png", ".webp", ".gif", ".avif", ".bmp"].includes(ext);
    const cldResult = await uploadBufferToCloudinary(buffer, {
      folder: isImg ? "vibesphere/images" : "vibesphere/videos",
      resourceType: isImg ? "image" : "video",
    });

    if (cldResult?.secure_url) {
      return NextResponse.json({
        url: cldResult.secure_url,
        mimeType: file.type,
        size: arrayBuffer.byteLength,
        storage: "cloudinary",
      });
    }

    if (isReadOnlyServerless()) {
      return NextResponse.json(
        {
          error:
            "Cloud storage not configured. Add CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in Vercel Environment Variables and redeploy.",
        },
        { status: 503 }
      );
    }

    // 2. Local development fallback
    const uploadDir = path.join(process.cwd(), "public", "uploads", "videos");
    await mkdir(uploadDir, { recursive: true });

    const filename = `vid-${user._id}-${crypto.randomBytes(6).toString("hex")}${ext}`;
    const filePath = path.join(uploadDir, filename);
    await writeFile(filePath, buffer);

    return NextResponse.json({
      url: `/uploads/videos/${filename}`,
      mimeType: file.type,
      size: arrayBuffer.byteLength,
      storage: "local",
    });
  } catch (err) {
    return NextResponse.json(
      { error: err?.message || "Failed to upload video" },
      { status: 500 }
    );
  }
}
