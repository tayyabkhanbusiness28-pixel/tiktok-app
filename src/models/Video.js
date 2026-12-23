import mongoose from "mongoose";

const VideoSchema = new mongoose.Schema(
  {
    author: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    title: { type: String, default: "", maxlength: 150 },
    caption: { type: String, required: true, maxlength: 2200 },
    videoUrl: { type: String, required: true },
    hlsUrl: { type: String, default: "" },
    thumbnailUrl: { type: String, default: "" },
    cloudinaryPublicId: { type: String, default: "" },
    duration: { type: Number, default: 0 },
    aspectRatio: { type: String, default: "9:16" },
    hashtags: { type: [String], default: [], index: true },
    mentions: { type: [String], default: [] },
    location: { type: String, default: "" },
    sound: { type: mongoose.Schema.Types.ObjectId, ref: "Sound", default: null },
    soundTitle: { type: String, default: "Original Sound" },
    soundArtist: { type: String, default: "" },
    soundArtwork: { type: String, default: "" },
    soundUrl: { type: String, default: "" },
    privacy: {
      type: String,
      enum: ["public", "friends", "private"],
      default: "public",
      index: true,
    },
    allowComments: { type: Boolean, default: true },
    status: {
      type: String,
      enum: ["draft", "processing", "scheduled", "published", "removed"],
      default: "published",
      index: true,
    },
    processingStatus: {
      type: String,
      enum: ["pending", "processing", "ready", "failed"],
      default: "ready",
    },
    scheduledAt: { type: Date, default: null },
    viewsCount: { type: Number, default: 0, min: 0 },
    likesCount: { type: Number, default: 0, min: 0 },
    commentsCount: { type: Number, default: 0, min: 0 },
    sharesCount: { type: Number, default: 0, min: 0 },
    bookmarksCount: { type: Number, default: 0, min: 0 },
    repostsCount: { type: Number, default: 0, min: 0 },
    repostedBy: {
      type: [
        {
          user: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
          username: String,
          avatar: String,
          createdAt: { type: Date, default: Date.now },
        },
      ],
      default: [],
    },
    completionRate: { type: Number, default: 0.5, min: 0, max: 1 },
    watchTimeSeconds: { type: Number, default: 0, min: 0 },
    overlays: {
      type: [
        {
          text: String,
          x: Number,
          y: Number,
          color: String,
          fontSize: Number,
        },
      ],
      default: [],
    },
  },
  { timestamps: true }
);

VideoSchema.index({ createdAt: -1, status: 1, privacy: 1 });
VideoSchema.index({ viewsCount: -1, likesCount: -1 });
VideoSchema.index({ caption: "text", title: "text", hashtags: "text", soundTitle: "text" });

export default mongoose.models.Video || mongoose.model("Video", VideoSchema);
