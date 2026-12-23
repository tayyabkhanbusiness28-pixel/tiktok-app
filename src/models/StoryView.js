import mongoose from "mongoose";

const StoryViewSchema = new mongoose.Schema(
  {
    story: { type: mongoose.Schema.Types.ObjectId, ref: "Story", required: true, index: true },
    viewer: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  },
  { timestamps: true }
);

StoryViewSchema.index({ story: 1, viewer: 1 }, { unique: true });

export default mongoose.models.StoryView || mongoose.model("StoryView", StoryViewSchema);
