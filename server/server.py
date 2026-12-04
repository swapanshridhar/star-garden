#!/usr/bin/env python3
"""Star Garden home server.

Serves the page and keeps the data in a SQLite file, for a Raspberry Pi, NAS or always-on
computer on your home Wi-Fi. Python 3.9+, standard library only.

    python3 build.py            # once, and after any change to src/app.html
    python3 server/server.py    # then open http://<this-computer>:8080 on the tablet

Data lives in ./data (override with --data or STAR_GARDEN_DATA):
    star-garden.db   state, log and day-summary tables
    days.csv         one row per child per day, rewritten on every save
    log.csv          every tick, mood, reading, bonus and reward
    token.txt        the sync token, created on first run

Readable exports, for opening in a spreadsheet:
    http://<this-computer>:8080/days.csv?token=...
    http://<this-computer>:8080/log.csv?token=...

The page's weather badge asks /weather?latitude=..&longitude=.., which fetches Open-Meteo (free,
no key) for every screen in the house and keeps each answer 15 minutes.

The page is handed the token when it loads, so anyone who can reach this server can use it. A copy of the
page hosted elsewhere can also sync to /api with the address and token (the Grown-up corner's "Connect").
Keep it on your home network; don't forward the port to the internet.
"""
import argparse
import csv
import hashlib
import io
import json
import os
import secrets
import socket
import sqlite3
import subprocess
import threading
import time
import urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlparse

ROOT = Path(__file__).resolve().parent.parent
PAGE = ROOT / "dist" / "index.html"
# the icon, manifest and offline-helper files build.py puts next to the page; only these names are served
STATIC = {"/manifest.webmanifest": "application/manifest+json", "/sw.js": "text/javascript; charset=utf-8", "/version.json": "application/json"}
ICON_TYPES = {".png": "image/png", ".svg": "image/svg+xml"}
MAX_BODY = 8 * 1024 * 1024


_build = {"key": None, "id": ""}


def page_build():
    """A short id for the page this server hands out. It changes whenever the page does (a deploy rebuilds
    dist/index.html), so an open screen can tell it's showing an older page and reload itself."""
    try:
        st = PAGE.stat()
    except OSError:
        return ""
    key = (st.st_mtime_ns, st.st_size)
    if _build["key"] != key:
        _build.update(key=key, id=hashlib.sha256(PAGE.read_bytes()).hexdigest()[:12])
    return _build["id"]
WEATHER_URL = ("https://api.open-meteo.com/v1/forecast?latitude={lat:.2f}&longitude={lon:.2f}"
               "&current=temperature_2m,apparent_temperature,weather_code,is_day,wind_speed_10m"
               "&daily=precipitation_probability_max&timezone=auto&forecast_days=1")

SCHEMA = """
create table if not exists state (id integer primary key check (id = 1), json text not null, updated integer not null);
create table if not exists log (at text, child text, date text, part text, type text, item text, action text, stars integer);
create table if not exists days (date text, child text, done integer, total integer, stars integer,
  garden text, mood text, reading integer, stickers text, primary key (date, child));
"""
LOG_COLS = ["at", "child", "date", "part", "type", "item", "action", "stars"]
DAY_COLS = ["date", "child", "done", "total", "stars", "garden", "mood", "reading", "stickers"]


class Store:
    def __init__(self, path):
        self.folder = Path(path).parent
        self.db = sqlite3.connect(path, check_same_thread=False)
        self.db.executescript(SCHEMA)
        self.lock = threading.Lock()

    def load(self):
        with self.lock:
            row = self.db.execute("select json from state where id = 1").fetchone()
        return json.loads(row[0]) if row else None

    def save(self, state, log, summary, base=None):
        """Saves and returns (updated, None). If another device saved after `base` (the version this
        page last had), saves nothing and returns (None, newer state) for the page to merge into."""
        updated = int(state.get("updated") or 0)
        with self.lock, self.db:
            if base is not None:
                row = self.db.execute("select json, updated from state where id = 1").fetchone()
                if row and row[1] > base:
                    return None, json.loads(row[0])
            self.db.execute(
                "insert into state (id, json, updated) values (1, ?, ?) "
                "on conflict(id) do update set json = excluded.json, updated = excluded.updated",
                (json.dumps(state, ensure_ascii=False), updated),
            )
            self.db.executemany(
                f"insert into log ({', '.join(LOG_COLS)}) values ({', '.join('?' * len(LOG_COLS))})",
                [[e.get(c, "") for c in LOG_COLS] for e in log],
            )
            self.db.execute("delete from days")
            self.db.executemany(
                f"insert or replace into days ({', '.join(DAY_COLS)}) values ({', '.join('?' * len(DAY_COLS))})",
                [row[: len(DAY_COLS)] for row in summary],
            )
        # plain CSV copies next to the database, for opening in Excel or Numbers
        for name, cols, order in (("days", DAY_COLS, "date desc, child"), ("log", LOG_COLS, "at")):
            tmp = self.folder / f"{name}.csv.tmp"
            tmp.write_text(self.csv(name, cols, order), encoding="utf-8-sig")
            tmp.replace(self.folder / f"{name}.csv")
        return updated, None

    def csv(self, table, cols, order):
        with self.lock:
            rows = self.db.execute(f"select {', '.join(cols)} from {table} order by {order}").fetchall()
        buf = io.StringIO()
        w = csv.writer(buf)
        w.writerow(cols)
        w.writerows(rows)
        return buf.getvalue()


