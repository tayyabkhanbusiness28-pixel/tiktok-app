import mongoose from "mongoose";

const LiveStreamSchema = new mongoose.Schema(
  {
    host: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    title: { type: String, required: true, maxlength: 120 },
    category: { type: String, default: "Chatting" },
    thumbnailUrl: { type: String, default: "" },
    roomName: { type: String, required: true, unique: true },
    status: {
      type: String,
      enum: ["live", "ended"],
      default: "live",
      index: true,
    },
    viewerCount: { type: Number, default: 1, min: 0 },
    peakViewers: { type: Number, default: 1, min: 0 },
    likesCount: { type: Number, default: 0, min: 0 },
    giftsValueCoins: { type: Number, default: 0, min: 0 },
    latestFrame: { type: String, default: "" },
    frameUpdatedAt: { type: Date, default: null },
    comments: {
      type: [
        {
          user: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
          username: String,
          avatar: String,
          text: String,
          type: { type: String, enum: ["chat", "gift", "system"], default: "chat" },
          createdAt: { type: Date, default: Date.now },
        },
      ],
      default: [],
    },
    moderators: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    blockedViewers: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    startedAt: { type: Date, default: Date.now },
    endedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

export default mongoose.models.LiveStream ||
  mongoose.model("LiveStream", LiveStreamSchema);
