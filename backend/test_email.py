from email_service import email_service

print("Testing Email Service...")
success = email_service.send_price_drop_alert(
    recipient_email="fm2164833@gmail.com",
    product_title="Sony WH-1000XM5 Wireless Noise Canceling Headphones",
    product_url="https://example.com/sony-headphones",
    initial_price=398.00,
    current_price=298.00,
    target_price=300.00
)

if success:
    print("Test email sent successfully! Check your inbox.")
else:
    print("Failed to send test email.")
