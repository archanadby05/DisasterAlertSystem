import React, { useState } from "react";
import { submitReport } from "../api/api";

export default function ReportForm({ onReportSubmitted }) {
  const [lat, setLat] = useState("");
  const [lng, setLng] = useState("");
  const [description, setDescription] = useState("");
  const [image, setImage] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const formData = new FormData();
    formData.append("latitude", lat);
    formData.append("longitude", lng);
    formData.append("description", description);
    if (image) formData.append("image", image);

    try {
      await submitReport(formData);
      onReportSubmitted();
      setLat(""); setLng(""); setDescription(""); setImage(null);
    } catch (err) {
      console.error(err);
      alert("Failed to submit report");
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <input placeholder="Latitude" value={lat} onChange={e => setLat(e.target.value)} required />
      <input placeholder="Longitude" value={lng} onChange={e => setLng(e.target.value)} required />
      <textarea placeholder="Description" value={description} onChange={e => setDescription(e.target.value)} required />
      <input type="file" onChange={e => setImage(e.target.files[0])} />
      <button type="submit">Submit Report</button>
    </form>
  );
}
