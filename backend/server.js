import express from "express";
import mongoose from "mongoose";
import AWS from "aws-sdk";
import dotenv from "dotenv";
import cors from "cors";
import multer from "multer";
import Resource from "./models/Resource.js";

dotenv.config();

const app = express();
app.use(express.json());
app.use(cors());

AWS.config.update({
  accessKeyId: process.env.AWS_ACCESS_KEY_ID,
  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  region: process.env.AWS_REGION
});

const s3 = new AWS.S3();
const sns = new AWS.SNS();

mongoose.connect(process.env.MONGO_URI)
  .then(() => {
    console.log("MongoDB connected");
    // Seed resources
    const seedResources = async () => {
      try {
        const count = await Resource.countDocuments();
        if (count === 0) {
          await Resource.insertMany([
            { name: "Fire Truck 1", type: "Fire Truck", latitude: 20.5, longitude: 78.2, available: true },
            { name: "Ambulance 1", type: "Ambulance", latitude: 20.6, longitude: 78.3, available: true },
            { name: "Rescue Team 1", type: "Rescue Team", latitude: 20.55, longitude: 78.25, available: true }
          ]);
          console.log("Test resources seeded");
        }
      } catch (err) {
        console.error("Error seeding resources:", err);
      }
    };
    seedResources();
  })
  .catch(err => console.error(err));

const reportSchema = new mongoose.Schema({
  latitude: Number,
  longitude: Number,
  description: String,
  type: String,
  severity: String,
  imageUrl: String,
  timestamp: { type: Date, default: Date.now }
});

const Report = mongoose.model("Report", reportSchema);

const storage = multer.memoryStorage();
const upload = multer({ storage });

function classifyReport(description) {
  const desc = description.toLowerCase();
  if (desc.includes("fire")) return { type: "Fire", severity: "High" };
  if (desc.includes("flood")) return { type: "Flood", severity: "Medium" };
  if (desc.includes("quake") || desc.includes("earthquake")) return { type: "Earthquake", severity: "High" };
  return { type: "Other", severity: "Low" };
}

// --- Report endpoints ---
app.get("/api/reports", async (req, res) => {
  try {
    const reports = await Report.find();
    res.json(reports);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

app.post("/api/reports", upload.single("image"), async (req, res) => {
  try {
    const { latitude, longitude, description } = req.body;
    const { type, severity } = classifyReport(description);
    let imageUrl = "";
    if (req.file) {
      const params = {
        Bucket: process.env.S3_BUCKET_NAME,
        Key: `reports/${Date.now()}_${req.file.originalname}`,
        Body: req.file.buffer,
        ContentType: req.file.mimetype
      };
      const uploadResult = await s3.upload(params).promise();
      imageUrl = uploadResult.Location;
    }
    const newReport = new Report({ latitude, longitude, description, type, severity, imageUrl });
    const savedReport = await newReport.save();

    // Publish notification to SNS topic
    const message = `New Report: ${type} (${severity}) at [${latitude}, ${longitude}]`;
    await sns.publish({
      Message: message,
      TopicArn: process.env.SNS_TOPIC_ARN
    }).promise();

    res.status(201).json(savedReport);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: err.message });
  }
});

// --- Send SMS/email for a report ---
app.post("/api/reports/send-sms", async (req, res) => {
  const { reportId, message } = req.body;
  if (!reportId || !message) return res.status(400).json({ message: "reportId and message required" });

  try {
    const report = await Report.findById(reportId);
    if (!report) return res.status(404).json({ message: "Report not found" });

    // Correct SNS publish
    await sns.publish({
      Message: message,
      TopicArn: process.env.SNS_TOPIC_ARN
    }).promise();

    res.json({ message: "SMS/email sent successfully" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: err.message });
  }
});

// --- Resource endpoints ---
const getDistance = (lat1, lon1, lat2, lon2) => {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
    Math.cos((lat2 * Math.PI) / 180) *
    Math.sin(dLon / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return (R * c).toFixed(2);
};

app.get("/api/resources/nearby", async (req, res) => {
  try {
    const { lat, lng, radius = 10 } = req.query;
    const resources = await Resource.find();
    const nearby = resources.filter(r =>
      Number(getDistance(lat, lng, r.latitude, r.longitude)) <= Number(radius)
    );
    res.json(nearby);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

app.post("/api/resources/assign", async (req, res) => {
  const { resourceId, reportId } = req.body;
  if (!resourceId || !reportId) return res.status(400).json({ message: "resourceId and reportId required" });

  try {
    const resource = await Resource.findById(resourceId);
    if (!resource) return res.status(404).json({ message: "Resource not found" });
    if (!resource.available) return res.status(400).json({ message: "Resource already assigned" });

    resource.available = false;
    resource.assignedTo = reportId;
    await resource.save();

    res.json({ message: "Resource assigned successfully", resource });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: err.message });
  }
});

app.post("/api/resources/unassign", async (req, res) => {
  const { resourceId } = req.body;
  if (!resourceId) return res.status(400).json({ message: "resourceId required" });

  try {
    const resource = await Resource.findById(resourceId);
    if (!resource) return res.status(404).json({ message: "Resource not found" });

    resource.available = true;
    resource.assignedTo = null;
    await resource.save();

    res.json({ message: "Resource unassigned", resource });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: err.message });
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
