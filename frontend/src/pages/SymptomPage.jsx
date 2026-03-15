// src/pages/SymptomPage.jsx

import React, { useState } from "react";
import {
  Box, Container, Typography, TextField, Button,
  CircularProgress, Alert, Chip, Card, CardContent,
  Stepper, Step, StepLabel, Divider, Accordion,
  AccordionSummary, AccordionDetails
} from "@mui/material";
import SearchIcon         from "@mui/icons-material/Search";
import LocalHospitalIcon  from "@mui/icons-material/LocalHospital";
import ArrowForwardIcon   from "@mui/icons-material/ArrowForward";
import ExpandMoreIcon     from "@mui/icons-material/ExpandMore";
import InfoOutlinedIcon   from "@mui/icons-material/InfoOutlined";
import { predictDepartment } from "../api/api";
import { useNavigate }        from "react-router-dom";

// ─── Priority config matching routing.py ─────────────────────
const PRIORITY_STYLES = {
  P1: { label: "Emergency",   color: "#D32F2F", bg: "#FFEBEE", dot: "🔴" },
  P2: { label: "Urgent",      color: "#E64A19", bg: "#FBE9E7", dot: "🟠" },
  P3: { label: "Semi-Urgent", color: "#F9A825", bg: "#FFF8E1", dot: "🟡" },
  P4: { label: "Mild",        color: "#388E3C", bg: "#E8F5E9", dot: "🟢" },
  P5: { label: "Routine",     color: "#1565C0", bg: "#E3F2FD", dot: "🔵" },
  P6: { label: "Overflow",    color: "#757575", bg: "#F5F5F5", dot: "⚪" },
};

// ─── Booking priority options ─────────────────────────────────
const PRIORITY_OPTIONS = [
  { value: 1, label: "Emergency",  color: "#D32F2F", bg: "#FFEBEE" },
  { value: 2, label: "Premium",    color: "#F57C00", bg: "#FFF3E0" },
  { value: 3, label: "Follow-up",  color: "#1976D2", bg: "#E3F2FD" },
  { value: 4, label: "Normal",     color: "#388E3C", bg: "#E8F5E9" },
];

const steps = ["Enter Symptoms", "View Department & Doctors", "Book Appointment"];

