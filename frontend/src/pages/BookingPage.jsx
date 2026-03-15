// src/pages/BookingPage.jsx

import React, { useState } from "react";
import {
  Box, Container, Typography, TextField, Button,
  CircularProgress, Alert, Chip, Card, CardContent,
  Stepper, Step, StepLabel, Divider, Grid
} from "@mui/material";
import PersonIcon         from "@mui/icons-material/Person";
import EmailIcon          from "@mui/icons-material/Email";
import CalendarMonthIcon  from "@mui/icons-material/CalendarMonth";
import LocalHospitalIcon  from "@mui/icons-material/LocalHospital";
import CheckCircleIcon    from "@mui/icons-material/CheckCircle";
import ArrowBackIcon      from "@mui/icons-material/ArrowBack";
import { useLocation, useNavigate } from "react-router-dom";
import { bookAppointment }          from "../api/api";

const steps = ["Enter Symptoms", "View Department & Doctors", "Book Appointment"];

const PRIORITY_LABELS = {
  1: { label: "Emergency", color: "#D32F2F", bg: "#FFEBEE" },
  2: { label: "Premium",   color: "#F57C00", bg: "#FFF3E0" },
  3: { label: "Follow-up", color: "#1976D2", bg: "#E3F2FD" },
  4: { label: "Normal",    color: "#388E3C", bg: "#E8F5E9" },
};

