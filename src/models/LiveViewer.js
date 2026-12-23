import mongoose from "mongoose";

const LiveViewerSchema = new mongoose.Schema(
  {
    liveId: { type: mongoose.Schema.Types.ObjectId, ref: "LiveStream", required: true, index: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    isActive: { type: Boolean, default: true, index: true },
    joinedAt: { type: Date, default: Date.now },
    leftAt: { type: Date, default: null },
  },
  { timestamps: true }
);

LiveViewerSchema.index({ liveId: 1, userId: 1 }, { unique: true });

export default mongoose.models.LiveViewer ||
  mongoose.model("LiveViewer", LiveViewerSchema);
