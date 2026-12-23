import mongoose from "mongoose";

const GiftSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true },
    icon: { type: String, default: "🎁" },
    coinCost: { type: Number, required: true, min: 1 },
    animationType: { type: String, default: "sparkle" },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export default mongoose.models.Gift || mongoose.model("Gift", GiftSchema);
