import mongoose from "mongoose";

const GiftTransactionSchema = new mongoose.Schema(
  {
    liveId: { type: mongoose.Schema.Types.ObjectId, ref: "LiveStream", required: true, index: true },
    senderId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    receiverId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    giftId: { type: mongoose.Schema.Types.ObjectId, ref: "LiveGift", default: null },
    giftName: { type: String, required: true },
    giftEmoji: { type: String, default: "🎁" },
    quantity: { type: Number, default: 1, min: 1 },
    coinCost: { type: Number, required: true, min: 1 },
    totalCoins: { type: Number, required: true, min: 1 },
    status: {
      type: String,
      enum: ["completed", "failed", "refunded"],
      default: "completed",
    },
  },
  { timestamps: true }
);

GiftTransactionSchema.index({ liveId: 1, createdAt: -1 });

export default mongoose.models.GiftTransaction ||
  mongoose.model("GiftTransaction", GiftTransactionSchema);
