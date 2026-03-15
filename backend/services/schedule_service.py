from database import get_connection


def get_available_slots(doctor_id,date):

    conn = get_connection()
    cursor = conn.cursor()

    cursor.execute("""
    SELECT max_tokens
    FROM doctor_schedule
    WHERE doctor_id=%s AND date=%s
    """,(doctor_id,date))

    max_tokens = cursor.fetchone()[0]

    cursor.execute("""
    SELECT COUNT(*)
    FROM appointments
    WHERE doctor_id=%s AND date=%s
    """,(doctor_id,date))

    booked = cursor.fetchone()[0]

    conn.close()

    return max_tokens - booked