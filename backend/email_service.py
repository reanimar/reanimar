"""Email service via Resend (non-blocking)."""
import os
import asyncio
import logging
import resend

logger = logging.getLogger(__name__)


def _init():
    api_key = os.environ.get("RESEND_API_KEY", "")
    if api_key and not api_key.startswith("re_placeholder"):
        resend.api_key = api_key
        return True
    return False


def _sender() -> str:
    return os.environ.get("SENDER_EMAIL", "onboarding@resend.dev")


async def send_email(to: str, subject: str, html: str) -> bool:
    """Fire-and-forget email. Returns True if attempted, False if misconfigured."""
    if not _init():
        logger.info(f"[EMAIL MOCK] To: {to} | Subject: {subject}")
        return False
    params = {"from": _sender(), "to": [to], "subject": subject, "html": html}
    try:
        await asyncio.to_thread(resend.Emails.send, params)
        return True
    except Exception as e:
        logger.error(f"Resend error: {e}")
        return False


def _wrap(title: str, body_html: str) -> str:
    return f"""
<!DOCTYPE html>
<html>
  <body style="margin:0;padding:0;background:#F8F9FA;font-family:Arial,sans-serif;">
    <table width="100%" cellpadding="0" cellspacing="0" style="background:#F8F9FA;padding:40px 0;">
      <tr>
        <td align="center">
          <table width="560" cellpadding="0" cellspacing="0" style="background:#FFFFFF;border:1px solid #E2E8F0;border-radius:12px;overflow:hidden;">
            <tr><td style="background:#0052FF;padding:24px 32px;color:#fff;font-size:22px;font-weight:700;letter-spacing:-0.5px;">REANIMAR</td></tr>
            <tr><td style="padding:32px;color:#0A101D;">
              <h1 style="margin:0 0 16px 0;font-size:22px;color:#0A101D;">{title}</h1>
              {body_html}
            </td></tr>
            <tr><td style="padding:20px 32px;background:#F8F9FA;color:#475569;font-size:12px;">&copy; REANIMAR. All rights reserved.</td></tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>
"""


async def send_welcome(to: str, name: str):
    body = f'<p>Hi {name},</p><p>Welcome to REANIMAR! Your account has been created successfully. You can now book services and manage them from your dashboard.</p>'
    await send_email(to, "Welcome to REANIMAR", _wrap("Welcome aboard!", body))


async def send_booking_confirmation(to: str, name: str, booking_code: str, service_name: str, when: str):
    body = f'<p>Hi {name},</p><p>Your booking <strong>{booking_code}</strong> for <strong>{service_name}</strong> on <strong>{when}</strong> has been confirmed. A technician will be assigned shortly.</p>'
    await send_email(to, f"Booking Confirmed – {booking_code}", _wrap("Booking confirmed", body))


async def send_booking_status(to: str, name: str, booking_code: str, status: str):
    body = f'<p>Hi {name},</p><p>Your booking <strong>{booking_code}</strong> status has been updated to <strong>{status}</strong>.</p>'
    await send_email(to, f"Booking Update – {booking_code}", _wrap("Booking status update", body))


async def send_invoice(to: str, name: str, invoice_no: str, total: float):
    body = f'<p>Hi {name},</p><p>Invoice <strong>{invoice_no}</strong> has been generated. Total: <strong>₹{total:.2f}</strong>. You can download it from your dashboard.</p>'
    await send_email(to, f"Invoice {invoice_no} from REANIMAR", _wrap("Invoice generated", body))


async def send_password_reset(to: str, reset_link: str):
    body = f'<p>Click the link below to reset your password. It expires in 1 hour.</p><p><a href="{reset_link}" style="background:#0052FF;color:#fff;padding:12px 20px;border-radius:6px;text-decoration:none;display:inline-block;">Reset password</a></p><p>If you didn\'t request this, ignore this email.</p>'
    await send_email(to, "Reset your REANIMAR password", _wrap("Reset password", body))
