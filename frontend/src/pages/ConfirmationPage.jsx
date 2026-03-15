// src/pages/ConfirmationPage.jsx

import React, { useState } from "react";
import {
  Box, Container, Typography, TextField, Button,
  CircularProgress, Alert, Chip, Card, CardContent,
  Divider, Grid
} from "@mui/material";
import CheckCircleIcon   from "@mui/icons-material/CheckCircle";
import SearchIcon        from "@mui/icons-material/Search";
import LocalHospitalIcon from "@mui/icons-material/LocalHospital";
import CalendarMonthIcon from "@mui/icons-material/CalendarMonth";
import PersonIcon        from "@mui/icons-material/Person";
import EmailIcon         from "@mui/icons-material/Email";
import MeetingRoomIcon   from "@mui/icons-material/MeetingRoom";
import HomeIcon          from "@mui/icons-material/Home";
import { useLocation, useNavigate } from "react-router-dom";
import { trackAppointment }         from "../api/api";

const PRIORITY_LABELS = {
  1: { label: "Emergency", color: "#D32F2F", bg: "#FFEBEE" },
  2: { label: "Premium",   color: "#F57C00", bg: "#FFF3E0" },
  3: { label: "Follow-up", color: "#1976D2", bg: "#E3F2FD" },
  4: { label: "Normal",    color: "#388E3C", bg: "#E8F5E9" },
};

// ─────────────────────────────────────────────────────────────
// Reusable appointment detail card
// ─────────────────────────────────────────────────────────────
const AppointmentCard = ({ data }) => {

  const priorityInfo = PRIORITY_LABELS[data.priority] || PRIORITY_LABELS[4];

  const DetailRow = ({ icon, label, value, caption }) => (
    <Box sx={{ display: "flex", alignItems: "flex-start", mb: 2 }}>
      <Box sx={{ color: "#1565C0", mr: 1.5, mt: 0.3 }}>{icon}</Box>
      <Box sx={{ flex: 1 }}>
        <Typography variant="body2" color="text.secondary">{label}</Typography>
        <Typography variant="body1" fontWeight="bold">{value}</Typography>
        {caption && (
          <Typography variant="caption" color="text.secondary">{caption}</Typography>
        )}
      </Box>
    </Box>
  );

  return (
    <Card sx={{ borderRadius: 3, boxShadow: "0 2px 12px rgba(0,0,0,0.08)" }}>
      <CardContent sx={{ p: 3 }}>

        {/* ID + Token banner */}
        <Box
          sx={{
            background  : "linear-gradient(135deg, #1565C0 0%, #1E88E5 100%)",
            borderRadius: 2,
            p           : 2.5,
            mb          : 3,
            textAlign   : "center",
            color       : "white",
          }}
        >
          <Typography variant="body2" sx={{ opacity: 0.85 }}>
            Appointment ID
          </Typography>
          <Typography
            variant="h2"
            fontWeight="bold"
            sx={{ letterSpacing: 4, my: 0.5 }}
          >
            #{data.appointment_id}
          </Typography>

          <Divider sx={{ borderColor: "rgba(255,255,255,0.3)", my: 1 }} />

          <Typography variant="body2" sx={{ opacity: 0.85 }}>
            Queue Token
          </Typography>
          <Typography variant="h5" fontWeight="bold">
            Token #{data.token_number}
          </Typography>

          <Chip
            label={data.status === "confirmed" ? "✓ Confirmed" : data.status}
            size="small"
            sx={{
              mt             : 1,
              backgroundColor: "rgba(255,255,255,0.25)",
              color          : "white",
              fontWeight     : "bold",
            }}
          />
        </Box>

        <Grid container spacing={2}>

          <Grid item xs={12} md={6}>
            <DetailRow
              icon={<PersonIcon fontSize="small" />}
              label="Patient"
              value={data.patient_name}
            />
            <DetailRow
              icon={<EmailIcon fontSize="small" />}
              label="Email"
              value={data.email}
            />
            <DetailRow
              icon={<LocalHospitalIcon fontSize="small" />}
              label="Doctor"
              value={`Dr. ${data.doctor_name}`}
              caption={data.department}
            />
          </Grid>

          <Grid item xs={12} md={6}>
            <DetailRow
              icon={<CalendarMonthIcon fontSize="small" />}
              label="Date & Time"
              value={data.date}
              caption={`${data.start_time} — ${data.end_time}`}
            />
            <DetailRow
              icon={<MeetingRoomIcon fontSize="small" />}
              label="Location"
              value={`Floor ${data.floor} · Room ${data.room_number}`}
            />
            <Box sx={{ display: "flex", alignItems: "center", gap: 1, mt: 0.5 }}>
              <Typography variant="body2" color="text.secondary">Priority:</Typography>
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
          </Grid>

        </Grid>

        {/* Save reminder */}
        <Box
          sx={{
            mt             : 2.5,
            p              : 1.5,
            backgroundColor: "#FFF8E1",
            borderRadius   : 1.5,
            borderLeft     : "4px solid #F9A825",
          }}
        >
          <Typography variant="caption" color="text.secondary">
            💡 Save your <strong>Appointment ID #{data.appointment_id}</strong> —
            use it to track your appointment anytime. Your queue token is{" "}
            <strong>#{data.token_number}</strong> — show this at the hospital.
          </Typography>
        </Box>

      </CardContent>
    </Card>
  );
};

