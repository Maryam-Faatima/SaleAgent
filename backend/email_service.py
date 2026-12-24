import html as html_lib
import os
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from urllib.parse import quote
import requests
from security import is_safe_http_url, sanitize_header_value

# ─── Configuration ──────────────────────────────────────────────────────────
RESEND_API_KEY = os.environ.get("RESEND_API_KEY", "")
SMTP_HOST = os.environ.get("SMTP_HOST", os.environ.get("SMTP_SERVER", "smtp.gmail.com"))
SMTP_PORT = int(os.environ.get("SMTP_PORT", "587"))
SMTP_USER = os.environ.get("SMTP_USER", os.environ.get("GMAIL_USER", ""))
SMTP_PASSWORD = os.environ.get("SMTP_PASSWORD", os.environ.get("GMAIL_APP_PASSWORD", ""))
SENDER_ADDRESS = os.environ.get("SENDER_ADDRESS", "SaleAgent <onboarding@resend.dev>")


class EmailService:
    """Sends transactional emails via Resend HTTPS API or standard SMTP (Gmail)."""

    def _send(self, to: str, subject: str, html: str) -> bool:
        safe_to = sanitize_header_value(to)
        safe_subject = sanitize_header_value(subject)
        # Strategy 1: Try Resend HTTPS API if key is present
        if RESEND_API_KEY:
            try:
                response = requests.post(
                    "https://api.resend.com/emails",
                    headers={
                        "Authorization": f"Bearer {RESEND_API_KEY}",
                        "Content-Type": "application/json",
                    },
                    json={
                        "from": sanitize_header_value(SENDER_ADDRESS),
                        "to": [safe_to],
                        "subject": safe_subject,
                        "html": html,
                    },
                    timeout=10,
                )
                if response.status_code in (200, 201):
                    print(f"[EmailService][Resend] Email sent to {safe_to} ✓")
                    return True
                else:
                    print(f"[EmailService][Resend] Error {response.status_code}: {response.text}")
            except Exception as e:
                print(f"[EmailService][Resend] Exception: {e}")

        # Strategy 2: Try SMTP (Gmail or custom server) if credentials present
        if SMTP_USER and SMTP_PASSWORD:
            try:
                msg = MIMEMultipart("alternative")
                msg["Subject"] = safe_subject
                msg["From"] = sanitize_header_value(SMTP_USER)
                msg["To"] = safe_to
                msg.attach(MIMEText(html, "html"))

                with smtplib.SMTP(SMTP_HOST, SMTP_PORT, timeout=10) as server:
                    server.starttls()
                    server.login(SMTP_USER, SMTP_PASSWORD)
                    server.sendmail(SMTP_USER, [safe_to], msg.as_string())
                print(f"[EmailService][SMTP] Email sent to {safe_to} ✓")
                return True
            except Exception as e:
                print(f"[EmailService][SMTP] Exception: {e}")

        print(
            "[EmailService] WARNING: No email service configured. "
            "Please add RESEND_API_KEY or (SMTP_USER & SMTP_PASSWORD) to Render environment variables."
        )
        return False

    # ─── Price Drop Alert ────────────────────────────────────────────────────

    def send_price_drop_alert(self, recipient_email: str, product_title: str,
                               product_url: str, initial_price: float,
                               current_price: float, target_price: float,
                               currency_symbol: str = "Rs") -> bool:
        sym = html_lib.escape(currency_symbol or "Rs", quote=True)
        safe_title = html_lib.escape(str(product_title or "Product"), quote=True)
        safe_url = html_lib.escape(product_url, quote=True) if is_safe_http_url(product_url) else ""
        safe_initial = html_lib.escape(str(initial_price), quote=True) if initial_price is not None else "—"
        safe_current = html_lib.escape(str(current_price), quote=True)
        safe_target = html_lib.escape(str(target_price), quote=True)
        savings = round((initial_price or current_price) - current_price, 2)
        cta_html = (
            f'<a href="{safe_url}" style="display:block;background:linear-gradient(135deg,#e599d1,#c39bd3);'
            f'color:#fff;text-decoration:none;text-align:center;padding:14px 24px;'
            f'border-radius:12px;font-weight:700;font-size:16px;">View Deal →</a>'
            if safe_url else ""
        )
        html = f"""
        <html>
        <body style="margin:0;padding:0;background:#faf5f8;font-family:Arial,sans-serif;">
          <div style="max-width:560px;margin:40px auto;background:#fff;border-radius:16px;
                      box-shadow:0 10px 30px rgba(229,153,209,0.12);overflow:hidden;">
            <div style="background:linear-gradient(135deg,#e599d1,#c39bd3);padding:32px 40px;">
              <h1 style="margin:0;color:#fff;font-size:24px;font-weight:800;">Price Drop Alert!</h1>
              <p style="margin:8px 0 0;color:rgba(255,255,255,0.85);font-size:14px;">SalePop caught a deal for you</p>
            </div>
            <div style="padding:32px 40px;">
              <h2 style="margin:0 0 24px;font-size:18px;color:#4a3e47;">{safe_title}</h2>
              <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:24px;">
                <tr>
                  <td width="48%" style="background:#faf5f8;border-radius:10px;padding:16px;text-align:center;">
                    <p style="margin:0;font-size:12px;color:#9c8c98;text-transform:uppercase;letter-spacing:0.5px;">Was</p>
                    <p style="margin:4px 0 0;font-size:22px;font-weight:700;color:#9c8c98;text-decoration:line-through;">{sym}{safe_initial}</p>
                  </td>
                  <td width="4%"></td>
                  <td width="48%" style="background:#f0fdf4;border-radius:10px;padding:16px;text-align:center;border:2px solid #bbf7d0;">
                    <p style="margin:0;font-size:12px;color:#16a34a;text-transform:uppercase;letter-spacing:0.5px;font-weight:600;">Now</p>
                    <p style="margin:4px 0 0;font-size:26px;font-weight:800;color:#16a34a;">{sym}{safe_current}</p>
                  </td>
                </tr>
              </table>
              <p style="margin:0 0 8px;font-size:14px;color:#9c8c98;">Your target was <strong>{sym}{safe_target}</strong>{"— <strong>target reached!</strong>" if current_price <= (target_price or current_price + 1) else ""}</p>
              {"<p style='margin:0 0 24px;font-size:14px;color:#16a34a;font-weight:600;'>You save " + sym + html_lib.escape(str(savings), quote=True) + " vs starting price!</p>" if savings > 0 else "<p style='margin-bottom:24px;'></p>"}
              {cta_html}
            </div>
            <div style="padding:16px 40px;border-top:1px solid #f7eef5;text-align:center;">
              <p style="margin:0;font-size:12px;color:#9c8c98;">Sent by SalePop • Remove the product to stop alerts</p>
            </div>
          </div>
        </body>
        </html>
        """
        return self._send(
            to=recipient_email,
            subject=f"Price Drop: {sanitize_header_value(product_title)} is now {currency_symbol or 'Rs'}{current_price}!",
            html=html,
        )

    # ─── Password Reset ──────────────────────────────────────────────────────

    def send_password_reset_email(self, recipient_email: str, reset_token: str) -> bool:
        # Always point to the production Vercel URL
        frontend_url = os.environ.get("FRONTEND_URL", "https://sale-agent-chi.vercel.app").rstrip("/")
        if not is_safe_http_url(frontend_url):
            frontend_url = "https://sale-agent-chi.vercel.app"
        reset_link = html_lib.escape(f"{frontend_url}/?reset_token={quote(reset_token, safe='')}", quote=True)

        html = f"""
        <html>
        <body style="margin:0;padding:0;background:#faf5f8;font-family:Arial,sans-serif;">
          <div style="max-width:560px;margin:40px auto;background:#fff;border-radius:16px;
                      box-shadow:0 10px 30px rgba(229,153,209,0.12);overflow:hidden;">
            <div style="background:linear-gradient(135deg,#e599d1,#c39bd3);padding:32px 40px;text-align:center;">
              <h1 style="margin:0;color:#fff;font-size:24px;font-weight:800;">Reset Your Password 🔒</h1>
            </div>
            <div style="padding:32px 40px;text-align:center;">
              <p style="margin:0 0 24px;font-size:16px;color:#4a3e47;line-height:1.6;">
                We received a request to reset your SaleAgent password.<br>
                Click below to set a new password. <strong>This link expires in 1 hour.</strong>
              </p>
              <a href="{reset_link}"
                 style="display:inline-block;background:linear-gradient(135deg,#e599d1,#c39bd3);
                        color:#fff;text-decoration:none;padding:14px 30px;border-radius:12px;
                        font-weight:700;font-size:16px;box-shadow:0 4px 12px rgba(229,153,209,0.2);">
                Reset Password
              </a>
              <p style="margin:24px 0 0;font-size:13px;color:#9c8c98;">
                If you didn't request this, you can safely ignore this email.
              </p>
            </div>
            <div style="padding:16px 40px;border-top:1px solid #f7eef5;text-align:center;background:#faf5f8;">
              <p style="margin:0;font-size:12px;color:#9c8c98;">Sent by SaleAgent</p>
            </div>
          </div>
        </body>
        </html>
        """
        return self._send(
            to=recipient_email,
            subject="🔒 Reset your SaleAgent Password",
            html=html,
        )

    # ─── User Feedback Notification to Admin ─────────────────────────────────

    def send_feedback_notification(
        self,
        admin_email: str,
        username: str,
        user_email: str,
        category: str,
        rating: int | None,
        message: str,
    ) -> bool:
        safe_user = html_lib.escape(username, quote=True)
        safe_email = html_lib.escape(user_email, quote=True)
        safe_cat = html_lib.escape(category, quote=True)
        safe_msg = html_lib.escape(message, quote=True).replace("\n", "<br>")
        stars = f"{rating}/5" if rating else "N/A"
        html = f"""
        <html>
        <body style="margin:0;padding:0;background:#faf5f8;font-family:Arial,sans-serif;">
          <div style="max-width:560px;margin:32px auto;background:#fff;border-radius:16px;padding:28px 32px;">
            <h2 style="margin:0 0 12px;color:#4B2E52;">New SalePop Feedback</h2>
            <p style="margin:0 0 8px;color:#6E5A69;font-size:14px;">
              <strong>From:</strong> {safe_user} ({safe_email})<br>
              <strong>Category:</strong> {safe_cat} · <strong>Rating:</strong> {stars}
            </p>
            <div style="background:#f7f2f4;border-radius:12px;padding:16px;color:#2B1F2A;font-size:14px;line-height:1.5;">
              {safe_msg}
            </div>
          </div>
        </body>
        </html>
        """
        return self._send(
            to=admin_email,
            subject=f"[SalePop Feedback] {sanitize_header_value(category)} from {sanitize_header_value(username)}",
            html=html,
        )


# Singleton instance — import this everywhere
email_service = EmailService()
