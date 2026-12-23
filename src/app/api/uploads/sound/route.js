import { NextResponse } from "next/server";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import crypto from "crypto";
import { requireAuth } from "@/lib/session";

const ALLOWED_TYPES = {
  "audio/mpeg": ".mp3",
  "audio/mp3": ".mp3",
  "audio/wav": ".wav",
  "audio/x-wav": ".wav",
  "audio/mp4": ".m4a",
  "audio/x-m4a": ".m4a",
  "audio/ogg": ".ogg",
  "audio/webm": ".webm",
};

const MAX_BYTES = 20 * 1024 * 1024; // 20 MB

export async function POST(req) {
  const { user, error } = await requireAuth();
  if (error) return error;

  try {
    const formData = await req.formData();
    const file = formData.get("file");

    if (!file || typeof file === "string") {
      return NextResponse.json({ error: "Please select an audio file" }, { status: 400 });
    }

    const ext = ALLOWED_TYPES[file.type] || ".mp3";
    const arrayBuffer = await file.arrayBuffer();
    if (arrayBuffer.byteLength > MAX_BYTES) {
      return NextResponse.json({ error: "Audio file must be 20 MB or smaller" }, { status: 400 });
    }

    const uploadDir = path.join(process.cwd(), "public", "uploads", "sounds");
    await mkdir(uploadDir, { recursive: true });

    const filename = `snd-${user._id}-${crypto.randomBytes(6).toString("hex")}${ext}`;
    const filePath = path.join(uploadDir, filename);
    await writeFile(filePath, Buffer.from(arrayBuffer));

    return NextResponse.json({
      url: `/uploads/sounds/${filename}`,
      title: file.name.replace(/\.[^.]+$/, "").slice(0, 80) || "Custom Sound",
    });
  } catch (err) {
    return NextResponse.json(
      { error: err?.message || "Failed to upload sound" },
      { status: 500 }
    );
  }
}