const SymptomPage = () => {
  const navigate = useNavigate();

  // ─── State ───────────────────────────────────────────────
  const [symptoms,       setSymptoms]       = useState("");
  const [loading,        setLoading]        = useState(false);
  const [error,          setError]          = useState("");
  const [result,         setResult]         = useState(null);
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [expandedDoctor, setExpandedDoctor] = useState(null);
  const [priority,       setPriority]       = useState(4);

  // ─── Predict ─────────────────────────────────────────────
  const handlePredict = async () => {
    if (!symptoms.trim()) {
      setError("Please describe your symptoms.");
      return;
    }
    setLoading(true);
    setError("");
    setResult(null);
    setSelectedDoctor(null);
    setExpandedDoctor(null);

    try {
      const data = await predictDepartment(symptoms);
      setResult(data);
    } catch (err) {
      setError("Could not connect to the server. Make sure the backend is running.");
    } finally {
      setLoading(false);
    }
  };

  // ─── Proceed to booking ───────────────────────────────────
  const handleProceed = () => {
    if (!selectedDoctor) {
      setError("Please select a doctor and date to proceed.");
      return;
    }
    navigate("/book", {
      state: {
        symptoms,
        department    : result.department,
        classification: result.primary_classification,
        doctor        : selectedDoctor.doctor,
        slot          : selectedDoctor.slot,
        priority,
      },
    });
  };

  // ─── Doctor Card ─────────────────────────────────────────
  const DoctorCard = ({ doctor }) => {
    const isExpanded        = expandedDoctor === doctor.doctor_id;
    const isAnySlotSelected = selectedDoctor?.doctor?.doctor_id === doctor.doctor_id;

    return (
      <Card
        sx={{
          border      : isAnySlotSelected ? "2px solid #1565C0" : "1px solid #e0e0e0",
          borderRadius: 2,
          mb          : 2,
          transition  : "all 0.2s",
          "&:hover"   : { boxShadow: "0 4px 12px rgba(0,0,0,0.1)" },
        }}
      >
        <CardContent
          sx={{ pb: "12px !important", cursor: "pointer" }}
          onClick={() => setExpandedDoctor(isExpanded ? null : doctor.doctor_id)}
        >
          <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <Box>
              <Typography variant="subtitle1" fontWeight="bold">
                Dr. {doctor.name}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Floor {doctor.floor} · Room {doctor.room_number}
              </Typography>
            </Box>
            <Box sx={{ textAlign: "right" }}>
              {isAnySlotSelected ? (
                <Chip
                  label={`✓ ${selectedDoctor.slot.date}`}
                  size="small"
                  sx={{ backgroundColor: "#1565C0", color: "white", fontWeight: "bold" }}
                />
              ) : (
                <Chip
                  label={`${doctor.slots.length} dates`}
                  size="small"
                  sx={{ backgroundColor: "#E3F2FD", color: "#1565C0" }}
                />
              )}
              <Typography variant="caption" color="text.secondary" display="block" mt={0.5}>
                {isExpanded ? "▲ collapse" : "▼ select date"}
              </Typography>
            </Box>
          </Box>
        </CardContent>

        {isExpanded && (
          <Box sx={{ px: 2, pb: 2 }}>
            <Divider sx={{ mb: 1.5 }} />
            <Typography variant="caption" color="text.secondary" mb={1} display="block">
              Select an available date:
            </Typography>
            <Box sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
              {doctor.slots.map((slot, idx) => {
                const isFull = slot.remaining <= 0;
                const isSlotSelected =
                  selectedDoctor?.doctor?.doctor_id === doctor.doctor_id &&
                  selectedDoctor?.slot?.date === slot.date;

                return (
                  <Box
                    key={idx}
                    onClick={() => {
                      if (!isFull) {
                        setSelectedDoctor({ doctor, slot });
                        setExpandedDoctor(null);
                      }
                    }}
                    sx={{
                      display        : "flex",
                      justifyContent : "space-between",
                      alignItems     : "center",
                      p              : 1.5,
                      borderRadius   : 1.5,
                      border         : isSlotSelected ? "2px solid #1565C0" : "1px solid #e0e0e0",
                      backgroundColor: isSlotSelected ? "#E3F2FD" : isFull ? "#FAFAFA" : "white",
                      cursor         : isFull ? "not-allowed" : "pointer",
                      opacity        : isFull ? 0.5 : 1,
                      "&:hover"      : { backgroundColor: isFull ? "#FAFAFA" : "#F5F9FF" },
                    }}
                  >
                    <Box>
                      <Typography variant="body2" fontWeight="bold">{slot.date}</Typography>
                      <Typography variant="caption" color="text.secondary">
                        {slot.start_time} — {slot.end_time}
                      </Typography>
                    </Box>
                    <Chip
                      label={isFull ? "Full" : `${slot.remaining} slots left`}
                      size="small"
                      sx={{
                        backgroundColor: isFull ? "#FFEBEE" : "#E8F5E9",
                        color          : isFull ? "#D32F2F" : "#388E3C",
                        fontWeight     : "bold",
                      }}
                    />
                  </Box>
                );
              })}
            </Box>
          </Box>
        )}
      </Card>
    );
  };

  // ─── Render ──────────────────────────────────────────────
  return (
    <Container maxWidth="md" sx={{ py: 4 }}>

      {/* Stepper */}
      <Stepper activeStep={result ? 1 : 0} sx={{ mb: 4 }}>
        {steps.map((label) => (
          <Step key={label}><StepLabel>{label}</StepLabel></Step>
        ))}
      </Stepper>

      {/* ── Symptom Input ── */}
      <Card sx={{ mb: 3, borderRadius: 3, boxShadow: "0 2px 12px rgba(0,0,0,0.08)" }}>
        <CardContent sx={{ p: 3 }}>
          <Box sx={{ display: "flex", alignItems: "center", mb: 2 }}>
            <LocalHospitalIcon sx={{ color: "#1565C0", mr: 1 }} />
            <Typography variant="h6" fontWeight="bold">
              Describe your symptoms
            </Typography>
          </Box>

          <TextField
            fullWidth
            multiline
            rows={3}
            placeholder="e.g. I have been having severe stomach pain and vomiting since yesterday..."
            value={symptoms}
            onChange={(e) => setSymptoms(e.target.value)}
            onKeyDown={(e) => e.ctrlKey && e.key === "Enter" && handlePredict()}
            sx={{ mb: 2 }}
          />

          {error && (
            <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError("")}>
              {error}
            </Alert>
          )}

          <Button
            variant="contained"
            size="large"
            startIcon={
              loading
                ? <CircularProgress size={18} color="inherit" />
                : <SearchIcon />
            }
            onClick={handlePredict}
            disabled={loading}
            sx={{ backgroundColor: "#1565C0", px: 4 }}
          >
            {loading ? "Analyzing..." : "Find Department & Doctors"}
          </Button>
        </CardContent>
      </Card>

      {/* ── Results ── */}
      {result && (
        <>
          {/* Department + Priority banner */}
          <Card
            sx={{
              mb         : 3,
              borderRadius: 3,
              background : "linear-gradient(135deg, #1565C0 0%, #1E88E5 100%)",
              color      : "white",
            }}
          >
            <CardContent sx={{ p: 3 }}>

              {/* Detected condition + primary */}
              <Typography variant="body2" sx={{ opacity: 0.85, mb: 0.5 }}>
                Detected condition
              </Typography>
              <Typography variant="h5" fontWeight="bold">
                {result.primary_classification}
              </Typography>

              <Divider sx={{ my: 1.5, borderColor: "rgba(255,255,255,0.3)" }} />

              {/* Department */}
              <Typography variant="body2" sx={{ opacity: 0.85, mb: 0.5 }}>
                Recommended department
              </Typography>
              <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, flexWrap: "wrap" }}>
                <Typography variant="h6" fontWeight="bold">
                  {result.icon}  {result.department}
                </Typography>

                {/* Priority badge */}
                {result.priority && (() => {
                  const ps = PRIORITY_STYLES[result.priority] || PRIORITY_STYLES["P6"];
                  return (
                    <Chip
                      label={`${ps.dot} ${result.priority} — ${result.priority_label}`}
                      size="small"
                      sx={{
                        backgroundColor: ps.bg,
                        color          : ps.color,
                        fontWeight     : "bold",
                        border         : `1px solid ${ps.color}`,
                        fontSize       : "0.8rem",
                      }}
                    />
                  );
                })()}
              </Box>

              {/* Routing reason */}
              {result.reason && (
                <Box sx={{ display: "flex", alignItems: "flex-start", gap: 0.8, mt: 1.5 }}>
                  <InfoOutlinedIcon sx={{ fontSize: 16, opacity: 0.8, mt: "2px" }} />
                  <Typography variant="caption" sx={{ opacity: 0.85, lineHeight: 1.5 }}>
                    {result.reason}
                  </Typography>
                </Box>
              )}

            </CardContent>
          </Card>

          {/* ── NLP Debug Accordion (dropdown) ── */}
          <Accordion
            sx={{
              mb          : 3,
              borderRadius: "12px !important",
              border      : "1px solid #e0e0e0",
              "&:before"  : { display: "none" },
              boxShadow   : "none",
            }}
          >
            <AccordionSummary
              expandIcon={<ExpandMoreIcon />}
              sx={{ borderRadius: 3 }}
            >
              <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                <Typography variant="subtitle2" fontWeight="bold" color="#1565C0">
                  NLP Pipeline Details
                </Typography>
                <Chip
                  label={`${result.multi_labels?.length || 0} labels detected`}
                  size="small"
                  sx={{ backgroundColor: "#E3F2FD", color: "#1565C0", fontSize: "0.72rem" }}
                />
              </Box>
            </AccordionSummary>

            <AccordionDetails sx={{ pt: 0 }}>
              <Divider sx={{ mb: 2 }} />

              {/* Processed Text */}
              <Box sx={{ mb: 2.5 }}>
                <Typography
                  variant="caption"
                  color="text.secondary"
                  fontWeight="bold"
                  display="block"
                  mb={0.8}
                  sx={{ textTransform: "uppercase", letterSpacing: 0.5 }}
                >
                  Processed Text
                </Typography>
                <Box
                  sx={{
                    p              : 1.5,
                    backgroundColor: "#F5F7FA",
                    borderRadius   : 1.5,
                    border         : "1px solid #e0e0e0",
                  }}
                >
                  <Typography
                    variant="body2"
                    sx={{ fontFamily: "monospace", color: "#37474F", lineHeight: 1.6 }}
                  >
                    {result.processed_text || "—"}
                  </Typography>
                </Box>
              </Box>

              {/* Multi-label Classification */}
              <Box>
                <Typography
                  variant="caption"
                  color="text.secondary"
                  fontWeight="bold"
                  display="block"
                  mb={0.8}
                  sx={{ textTransform: "uppercase", letterSpacing: 0.5 }}
                >
                  Multi-Label Classification
                </Typography>

                {result.multi_labels && result.multi_labels.length > 0 ? (
                  <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
                    {result.multi_labels.map((label, i) => (
                      <Chip
                        key={i}
                        label={label}
                        size="small"
                        sx={{
                          backgroundColor:
                            label === result.primary_classification
                              ? "#1565C0"
                              : "#E3F2FD",
                          color          :
                            label === result.primary_classification
                              ? "white"
                              : "#1565C0",
                          fontWeight     : "bold",
                          border         :
                            label === result.primary_classification
                              ? "1px solid #1565C0"
                              : "1px solid #BBDEFB",
                        }}
                      />
                    ))}
                  </Box>
                ) : (
                  <Typography variant="body2" color="text.secondary">
                    No labels detected
                  </Typography>
                )}

                <Typography
                  variant="caption"
                  color="text.secondary"
                  display="block"
                  mt={1}
                >
                  Primary label shown in blue — drives department routing
                </Typography>
              </Box>

            </AccordionDetails>
          </Accordion>

          {/* Priority selector (booking priority) */}
          <Card sx={{ mb: 3, borderRadius: 3 }}>
            <CardContent sx={{ p: 3 }}>
              <Typography variant="subtitle1" fontWeight="bold" mb={2}>
                Select your booking priority
              </Typography>
              <Box sx={{ display: "flex", gap: 1.5, flexWrap: "wrap" }}>
                {PRIORITY_OPTIONS.map((opt) => (
                  <Chip
                    key={opt.value}
                    label={`${opt.value}. ${opt.label}`}
                    onClick={() => setPriority(opt.value)}
                    sx={{
                      backgroundColor: priority === opt.value ? opt.color : opt.bg,
                      color          : priority === opt.value ? "white"   : opt.color,
                      fontWeight     : "bold",
                      border         : `1px solid ${opt.color}`,
                      cursor         : "pointer",
                      fontSize       : "0.85rem",
                      px             : 1,
                    }}
                  />
                ))}
              </Box>
              <Typography variant="caption" color="text.secondary" mt={1} display="block">
                1 = Emergency (highest) · 4 = Normal (lowest)
              </Typography>
            </CardContent>
          </Card>

          {/* Doctor list */}
          <Card sx={{ mb: 3, borderRadius: 3 }}>
            <CardContent sx={{ p: 3 }}>
              <Typography variant="subtitle1" fontWeight="bold" mb={2}>
                Available doctors — {result.department}
                <Chip
                  label={`${result.doctors.length} found`}
                  size="small"
                  sx={{ ml: 1.5, backgroundColor: "#E3F2FD", color: "#1565C0" }}
                />
              </Typography>

              {result.doctors.length === 0 ? (
                <Alert severity="warning">
                  No doctors available for this department right now.
                </Alert>
              ) : (
                result.doctors.map((doctor, index) => (
                  <DoctorCard key={index} doctor={doctor} />
                ))
              )}
            </CardContent>
          </Card>

          {/* Proceed button */}
          <Box sx={{ display: "flex", justifyContent: "flex-end" }}>
            <Button
              variant="contained"
              size="large"
              endIcon={<ArrowForwardIcon />}
              onClick={handleProceed}
              sx={{ backgroundColor: "#1565C0", px: 4, py: 1.5 }}
            >
              Proceed to Booking
            </Button>
          </Box>
        </>
      )}
    </Container>
  );
};

export default SymptomPage;
