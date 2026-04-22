import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from app.core.config import settings


def send_feedback_email(email: str, liked: str, improvement: str) -> bool:
    if not settings.SMTP_USER or not settings.SMTP_PASSWORD:
        print("SMTP credentials not configured. Skipping email send.")
        return False
    
    try:
        msg = MIMEMultipart()
        msg['From'] = settings.SMTP_USER
        msg['To'] = settings.OWNER_EMAIL
        msg['Subject'] = f"Rayzen Feedback from {email}"
        
        body = f"""
<h2>New Feedback Received</h2>

<h3>From:</h3>
<p>{email}</p>

<h3>What they loved:</h3>
<p>{liked}</p>

<h3>What they'd like to improve:</h3>
<p>{improvement}</p>
"""
        
        msg.attach(MIMEText(body, 'html'))
        
        with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT) as server:
            server.starttls()
            server.login(settings.SMTP_USER, settings.SMTP_PASSWORD)
            server.sendmail(settings.SMTP_USER, settings.OWNER_EMAIL, msg.as_string())
        
        return True
    except Exception as e:
        print(f"Failed to send feedback email: {e}")
        return False