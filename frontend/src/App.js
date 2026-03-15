// src/App.js

import React from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { CssBaseline, Box }             from "@mui/material";

import Navbar            from "./components/Navbar";
import ProtectedRoute    from "./components/ProtectedRoute";
import SymptomPage       from "./pages/SymptomPage";
import BookingPage       from "./pages/BookingPage";
import ConfirmationPage  from "./pages/ConfirmationPage";
import AdminLoginPage    from "./pages/AdminLoginPage";
import AdminPage         from "./pages/AdminPage";

function App() {
  return (
    <BrowserRouter>
      <CssBaseline />
      <Box sx={{ minHeight: "100vh", backgroundColor: "#F5F7FA" }}>
        <Navbar />
        <Routes>
          {/* ── Public routes ── */}
          <Route path="/"             element={<SymptomPage />} />
          <Route path="/book"         element={<BookingPage />} />
          <Route path="/confirmation" element={<ConfirmationPage />} />
          <Route path="/track"        element={<ConfirmationPage />} />

          {/* ── Admin auth ── */}
          <Route path="/admin/login"  element={<AdminLoginPage />} />

          {/* ── Protected admin route ── */}
          <Route path="/admin" element={
            <ProtectedRoute>
              <AdminPage />
            </ProtectedRoute>
          }/>
        </Routes>
      </Box>
    </BrowserRouter>
  );
}

export default App;