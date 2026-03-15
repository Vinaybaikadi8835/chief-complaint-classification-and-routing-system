# services/doctor_service.py

from database import get_connection


def get_doctors_by_department(department):

    conn = get_connection()
    cursor = conn.cursor()

    # ─── Get all doctors in this department ───────────────────
    cursor.execute("""
        SELECT doctor_id, name, floor, room_number
        FROM doctors
        WHERE department = %s
        ORDER BY name
    """, (department,))

    doctor_rows = cursor.fetchall()

    doctors = []

    for doc in doctor_rows:
        doctor_id   = doc[0]
        name        = doc[1]
        floor       = doc[2]
        room_number = doc[3]

        # ─── Get all available slots for this doctor ──────────
        cursor.execute("""
            SELECT
                s.date,
                s.start_time,
                s.end_time,
                s.max_tokens,
                COUNT(CASE WHEN a.status = 'confirmed' THEN 1 END) AS booked
            FROM doctor_schedule s
            LEFT JOIN appointments a
                ON s.doctor_id = a.doctor_id
               AND s.date = a.date
            WHERE s.doctor_id = %s
            GROUP BY s.date, s.start_time, s.end_time, s.max_tokens
            ORDER BY s.date ASC
        """, (doctor_id,))

        slot_rows = cursor.fetchall()

        slots = []
        for slot in slot_rows:
            remaining = slot[3] - slot[4]   # max_tokens - booked
            slots.append({
                "date"       : str(slot[0]),
                "start_time" : str(slot[1]),
                "end_time"   : str(slot[2]),
                "max_tokens" : slot[3],
                "booked"     : slot[4],
                "remaining"  : remaining,
            })

        doctors.append({
            "doctor_id"  : doctor_id,
            "name"       : name,
            "floor"      : floor,
            "room_number": room_number,
            "slots"      : slots,       # ← all slots grouped here
        })

    conn.close()
    return doctors