// src/pages/AdminPage.jsx

import React, { useState, useEffect, useCallback } from "react";
import {
  Box, Container, Typography, Card, CardContent,
  Grid, Chip, Button, TextField, MenuItem, Select,
  FormControl, InputLabel, CircularProgress, Alert,
  Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Paper, IconButton, Tooltip,
  Tab, Tabs
} from "@mui/material";
import DashboardIcon     from "@mui/icons-material/Dashboard";
import PeopleIcon        from "@mui/icons-material/People";
import LocalHospitalIcon from "@mui/icons-material/LocalHospital";
import CancelIcon        from "@mui/icons-material/Cancel";
import RefreshIcon       from "@mui/icons-material/Refresh";
import FilterListIcon    from "@mui/icons-material/FilterList";
import CheckCircleIcon   from "@mui/icons-material/CheckCircle";
import WarningIcon       from "@mui/icons-material/Warning";
import LogoutIcon        from "@mui/icons-material/Logout";
import { useNavigate }   from "react-router-dom";
import {
  getAdminAppointments,
  getAdminDoctors,
  getAdminDashboard,
  cancelAppointment,
  adminLogout,
} from "../api/api";

// ─── Constants ────────────────────────────────────────────────
const PRIORITY_LABELS = {
  1: { label: "Emergency", color: "#D32F2F", bg: "#FFEBEE" },
  2: { label: "Premium",   color: "#F57C00", bg: "#FFF3E0" },
  3: { label: "Follow-up", color: "#1976D2", bg: "#E3F2FD" },
  4: { label: "Normal",    color: "#388E3C", bg: "#E8F5E9" },
};

const STATUS_STYLES = {
  confirmed : { color: "#388E3C", bg: "#E8F5E9" },
  displaced : { color: "#F57C00", bg: "#FFF3E0" },
  cancelled : { color: "#D32F2F", bg: "#FFEBEE" },
};

const today = new Date().toISOString().split("T")[0];

// ─── Stat card ────────────────────────────────────────────────
const StatCard = ({ label, value, color, bg, icon }) => (
  <Card sx={{ borderRadius: 3, height: "100%" }}>
    <CardContent sx={{ p: 3 }}>
      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <Box>
          <Typography variant="body2" color="text.secondary" mb={0.5}>
            {label}
          </Typography>
          <Typography variant="h3" fontWeight="bold" sx={{ color }}>
            {value}
          </Typography>
        </Box>
        <Box sx={{ backgroundColor: bg, borderRadius: 2, p: 1.2, display: "flex", alignItems: "center" }}>
          {icon}
        </Box>
      </Box>
    </CardContent>
  </Card>
);

