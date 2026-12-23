import { NextResponse } from "next/server";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import crypto from "crypto";
import { connectDB } from "@/lib/db";
import User from "@/models/User";
import { requireAuth } from "@/lib/session";
import { uploadBufferToCloudinary, isReadOnlyServerless } from "@/lib/cloudinary";

const ALLOWED_TYPES = {
  "image/jpeg": ".jpg",
  "image/jpg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
};

const MAX_BYTES = 5 * 1024 * 1024; // 5 MB

export async function POST(req) {
  const { user, error } = await requireAuth();
  if (error) return error;

  try {
    const formData = await req.formData();
    const file = formData.get("file");
    const kind = formData.get("kind") === "cover" ? "cover" : "avatar";

    if (!file || typeof file === "string") {
      return NextResponse.json({ error: "Please select an image file" }, { status: 400 });
    }

    const baseMime = String(file.type || "").split(";")[0].trim().toLowerCase();
    const ext = ALLOWED_TYPES[baseMime];
    if (!ext) {
      return NextResponse.json(
        { error: "Only JPG, PNG, WebP, and GIF images are allowed" },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    if (arrayBuffer.byteLength > MAX_BYTES) {
      return NextResponse.json({ error: "Image must be 5 MB or smaller" }, { status: 400 });
    }

    const buffer = Buffer.from(arrayBuffer);
    let publicUrl = null;

    const cldResult = await uploadBufferToCloudinary(buffer, {
      folder: "vibesphere/profiles",
      resourceType: "image",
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
      const uploadDir = path.join(process.cwd(), "public", "uploads", "profiles");
      await mkdir(uploadDir, { recursive: true });
      const filename = `${kind}-${user._id}-${crypto.randomBytes(6).toString("hex")}${ext}`;
      await writeFile(path.join(uploadDir, filename), buffer);
      publicUrl = `/uploads/profiles/${filename}`;
    }

    await connectDB();
    const updateField = kind === "cover" ? { coverImage: publicUrl } : { avatar: publicUrl, image: publicUrl };

    const updated = await User.findByIdAndUpdate(
      user._id,
      { $set: updateField },
      { returnDocument: "after" }
    )
      .select("-passwordHash")
      .lean();

    return NextResponse.json({
      url: publicUrl,
      kind,
      user: { ...updated, _id: String(updated._id), id: String(updated._id) },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err?.message || "Failed to upload image" },
      { status: 500 }
    );
  }
}
