#!/usr/bin/env python3
"""One-use, ten-minute, tailnet-only transfer of two translated JSON manifests.
Run as the Academy host's normal operator, not root. No directory listing,
credentials, generic file upload, or external service.
"""
import hmac
import ipaddress
import json
import os
import secrets
import sys
import time
from email import policy
from email.parser import BytesParser
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path

MAX_FILE = 2 * 1024 * 1024
if len(sys.argv) != 3:
    raise SystemExit("Usage: transfer-translation-inputs.py TAILSCALE_IPV4 NEW_DIRECTORY")
ip = ipaddress.IPv4Address(sys.argv[1])
if ip not in ipaddress.IPv4Network("100.64.0.0/10"):
    raise SystemExit("Refusing non-tailnet address")
destination = Path(sys.argv[2]).expanduser()
if not destination.is_absolute() or destination.exists():
    raise SystemExit("Use a fresh absolute destination directory")
os.umask(0o077)
token = secrets.token_urlsafe(32)
path = "/" + token

def verify(raw, role):
    if not raw or len(raw) > MAX_FILE:
        raise ValueError("file size")
    document = json.loads(raw.decode("utf-8"))
    if document.get("schema") != 1 or document.get("locale") != "en":
        raise ValueError("document shape")
    if role == "lessons":
        if set(document) != {"schema", "locale", "lessons", "units"} or len(document["lessons"]) != 372 or len(document["units"]) != 62:
            raise ValueError("lesson inventory")
    elif set(document) != {"schema", "locale", "questions"} or len(document["questions"]) != 372:
        raise ValueError("question inventory")

class Handler(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def allowed(self):
        return hmac.compare_digest(self.path, path)

    def reply(self, status, html):
        raw = html.encode()
        self.send_response(status)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Cache-Control", "private, no-store")
        self.send_header("Content-Security-Policy", "default-src 'none'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Content-Length", str(len(raw)))
        self.end_headers()
        self.wfile.write(raw)

    def do_GET(self):
        if not self.allowed():
            self.send_error(404)
            return
        self.reply(200, """<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>ملفات ترجمة الأكاديمية</title><main><h1>رفع ملفات الترجمة إلى سيرفرك</h1><form method="post" enctype="multipart/form-data"><p><label>ترجمة الدروس والوحدات <input type="file" name="lessons" required accept=".json,application/json"></label></p><p><label>ترجمة أسئلة الاختبارات <input type="file" name="questions" required accept=".json,application/json"></label></p><button>رفع الملفين</button></form></main></html>""")

    def do_POST(self):
        if not self.allowed():
            self.send_error(404)
            return
        try:
            expected_origin = f"http://{ip}:{self.server.server_port}"
            if self.headers.get("Origin") != expected_origin:
                raise ValueError("origin")
            ct = self.headers.get("Content-Type", "")
            size = int(self.headers.get("Content-Length", "0"))
            if not ct.startswith("multipart/form-data;") or "\r" in ct or "\n" in ct or size <= 0 or size > 2 * MAX_FILE + 32768:
                raise ValueError("request size")
            self.connection.settimeout(25)
            data = self.rfile.read(size)
            if len(data) != size:
                raise ValueError("truncated")
            message = BytesParser(policy=policy.default).parsebytes(b"Content-Type: " + ct.encode("ascii") + b"\r\nMIME-Version: 1.0\r\n\r\n" + data)
            if not message.is_multipart():
                raise ValueError("format")
            parts = {}
            for part in message.iter_parts():
                role = part.get_param("name", header="content-disposition")
                if role not in ("lessons", "questions") or role in parts:
                    raise ValueError("unexpected part")
                parts[role] = part.get_payload(decode=True)
                verify(parts[role], role)
            if set(parts) != {"lessons", "questions"}:
                raise ValueError("missing files")
            destination.mkdir(mode=0o700, parents=False, exist_ok=False)
            for role, raw in parts.items():
                with (destination / f"{role}.json").open("xb") as f:
                    f.write(raw)
            self.reply(200, "<h1>تم رفع الملفين بنجاح</h1><p>ارجع إلى Termius.</p>")
            self.server.done = True
            print("ACADEMY_TRANSLATION_INPUTS_RECEIVED", flush=True)
        except (ValueError, TypeError, KeyError, OSError):
            self.reply(400, "<h1>لم يتم قبول الملفين</h1><p>تحقق من اختيار ملفَي JSON الصحيحين ثم أعد المحاولة.</p>")

with HTTPServer((str(ip), 0), Handler) as server:
    server.timeout = 1
    server.done = False
    print(f"http://{ip}:{server.server_port}{path}", flush=True)
    deadline = time.monotonic() + 600
    while not server.done and time.monotonic() < deadline:
        server.handle_request()
