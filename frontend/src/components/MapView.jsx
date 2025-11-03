import React, { useEffect, useState } from "react";
import { MapContainer, TileLayer, Marker, Popup, Polyline } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import axios from "axios";
import ReportForm from "./ReportForm";
import { getReports } from "../api/api";
import { Container, Form, Button } from "react-bootstrap";

export default function MapView() {
  const [radius, setRadius] = useState(10);
  const [reports, setReports] = useState([]);
  const [nearbyResources, setNearbyResources] = useState([]);
  const [selectedReport, setSelectedReport] = useState(null);
  const [filterType, setFilterType] = useState("All");
  const [filterSeverity, setFilterSeverity] = useState("All");

  const fetchReports = async () => {
    try {
      const res = await getReports();
      setReports(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchReports();
    const interval = setInterval(fetchReports, 10000);
    return () => clearInterval(interval);
  }, []);

  const getMarkerColor = (severity) => {
    switch (severity) {
      case "Low":
        return "green";
      case "Medium":
        return "orange";
      case "High":
        return "red";
      default:
        return "blue";
    }
  };

  const handleReportClick = (report) => {
    setSelectedReport(report);
    fetchNearbyResources(report.latitude, report.longitude);
  };

  const fetchNearbyResources = async (lat, lng, customRadius = radius) => {
    try {
      const res = await axios.get(
        `http://localhost:5000/api/resources/nearby?lat=${lat}&lng=${lng}&radius=${customRadius}`
      );
      setNearbyResources(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleToggleResource = async (resource) => {
    if (!selectedReport) return;
    try {
      if (resource.available) {
        await axios.post("http://localhost:5000/api/resources/assign", {
          resourceId: resource._id,
          reportId: selectedReport._id,
        });
      } else {
        await axios.post("http://localhost:5000/api/resources/unassign", {
          resourceId: resource._id,
        });
      }
      fetchNearbyResources(selectedReport.latitude, selectedReport.longitude);
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.message || "Error updating resource");
    }
  };

  const filteredReports = reports
    .filter((r) => filterType === "All" || r.type === filterType)
    .filter((r) => filterSeverity === "All" || r.severity === filterSeverity);

  // Haversine distance (km), rounded to 2 decimals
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
    return Math.round(R * c * 100) / 100;
  };

  return (
    <div style={{ display: "flex", height: "100vh", width: "100vw", overflow: "hidden" }}>
      {/* Left Sidebar */}
      <div
        style={{
          width: "320px",
          overflowY: "auto",
          background: "#f8f9fa",
          borderRight: "1px solid #dee2e6",
          padding: "15px",
        }}
      >
        <h5 className="text-center mb-3">Report an Incident</h5>
        <ReportForm onReportSubmitted={fetchReports} />

        <hr />
        <h6>Filter Reports</h6>
        <Form.Group className="mb-3">
          <Form.Label>Type</Form.Label>
          <Form.Select value={filterType} onChange={(e) => setFilterType(e.target.value)}>
            <option>All</option>
            <option>Fire</option>
            <option>Flood</option>
            <option>Earthquake</option>
            <option>Other</option>
          </Form.Select>
        </Form.Group>

        <Form.Group>
          <Form.Label>Severity</Form.Label>
          <Form.Select value={filterSeverity} onChange={(e) => setFilterSeverity(e.target.value)}>
            <option>All</option>
            <option>High</option>
            <option>Medium</option>
            <option>Low</option>
          </Form.Select>
        </Form.Group>
      </div>

      {/* Map Section */}
      <div style={{ flex: 1, position: "relative" }}>
        <MapContainer center={[20, 78]} zoom={5} style={{ height: "100%", width: "100%" }}>
          <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />

          {filteredReports.map((r) => (
            <Marker
              key={r._id}
              position={[r.latitude, r.longitude]}
              icon={L.divIcon({
                className: "custom-marker",
                html: `<div style="background:${getMarkerColor(
                  r.severity
                )};width:20px;height:20px;border-radius:50%;border:2px solid #fff;"></div>`,
              })}
              eventHandlers={{ click: () => handleReportClick(r) }}
            >
              <Popup>
                <b>{r.type} ({r.severity})</b><br />
                {r.description}<br />
                {r.imageUrl && (
                  <img src={r.imageUrl} alt="report" style={{ width: "100px" }} />
                )}
              </Popup>
            </Marker>
          ))}

          {nearbyResources.map((res) => (
            <Marker
              key={res._id}
              position={[res.latitude, res.longitude]}
              icon={L.divIcon({
                className: "resource-marker",
                html: `<div style="background:${res.available ? "blue" : "gray"};width:15px;height:15px;border-radius:50%;border:2px solid #fff;"></div>`,
              })}
            >
              <Popup>{res.name} ({res.type})</Popup>
            </Marker>
          ))}

          {selectedReport &&
            nearbyResources.map((res) => (
              <Polyline
                key={`line-${res._id}`}
                positions={[
                  [res.latitude, res.longitude],
                  [selectedReport.latitude, selectedReport.longitude],
                ]}
                color="cyan"
                weight={4}
                opacity={0.8}
                dashArray="5,5"
              />
            ))}
        </MapContainer>
      </div>

      {/* Right Sidebar */}
      {selectedReport && (
        <div
          style={{
            width: "300px",
            overflowY: "auto",
            background: "#f8f9fa",
            borderLeft: "1px solid #dee2e6",
            padding: "15px",
          }}
        >
          <h5 className="text-center mb-3">Selected Report</h5>
          <p><b>Type:</b> {selectedReport.type}</p>
          <p><b>Severity:</b> {selectedReport.severity}</p>
          <p><b>Description:</b> {selectedReport.description}</p>

          <Button
            variant="primary"
            className="w-100 mb-3"
            onClick={async () => {
              try {
                const smsMessage = `${selectedReport.type} (${selectedReport.severity}) at [${selectedReport.latitude}, ${selectedReport.longitude}]`;
                await axios.post("http://localhost:5000/api/reports/send-sms", {
                  reportId: selectedReport._id,
                  message: smsMessage,
                });
                alert("SMS sent successfully");
              } catch (err) {
                alert(err.response?.data?.message || "Failed to send SMS");
              }
            }}
          >
            Send SMS
          </Button>

          {/* Radius Control Form */}
          <Form
            className="mb-3"
            onSubmit={(e) => {
              e.preventDefault();
              fetchNearbyResources(selectedReport.latitude, selectedReport.longitude, radius);
            }}
          >
            <Form.Label>Search Radius (km)</Form.Label>
            <div className="d-flex">
              <Form.Control
                type="number"
                min="1"
                value={radius}
                onChange={(e) => setRadius(e.target.value)}
                style={{ width: "80px", marginRight: "8px" }}
              />
              <Button type="submit" variant="secondary">Update</Button>
            </div>
          </Form>

          <h6>Nearby Resources</h6>
          {nearbyResources.length === 0 && <p>No nearby resources.</p>}
          {nearbyResources.map((res) => (
            <div
              key={res._id}
              className="border rounded p-2 mb-2 bg-white shadow-sm"
            >
              <b>{res.name}</b> ({res.type}) <br />
              Status: {res.available ? "Available" : "Assigned"} <br />
              Distance:{" "}
              {getDistance(
                selectedReport.latitude,
                selectedReport.longitude,
                res.latitude,
                res.longitude
              )}{" "}
              km <br />
              <Button
                size="sm"
                className="mt-2"
                variant={res.available ? "success" : "secondary"}
                onClick={() => handleToggleResource(res)}
              >
                {res.available ? "Assign" : "Unassign"}
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}