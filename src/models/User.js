import mongoose from "mongoose";

const UserSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    username: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    displayName: { type: String, trim: true, default: "" },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    emailVerified: { type: Boolean, default: false },
    passwordHash: { type: String, select: false },
    image: { type: String, default: "" },
    avatar: { type: String, default: "" },
    coverImage: { type: String, default: "" },
    bio: { type: String, default: "", maxlength: 220 },
    website: { type: String, default: "", maxlength: 200 },
    role: {
      type: String,
      enum: ["user", "creator", "moderator", "admin"],
      default: "user",
      index: true,
    },
    isVerified: { type: Boolean, default: false },
    isPrivate: { type: Boolean, default: false },
    isBanned: { type: Boolean, default: false },
    isOnline: { type: Boolean, default: false },
    lastSeen: { type: Date, default: Date.now },
    interests: { type: [String], default: [] },
    closeFriends: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    followersCount: { type: Number, default: 0, min: 0 },
    followingCount: { type: Number, default: 0, min: 0 },
    likesCount: { type: Number, default: 0, min: 0 },
    videosCount: { type: Number, default: 0, min: 0 },
    coinsBalance: { type: Number, default: 500, min: 0 },
    earningsCents: { type: Number, default: 0, min: 0 },
    notificationSettings: {
      likes: { type: Boolean, default: true },
      comments: { type: Boolean, default: true },
      follows: { type: Boolean, default: true },
      mentions: { type: Boolean, default: true },
      messages: { type: Boolean, default: true },
      live: { type: Boolean, default: true },
    },
  },
  { timestamps: true }
);

UserSchema.index({ name: "text", username: "text", displayName: "text", bio: "text" });

export default mongoose.models.User || mongoose.model("User", UserSchema);
