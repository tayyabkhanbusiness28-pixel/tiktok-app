import mongoose from "mongoose";

const SubscriptionSchema = new mongoose.Schema(
  {
    subscriber: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    creator: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    tier: { type: String, enum: ["fan", "vip", "superfan"], default: "fan" },
    priceCents: { type: Number, default: 499 },
    status: {
      type: String,
      enum: ["active", "canceled", "expired"],
      default: "active",
    },
    stripeSubscriptionId: { type: String, default: "" },
    currentPeriodEnd: { type: Date, default: () => new Date(Date.now() + 30 * 86400_000) },
  },
  { timestamps: true }
);

SubscriptionSchema.index({ subscriber: 1, creator: 1 }, { unique: true });

export default mongoose.models.Subscription ||
  mongoose.model("Subscription", SubscriptionSchema);
