# services/email_service.py

import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart

SENDER_EMAIL    = "incognitoachiever@gmail.com"
SENDER_PASSWORD = "wvutjcqxdresfezi"
SMTP_HOST       = "smtp.gmail.com"
SMTP_PORT       = 587


def send_confirmation_email(
    patient_name,
    patient_email,
    appointment_id,
    token_number,
    doctor_name,
    department,
    date,
    start_time,
    end_time,
    floor,
    room_number,
):

    subject = f"🏥 Appointment Confirmed — ID #{appointment_id}"

    html_body = f"""
    <html>
    <body style="font-family: Arial, sans-serif; color: #333;
                 max-width: 600px; margin: auto;">

        <div style="background-color: #1565C0; padding: 24px;
                    border-radius: 8px 8px 0 0;">
            <h2 style="color: white; margin: 0;">
                🏥 Hospital Appointment Confirmed
            </h2>
        </div>

        <div style="background-color: #f9f9f9; padding: 24px;
                    border: 1px solid #ddd;">

            <p style="font-size: 16px;">
                Dear <strong>{patient_name}</strong>,
            </p>
            <p>Your appointment has been successfully booked.</p>

            <!-- ID + Token badges -->
            <div style="display: flex; gap: 16px; margin: 20px 0;">

                <div style="flex: 1; background: #1565C0; color: white;
                            padding: 16px; border-radius: 8px;
                            text-align: center;">
                    <div style="font-size: 12px; opacity: 0.85;">
                        Appointment ID
                    </div>
                    <div style="font-size: 28px; font-weight: bold;
                                letter-spacing: 3px;">
                        #{appointment_id}
                    </div>
                    <div style="font-size: 11px; opacity: 0.75; margin-top: 4px;">
                        Use this to track your appointment
                    </div>
                </div>

                <div style="flex: 1; background: #E3F2FD; color: #1565C0;
                            padding: 16px; border-radius: 8px;
                            text-align: center;">
                    <div style="font-size: 12px; opacity: 0.85;">
                        Queue Token
                    </div>
                    <div style="font-size: 28px; font-weight: bold;
                                letter-spacing: 3px;">
                        #{token_number}
                    </div>
                    <div style="font-size: 11px; opacity: 0.75; margin-top: 4px;">
                        Show this at the hospital
                    </div>
                </div>

            </div>

            <!-- Details table -->
            <table style="width:100%; border-collapse: collapse;">
                <tr style="background-color: #E3F2FD;">
                    <td style="padding: 10px; font-weight: bold; width: 40%;">
                        Doctor
                    </td>
                    <td style="padding: 10px;">Dr. {doctor_name}</td>
                </tr>
                <tr>
                    <td style="padding: 10px; font-weight: bold;">
                        Department
                    </td>
                    <td style="padding: 10px;">{department}</td>
                </tr>
                <tr style="background-color: #E3F2FD;">
                    <td style="padding: 10px; font-weight: bold;">Date</td>
                    <td style="padding: 10px;">{date}</td>
                </tr>
                <tr>
                    <td style="padding: 10px; font-weight: bold;">
                        Time Slot
                    </td>
                    <td style="padding: 10px;">{start_time} — {end_time}</td>
                </tr>
                <tr style="background-color: #E3F2FD;">
                    <td style="padding: 10px; font-weight: bold;">
                        Floor & Room
                    </td>
                    <td style="padding: 10px;">
                        Floor {floor}, Room {room_number}
                    </td>
                </tr>
            </table>

            <!-- Reminder box -->
            <div style="margin-top: 20px; padding: 12px;
                        background: #FFF8E1;
                        border-left: 4px solid #F9A825;
                        border-radius: 4px;">
                <strong>💡 Important:</strong> Save your
                <strong>Appointment ID #{appointment_id}</strong> —
                you will need it to track your appointment online.
                Your queue token is <strong>#{token_number}</strong> —
                show this when you arrive at the hospital.
            </div>

            <!-- Arrive early -->
            <div style="margin-top: 12px; padding: 12px;
                        background: #E8F5E9;
                        border-left: 4px solid #2E7D32;
                        border-radius: 4px;">
                <strong>✅ Status: Confirmed</strong><br/>
                Please arrive 10 minutes before your scheduled time.
            </div>

        </div>

        <div style="background-color: #1565C0; padding: 12px;
                    border-radius: 0 0 8px 8px; text-align: center;">
            <p style="color: white; margin: 0; font-size: 12px;">
                This is an automated message. Please do not reply.
            </p>
        </div>

    </body>
    </html>
    """

    try:
        msg = MIMEMultipart("alternative")
        msg["Subject"] = subject
        msg["From"]    = SENDER_EMAIL
        msg["To"]      = patient_email

        msg.attach(MIMEText(html_body, "html"))

        with smtplib.SMTP(SMTP_HOST, SMTP_PORT) as server:
            server.starttls()
            server.login(SENDER_EMAIL, SENDER_PASSWORD)
            server.sendmail(SENDER_EMAIL, patient_email, msg.as_string())

        print(f"[EMAIL] Sent to {patient_email} — Appointment #{appointment_id}")
        return True

    except Exception as e:
        print(f"[EMAIL ERROR] {e}")
        return False