import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import LiveStream from "@/models/LiveStream";
import LiveComment from "@/models/LiveComment";
import GiftTransaction from "@/models/GiftTransaction";
import User from "@/models/User";
import { requireAuth } from "@/lib/session";
import { isValidObjectId } from "@/lib/utils";

const GIFT_CATALOG = {
  rose: { name: "Rose", emoji: "🌹", coinCost: 1 },
  heart: { name: "Heart", emoji: "❤️", coinCost: 5 },
  star: { name: "Star", emoji: "⭐", coinCost: 15 },
  diamond: { name: "Diamond", emoji: "💎", coinCost: 100 },
  crown: { name: "Crown", emoji: "👑", coinCost: 250 },
  rocket: { name: "Rocket", emoji: "🚀", coinCost: 500 },
};

export async function POST(req, { params }) {
  const { user, error } = await requireAuth();
  if (error) return error;

  try {
    const { id } = await params;
    if (!isValidObjectId(id)) return NextResponse.json({ error: "Invalid liveId" }, { status: 400 });

    const { giftKey, quantity = 1 } = await req.json();
    const gift = GIFT_CATALOG[String(giftKey || "").toLowerCase()];
    if (!gift) return NextResponse.json({ error: "Invalid gift" }, { status: 400 });

    const qty = Math.max(1, Math.min(99, Math.floor(Number(quantity) || 1)));
    const totalCoins = gift.coinCost * qty;

    await connectDB();
    const stream = await LiveStream.findById(id).lean();
    if (!stream) return NextResponse.json({ error: "Stream not found" }, { status: 404 });
    if (stream.giftsEnabled === false) {
      return NextResponse.json({ error: "Gifts are disabled for this live stream" }, { status: 403 });
    }

    // Atomic balance deduction — prevents race conditions or frontend tampering
    const debitedUser = await User.findOneAndUpdate(
      { _id: user._id, coinsBalance: { $gte: totalCoins } },
      { $inc: { coinsBalance: -totalCoins } },
      { returnDocument: "after" }
    );

    if (!debitedUser) {
      return NextResponse.json(
        { error: `Insufficient coins. You need ${totalCoins} coins for ${gift.name}.` },
        { status: 400 }
      );
    }

    const [tx, comment] = await Promise.all([
      GiftTransaction.create({
        liveId: id,
        senderId: user._id,
        receiverId: stream.host,
        giftName: gift.name,
        giftEmoji: gift.emoji,
        quantity: qty,
        coinCost: gift.coinCost,
        totalCoins,
        status: "completed",
      }),
      LiveComment.create({
        liveId: id,
        userId: user._id,
        username: user.username,
        displayName: user.displayName || user.username,
        avatar: user.avatar || user.image || "",
        text: `sent ${qty}× ${gift.name} ${gift.emoji}`,
        type: "gift",
      }),
      User.findByIdAndUpdate(stream.host, { $inc: { earningsCents: totalCoins } }),
      LiveStream.findByIdAndUpdate(id, {
        $inc: { totalGifts: qty, giftsValueCoins: totalCoins, totalComments: 1 },
      }),
    ]);

    return NextResponse.json({
      transaction: { ...tx.toObject(), _id: String(tx._id) },
      comment: { ...comment.toObject(), _id: String(comment._id) },
      gift,
      quantity: qty,
      coinsBalance: debitedUser.coinsBalance,
    });
  } catch (err) {
    return NextResponse.json({ error: err?.message || "Failed to send gift" }, { status: 500 });
  }
}
