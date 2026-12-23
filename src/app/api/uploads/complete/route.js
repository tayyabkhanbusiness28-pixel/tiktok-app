import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Video from "@/models/Video";
import { verifyCloudinaryWebhook } from "@/lib/cloudinary";
import { isValidObjectId } from "@/lib/utils";

export async function POST(req) {
  try {
    const rawBody = await req.text();
    const signature = req.headers.get("x-cld-signature");
    const timestamp = req.headers.get("x-cld-timestamp");

    if (process.env.CLOUDINARY_API_SECRET && signature && timestamp) {
      const valid = verifyCloudinaryWebhook(rawBody, timestamp, signature);
      if (!valid) {
        return NextResponse.json({ error: "Invalid webhook signature" }, { status: 401 });
      }
    }

    const data = JSON.parse(rawBody || "{}");
    await connectDB();

    if (data.videoId && isValidObjectId(data.videoId)) {
      await Video.findByIdAndUpdate(data.videoId, {
        $set: {
          processingStatus: "ready",
          status: "published",
          hlsUrl: data.playback_url || data.hlsUrl || "",
          thumbnailUrl: data.thumbnailUrl || "",
        },
      });
    }

    return NextResponse.json({ received: true });
  } catch (err) {
    return NextResponse.json({ error: err?.message || "Webhook error" }, { status: 500 });
  }
}
