import express from "express";
import multer from "multer";
import Report from "../models/Report.js";
import { classifyReport } from "../utils/classifier.js";
import { uploadToS3 } from "../utils/s3.js";
import AWS from "aws-sdk";

const router = express.Router();
const upload = multer({ dest: "uploads/" });
const sns = new AWS.SNS({ region: process.env.AWS_REGION });

router.post("/", upload.single("image"), async (req, res) => {
  try {
    const { latitude, longitude, description } = req.body;
    const { type, severity } = classifyReport(description);
    let imageUrl = "";

    if (req.file) {
      imageUrl = await uploadToS3(req.file);
    }

    const newReport = new Report({ latitude, longitude, description, imageUrl, type, severity });
    await newReport.save();

    // send SNS alert
    const message = `New ${type} reported (${severity}) at [${latitude}, ${longitude}]`;
    await sns.publish({
      Message: message,
      TopicArn: process.env.SNS_TOPIC_ARN
    }).promise();

    res.status(201).json(newReport);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to create report" });
  }
});

router.get("/", async (req, res) => {
  try {
    const reports = await Report.find().sort({ timestamp: -1 });
    res.json(reports);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch reports" });
  }
});

export default router;
