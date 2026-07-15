import smtplib
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText


# Gmail credentials - configured once for the whole app
SENDER_EMAIL = "fm2164833@gmail.com"
SENDER_APP_PASSWORD = "fsbk bgbp nitw xmmg"


class EmailService:
    """Handles all outbound email notifications via Gmail SMTP."""

    def __init__(self):
        self.sender = SENDER_EMAIL
        self.password = SENDER_APP_PASSWORD

    def _build_price_drop_html(self, product_title: str, product_url: str,
                                initial_price: float, current_price: float,
                                target_price: float) -> str:
        savings = round((initial_price or current_price) - current_price, 2)
        return f"""
        <html>
        <body style="margin:0;padding:0;background:#fdf2f8;font-family:Inter,sans-serif;">
          <div style="max-width:560px;margin:40px auto;background:#fff;border-radius:16px;
                      box-shadow:0 10px 30px rgba(244,114,182,0.15);overflow:hidden;">
            <div style="background:linear-gradient(135deg,#f472b6,#c084fc);padding:32px 40px;">
              <h1 style="margin:0;color:#fff;font-size:24px;font-weight:800;">
                Price Drop Alert! 🎉
              </h1>
              <p style="margin:8px 0 0;color:rgba(255,255,255,0.85);font-size:14px;">
                SaleAgent caught a deal for you
              </p>
            </div>
            <div style="padding:32px 40px;">
              <h2 style="margin:0 0 24px;font-size:18px;color:#334155;">{product_title}</h2>
              <div style="display:flex;gap:16px;margin-bottom:24px;">
                <div style="flex:1;background:#fdf2f8;border-radius:10px;padding:16px;text-align:center;">
                  <p style="margin:0;font-size:12px;color:#94a3b8;text-transform:uppercase;
                             letter-spacing:0.5px;">Was</p>
                  <p style="margin:4px 0 0;font-size:22px;font-weight:700;
                             color:#94a3b8;text-decoration:line-through;">
                    ${initial_price or "—"}
                  </p>
                </div>
                <div style="flex:1;background:#f0fdf4;border-radius:10px;padding:16px;text-align:center;
                            border:2px solid #bbf7d0;">
                  <p style="margin:0;font-size:12px;color:#16a34a;text-transform:uppercase;
                             letter-spacing:0.5px;font-weight:600;">Now</p>
                  <p style="margin:4px 0 0;font-size:26px;font-weight:800;color:#16a34a;">
                    ${current_price}
                  </p>
                </div>
              </div>
              <p style="margin:0 0 8px;font-size:14px;color:#64748b;">
                🎯 Your target was <strong>${target_price}</strong>
                {"— <strong>target reached!</strong>" if current_price <= (target_price or current_price + 1) else ""}
              </p>
              {"<p style='margin:0 0 24px;font-size:14px;color:#16a34a;font-weight:600;'>💰 You save $" + str(savings) + " vs starting price!</p>" if savings > 0 else "<p style='margin-bottom:24px;'></p>"}
              <a href="{product_url}"
                 style="display:block;background:linear-gradient(135deg,#f472b6,#c084fc);
                        color:#fff;text-decoration:none;text-align:center;padding:14px 24px;
                        border-radius:10px;font-weight:700;font-size:16px;">
                View Deal →
              </a>
            </div>
            <div style="padding:16px 40px;border-top:1px solid #fce7f3;text-align:center;">
              <p style="margin:0;font-size:12px;color:#cbd5e1;">
                Sent by SaleAgent • Unsubscribe by removing the product from your dashboard
              </p>
            </div>
          </div>
        </body>
        </html>
        """

    def send_price_drop_alert(self, recipient_email: str, product_title: str,
                               product_url: str, initial_price: float,
                               current_price: float, target_price: float) -> bool:
        """Send a price drop HTML email. Returns True on success, False on failure."""
        try:
            msg = MIMEMultipart("alternative")
            msg["Subject"] = f"🎉 Price Drop: {product_title} is now ${current_price}!"
            msg["From"] = f"SaleAgent <{self.sender}>"
            msg["To"] = recipient_email

            html_body = self._build_price_drop_html(
                product_title, product_url, initial_price, current_price, target_price
            )
            msg.attach(MIMEText(html_body, "html"))

            with smtplib.SMTP_SSL("smtp.gmail.com", 465) as server:
                server.login(self.sender, self.password)
                server.sendmail(self.sender, recipient_email, msg.as_string())

            print(f"[EmailService] Alert sent to {recipient_email} for '{product_title}'")
            return True

        except Exception as e:
            print(f"[EmailService] Failed to send email: {e}")
            return False

    def send_password_reset_email(self, recipient_email: str, reset_token: str) -> bool:
        """Send a password reset email containing a link with the secure token."""
        try:
            # Note: Production reset link uses the Vercel app link. In local development or during deployment,
            # we build a query parameter. Adjust front-end link domain as needed.
            reset_link = f"http://localhost:3000/?reset_token={reset_token}"
            
            msg = MIMEMultipart("alternative")
            msg["Subject"] = "🔒 Reset your SaleAgent Password"
            msg["From"] = f"SaleAgent <{self.sender}>"
            msg["To"] = recipient_email

            html_body = f"""
            <html>
            <body style="margin:0;padding:0;background:#fbf8fd;font-family:Outfit,sans-serif;">
              <div style="max-width:560px;margin:40px auto;background:#fff;border-radius:16px;
                          box-shadow:0 10px 30px rgba(139,92,246,0.1);overflow:hidden;border:1px solid #f3e8ff;">
                <div style="background:linear-gradient(135deg,#d946ef,#8b5cf6);padding:32px 40px;text-align:center;">
                  <h1 style="margin:0;color:#fff;font-size:24px;font-weight:800;">
                    Reset Your Password
                  </h1>
                </div>
                <div style="padding:32px 40px;text-align:center;">
                  <p style="margin:0 0 24px;font-size:16px;color:#3b2e53;line-height:1.6;">
                    We received a request to reset your password for your SaleAgent account. 
                    Click the button below to choose a new password. This link will expire in 1 hour.
                  </p>
                  <a href="{reset_link}"
                     style="display:inline-block;background:linear-gradient(135deg,#d946ef,#8b5cf6);
                            color:#fff;text-decoration:none;text-align:center;padding:14px 30px;
                            border-radius:12px;font-weight:700;font-size:16px;box-shadow:0 4px 12px rgba(168,85,247,0.2);">
                    Reset Password
                  </a>
                  <p style="margin:24px 0 0;font-size:13px;color:#8b7fa4;">
                    If you didn't request a password reset, you can safely ignore this email.
                  </p>
                </div>
                <div style="padding:16px 40px;border-top:1px solid #f3e8ff;text-align:center;background:#faf8fc;">
                  <p style="margin:0;font-size:12px;color:#8b7fa4;">
                    Sent by SaleAgent
                  </p>
                </div>
              </div>
            </body>
            </html>
            """
            msg.attach(MIMEText(html_body, "html"))

            with smtplib.SMTP_SSL("smtp.gmail.com", 465) as server:
                server.login(self.sender, self.password)
                server.sendmail(self.sender, recipient_email, msg.as_string())

            print(f"[EmailService] Password reset sent to {recipient_email}")
            return True

        except Exception as e:
            print(f"[EmailService] Failed to send password reset email: {e}")
            return False


# Singleton instance — import this everywhere
email_service = EmailService()
