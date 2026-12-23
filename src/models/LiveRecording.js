import mongoose from "mongoose";

const LiveRecordingSchema = new mongoose.Schema(
  {
    liveId: { type: mongoose.Schema.Types.ObjectId, ref: "LiveStream", required: true, index: true },
    hostId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    egressId: { type: String, default: "" },
    recordingUrl: { type: String, default: "" },
    durationSeconds: { type: Number, default: 0 },
    status: {
      type: String,
      enum: ["recording", "processing", "ready", "failed"],
      default: "processing",
    },
  },
  { timestamps: true }
);

export default mongoose.models.LiveRecording ||
  mongoose.model("LiveRecording", LiveRecordingSchema);