// ══════════════════════════════════════════════════════════════
const AdminPage = () => {

  const navigate = useNavigate();

  // ── Logged-in admin info ───────────────────────────────────
  const adminUser = JSON.parse(localStorage.getItem("admin_user") || "{}");

  // ── Tab state ──────────────────────────────────────────────
  const [activeTab,     setActiveTab]     = useState(0);
  const [selectedDate,  setSelectedDate]  = useState(today);

  // ── Dashboard stats ────────────────────────────────────────
  const [stats,         setStats]         = useState(null);
  const [statsLoading,  setStatsLoading]  = useState(false);

  // ── Appointments ───────────────────────────────────────────
  const [appointments,  setAppointments]  = useState([]);
  const [apptLoading,   setApptLoading]   = useState(false);
  const [apptError,     setApptError]     = useState("");
  const [statusFilter,  setStatusFilter]  = useState("");
  const [deptFilter,    setDeptFilter]    = useState("");
  const [cancelLoading, setCancelLoading] = useState(null);
  const [cancelSuccess, setCancelSuccess] = useState("");

  // ── Doctors ────────────────────────────────────────────────
  const [doctors,       setDoctors]       = useState([]);
  const [doctorLoading, setDoctorLoading] = useState(false);

  // ── Fetch functions (useCallback prevents stale deps) ──────
  const fetchStats = useCallback(async () => {
    setStatsLoading(true);
    try {
      const data = await getAdminDashboard(selectedDate);
      setStats(data);
    } catch (e) {
      console.error("Stats error:", e);
    } finally {
      setStatsLoading(false);
    }
  }, [selectedDate]);

  const fetchAppointments = useCallback(async () => {
    setApptLoading(true);
    setApptError("");
    try {
      const data = await getAdminAppointments({
        date       : selectedDate || undefined,
        status     : statusFilter || undefined,
        department : deptFilter   || undefined,
      });
      setAppointments(data.appointments || []);
    } catch (e) {
      setApptError("Failed to load appointments.");
    } finally {
      setApptLoading(false);
    }
  }, [selectedDate, statusFilter, deptFilter]);

  const fetchDoctors = useCallback(async () => {
    setDoctorLoading(true);
    try {
      const data = await getAdminDoctors(selectedDate);
      setDoctors(data.doctors || []);
    } catch (e) {
      console.error("Doctors error:", e);
    } finally {
      setDoctorLoading(false);
    }
  }, [selectedDate]);

  // ── Load on mount + when date changes ─────────────────────
  useEffect(() => {
    fetchStats();
    fetchAppointments();
    fetchDoctors();
  }, [fetchStats, fetchAppointments, fetchDoctors]);

  // ── Cancel appointment ─────────────────────────────────────
  const handleCancel = async (appointmentId) => {
    if (!window.confirm("Cancel this appointment?")) return;
    setCancelLoading(appointmentId);
    setCancelSuccess("");
    try {
      const result = await cancelAppointment(appointmentId);
      setCancelSuccess(result.message);
      fetchAppointments();
      fetchStats();
    } catch (e) {
      setApptError("Failed to cancel appointment.");
    } finally {
      setCancelLoading(null);
    }
  };

  // ── Logout ─────────────────────────────────────────────────
  const handleLogout = () => {
    adminLogout();
    navigate("/admin/login");
  };

  // ── Unique departments for filter ──────────────────────────
  const departments = [...new Set(appointments.map((a) => a.department))].sort();

  // ══════════════════════════════════════════════════════════
  return (
    <Container maxWidth="xl" sx={{ py: 4 }}>

      {/* ── Header ── */}
      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 4 }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
          <DashboardIcon sx={{ color: "#1565C0", fontSize: 32 }} />
          <Box>
            <Typography variant="h5" fontWeight="bold">
              Admin Dashboard
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Logged in as{" "}
              <strong>{adminUser.full_name || adminUser.username || "Admin"}</strong>
            </Typography>
          </Box>
        </Box>

        <Box sx={{ display: "flex", gap: 1.5, alignItems: "center" }}>
          <TextField
            type="date"
            size="small"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            sx={{ width: 170 }}
          />
          <Tooltip title="Refresh all data">
            <IconButton
              onClick={() => { fetchStats(); fetchAppointments(); fetchDoctors(); }}
              sx={{ color: "#1565C0" }}
            >
              <RefreshIcon />
            </IconButton>
          </Tooltip>
          <Tooltip title="Logout">
            <IconButton onClick={handleLogout} sx={{ color: "#D32F2F" }}>
              <LogoutIcon />
            </IconButton>
          </Tooltip>
        </Box>
      </Box>

      {/* ── Stat cards ── */}
      {statsLoading ? (
        <Box sx={{ display: "flex", justifyContent: "center", py: 3 }}>
          <CircularProgress />
        </Box>
      ) : stats ? (
        <Grid container spacing={3} sx={{ mb: 4 }}>
          <Grid item xs={12} sm={6} md={3}>
            <StatCard
              label="Confirmed Today"
              value={stats.confirmed_today}
              color="#388E3C"
              bg="#E8F5E9"
              icon={<CheckCircleIcon sx={{ color: "#388E3C", fontSize: 28 }} />}
            />
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <StatCard
              label="Displaced Today"
              value={stats.displaced_today}
              color="#F57C00"
              bg="#FFF3E0"
              icon={<WarningIcon sx={{ color: "#F57C00", fontSize: 28 }} />}
            />
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <StatCard
              label="Cancelled Today"
              value={stats.cancelled_today}
              color="#D32F2F"
              bg="#FFEBEE"
              icon={<CancelIcon sx={{ color: "#D32F2F", fontSize: 28 }} />}
            />
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <StatCard
              label="Total Today"
              value={
                stats.confirmed_today +
                stats.displaced_today +
                stats.cancelled_today
              }
              color="#1565C0"
              bg="#E3F2FD"
              icon={<PeopleIcon sx={{ color: "#1565C0", fontSize: 28 }} />}
            />
          </Grid>
        </Grid>
      ) : null}

      {/* ── Department breakdown ── */}
      {stats?.department_stats?.length > 0 && (
        <Card sx={{ borderRadius: 3, mb: 4 }}>
          <CardContent sx={{ p: 3 }}>
            <Typography variant="subtitle1" fontWeight="bold" mb={2}>
              Department wise — {selectedDate}
            </Typography>
            <Box sx={{ display: "flex", gap: 1.5, flexWrap: "wrap" }}>
              {stats.department_stats.map((d, i) => (
                <Chip
                  key={i}
                  label={`${d.department} — ${d.count}`}
                  sx={{ backgroundColor: "#E3F2FD", color: "#1565C0", fontWeight: "bold" }}
                />
              ))}
            </Box>
          </CardContent>
        </Card>
      )}

      {/* ── Tabs ── */}
      <Card sx={{ borderRadius: 3 }}>
        <Box sx={{ borderBottom: 1, borderColor: "divider" }}>
          <Tabs
            value={activeTab}
            onChange={(e, val) => setActiveTab(val)}
            sx={{ px: 2 }}
          >
            <Tab
              icon={<PeopleIcon fontSize="small" />}
              iconPosition="start"
              label="Appointments"
            />
            <Tab
              icon={<LocalHospitalIcon fontSize="small" />}
              iconPosition="start"
              label="Doctors & Slots"
            />
          </Tabs>
        </Box>

        {/* ── Tab 1: Appointments ── */}
        {activeTab === 0 && (
          <CardContent sx={{ p: 3 }}>

            {/* Filters */}
            <Box sx={{ display: "flex", gap: 2, mb: 3, flexWrap: "wrap", alignItems: "center" }}>
              <FilterListIcon sx={{ color: "#1565C0" }} />
              <Typography variant="body2" fontWeight="bold">Filters:</Typography>

              <FormControl size="small" sx={{ minWidth: 140 }}>
                <InputLabel>Status</InputLabel>
                <Select
                  value={statusFilter}
                  label="Status"
                  onChange={(e) => setStatusFilter(e.target.value)}
                >
                  <MenuItem value="">All</MenuItem>
                  <MenuItem value="confirmed">Confirmed</MenuItem>
                  <MenuItem value="displaced">Displaced</MenuItem>
                  <MenuItem value="cancelled">Cancelled</MenuItem>
                </Select>
              </FormControl>

              <FormControl size="small" sx={{ minWidth: 200 }}>
                <InputLabel>Department</InputLabel>
                <Select
                  value={deptFilter}
                  label="Department"
                  onChange={(e) => setDeptFilter(e.target.value)}
                >
                  <MenuItem value="">All</MenuItem>
                  {departments.map((d) => (
                    <MenuItem key={d} value={d}>{d}</MenuItem>
                  ))}
                </Select>
              </FormControl>

              <Button
                variant="outlined"
                size="small"
                onClick={fetchAppointments}
                sx={{ borderColor: "#1565C0", color: "#1565C0" }}
              >
                Apply
              </Button>

              <Button
                size="small"
                onClick={() => {
                  setStatusFilter("");
                  setDeptFilter("");
                  fetchAppointments();
                }}
                sx={{ color: "text.secondary" }}
              >
                Clear
              </Button>
            </Box>

            {/* Success */}
            {cancelSuccess && (
              <Alert severity="success" sx={{ mb: 2 }} onClose={() => setCancelSuccess("")}>
                {cancelSuccess}
              </Alert>
            )}

            {/* Error */}
            {apptError && (
              <Alert severity="error" sx={{ mb: 2 }} onClose={() => setApptError("")}>
                {apptError}
              </Alert>
            )}

            {/* Table */}
            {apptLoading ? (
              <Box sx={{ display: "flex", justifyContent: "center", py: 4 }}>
                <CircularProgress />
              </Box>
            ) : appointments.length === 0 ? (
              <Box sx={{ textAlign: "center", py: 6 }}>
                <PeopleIcon sx={{ fontSize: 48, color: "#bdbdbd", mb: 1 }} />
                <Typography color="text.secondary">
                  No appointments found for selected filters.
                </Typography>
              </Box>
            ) : (
              <TableContainer
                component={Paper}
                elevation={0}
                sx={{ border: "1px solid #e0e0e0", borderRadius: 2 }}
              >
                <Table size="small">
                  <TableHead>
                    <TableRow sx={{ backgroundColor: "#F5F7FA" }}>
                      {[
                        "ID", "Patient", "Email", "Doctor", "Department",
                        "Date", "Token", "Priority", "Status", "Action"
                      ].map((h) => (
                        <TableCell key={h} sx={{ fontWeight: "bold" }}>{h}</TableCell>
                      ))}
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {appointments.map((appt) => {
                      const pi = PRIORITY_LABELS[appt.priority] || PRIORITY_LABELS[4];
                      const si = STATUS_STYLES[appt.status]     || STATUS_STYLES.confirmed;
                      return (
                        <TableRow
                          key={appt.appointment_id}
                          hover
                          sx={{ opacity: appt.status === "cancelled" ? 0.6 : 1 }}
                        >
                          <TableCell>
                            <Typography variant="body2" fontWeight="bold" color="#1565C0">
                              #{appt.appointment_id}
                            </Typography>
                          </TableCell>
                          <TableCell>{appt.patient_name}</TableCell>
                          <TableCell>
                            <Typography variant="body2" sx={{ fontSize: "0.75rem" }}>
                              {appt.email}
                            </Typography>
                          </TableCell>
                          <TableCell>Dr. {appt.doctor_name}</TableCell>
                          <TableCell>{appt.department}</TableCell>
                          <TableCell>{appt.date}</TableCell>
                          <TableCell>
                            <Chip
                              label={`#${appt.token_number}`}
                              size="small"
                              sx={{
                                backgroundColor: "#E3F2FD",
                                color          : "#1565C0",
                                fontWeight     : "bold",
                              }}
                            />
                          </TableCell>
                          <TableCell>
                            <Chip
                              label={pi.label}
                              size="small"
                              sx={{
                                backgroundColor: pi.bg,
                                color          : pi.color,
                                fontWeight     : "bold",
                              }}
                            />
                          </TableCell>
                          <TableCell>
                            <Chip
                              label={appt.status}
                              size="small"
                              sx={{
                                backgroundColor: si.bg,
                                color          : si.color,
                                fontWeight     : "bold",
                                textTransform  : "capitalize",
                              }}
                            />
                          </TableCell>
                          <TableCell>
                            {appt.status === "confirmed" ? (
                              <Tooltip title="Cancel appointment">
                                <IconButton
                                  size="small"
                                  onClick={() => handleCancel(appt.appointment_id)}
                                  disabled={cancelLoading === appt.appointment_id}
                                  sx={{ color: "#D32F2F" }}
                                >
                                  {cancelLoading === appt.appointment_id
                                    ? <CircularProgress size={16} />
                                    : <CancelIcon fontSize="small" />
                                  }
                                </IconButton>
                              </Tooltip>
                            ) : (
                              <Typography variant="caption" color="text.disabled">
                                —
                              </Typography>
                            )}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </TableContainer>
            )}

            {!apptLoading && appointments.length > 0 && (
              <Typography variant="caption" color="text.secondary" mt={1} display="block">
                Showing {appointments.length} appointment{appointments.length !== 1 ? "s" : ""}
              </Typography>
            )}

          </CardContent>
        )}

        {/* ── Tab 2: Doctors & Slots ── */}
        {activeTab === 1 && (
          <CardContent sx={{ p: 3 }}>
            {doctorLoading ? (
              <Box sx={{ display: "flex", justifyContent: "center", py: 4 }}>
                <CircularProgress />
              </Box>
            ) : doctors.length === 0 ? (
              <Box sx={{ textAlign: "center", py: 6 }}>
                <LocalHospitalIcon sx={{ fontSize: 48, color: "#bdbdbd", mb: 1 }} />
                <Typography color="text.secondary">
                  No doctor data found for this date.
                </Typography>
              </Box>
            ) : (
              <TableContainer
                component={Paper}
                elevation={0}
                sx={{ border: "1px solid #e0e0e0", borderRadius: 2 }}
              >
                <Table size="small">
                  <TableHead>
                    <TableRow sx={{ backgroundColor: "#F5F7FA" }}>
                      {[
                        "Doctor", "Department", "Floor · Room",
                        "Time", "Max", "Booked", "Remaining", "Occupancy"
                      ].map((h) => (
                        <TableCell key={h} sx={{ fontWeight: "bold" }}>{h}</TableCell>
                      ))}
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {doctors.map((doc) => {
                      const occupancy = doc.max_tokens > 0
                        ? Math.round((doc.booked / doc.max_tokens) * 100)
                        : 0;
                      const isFull = doc.remaining <= 0;
                      return (
                        <TableRow key={doc.doctor_id} hover>
                          <TableCell>
                            <Typography variant="body2" fontWeight="bold">
                              Dr. {doc.name}
                            </Typography>
                          </TableCell>
                          <TableCell>{doc.department}</TableCell>
                          <TableCell>Floor {doc.floor} · {doc.room_number}</TableCell>
                          <TableCell>
                            <Typography variant="body2" sx={{ fontSize: "0.75rem" }}>
                              {doc.start_time
                                ? `${doc.start_time} — ${doc.end_time}`
                                : "No schedule"
                              }
                            </Typography>
                          </TableCell>
                          <TableCell>{doc.max_tokens}</TableCell>
                          <TableCell>{doc.booked}</TableCell>
                          <TableCell>
                            <Chip
                              label={isFull ? "Full" : doc.remaining}
                              size="small"
                              sx={{
                                backgroundColor: isFull ? "#FFEBEE" : "#E8F5E9",
                                color          : isFull ? "#D32F2F" : "#388E3C",
                                fontWeight     : "bold",
                              }}
                            />
                          </TableCell>
                          <TableCell>
                            <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                              <Box
                                sx={{
                                  width          : 80,
                                  height         : 6,
                                  borderRadius   : 3,
                                  backgroundColor: "#e0e0e0",
                                  overflow       : "hidden",
                                }}
                              >
                                <Box
                                  sx={{
                                    width          : `${occupancy}%`,
                                    height         : "100%",
                                    borderRadius   : 3,
                                    backgroundColor: isFull
                                      ? "#D32F2F"
                                      : occupancy > 70
                                      ? "#F57C00"
                                      : "#388E3C",
                                    transition     : "width 0.3s ease",
                                  }}
                                />
                              </Box>
                              <Typography variant="caption" color="text.secondary">
                                {occupancy}%
                              </Typography>
                            </Box>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
          </CardContent>
        )}

      </Card>
    </Container>
  );
};

export default AdminPage;