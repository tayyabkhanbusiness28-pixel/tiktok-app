import mongoose from "mongoose";

const LikeSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    targetType: { type: String, enum: ["video", "post", "comment", "story"], required: true },
    targetId: { type: mongoose.Schema.Types.ObjectId, required: true },
  },
  { timestamps: true }
);

LikeSchema.index({ user: 1, targetType: 1, targetId: 1 }, { unique: true });

export default mongoose.models.Like || mongoose.model("Like", LikeSchema);
