import mongoose from "mongoose";

const LiveCommentSchema = new mongoose.Schema(
  {
    liveId: { type: mongoose.Schema.Types.ObjectId, ref: "LiveStream", required: true, index: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    username: { type: String, required: true },
    displayName: { type: String, default: "" },
    avatar: { type: String, default: "" },
    text: { type: String, required: true, maxlength: 300 },
    type: { type: String, enum: ["chat", "gift", "system"], default: "chat" },
    isPinned: { type: Boolean, default: false, index: true },
    isDeleted: { type: Boolean, default: false },
  },
  { timestamps: true }
);

LiveCommentSchema.index({ liveId: 1, createdAt: -1 });

export default mongoose.models.LiveComment ||
  mongoose.model("LiveComment", LiveCommentSchema);
