// src/components/Navbar.jsx

import React from "react";
import { AppBar, Toolbar, Typography, Button, Box, Chip } from "@mui/material";
import LocalHospitalIcon from "@mui/icons-material/LocalHospital";
import AdminPanelSettingsIcon from "@mui/icons-material/AdminPanelSettings";
import { useNavigate, useLocation } from "react-router-dom";

const Navbar = () => {
  const navigate  = useNavigate();
  const location  = useLocation();

  // ── Check if admin is logged in ───────────────────────────
  const isAdminLoggedIn = !!localStorage.getItem("admin_token");
  const adminUser       = JSON.parse(localStorage.getItem("admin_user") || "{}");

  // ── Hide navbar entirely on admin login page ──────────────
  if (location.pathname === "/admin/login") return null;

  const navItems = [
    { label: "Book Appointment", path: "/"      },
    { label: "Track Appointment", path: "/track" },
  ];

  return (
    <AppBar position="static" sx={{ backgroundColor: "#1565C0" }}>
      <Toolbar>

        {/* Logo + Title */}
        <LocalHospitalIcon sx={{ mr: 1 }} />
        <Typography
          variant="h6"
          sx={{ fontWeight: "bold", flexGrow: 1, cursor: "pointer" }}
          onClick={() => navigate("/")}
        >
          AI Hospital
        </Typography>

        {/* Nav links */}
        <Box sx={{ display: "flex", gap: 1, alignItems: "center" }}>

          {navItems.map((item) => (
            <Button
              key={item.path}
              color="inherit"
              onClick={() => navigate(item.path)}
              sx={{
                fontWeight  : location.pathname === item.path ? "bold" : "normal",
                borderBottom: location.pathname === item.path
                  ? "2px solid white"
                  : "2px solid transparent",
                borderRadius: 0,
              }}
            >
              {item.label}
            </Button>
          ))}

          {/* Admin button — shows logged-in state */}
          {isAdminLoggedIn ? (
            <Button
              color="inherit"
              onClick={() => navigate("/admin")}
              startIcon={<AdminPanelSettingsIcon />}
              sx={{
                fontWeight  : location.pathname === "/admin" ? "bold" : "normal",
                borderBottom: location.pathname === "/admin"
                  ? "2px solid white"
                  : "2px solid transparent",
                borderRadius: 0,
                gap         : 1,
              }}
            >
              Admin
              <Chip
                label={adminUser.username || "Admin"}
                size="small"
                sx={{
                  backgroundColor: "rgba(255,255,255,0.2)",
                  color          : "white",
                  fontSize       : "0.7rem",
                  height         : 20,
                  ml             : 0.5,
                }}
              />
            </Button>
          ) : (
            <Button
              color="inherit"
              onClick={() => navigate("/admin/login")}
              sx={{
                fontWeight  : location.pathname === "/admin/login" ? "bold" : "normal",
                borderBottom: location.pathname === "/admin/login"
                  ? "2px solid white"
                  : "2px solid transparent",
                borderRadius: 0,
              }}
            >
              Admin Login
            </Button>
          )}

        </Box>
      </Toolbar>
    </AppBar>
  );
};

export default Navbar;