// ─────────────────────────────────────────────────────────────
// Main page
// ─────────────────────────────────────────────────────────────
const ConfirmationPage = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const bookingState = location.state || null;

  const [tokenInput,   setTokenInput]   = useState("");
  const [trackResult,  setTrackResult]  = useState(null);
  const [trackLoading, setTrackLoading] = useState(false);
  const [trackError,   setTrackError]   = useState("");

  const buildFromBookingState = () => {
    if (!bookingState?.token) return null;
    return {
      appointment_id : bookingState.appointment_id,
      token_number   : bookingState.token,
      status         : bookingState.status,
      patient_name   : bookingState.patientName,
      email          : bookingState.email,
      doctor_name    : bookingState.doctor.name,
      department     : bookingState.department,
      date           : bookingState.slot.date,
      start_time     : bookingState.slot.start_time,
      end_time       : bookingState.slot.end_time,
      floor          : bookingState.doctor.floor,
      room_number    : bookingState.doctor.room_number,
      priority       : bookingState.priority,
    };
  };

  const confirmedData = buildFromBookingState();

  const handleTrack = async () => {
    if (!tokenInput.trim()) {
      setTrackError("Please enter an Appointment ID.");
      return;
    }
    const idNum = parseInt(tokenInput);
    if (isNaN(idNum) || idNum <= 0) {
      setTrackError("Please enter a valid Appointment ID.");
      return;
    }

    setTrackLoading(true);
    setTrackError("");
    setTrackResult(null);

    try {
      const data = await trackAppointment(idNum);
      if (data.status === "not_found") {
        setTrackError("No appointment found for this ID.");
      } else {
        setTrackResult(data);
      }
    } catch (err) {
      setTrackError("Could not connect to the server. Make sure the backend is running.");
    } finally {
      setTrackLoading(false);
    }
  };

  return (
    <Container maxWidth="md" sx={{ py: 4 }}>

      {/* ── Confirmed booking section ── */}
      {confirmedData && (
        <Box sx={{ mb: 5 }}>

          <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, mb: 3 }}>
            <CheckCircleIcon sx={{ color: "#388E3C", fontSize: 36 }} />
            <Box>
              <Typography variant="h5" fontWeight="bold">
                Appointment Confirmed!
              </Typography>
              <Typography variant="body2" color="text.secondary">
                A confirmation email has been sent to {confirmedData.email}
              </Typography>
            </Box>
          </Box>

          {bookingState?.displaced && (
            <Alert severity="warning" sx={{ mb: 2 }}>
              <strong>Note:</strong> {bookingState.displaced} was displaced
              from this slot due to your higher priority booking.
            </Alert>
          )}

          <AppointmentCard data={confirmedData} />

          <Box sx={{ display: "flex", justifyContent: "flex-end", mt: 3 }}>
            <Button
              variant="outlined"
              startIcon={<HomeIcon />}
              onClick={() => navigate("/")}
              sx={{ borderColor: "#1565C0", color: "#1565C0" }}
            >
              Book another
            </Button>
          </Box>
        </Box>
      )}

      {confirmedData && (
        <Divider sx={{ mb: 5 }}>
          <Chip label="Track a different appointment" />
        </Divider>
      )}

      {/* ── Track by appointment ID section ── */}
      <Box>

        <Typography variant="h5" fontWeight="bold" mb={0.5}>
          Track Appointment
        </Typography>
        <Typography variant="body2" color="text.secondary" mb={3}>
          Enter your Appointment ID to view details
        </Typography>

        <Card sx={{ borderRadius: 3, mb: 3, boxShadow: "0 2px 12px rgba(0,0,0,0.08)" }}>
          <CardContent sx={{ p: 3 }}>
            <Box sx={{ display: "flex", gap: 2, alignItems: "flex-start" }}>
              <TextField
                fullWidth
                type="number"
                placeholder="Enter Appointment ID e.g. 42"
                value={tokenInput}
                onChange={(e) => setTokenInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleTrack()}
                inputProps={{ min: 1 }}
                InputProps={{
                  startAdornment: (
                    <SearchIcon sx={{ color: "#9e9e9e", mr: 1, fontSize: 20 }} />
                  ),
                }}
              />
              <Button
                variant="contained"
                size="large"
                onClick={handleTrack}
                disabled={trackLoading}
                startIcon={
                  trackLoading
                    ? <CircularProgress size={18} color="inherit" />
                    : <SearchIcon />
                }
                sx={{
                  backgroundColor: "#1565C0",
                  px             : 3,
                  py             : 1.8,
                  whiteSpace     : "nowrap",
                }}
              >
                {trackLoading ? "Searching..." : "Track"}
              </Button>
            </Box>

            {trackError && (
              <Alert severity="error" sx={{ mt: 2 }} onClose={() => setTrackError("")}>
                {trackError}
              </Alert>
            )}
          </CardContent>
        </Card>

        {trackResult && (
          <Box>
            <Typography variant="body2" color="text.secondary" mb={2}>
              Showing appointment #{trackResult.appointment_id}
            </Typography>
            <AppointmentCard data={trackResult} />
          </Box>
        )}

      </Box>
    </Container>
  );
};

export default ConfirmationPage;