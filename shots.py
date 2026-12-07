#!/usr/bin/env python3
"""Serve game/ locally, render it in headless Chromium, and take the
four entry screenshots. Each scene is staged by the game itself via
?shot=, and window.__shotReady signals the staged paint is done.
Shots are JPEG quality 82, well under the kit's 256 KiB cap, and a
fifth phone-size render is written beside them for a layout check
(it is not part of the entry)."""
import json
import pathlib
import subprocess
import time
import urllib.request

from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent
DEST = ROOT / "screenshots"
DEST.mkdir(exist_ok=True)
PORT = 8137
BASE = f"http://localhost:{PORT}"

server = subprocess.Popen(
    ["node", "serve.ts", "--port", str(PORT)],
    cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
)
try:
    for _ in range(60):
        try:
            urllib.request.urlopen(BASE + "/", timeout=1)
            break
        except Exception:
            time.sleep(0.2)

    shots = json.loads((ROOT / "shots.json").read_text())
    with sync_playwright() as pw:
        browser = pw.chromium.launch(args=["--no-sandbox"])
        for shot in shots:
            page = browser.new_page(viewport={"width": 1280, "height": 720})
            errors = []
            page.on("pageerror", lambda e: errors.append(str(e)))
            page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
            page.goto(BASE + "/" + shot["query"])
            page.wait_for_function("window.__shotReady === true")
            page.wait_for_timeout(650)
            png = DEST / (shot["name"].replace(".jpg", ".png"))
            page.screenshot(path=str(png))
            page.close()
            jpg = DEST / shot["name"]
            Image.open(png).convert("RGB").save(jpg, quality=82)
            png.unlink()
            print(jpg.name, jpg.stat().st_size, "errors:", errors if errors else "none")
        # Phone-size sanity render (not shipped in screenshots/).
        page = browser.new_page(viewport={"width": 390, "height": 700})
        page.goto(BASE + "/?shot=cover&seed=20261208")
        page.wait_for_function("window.__shotReady === true")
        page.wait_for_timeout(500)
        page.screenshot(path=str(ROOT / "phone-check.png"))
        page.close()
        print("phone-check.png written")
        browser.close()
finally:
    server.terminate()
