import mongoose from "mongoose";
import dotenv from "dotenv";
import Resource from "./models/Resource.js";

dotenv.config();

mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log("MongoDB connected"))
  .catch(err => console.error(err));

const resources = [
  { name: "Ambulance 1", type: "Ambulance", latitude: 19.0760, longitude: 72.8777 },
  { name: "Fire Truck 1", type: "Fire Truck", latitude: 19.2000, longitude: 72.8500 },
  { name: "Rescue Team Alpha", type: "Rescue Team", latitude: 22.5726, longitude: 88.3639 },
  { name: "Ambulance 2", type: "Ambulance", latitude: 28.6139, longitude: 77.2090 },
  { name: "Fire Truck 2", type: "Fire Truck", latitude: 21.1458, longitude: 79.0882 }
];

async function seed() {
  await Resource.deleteMany({});
  await Resource.insertMany(resources);
  console.log("Resources seeded");
  mongoose.connection.close();
}

seed();