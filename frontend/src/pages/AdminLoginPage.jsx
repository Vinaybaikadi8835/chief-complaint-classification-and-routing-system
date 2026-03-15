// src/pages/AdminLoginPage.jsx

import React, { useState } from "react";
import {
  Box, Container, Typography, TextField, Button,
  CircularProgress, Alert, Card, CardContent, InputAdornment, IconButton
} from "@mui/material";
import LocalHospitalIcon  from "@mui/icons-material/LocalHospital";
import LockIcon           from "@mui/icons-material/Lock";
import PersonIcon         from "@mui/icons-material/Person";
import VisibilityIcon     from "@mui/icons-material/Visibility";
import VisibilityOffIcon  from "@mui/icons-material/VisibilityOff";
import { useNavigate }    from "react-router-dom";
import { adminLogin }     from "../api/api";

const AdminLoginPage = () => {
  const navigate = useNavigate();

  const [username,    setUsername]    = useState("");
  const [password,    setPassword]    = useState("");
  const [showPass,    setShowPass]    = useState(false);
  const [loading,     setLoading]     = useState(false);
  const [error,       setError]       = useState("");

  // ── Redirect if already logged in ────────────────────────
  if (localStorage.getItem("admin_token")) {
    navigate("/admin");
    return null;
  }

  const handleLogin = async () => {
    if (!username.trim() || !password.trim()) {
      setError("Please enter both username and password.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const data = await adminLogin(username, password);

      // Store token and user info
      localStorage.setItem("admin_token", data.access_token);
      localStorage.setItem("admin_user",  JSON.stringify({
        username  : data.username,
        full_name : data.full_name,
      }));

      navigate("/admin");

    } catch (err) {
      const msg = err.response?.data?.detail || "Login failed. Please try again.";
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box
      sx={{
        minHeight      : "100vh",
        backgroundColor: "#F5F7FA",
        display        : "flex",
        alignItems     : "center",
        justifyContent : "center",
      }}
    >
      <Container maxWidth="xs">
        <Card sx={{ borderRadius: 3, boxShadow: "0 8px 32px rgba(0,0,0,0.12)" }}>
          <CardContent sx={{ p: 4 }}>

            {/* Logo */}
            <Box sx={{ textAlign: "center", mb: 3 }}>
              <Box
                sx={{
                  width          : 64,
                  height         : 64,
                  borderRadius   : "50%",
                  backgroundColor: "#1565C0",
                  display        : "flex",
                  alignItems     : "center",
                  justifyContent : "center",
                  mx             : "auto",
                  mb             : 2,
                }}
              >
                <LocalHospitalIcon sx={{ color: "white", fontSize: 32 }} />
              </Box>
              <Typography variant="h5" fontWeight="bold" color="#1565C0">
                Admin Portal
              </Typography>
              <Typography variant="body2" color="text.secondary" mt={0.5}>
                AI Hospital Management System
              </Typography>
            </Box>

            {/* Username */}
            <Box sx={{ mb: 2.5 }}>
              <Typography variant="body2" fontWeight="bold" mb={0.8}>
                Username
              </Typography>
              <TextField
                fullWidth
                placeholder="Enter admin username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleLogin()}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <PersonIcon sx={{ color: "#9e9e9e", fontSize: 20 }} />
                    </InputAdornment>
                  ),
                }}
              />
            </Box>

            {/* Password */}
            <Box sx={{ mb: 2.5 }}>
              <Typography variant="body2" fontWeight="bold" mb={0.8}>
                Password
              </Typography>
              <TextField
                fullWidth
                type={showPass ? "text" : "password"}
                placeholder="Enter password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleLogin()}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <LockIcon sx={{ color: "#9e9e9e", fontSize: 20 }} />
                    </InputAdornment>
                  ),
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton
                        onClick={() => setShowPass(!showPass)}
                        edge="end"
                        size="small"
                      >
                        {showPass
                          ? <VisibilityOffIcon sx={{ fontSize: 20 }} />
                          : <VisibilityIcon   sx={{ fontSize: 20 }} />
                        }
                      </IconButton>
                    </InputAdornment>
                  ),
                }}
              />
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
              onClick={handleLogin}
              disabled={loading}
              startIcon={loading ? <CircularProgress size={18} color="inherit" /> : <LockIcon />}
              sx={{ backgroundColor: "#1565C0", py: 1.5, fontSize: "1rem" }}
            >
              {loading ? "Logging in..." : "Login"}
            </Button>

          </CardContent>
        </Card>
      </Container>
    </Box>
  );
};

export default AdminLoginPage;