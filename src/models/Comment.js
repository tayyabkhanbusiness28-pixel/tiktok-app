import mongoose from "mongoose";

const CommentSchema = new mongoose.Schema(
  {
    author: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    targetType: { type: String, enum: ["video", "post"], default: "video", index: true },
    targetId: { type: mongoose.Schema.Types.ObjectId, required: true, index: true },
    parentId: { type: mongoose.Schema.Types.ObjectId, ref: "Comment", default: null, index: true },
    text: { type: String, required: true, maxlength: 1000 },
    likesCount: { type: Number, default: 0, min: 0 },
    repliesCount: { type: Number, default: 0, min: 0 },
    isDeleted: { type: Boolean, default: false },
  },
  { timestamps: true }
);

CommentSchema.index({ targetType: 1, targetId: 1, createdAt: -1 });

export default mongoose.models.Comment || mongoose.model("Comment", CommentSchema);
