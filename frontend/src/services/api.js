import axios from "axios";

const API = axios.create({
  baseURL: "http://127.0.0.1:8000"
});

export const predictSymptoms = (symptoms) =>
  API.post("/predict", { symptoms });

export const bookAppointment = (data) =>
  API.post("/book-appointment", data);

export const getDepartments = () =>
  API.get("/departments");

export const trackToken = (token) =>
  API.get(`/appointment/${token}`);