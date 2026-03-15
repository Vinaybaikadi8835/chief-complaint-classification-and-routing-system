# services/appointment_service.py

from database import get_connection
from services.email_service import send_confirmation_email


def book_appointment(patient_name, email, doctor_id, date, priority):

    conn = get_connection()
    cursor = conn.cursor()

    # ─── DUPLICATE BOOKING CHECK ──────────────────────────────
    cursor.execute("""
        SELECT COUNT(*)
        FROM appointments
        WHERE email = %s
          AND doctor_id = %s
          AND date = %s
          AND status = 'confirmed'
    """, (email, doctor_id, date))

    if cursor.fetchone()[0] > 0:
        conn.close()
        return {
            "status" : "duplicate",
            "message": "You already have a confirmed appointment with this doctor on this date."
        }

    # ─── GET SCHEDULE ──────────────────────────────────────────
    cursor.execute("""
        SELECT max_tokens, start_time, end_time
        FROM doctor_schedule
        WHERE doctor_id = %s AND date = %s
    """, (doctor_id, date))

    schedule = cursor.fetchone()

    if schedule is None:
        conn.close()
        return {
            "status" : "error",
            "message": "No schedule found for this doctor on this date."
        }

    max_tokens = schedule[0]
    start_time = str(schedule[1])
    end_time   = str(schedule[2])

    # ─── GET DOCTOR DETAILS ────────────────────────────────────
    cursor.execute("""
        SELECT name, department, floor, room_number
        FROM doctors
        WHERE doctor_id = %s
    """, (doctor_id,))

    doctor      = cursor.fetchone()
    doctor_name = doctor[0]
    department  = doctor[1]
    floor       = doctor[2]
    room_number = doctor[3]

    # ─── COUNT CURRENT BOOKINGS ────────────────────────────────
    cursor.execute("""
        SELECT COUNT(*)
        FROM appointments
        WHERE doctor_id = %s AND date = %s AND status = 'confirmed'
    """, (doctor_id, date))

    booked = cursor.fetchone()[0]

    # ─── CASE 1 : Slot available ───────────────────────────────
    if booked < max_tokens:

        token = booked + 1

        cursor.execute("""
            INSERT INTO appointments
                (patient_name, email, doctor_id, date, token_number, priority, status)
            VALUES (%s, %s, %s, %s, %s, %s, 'confirmed')
            RETURNING appointment_id
        """, (patient_name, email, doctor_id, date, token, priority))

        appointment_id = cursor.fetchone()[0]

        conn.commit()
        conn.close()

        send_confirmation_email(
            patient_name   = patient_name,
            patient_email  = email,
            appointment_id = appointment_id,
            token_number   = token,
            doctor_name    = doctor_name,
            department     = department,
            date           = str(date),
            start_time     = start_time,
            end_time       = end_time,
            floor          = floor,
            room_number    = room_number,
        )

        return {
            "appointment_id" : appointment_id,
            "token"          : token,
            "status"         : "confirmed",
            "message"        : "Appointment booked successfully. Confirmation email sent."
        }

    # ─── CASE 2 : Slots full — try displacement ────────────────
    cursor.execute("""
        SELECT appointment_id, priority, patient_name, email
        FROM appointments
        WHERE doctor_id = %s AND date = %s AND status = 'confirmed'
        ORDER BY priority DESC
        LIMIT 1
    """, (doctor_id, date))

    lowest = cursor.fetchone()

    if lowest is None:
        conn.close()
        return {"status": "error", "message": "Could not fetch existing appointments."}

    lowest_id       = lowest[0]
    lowest_priority = lowest[1]
    displaced_name  = lowest[2]
    displaced_email = lowest[3]

    if priority < lowest_priority:

        cursor.execute("""
            UPDATE appointments
            SET status = 'displaced'
            WHERE appointment_id = %s
        """, (lowest_id,))

        token = booked

        cursor.execute("""
            INSERT INTO appointments
                (patient_name, email, doctor_id, date, token_number, priority, status)
            VALUES (%s, %s, %s, %s, %s, %s, 'confirmed')
            RETURNING appointment_id
        """, (patient_name, email, doctor_id, date, token, priority))

        appointment_id = cursor.fetchone()[0]

        conn.commit()
        conn.close()

        send_confirmation_email(
            patient_name   = patient_name,
            patient_email  = email,
            appointment_id = appointment_id,
            token_number   = token,
            doctor_name    = doctor_name,
            department     = department,
            date           = str(date),
            start_time     = start_time,
            end_time       = end_time,
            floor          = floor,
            room_number    = room_number,
        )

        return {
            "appointment_id"    : appointment_id,
            "token"             : token,
            "status"            : "confirmed",
            "displaced_patient" : displaced_name,
            "message"           : f"Booked successfully. {displaced_name} was displaced due to lower priority."
        }

    # ─── CASE 3 : No slot available ────────────────────────────
    conn.close()
    return {
        "status" : "no_slot",
        "message": "No slots available and your priority is not high enough."
    }


def get_appointment_by_id(appointment_id):

    conn = get_connection()
    cursor = conn.cursor()

    cursor.execute("""
        SELECT
            a.appointment_id,
            a.patient_name,
            a.email,
            a.date,
            a.token_number,
            a.priority,
            a.status,
            d.name,
            d.department,
            d.floor,
            d.room_number,
            s.start_time,
            s.end_time
        FROM appointments a
        JOIN doctors d
            ON a.doctor_id = d.doctor_id
        JOIN doctor_schedule s
            ON a.doctor_id = s.doctor_id
           AND a.date = s.date
        WHERE a.appointment_id = %s
    """, (appointment_id,))

    row = cursor.fetchone()
    conn.close()

    if row is None:
        return None

    return {
        "appointment_id" : row[0],
        "patient_name"   : row[1],
        "email"          : row[2],
        "date"           : str(row[3]),
        "token_number"   : row[4],
        "priority"       : row[5],
        "status"         : row[6],
        "doctor_name"    : row[7],
        "department"     : row[8],
        "floor"          : row[9],
        "room_number"    : row[10],
        "start_time"     : str(row[11]),
        "end_time"       : str(row[12]),
    }