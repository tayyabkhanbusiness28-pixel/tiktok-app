import mongoose from "mongoose";

const LiveStreamSchema = new mongoose.Schema(
  {
    host: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    title: { type: String, required: true, maxlength: 120 },
    description: { type: String, default: "", maxlength: 500 },
    category: { type: String, default: "Chatting", index: true },
    coverImage: { type: String, default: "" },
    thumbnailUrl: { type: String, default: "" },
    roomName: { type: String, required: true, unique: true, index: true },
    status: {
      type: String,
      enum: ["scheduled", "live", "ended"],
      default: "scheduled",
      index: true,
    },
    visibility: {
      type: String,
      enum: ["public", "followers", "private"],
      default: "public",
    },
    commentsEnabled: { type: Boolean, default: true },
    giftsEnabled: { type: Boolean, default: true },
    slowModeSeconds: { type: Number, default: 0, min: 0, max: 60 },
    maxGuests: { type: Number, default: 4, min: 0, max: 8 },
    recordingEnabled: { type: Boolean, default: false },
    recordingUrl: { type: String, default: "" },
    egressId: { type: String, default: "" },
    viewerCount: { type: Number, default: 0, min: 0 },
    totalViewers: { type: Number, default: 0, min: 0 },
    peakViewers: { type: Number, default: 0, min: 0 },
    likesCount: { type: Number, default: 0, min: 0 },
    totalComments: { type: Number, default: 0, min: 0 },
    totalGifts: { type: Number, default: 0, min: 0 },
    giftsValueCoins: { type: Number, default: 0, min: 0 },
    newFollowersCount: { type: Number, default: 0, min: 0 },
    moderators: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    blockedViewers: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    pinnedCommentId: { type: mongoose.Schema.Types.ObjectId, ref: "LiveComment", default: null },
    startedAt: { type: Date, default: null },
    endedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

LiveStreamSchema.index({ status: 1, viewerCount: -1, createdAt: -1 });
LiveStreamSchema.index({ title: "text", category: "text", description: "text" });

export default mongoose.models.LiveStream ||
  mongoose.model("LiveStream", LiveStreamSchema);
