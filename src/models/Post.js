import mongoose from "mongoose";

const PostSchema = new mongoose.Schema(
  {
    author: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    caption: { type: String, required: true, maxlength: 2200 },
    mediaType: {
      type: String,
      enum: ["image", "carousel", "video", "text"],
      default: "image",
    },
    mediaUrls: { type: [String], default: [] },
    hashtags: { type: [String], default: [], index: true },
    mentions: { type: [String], default: [] },
    location: { type: String, default: "" },
    privacy: {
      type: String,
      enum: ["public", "friends", "private"],
      default: "public",
    },
    likesCount: { type: Number, default: 0, min: 0 },
    commentsCount: { type: Number, default: 0, min: 0 },
    sharesCount: { type: Number, default: 0, min: 0 },
    bookmarksCount: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true }
);

PostSchema.index({ createdAt: -1, author: 1 });

export default mongoose.models.Post || mongoose.model("Post", PostSchema);
