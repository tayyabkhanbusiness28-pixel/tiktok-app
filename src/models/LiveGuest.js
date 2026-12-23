import mongoose from "mongoose";

const LiveGuestSchema = new mongoose.Schema(
  {
    liveId: { type: mongoose.Schema.Types.ObjectId, ref: "LiveStream", required: true, index: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    invitedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    status: {
      type: String,
      enum: ["invited", "requested", "accepted", "rejected", "removed"],
      default: "invited",
      index: true,
    },
    isMuted: { type: Boolean, default: false },
    cameraEnabled: { type: Boolean, default: true },
    joinedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

LiveGuestSchema.index({ liveId: 1, userId: 1 }, { unique: true });

export default mongoose.models.LiveGuest ||
  mongoose.model("LiveGuest", LiveGuestSchema);