class Weather:
    """Asks Open-Meteo on the page's behalf. A tablet's own request can stall on a weak Wi-Fi link
    and leave the badge empty; this server is wired, and one answer serves every screen."""

    FRESH, KEEP = 15 * 60, 6 * 3600

    def __init__(self):
        self.lock = threading.Lock()
        self.cache = {}  # "lat,lon" -> (fetched at, body)

    def get(self, lat, lon):
        key = f"{lat:.2f},{lon:.2f}"
        with self.lock:
            hit = self.cache.get(key)
        if hit and time.time() - hit[0] < self.FRESH:
            return hit[1]
        try:
            with urllib.request.urlopen(WEATHER_URL.format(lat=lat, lon=lon), timeout=10) as r:
                body = r.read(256 * 1024)
            if "current" not in json.loads(body):
                raise ValueError("no reading")
        except (OSError, ValueError):
            # offline for a moment: an answer from the last few hours is better than none
            return hit[1] if hit and time.time() - hit[0] < self.KEEP else None
        with self.lock:
            if len(self.cache) > 50:
                self.cache.clear()
            self.cache[key] = (time.time(), body)
        return body


def make_handler(store, token, weather):

    class Handler(BaseHTTPRequestHandler):
        server_version = "StarGarden/1"

        def send(self, code, body, ctype="application/json; charset=utf-8"):
            data = body.encode("utf-8") if isinstance(body, str) else body
            self.send_response(code)
            self.send_header("Content-Type", ctype)
            self.send_header("Content-Length", str(len(data)))
            self.send_header("Cache-Control", "no-store")
            if urlparse(self.path).path == "/api":
                # a copy of the page hosted elsewhere may sync here too; every request still needs the token
                self.send_header("Access-Control-Allow-Origin", "*")
            self.end_headers()
            self.wfile.write(data)

        def do_OPTIONS(self):
            if urlparse(self.path).path != "/api":
                return self.send(404, "Not found", "text/plain; charset=utf-8")
            self.send_response(204)
            self.send_header("Access-Control-Allow-Origin", "*")
            self.send_header("Access-Control-Allow-Methods", "POST")
            self.send_header("Access-Control-Allow-Headers", "Content-Type")
            self.send_header("Access-Control-Max-Age", "86400")
            self.end_headers()

        def send_static(self, path):
            name = path.rsplit("/", 1)[-1]
            ctype = STATIC.get(path) or (path.startswith("/icons/") and "/" not in path[7:] and ICON_TYPES.get(Path(name).suffix))
            f = PAGE.parent / path.lstrip("/")
            if not ctype or not f.is_file():
                return self.send(404, "Not found", "text/plain; charset=utf-8")
            self.send_response(200)
            data = f.read_bytes()
            self.send_header("Content-Type", ctype)
            self.send_header("Content-Length", str(len(data)))
            self.send_header("Cache-Control", "public, max-age=86400")
            self.end_headers()
            self.wfile.write(data)

        def do_GET(self):
            url = urlparse(self.path)
            if url.path in ("/", "/index.html"):
                if not PAGE.exists():
                    return self.send(500, "Run python3 build.py first.", "text/plain; charset=utf-8")
                config = json.dumps({"sheetUrl": "/api", "token": token, "build": page_build()})
                page = PAGE.read_text(encoding="utf-8").replace("{/*CONFIG*/}", config, 1)
                return self.send(200, page, "text/html; charset=utf-8")
            if url.path in ("/days.csv", "/log.csv"):
                if parse_qs(url.query).get("token", [""])[0] != token:
                    return self.send(403, "Add ?token=... (see data/token.txt).", "text/plain; charset=utf-8")
                body = (store.csv("days", DAY_COLS, "date desc, child") if url.path == "/days.csv"
                        else store.csv("log", LOG_COLS, "at"))
                return self.send(200, body, "text/csv; charset=utf-8")
            if url.path in STATIC or url.path.startswith("/icons/"):
                return self.send_static(url.path)
            if url.path == "/weather":
                q = parse_qs(url.query)
                try:
                    lat, lon = float(q["latitude"][0]), float(q["longitude"][0])
                except (KeyError, ValueError):
                    return self.send(400, '{"error":"bad_place"}')
                if not (-90 <= lat <= 90 and -180 <= lon <= 180):
                    return self.send(400, '{"error":"bad_place"}')
                body = weather.get(lat, lon)
                return self.send(200, body) if body else self.send(502, '{"error":"no_weather"}')
            if url.path == "/health":
                return self.send(200, '{"ok":true}')
            self.send(404, "Not found", "text/plain; charset=utf-8")

        def do_POST(self):
            if urlparse(self.path).path != "/api":
                return self.send(404, '{"ok":false,"error":"not_found"}')
            length = int(self.headers.get("Content-Length") or 0)
            if length <= 0 or length > MAX_BODY:
                return self.send(413, '{"ok":false,"error":"too_large"}')
            try:
                req = json.loads(self.rfile.read(length))
            except ValueError:
                return self.send(400, '{"ok":false,"error":"bad_request"}')
            if not secrets.compare_digest(str(req.get("token", "")), token):
                return self.send(403, '{"ok":false,"error":"bad_token"}')
            if req.get("op") == "load":
                return self.send(200, json.dumps({"ok": True, "state": store.load(), "build": page_build()}))
            if req.get("op") == "save" and isinstance(req.get("state"), dict):
                base = req.get("base")
                if req.get("force") is True:
                    base = None  # a restored backup, meant to replace what's here
                elif isinstance(base, bool) or not isinstance(base, (int, float)):
                    # a page from before saves were merged: refused, so it can't write over newer changes
                    # from another device. Reloading the page fixes it.
                    return self.send(409, '{"ok":false,"error":"reload"}')
                updated, newer = store.save(req["state"], req.get("log") or [], req.get("summary") or [], base)
                if newer is not None:
                    return self.send(409, json.dumps({"ok": False, "error": "conflict", "state": newer}))
                return self.send(200, json.dumps({"ok": True, "updated": updated}))
            self.send(400, '{"ok":false,"error":"unknown_op"}')

        def log_message(self, fmt, *args):
            if os.environ.get("STAR_GARDEN_QUIET") != "1":
                super().log_message(fmt, *args)

    return Handler


