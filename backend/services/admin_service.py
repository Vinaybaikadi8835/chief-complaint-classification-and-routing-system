# services/admin_service.py

from database import get_connection


# ─── Get all appointments (with optional filters) ─────────────
def get_all_appointments(date=None, department=None, status=None):

    conn = get_connection()
    cursor = conn.cursor()

    query = """
        SELECT
            a.appointment_id,
            a.patient_name,
            a.email,
            a.date,
            a.token_number,
            a.priority,
            a.status,
            d.name         AS doctor_name,
            d.department,
            d.floor,
            d.room_number
        FROM appointments a
        JOIN doctors d
            ON a.doctor_id = d.doctor_id
        WHERE 1=1
    """

    params = []

    if date:
        query += " AND a.date = %s"
        params.append(date)

    if department:
        query += " AND d.department = %s"
        params.append(department)

    if status:
        query += " AND a.status = %s"
        params.append(status)

    query += " ORDER BY a.date ASC, a.token_number ASC"

    cursor.execute(query, tuple(params))
    rows = cursor.fetchall()
    conn.close()

    priority_labels = {
        1: "Emergency",
        2: "Premium",
        3: "Follow-up",
        4: "Normal"
    }

    appointments = []

    for row in rows:
        appointments.append({
            "appointment_id" : row[0],
            "patient_name"   : row[1],
            "email"          : row[2],
            "date"           : str(row[3]),
            "token_number"   : row[4],
            "priority"       : row[5],
            "priority_label" : priority_labels.get(row[5], "Unknown"),
            "status"         : row[6],
            "doctor_name"    : row[7],
            "department"     : row[8],
            "floor"          : row[9],
            "room_number"    : row[10],
        })

    return appointments


# ─── Get all doctors with today's booking count ───────────────
def get_all_doctors_with_stats(date=None):

    conn = get_connection()
    cursor = conn.cursor()

    query = """
        SELECT
            d.doctor_id,
            d.name,
            d.department,
            d.floor,
            d.room_number,
            d.email,
            COALESCE(s.max_tokens, 0)   AS max_tokens,
            COALESCE(s.date, %s::date)  AS schedule_date,
            COALESCE(s.start_time, NULL) AS start_time,
            COALESCE(s.end_time,   NULL) AS end_time,
            COUNT(CASE WHEN a.status = 'confirmed' THEN 1 END) AS booked,
            COALESCE(s.max_tokens, 0) -
            COUNT(CASE WHEN a.status = 'confirmed' THEN 1 END) AS remaining
        FROM doctors d
        LEFT JOIN doctor_schedule s
            ON d.doctor_id = s.doctor_id
           AND s.date = %s
        LEFT JOIN appointments a
            ON d.doctor_id = a.doctor_id
           AND a.date = %s
        GROUP BY
            d.doctor_id, d.name, d.department,
            d.floor, d.room_number, d.email,
            s.max_tokens, s.date,
            s.start_time, s.end_time
        ORDER BY d.department, d.name
    """

    cursor.execute(query, (date, date, date))
    rows = cursor.fetchall()
    conn.close()

    doctors = []

    for row in rows:
        doctors.append({
            "doctor_id"     : row[0],
            "name"          : row[1],
            "department"    : row[2],
            "floor"         : row[3],
            "room_number"   : row[4],
            "email"         : row[5],
            "max_tokens"    : row[6],
            "date"          : str(row[7]),
            "start_time"    : str(row[8]) if row[8] else None,
            "end_time"      : str(row[9]) if row[9] else None,
            "booked"        : row[10],
            "remaining"     : row[11],
        })

    return doctors


# ─── Cancel an appointment ────────────────────────────────────
def cancel_appointment(appointment_id):

    conn = get_connection()
    cursor = conn.cursor()

    # Check it exists and is confirmed
    cursor.execute("""
        SELECT appointment_id, patient_name, status
        FROM appointments
        WHERE appointment_id = %s
    """, (appointment_id,))

    row = cursor.fetchone()

    if row is None:
        conn.close()
        return {
            "status" : "not_found",
            "message": f"No appointment found with ID {appointment_id}."
        }

    if row[2] == "cancelled":
        conn.close()
        return {
            "status" : "already_cancelled",
            "message": f"Appointment #{appointment_id} is already cancelled."
        }

    # Cancel it
    cursor.execute("""
        UPDATE appointments
        SET status = 'cancelled'
        WHERE appointment_id = %s
    """, (appointment_id,))

    conn.commit()
    conn.close()

    return {
        "status"         : "cancelled",
        "appointment_id" : appointment_id,
        "patient_name"   : row[1],
        "message"        : f"Appointment #{appointment_id} for {row[1]} has been cancelled."
    }


# ─── Dashboard summary stats ──────────────────────────────────
def get_dashboard_stats(date=None):

    conn = get_connection()
    cursor = conn.cursor()

    # Total confirmed today
    cursor.execute("""
        SELECT COUNT(*) FROM appointments
        WHERE date = %s AND status = 'confirmed'
    """, (date,))
    confirmed_today = cursor.fetchone()[0]

    # Total displaced today
    cursor.execute("""
        SELECT COUNT(*) FROM appointments
        WHERE date = %s AND status = 'displaced'
    """, (date,))
    displaced_today = cursor.fetchone()[0]

    # Total cancelled today
    cursor.execute("""
        SELECT COUNT(*) FROM appointments
        WHERE date = %s AND status = 'cancelled'
    """, (date,))
    cancelled_today = cursor.fetchone()[0]

    # Department wise count today
    cursor.execute("""
        SELECT d.department, COUNT(*) AS total
        FROM appointments a
        JOIN doctors d ON a.doctor_id = d.doctor_id
        WHERE a.date = %s AND a.status = 'confirmed'
        GROUP BY d.department
        ORDER BY total DESC
    """, (date,))

    dept_rows = cursor.fetchall()
    conn.close()

    department_stats = [
        {"department": r[0], "count": r[1]}
        for r in dept_rows
    ]

    return {
        "date"              : str(date),
        "confirmed_today"   : confirmed_today,
        "displaced_today"   : displaced_today,
        "cancelled_today"   : cancelled_today,
        "department_stats"  : department_stats,
    }