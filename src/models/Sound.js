import mongoose from "mongoose";

const SoundSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, maxlength: 120 },
    artist: { type: String, default: "Original Creator", maxlength: 120 },
    artworkUrl: { type: String, default: "" },
    audioUrl: { type: String, default: "" },
    duration: { type: Number, default: 15 },
    lang: {
      type: String,
      enum: ["pashto", "urdu", "english", "instrumental"],
      default: "instrumental",
      index: true,
    },
    mood: { type: String, default: "Trending" },
    usesCount: { type: Number, default: 0, min: 0 },
    favorites: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    isTrending: { type: Boolean, default: false, index: true },
    licenseStatus: {
      type: String,
      enum: ["licensed", "original", "flagged", "removed"],
      default: "original",
    },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  },
  { timestamps: true }
);

SoundSchema.index({ title: "text", artist: "text" });

export default mongoose.models.Sound || mongoose.model("Sound", SoundSchema);