def lan_address():
    try:
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
            s.connect(("10.255.255.255", 1))
            return s.getsockname()[0]
    except OSError:
        return "localhost"


def local_name():
    # a Mac's Bonjour name, e.g. my-mac.local, which survives the Wi-Fi handing out a new IP address
    try:
        out = subprocess.run(["scutil", "--get", "LocalHostName"], capture_output=True, text=True, timeout=3)
        return out.stdout.strip() + ".local" if out.returncode == 0 and out.stdout.strip() else ""
    except (OSError, subprocess.SubprocessError):
        return ""


def main():
    ap = argparse.ArgumentParser(description="Star Garden home server")
    ap.add_argument("--host", default=os.environ.get("HOST", "0.0.0.0"))
    ap.add_argument("--port", type=int, default=int(os.environ.get("PORT", "8080")))
    ap.add_argument("--data", default=os.environ.get("STAR_GARDEN_DATA", str(ROOT / "data")))
    args = ap.parse_args()

    data = Path(args.data)
    data.mkdir(parents=True, exist_ok=True)
    tok_file = data / "token.txt"
    token = os.environ.get("STAR_GARDEN_TOKEN") or (tok_file.read_text().strip() if tok_file.exists() else "")
    if not token:
        token = secrets.token_urlsafe(18)
        tok_file.write_text(token + "\n")

    store = Store(data / "star-garden.db")
    httpd = ThreadingHTTPServer((args.host, args.port), make_handler(store, token, Weather()))
    print(f"Star Garden is running. On the tablet, open http://{lan_address()}:{args.port}")
    name = local_name()
    if name:
        print(f"  or http://{name}:{args.port} (stays the same if the address above changes)")
    print(f"Data folder: {data}   Token: {token}")
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()
