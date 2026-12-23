import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import LiveStream from "@/models/LiveStream";
import User from "@/models/User";
import { requireAuth } from "@/lib/session";
import { isValidObjectId } from "@/lib/utils";

export async function GET(req, { params }) {
  try {
    const { id } = await params;
    if (!isValidObjectId(id)) {
      return NextResponse.json({ error: "Invalid stream id" }, { status: 400 });
    }
    await connectDB();
    const stream = await LiveStream.findById(id)
      .populate("host", "name username displayName avatar image isVerified followersCount")
      .lean();

    if (!stream) return NextResponse.json({ error: "Stream not found" }, { status: 404 });

    return NextResponse.json({
      stream: {
        ...stream,
        _id: String(stream._id),
        comments: (stream.comments || []).slice(-50),
      },
    });
  } catch (err) {
    return NextResponse.json({ error: err?.message || "Failed to load stream" }, { status: 500 });
  }
}

export async function POST(req, { params }) {
  const { id } = await params;
  if (!isValidObjectId(id)) {
    return NextResponse.json({ error: "Invalid stream id" }, { status: 400 });
  }

  try {
    const body = await req.json();
    const { action, text, giftName, coins = 0 } = body;

    await connectDB();
    const stream = await LiveStream.findById(id);
    if (!stream) return NextResponse.json({ error: "Stream not found" }, { status: 404 });

    if (action === "like") {
      stream.likesCount += 1;
      await stream.save();
      return NextResponse.json({ likesCount: stream.likesCount });
    }

    if (action === "join") {
      stream.viewerCount += 1;
      if (stream.viewerCount > stream.peakViewers) stream.peakViewers = stream.viewerCount;
      await stream.save();
      return NextResponse.json({ viewerCount: stream.viewerCount });
    }

    if (action === "leave") {
      stream.viewerCount = Math.max(0, stream.viewerCount - 1);
      await stream.save();
      return NextResponse.json({ viewerCount: stream.viewerCount });
    }

    // Authenticated actions: comment & gift
    const { user, error } = await requireAuth();
    if (error) return error;

    if (action === "frame") {
      if (String(stream.host) !== String(user._id)) {
        return NextResponse.json({ error: "Only host can publish frames" }, { status: 403 });
      }
      const frame = typeof body.frame === "string" ? body.frame : "";
      if (!frame.startsWith("data:image/") || frame.length > 350_000) {
        return NextResponse.json({ error: "Invalid frame payload" }, { status: 400 });
      }
      const updateSet = {
        latestFrame: frame,
        frameUpdatedAt: new Date(),
      };
      if (!stream.thumbnailUrl) {
        updateSet.thumbnailUrl = frame;
      }
      await LiveStream.collection.findOneAndUpdate(
        { _id: stream._id },
        { $set: updateSet }
      );
      return NextResponse.json({ ok: true });
    }

    if (action === "comment") {
      const clean = String(text || "").trim().slice(0, 240);
      if (!clean) return NextResponse.json({ error: "Comment cannot be empty" }, { status: 400 });
      const newComment = {
        user: user._id,
        username: user.username,
        avatar: user.avatar || user.image || "",
        text: clean,
        type: "chat",
        createdAt: new Date(),
      };
      const updated = await LiveStream.collection.findOneAndUpdate(
        { _id: stream._id },
        { $push: { comments: { $each: [newComment], $slice: -100 } } },
        { returnDocument: "after" }
      );
      const list = updated?.comments || updated?.value?.comments || [newComment];
      return NextResponse.json({ comments: list.slice(-50) });
    }

    if (action === "gift") {
      const cost = Math.max(1, Number(coins) || 1);
      const dbUser = await User.findById(user._id);
      if (!dbUser || dbUser.coinsBalance < cost) {
        return NextResponse.json({ error: "Not enough coins" }, { status: 400 });
      }
      dbUser.coinsBalance -= cost;
      await dbUser.save();

      const giftComment = {
        user: user._id,
        username: user.username,
        avatar: user.avatar || user.image || "",
        text: `sent ${giftName || "a gift"} (${cost} coins)`,
        type: "gift",
        createdAt: new Date(),
      };
      const updated = await LiveStream.collection.findOneAndUpdate(
        { _id: stream._id },
        {
          $inc: { giftsValueCoins: cost },
          $push: { comments: { $each: [giftComment], $slice: -100 } },
        },
        { returnDocument: "after" }
      );
      const doc = updated?.value || updated;

      await User.findByIdAndUpdate(stream.host, { $inc: { earningsCents: cost } });

      return NextResponse.json({
        giftsValueCoins: doc?.giftsValueCoins ?? (stream.giftsValueCoins || 0) + cost,
        coinsBalance: dbUser.coinsBalance,
        comments: (doc?.comments || [giftComment]).slice(-50),
      });
    }

    return NextResponse.json({ error: "Unsupported action" }, { status: 400 });
  } catch (err) {
    return NextResponse.json({ error: err?.message || "LIVE action failed" }, { status: 500 });
  }
}
