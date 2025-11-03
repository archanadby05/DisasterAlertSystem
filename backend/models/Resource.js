import mongoose from "mongoose";

const resourceSchema = new mongoose.Schema({
  name: String,
  type: String,
  latitude: Number,
  longitude: Number,
  available: { type: Boolean, default: true },
  assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: "Report", default: null }
});

export default mongoose.model("Resource", resourceSchema);
