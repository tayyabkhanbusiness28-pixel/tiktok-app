import { NextResponse } from "next/server";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import crypto from "crypto";
import { connectDB } from "@/lib/db";
import Sound from "@/models/Sound";
import { requireAuth } from "@/lib/session";
import { uploadBufferToCloudinary, isReadOnlyServerless } from "@/lib/cloudinary";

const ALLOWED_EXTENSIONS = {
  "audio/mpeg": ".mp3",
  "audio/mp3": ".mp3",
  "audio/wav": ".wav",
  "audio/x-wav": ".wav",
  "audio/mp4": ".m4a",
  "audio/x-m4a": ".m4a",
  "audio/ogg": ".ogg",
  "audio/webm": ".webm",
  "video/mp4": ".mp4",
  "video/webm": ".webm",
  "video/quicktime": ".mov",
};

const MAX_BYTES = 100 * 1024 * 1024; // 100 MB

export async function POST(req) {
  const { user, error } = await requireAuth();
  if (error) return error;

  try {
    const formData = await req.formData();
    const file = formData.get("file");
    const customTitle = String(formData.get("title") || "").trim();
    const customArtist = String(formData.get("artist") || "").trim();
    const langRaw = String(formData.get("lang") || "instrumental").toLowerCase();
    const lang = ["pashto", "urdu", "english", "instrumental"].includes(langRaw)
      ? langRaw
      : "instrumental";
    const duration = Math.max(1, Math.min(600, Math.round(Number(formData.get("duration") || 15))));

    if (!file || typeof file === "string") {
      return NextResponse.json(
        { error: "Please select a video or audio file" },
        { status: 400 }
      );
    }

    const baseMime = String(file.type || "").split(";")[0].trim().toLowerCase();
    const ext =
      ALLOWED_EXTENSIONS[baseMime] ||
      path.extname(file.name || "").toLowerCase() ||
      ".mp4";

    if (![".mp3", ".wav", ".m4a", ".ogg", ".webm", ".mp4", ".mov"].includes(ext)) {
      return NextResponse.json(
        { error: "Unsupported format. Upload MP4, WebM, MOV, MP3, WAV, M4A, or OGG." },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    if (arrayBuffer.byteLength > MAX_BYTES) {
      return NextResponse.json({ error: "File must be 100 MB or smaller" }, { status: 400 });
    }

    const buffer = Buffer.from(arrayBuffer);
    let publicUrl = null;

    // Cloudinary stores audio under resource_type "video"
    const cldResult = await uploadBufferToCloudinary(buffer, {
      folder: "vibesphere/sounds",
      resourceType: "video",
    });

    if (cldResult?.secure_url) {
      publicUrl = cldResult.secure_url;
    } else if (isReadOnlyServerless()) {
      return NextResponse.json(
        {
          error:
            "Cloud storage not configured. Add CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in Vercel Environment Variables and redeploy.",
        },
        { status: 503 }
      );
    } else {
      const uploadDir = path.join(process.cwd(), "public", "uploads", "sounds");
      await mkdir(uploadDir, { recursive: true });
      const filename = `snd-${user._id}-${crypto.randomBytes(6).toString("hex")}${ext}`;
      await writeFile(path.join(uploadDir, filename), buffer);
      publicUrl = `/uploads/sounds/${filename}`;
    }

    const baseName = (file.name || "Extracted Sound").replace(/\.[^.]+$/, "").slice(0, 80);
    const title = customTitle || baseName || "Original Sound";
    const artist = customArtist || user.displayName || user.username || "Creator";

    await connectDB();
    const sound = await Sound.create({
      title,
      artist,
      audioUrl: publicUrl,
      artworkUrl: user.avatar || user.image || "",
      duration,
      lang,
      usesCount: 1,
      isTrending: true,
      licenseStatus: "original",
      createdBy: user._id,
    });

    return NextResponse.json(
      {
        sound: {
          ...sound.toObject(),
          _id: String(sound._id),
        },
        url: publicUrl,
        sourceType: baseMime.startsWith("video/") ? "video" : "audio",
      },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err?.message || "Failed to extract sound from file" },
      { status: 500 }
    );
  }
}
