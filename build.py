#!/usr/bin/env python3
"""Builds the self-hosted copies of Star Garden from src/app.html.

src/app.html is the page body.
This wraps it in a full HTML document for:
  dist/index.html        any static host, or server/server.py (with dist/icons, dist/manifest.webmanifest for
                         the browser-tab and home-screen icon, and dist/sw.js so an installed copy opens offline)
  docs/app/              the same files, for the copy anyone can open and install from GitHub Pages
                         (https://swapanshridhar.github.io/star-garden/app/); it keeps its data on each device
  apps-script/Index.html Google Apps Script (served by the Sheet's own web app)
"""
import base64
import json
import re
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parent
APP = (ROOT / "src" / "app.html").read_text(encoding="utf-8")
# the phonics sounds (src/phonics/us/<sound>.mp3, and uk/) go inside the page, so every copy has them offline, the Google
# Sheet's one-file copy too. They are made by tools/phonics_sounds.py; see src/phonics/README.md.
PHONICS = ",".join(f'"{d.name}":{{' + ",".join(f'"{p.stem}":"{base64.b64encode(p.read_bytes()).decode()}"' for p in sorted(d.glob("*.mp3"))) + "}"
                    for d in sorted((ROOT / "src" / "phonics").iterdir()) if d.is_dir())
APP = APP.replace("/*PHONICS*/", PHONICS)

# the two typefaces (src/fonts) go inside the page too, so it never asks Google Fonts or anyone else for them, and the
# lettering is right offline. Each is a variable font, one file per alphabet range; see src/fonts/README.md.
FONT_FACES = [  # family, weights the variable font covers, file stem, which letters
    ("Fredoka", "300 700", "Fredoka-latin-ext", "U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF"),
    ("Fredoka", "300 700", "Fredoka-latin", "U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD"),
    ("Nunito", "200 1000", "Nunito-latin-ext", "U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF"),
    ("Nunito", "200 1000", "Nunito-latin", "U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD"),
]
def font_css(src):
    return "\n".join(f"@font-face{{font-family:'{fam}';font-style:normal;font-weight:{w};font-display:swap;src:url({src(stem)}) format('woff2');unicode-range:{rng}}}"
                     for fam, w, stem, rng in FONT_FACES)
FONTS = ROOT / "src" / "fonts"
APP = APP.replace("/*FONTS*/", font_css(lambda stem: "data:font/woff2;base64," + base64.b64encode((FONTS / f"{stem}.woff2").read_bytes()).decode()))

HEAD = """<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="theme-color" content="#FFF9EE">
{icons}
<style>:root{background:#FFF6E5;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}body{margin:0;font:14px system-ui,sans-serif}img{max-width:100%}[hidden]{display:none!important}</style>
{config}
</head>
<body>
"""
TAIL = "\n</body>\n</html>\n"

# Static copies read their sync address and token from here (server/server.py fills it in);
# it can also be set from the grown-up corner on each device.
CONFIG = '<script>window.STAR_GARDEN_CONFIG = {/*CONFIG*/};</script>'

# browser tab, iPad/iPhone home screen ("Add to Home Screen") and Android/Chrome install
ICONS = """<link rel="icon" href="icons/icon.svg" type="image/svg+xml">
<link rel="icon" href="icons/favicon-32.png" sizes="32x32" type="image/png">
<link rel="apple-touch-icon" href="icons/apple-touch-icon.png">
<link rel="manifest" href="manifest.webmanifest">
<meta name="apple-mobile-web-app-title" content="Star Garden">"""

MANIFEST = {
    "name": "Star Garden",
    "short_name": "Star Garden",
    "start_url": "./",
    "scope": "./",
    "display": "standalone",
    "background_color": "#FFF9EE",
    "theme_color": "#FFF9EE",
    "icons": [
        {"src": "icons/icon-192.png", "sizes": "192x192", "type": "image/png"},
        {"src": "icons/icon-512.png", "sizes": "512x512", "type": "image/png"},
        {"src": "icons/icon-maskable-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable"},
        {"src": "icons/icon.svg", "sizes": "any", "type": "image/svg+xml"},
    ],
}

VERSION = re.search(r'const VERSION = "([0-9.]+)"', APP).group(1)


def release_notes():
    """CHANGELOG.md's "## 1.2.0 (date)" sections as [{version, date, items}], newest first, so a screen can show
    everything new since its own version, however many it skipped."""
    path = ROOT / "CHANGELOG.md"
    if not path.exists(): return []
    notes, cur, item = [], None, None
    def flush():
        nonlocal item
        if cur is not None and item: cur["items"].append(" ".join(item).strip())
        item = None
    for line in path.read_text(encoding="utf-8").splitlines():
        m = re.match(r"## (\d+\.\d+\.\d+)\s*(?:\((.*)\))?", line)
        if m:
            flush(); cur = {"version": m.group(1), "date": m.group(2) or "", "items": []}; notes.append(cur); continue
        if cur is None or line.startswith("#"): continue
        if line.startswith("- "): flush(); item = [line[2:]]
        elif line.strip() and item is not None: item.append(line.strip())
        elif line.strip(): flush(); item = [line.strip()]
        else: flush()
    flush()
    clean = lambda t: re.sub(r"\*\*(.+?)\*\*|`(.+?)`", lambda m: m.group(1) or m.group(2), t)
    return [{**n, "items": [clean(i) for i in n["items"]]} for n in notes]

outputs = {
    ROOT / "dist" / "index.html": HEAD.replace("{config}", CONFIG).replace("{icons}", ICONS),
    # Apps Script can't serve icon files, so its copy goes without
    ROOT / "apps-script" / "Index.html": HEAD.replace("{config}\n", "").replace("{icons}\n", ""),
}
for path, head in outputs.items():
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(head + APP + TAIL, encoding="utf-8")
    print(f"wrote {path.relative_to(ROOT)}")

# docs/ is only in the repository, not in the Docker image, which needs dist/ alone
for out in [ROOT / "dist"] + ([ROOT / "docs" / "app"] if (ROOT / "docs").is_dir() else []):
    if out.name == "app":
        (out / "index.html").parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(ROOT / "dist" / "index.html", out / "index.html")
    shutil.copytree(ROOT / "src" / "icons", out / "icons", dirs_exist_ok=True)
    shutil.copyfile(ROOT / "src" / "sw.js", out / "sw.js")
    (out / "manifest.webmanifest").write_text(json.dumps(MANIFEST, indent=1) + "\n", encoding="utf-8")
    # what "Check for updates" compares with: the VERSION in src/app.html
    (out / "version.json").write_text(json.dumps({"version": VERSION, "notes": release_notes()}, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(f"wrote {out.relative_to(ROOT)}/ (page, icons, manifest, sw.js)")

# the front page and the start page load the same fonts from docs/fonts, next to them on GitHub Pages
if (ROOT / "docs").is_dir():
    out = ROOT / "docs" / "fonts"
    out.mkdir(parents=True, exist_ok=True)
    for f in sorted(FONTS.iterdir()):
        if f.suffix in (".woff2", ".txt"): shutil.copyfile(f, out / f.name)
    (out / "fonts.css").write_text("/* made by build.py from src/fonts; see src/fonts/README.md */\n" + font_css(lambda stem: f"{stem}.woff2") + "\n", encoding="utf-8")
    print("wrote docs/fonts/ (fonts.css, the fonts and their licences)")
