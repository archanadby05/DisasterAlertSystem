import axios from "axios";

const BASE_URL = "http://localhost:5000/api/reports";

export const getReports = () => axios.get(BASE_URL);
export const submitReport = (data) => axios.post(BASE_URL, data, { headers: { "Content-Type": "multipart/form-data" } });
