"""Send one fallback report at the end of a screening run."""

from email.message import EmailMessage
import json
import os
from pathlib import Path
import smtplib
import ssl


def main():
    path = Path(os.environ["GLABS_FALLBACK_REPORT"])
    if not path.is_file():
        return

    sender = os.environ.get("GLABS_EMAIL_FROM", "").strip()
    recipient = os.environ.get("GLABS_EMAIL_TO", "").strip()
    password = "".join(os.environ.get("GLABS_EMAIL_APP_PASSWORD", "").split())
    if not all((sender, recipient, password)):
        print("::notice::Purbaya fallback recorded; email secrets are incomplete.")
        return

    report = json.loads(path.read_text(encoding="utf-8"))
    run_url = (
        f"https://github.com/{os.environ['GITHUB_REPOSITORY']}"
        f"/actions/runs/{os.environ['GITHUB_RUN_ID']}"
    )
    reasons = "\n".join(f"- {name}: {count}" for name, count in report["reasons"].items())
    message = EmailMessage()
    message["From"] = sender
    message["To"] = recipient
    message["Subject"] = f"GLABS | Fallback Purbaya {report['session']}"
    message.set_content(
        f"Sesi: {report['session']}\n"
        f"Ticker dengan data Purbaya: {report['purbaya_ok']}\n"
        f"Ticker yang dicoba lewat Yahoo: {report['fallback_requested']}\n"
        f"Status screening: {os.environ.get('GLABS_SCREENING_STATUS', 'unknown')}\n"
        f"Alasan:\n{reasons}\n\n{run_url}\n"
    )
    try:
        with smtplib.SMTP_SSL(
            "smtp.gmail.com", 465, timeout=20, context=ssl.create_default_context()
        ) as smtp:
            smtp.login(sender, password)
            smtp.send_message(message)
    except (smtplib.SMTPException, OSError) as error:
        print(f"::warning::Purbaya fallback email failed ({type(error).__name__}).")
        return
    print("Purbaya fallback email accepted by Gmail.")


if __name__ == "__main__":
    main()
