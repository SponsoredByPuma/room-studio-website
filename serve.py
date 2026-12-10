"""Preview the built site at / and its GitHub project path, including the custom 404."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import os
from pathlib import Path

ROOT = Path(__file__).resolve().parent / "_site"
PREFIX = os.environ.get("PAGES_BASE_PATH", "/room-studio-website/")

class PagesHandler(SimpleHTTPRequestHandler):
    def translate_path(self, path):
        if PREFIX != "/" and path.startswith(PREFIX):
            path = "/" + path[len(PREFIX):]
        return super().translate_path(path)

    def send_error(self, code, message=None, explain=None):
        if code != 404 or not (ROOT / "404.html").is_file():
            return super().send_error(code, message, explain)
        content = (ROOT / "404.html").read_bytes()
        self.send_response(404)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Content-Length", str(len(content)))
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(content)

if __name__ == "__main__":
    if not (ROOT / "index.html").is_file():
        raise SystemExit("Run python3 build.py first.")
    server = ThreadingHTTPServer(("127.0.0.1", 4173), partial(PagesHandler, directory=str(ROOT)))
    print("Room Studio preview: http://127.0.0.1:4173/", flush=True)
    server.serve_forever()
