# main.py

from fastapi import FastAPI, Query, HTTPException, Depends
from pydantic import BaseModel
from typing import Optional
from datetime import date as today_date

from services.ml_service import predict_department
from services.doctor_service import get_doctors_by_department
from services.appointment_service import book_appointment, get_appointment_by_id
from services.admin_service import (
    get_all_appointments,
    get_all_doctors_with_stats,
    cancel_appointment,
    get_dashboard_stats
)
from auth import (
    verify_password,
    create_access_token,
    get_admin_by_username,
    require_admin,
)
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ══════════════════════════════════════════════════════════════
# Request Models
# ══════════════════════════════════════════════════════════════

class SymptomRequest(BaseModel):
    symptoms: str


class BookingRequest(BaseModel):
    patient_name : str
    email        : str
    doctor_id    : int
    date         : str
    priority     : int


class AdminLoginRequest(BaseModel):
    username : str
    password : str


# ══════════════════════════════════════════════════════════════
# Prediction API  (public)
# ══════════════════════════════════════════════════════════════

@app.post("/predict")
def predict(data: SymptomRequest):

    result  = predict_department(data.symptoms)
    doctors = get_doctors_by_department(result["department"])

    return {
        "processed_text"        : result["processed_text"],
        "multi_labels"          : result["multi_labels"],
        "primary_classification": result["primary"],
        "department"            : result["department"],
        "priority"              : result["priority"],
        "priority_label"        : result["priority_label"],
        "icon"                  : result["icon"],
        "reason"                : result["reason"],
        "doctors"               : doctors,
    }


# ══════════════════════════════════════════════════════════════
# Booking API  (public)
# ══════════════════════════════════════════════════════════════

@app.post("/book-appointment")
def book(data: BookingRequest):
    return book_appointment(
        data.patient_name,
        data.email,
        data.doctor_id,
        data.date,
        data.priority
    )


# ══════════════════════════════════════════════════════════════
# Tracking API  (public)
# ══════════════════════════════════════════════════════════════

@app.get("/appointment/{appointment_id}")
def track_appointment(appointment_id: int):
    result = get_appointment_by_id(appointment_id)
    if result is None:
        return {
            "status" : "not_found",
            "message": "No appointment found for this ID."
        }
    return result


# ══════════════════════════════════════════════════════════════
# Admin Login  (public — no auth needed)
# ══════════════════════════════════════════════════════════════

@app.post("/admin/login")
def admin_login(data: AdminLoginRequest):

    admin = get_admin_by_username(data.username)

    if not admin or not verify_password(data.password, admin["password"]):
        raise HTTPException(
            status_code = 401,
            detail      = "Invalid username or password"
        )

    token = create_access_token({"sub": admin["username"]})

    return {
        "access_token" : token,
        "token_type"   : "bearer",
        "full_name"    : admin["full_name"],
        "username"     : admin["username"],
    }


# ══════════════════════════════════════════════════════════════
# Admin APIs  (protected — JWT required)
# ══════════════════════════════════════════════════════════════

@app.get("/admin/appointments")
def admin_get_appointments(
    date       : Optional[str] = Query(None),
    department : Optional[str] = Query(None),
    status     : Optional[str] = Query(None),
    admin      : dict = Depends(require_admin),
):
    results = get_all_appointments(
        date       = date,
        department = department,
        status     = status
    )
    return {"total": len(results), "appointments": results}


@app.get("/admin/doctors")
def admin_get_doctors(
    date  : Optional[str] = Query(None),
    admin : dict = Depends(require_admin),
):
    query_date = date if date else str(today_date.today())
    results    = get_all_doctors_with_stats(date=query_date)
    return {"date": query_date, "total": len(results), "doctors": results}


@app.get("/admin/dashboard")
def admin_dashboard(
    date  : Optional[str] = Query(None),
    admin : dict = Depends(require_admin),
):
    query_date = date if date else str(today_date.today())
    return get_dashboard_stats(date=query_date)


@app.delete("/admin/appointment/{appointment_id}")
def admin_cancel_appointment(
    appointment_id : int,
    admin          : dict = Depends(require_admin),
):
    return cancel_appointment(appointment_id)