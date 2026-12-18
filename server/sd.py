"""Reads the Tapo SD card over the home network and prints JSON. Read-only: it never formats or deletes.

Usage: sd.py status | days | day YYYYMMDD
Needs TAPO_CLOUD_PASS in .env (the password of the TP-Link account used in the Tapo app).
"""
import json
import sys
from datetime import date, timedelta
from pathlib import Path

HOST = "192.168.10.28"
ENV = Path(__file__).resolve().parent.parent / ".env"


def setting(name):
    for line in ENV.read_text(encoding="utf-8-sig").splitlines():
        key, sep, value = line.partition("=")
        if sep and key.strip() == name:
            return value.strip()
    return ""


def main(args):
    password = setting("TAPO_CLOUD_PASS")
    if not password:
        return {"ok": False, "error": "TAPO_CLOUD_PASS is empty in .env"}

    from pytapo import Tapo

    # One attempt only: the camera locks logins for a while after repeated wrong passwords.
    camera = Tapo(HOST, "admin", password, password)
    command = args[0] if args else "status"
    if command == "status":
        return {"ok": True, "card": camera.getSDCard()}
    if command == "days":
        today = date.today()
        start = (today - timedelta(days=90)).strftime("%Y%m%d")
        return {"ok": True, "days": camera.getRecordingsList(start, today.strftime("%Y%m%d"))}
    if command == "day" and len(args) > 1:
        return {"ok": True, "segments": camera.getRecordings(args[1])}
    return {"ok": False, "error": "unknown command"}


if __name__ == "__main__":
    try:
        result = main(sys.argv[1:])
    except Exception as error:  # the message is shown to the caller, without the password
        secret = setting("TAPO_CLOUD_PASS")
        text = f"{type(error).__name__}: {error}"
        result = {"ok": False, "error": text.replace(secret, "***") if secret else text}
    print(json.dumps(result, default=str))
