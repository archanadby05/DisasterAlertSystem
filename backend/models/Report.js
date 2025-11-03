import mongoose from "mongoose";

const reportSchema = new mongoose.Schema({
  latitude: Number,
  longitude: Number,
  description: String,
  imageUrl: String,
  type: String,
  severity: String,
  timestamp: { type: Date, default: Date.now }
});

export default mongoose.model("Report", reportSchema);