const BookingPage = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const {
    symptoms,
    department,
    classification,
    doctor,
    slot,
    priority,
  } = location.state || {};

  // ─── ALL hooks BEFORE any return ──────────────────────────
  const [patientName, setPatientName] = useState("");
  const [email,       setEmail]       = useState("");
  const [loading,     setLoading]     = useState(false);
  const [error,       setError]       = useState("");

  const priorityInfo = PRIORITY_LABELS[priority] || PRIORITY_LABELS[4];

  // ─── Guard AFTER all hooks ─────────────────────────────────
  if (!doctor || !slot) {
    navigate("/");
    return null;
  }

  // ─── Validation ───────────────────────────────────────────
  const validate = () => {
    if (!patientName.trim()) {
      setError("Please enter your full name.");
      return false;
    }
    if (!email.trim()) {
      setError("Please enter your email address.");
      return false;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setError("Please enter a valid email address.");
      return false;
    }
    return true;
  };

  // ─── Submit booking ───────────────────────────────────────
  const handleBooking = async () => {
    if (!validate()) return;

    setLoading(true);
    setError("");

    try {
      const result = await bookAppointment({
        patient_name : patientName,
        email        : email,
        doctor_id    : doctor.doctor_id,
        date         : slot.date,
        priority     : priority,
      });

      if (["duplicate", "no_slot", "error"].includes(result.status)) {
        setError(result.message);
        setLoading(false);
        return;
      }

      navigate("/confirmation", {
        state: {
          appointment_id : result.appointment_id,   // ← unique ID
          token          : result.token,
          status         : result.status,
          patientName,
          email,
          doctor,
          slot,
          department,
          classification,
          priority,
          displaced      : result.displaced_patient || null,
          message        : result.message,
        },
      });

    } catch (err) {
      setError("Could not connect to the server. Make sure the backend is running.");
      setLoading(false);
    }
  };

  // ─── Render ───────────────────────────────────────────────
  return (
    <Container maxWidth="md" sx={{ py: 4 }}>

      <Stepper activeStep={2} sx={{ mb: 4 }}>
        {steps.map((label) => (
          <Step key={label}>
            <StepLabel>{label}</StepLabel>
          </Step>
        ))}
      </Stepper>

      <Button
        startIcon={<ArrowBackIcon />}
        onClick={() => navigate("/")}
        sx={{ mb: 3, color: "#1565C0" }}
      >
        Back to symptoms
      </Button>

      <Grid container spacing={3}>

        {/* ── Left: form ── */}
        <Grid item xs={12} md={7}>
          <Card sx={{ borderRadius: 3, boxShadow: "0 2px 12px rgba(0,0,0,0.08)" }}>
            <CardContent sx={{ p: 3 }}>

              <Box sx={{ display: "flex", alignItems: "center", mb: 3 }}>
                <PersonIcon sx={{ color: "#1565C0", mr: 1 }} />
                <Typography variant="h6" fontWeight="bold">
                  Patient Details
                </Typography>
              </Box>

              <Box sx={{ mb: 2.5 }}>
                <Typography variant="body2" fontWeight="bold" mb={0.8}>
                  Full Name *
                </Typography>
                <TextField
                  fullWidth
                  placeholder="Enter your full name"
                  value={patientName}
                  onChange={(e) => setPatientName(e.target.value)}
                  InputProps={{
                    startAdornment: (
                      <PersonIcon sx={{ color: "#9e9e9e", mr: 1, fontSize: 20 }} />
                    ),
                  }}
                />
              </Box>

              <Box sx={{ mb: 2.5 }}>
                <Typography variant="body2" fontWeight="bold" mb={0.8}>
                  Email Address *
                </Typography>
                <TextField
                  fullWidth
                  type="email"
                  placeholder="Enter your email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  InputProps={{
                    startAdornment: (
                      <EmailIcon sx={{ color: "#9e9e9e", mr: 1, fontSize: 20 }} />
                    ),
                  }}
                />
                <Typography variant="caption" color="text.secondary" mt={0.5} display="block">
                  Confirmation will be sent to this email
                </Typography>
              </Box>

              {error && (
                <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError("")}>
                  {error}
                </Alert>
              )}

              <Button
                fullWidth
                variant="contained"
                size="large"
                startIcon={
                  loading
                    ? <CircularProgress size={18} color="inherit" />
                    : <CheckCircleIcon />
                }
                onClick={handleBooking}
                disabled={loading}
                sx={{
                  backgroundColor: "#1565C0",
                  py             : 1.5,
                  fontSize       : "1rem",
                  mt             : 1,
                }}
              >
                {loading ? "Booking..." : "Confirm Appointment"}
              </Button>

            </CardContent>
          </Card>
        </Grid>

        {/* ── Right: summary ── */}
        <Grid item xs={12} md={5}>

          <Card
            sx={{
              borderRadius: 3,
              background  : "linear-gradient(135deg, #1565C0 0%, #1E88E5 100%)",
              color       : "white",
              mb          : 2,
            }}
          >
            <CardContent sx={{ p: 3 }}>
              <Typography variant="body2" sx={{ opacity: 0.85, mb: 0.5 }}>
                Appointment summary
              </Typography>
              <Typography variant="h6" fontWeight="bold">
                {department}
              </Typography>
              <Typography variant="body2" sx={{ opacity: 0.75 }}>
                {classification}
              </Typography>
            </CardContent>
          </Card>

          <Card sx={{ borderRadius: 3, mb: 2 }}>
            <CardContent sx={{ p: 2.5 }}>

              <Box sx={{ display: "flex", alignItems: "flex-start", mb: 2 }}>
                <LocalHospitalIcon sx={{ color: "#1565C0", mr: 1.5, mt: 0.3, fontSize: 20 }} />
                <Box>
                  <Typography variant="body2" color="text.secondary">Doctor</Typography>
                  <Typography variant="body1" fontWeight="bold">Dr. {doctor.name}</Typography>
                  <Typography variant="caption" color="text.secondary">
                    Floor {doctor.floor} · Room {doctor.room_number}
                  </Typography>
                </Box>
              </Box>

              <Divider sx={{ my: 1.5 }} />

              <Box sx={{ display: "flex", alignItems: "flex-start", mb: 2 }}>
                <CalendarMonthIcon sx={{ color: "#1565C0", mr: 1.5, mt: 0.3, fontSize: 20 }} />
                <Box>
                  <Typography variant="body2" color="text.secondary">Date & Time</Typography>
                  <Typography variant="body1" fontWeight="bold">{slot.date}</Typography>
                  <Typography variant="caption" color="text.secondary">
                    {slot.start_time} — {slot.end_time}
                  </Typography>
                </Box>
              </Box>

              <Divider sx={{ my: 1.5 }} />

              <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 1.5 }}>
                <Typography variant="body2" color="text.secondary">Priority</Typography>
                <Chip
                  label={priorityInfo.label}
                  size="small"
                  sx={{
                    backgroundColor: priorityInfo.bg,
                    color          : priorityInfo.color,
                    fontWeight     : "bold",
                    border         : `1px solid ${priorityInfo.color}`,
                  }}
                />
              </Box>

              <Divider sx={{ my: 1.5 }} />

              <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <Typography variant="body2" color="text.secondary">Slots remaining</Typography>
                <Chip
                  label={`${slot.remaining} left`}
                  size="small"
                  sx={{ backgroundColor: "#E8F5E9", color: "#388E3C", fontWeight: "bold" }}
                />
              </Box>

            </CardContent>
          </Card>

          <Card sx={{ borderRadius: 3, backgroundColor: "#F5F7FA" }}>
            <CardContent sx={{ p: 2.5 }}>
              <Typography variant="body2" color="text.secondary" mb={0.5}>
                Your symptoms
              </Typography>
              <Typography variant="body2" sx={{ fontStyle: "italic" }}>
                "{symptoms}"
              </Typography>
            </CardContent>
          </Card>

        </Grid>
      </Grid>
    </Container>
  );
};

export default BookingPage;