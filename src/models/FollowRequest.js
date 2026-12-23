import mongoose from "mongoose";

const FollowRequestSchema = new mongoose.Schema(
  {
    sender: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    recipient: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    status: {
      type: String,
      enum: ["pending", "accepted", "rejected"],
      default: "pending",
    },
  },
  { timestamps: true }
);

FollowRequestSchema.index({ sender: 1, recipient: 1 }, { unique: true });

export default mongoose.models.FollowRequest ||
  mongoose.model("FollowRequest", FollowRequestSchema);
