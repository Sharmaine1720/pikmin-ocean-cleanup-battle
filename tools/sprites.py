"""Rebuild transparent game sprites with Python Playwright and Chromium."""
from base64 import b64decode, b64encode
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1] / "assets"
output = root / "sprites"
output.mkdir(exist_ok=True)
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which("chromium"))
    page = browser.new_page()
    page.add_script_tag(path=Path(__file__).with_name("cutout.js"))
    for folder in ("pikmin", "sea_creatures", "assets/bins", "assets/trash"):
        for path in (root / folder).glob("*.jpg"):
            url = page.evaluate("""async ([data, dark]) => {
                const image = new Image();
                image.src = "data:image/jpeg;base64," + data;
                await image.decode();
                return cutout(image, dark);
            }""", [b64encode(path.read_bytes()).decode(), folder == "pikmin"])
            assert url.startswith("data:image/webp;base64,")
            (output / (path.stem + ".webp")).write_bytes(b64decode(url.split(",")[1]))
    browser.close()
