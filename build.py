"""Validate and stage the static site. No app code or development tooling is published."""
import os
import json
from pathlib import Path
import shutil
import subprocess
import sys
from provider import render_provider
from localization import localize, language_controls

ROOT = Path(__file__).resolve().parent
BASE_PATH = os.environ.get("PAGES_BASE_PATH", "/room-studio-website/")
if not BASE_PATH.startswith("/") or not BASE_PATH.endswith("/") or any(c in BASE_PATH for c in '<>"\'\\'):
    raise SystemExit("PAGES_BASE_PATH must be an absolute directory path such as /room-studio-website/ or /")
subprocess.run([sys.executable, str(ROOT / "tests/check_site.py")], check=True)
provider = json.loads((ROOT / "provider.json").read_text())
# Validate before touching the existing output directory.
render_provider("", provider)
catalog = json.loads((ROOT / "locales/en.json").read_text())
# Translate before replacing any public output: missing translations fail the build.
pages = {}
for page in ROOT.glob("*.html"):
    source = page.read_text()
    for language in ["de", "en"]:
        content = source if language == "de" else localize(source, catalog)
        content = language_controls(content, page.name, language)
        content = render_provider(content, provider)
        if page.name == "404.html":
            # GitHub serves the root 404 at the requested (possibly nested) URL.
            base = BASE_PATH + ("en/" if language == "en" else "")
            content = content.replace('<meta charset="utf-8" />', f'<meta charset="utf-8" />\n    <base href="{base}" />')
        pages[page.name if language == "de" else "en/" + page.name] = content
output = ROOT / "_site"
if output.exists():
    shutil.rmtree(output)
output.mkdir()
(output / "en").mkdir()
for name, content in pages.items():
    (output / name).write_text(content)
shutil.copytree(ROOT / "assets", output / "assets")
for name in [".nojekyll", "robots.txt", "sitemap.xml"]:
    shutil.copy2(ROOT / name, output / name)
subprocess.run([sys.executable, str(ROOT / "tests/check_site.py"), str(output)], check=True)
print(f"Staged {len(pages)} German/English pages in {output}; Pages path: {BASE_PATH}")
