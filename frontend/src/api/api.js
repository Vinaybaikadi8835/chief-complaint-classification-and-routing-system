// src/api/api.js  — full updated file

import axios from "axios";

const BASE_URL = "http://127.0.0.1:8000";

const api = axios.create({ baseURL: BASE_URL });

// ─── Attach JWT token to every request if present ─────────────
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("admin_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// ─── On 401 anywhere — clear token and redirect to login ──────
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem("admin_token");
      localStorage.removeItem("admin_user");
      window.location.href = "/admin/login";
    }
    return Promise.reject(err);
  }
);

// ─── Public endpoints ─────────────────────────────────────────
export const predictDepartment = async (symptoms) => {
  const res = await api.post("/predict", { symptoms });
  return res.data;
};

export const bookAppointment = async (bookingData) => {
  const res = await api.post("/book-appointment", bookingData);
  return res.data;
};

export const trackAppointment = async (appointmentId) => {
  const res = await api.get(`/appointment/${appointmentId}`);
  return res.data;
};

// ─── Admin auth ───────────────────────────────────────────────
export const adminLogin = async (username, password) => {
  const res = await api.post("/admin/login", { username, password });
  return res.data;
};

export const adminLogout = () => {
  localStorage.removeItem("admin_token");
  localStorage.removeItem("admin_user");
};

// ─── Admin protected endpoints ────────────────────────────────
export const getAdminAppointments = async (filters = {}) => {
  const res = await api.get("/admin/appointments", { params: filters });
  return res.data;
};

export const getAdminDoctors = async (date) => {
  const res = await api.get("/admin/doctors", { params: { date } });
  return res.data;
};

export const getAdminDashboard = async (date) => {
  const res = await api.get("/admin/dashboard", { params: { date } });
  return res.data;
};

export const cancelAppointment = async (appointmentId) => {
  const res = await api.delete(`/admin/appointment/${appointmentId}`);
  return res.data;
};