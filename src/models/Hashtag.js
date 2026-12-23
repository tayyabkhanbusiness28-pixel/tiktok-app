import mongoose from "mongoose";

const HashtagSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    videosCount: { type: Number, default: 0, min: 0 },
    viewsCount: { type: Number, default: 0, min: 0 },
    isTrending: { type: Boolean, default: false, index: true },
    category: { type: String, default: "General" },
  },
  { timestamps: true }
);

export default mongoose.models.Hashtag || mongoose.model("Hashtag", HashtagSchema);
