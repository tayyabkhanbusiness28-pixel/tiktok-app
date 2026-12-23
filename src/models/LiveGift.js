import mongoose from "mongoose";

const LiveGiftSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true },
    emoji: { type: String, required: true },
    coinCost: { type: Number, required: true, min: 1 },
    animationType: {
      type: String,
      enum: ["float", "burst", "sparkle", "shine", "royal", "rocket"],
      default: "float",
    },
    isPremium: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export default mongoose.models.LiveGift ||
  mongoose.model("LiveGift", LiveGiftSchema);
