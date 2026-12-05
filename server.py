#!/usr/bin/env python3
"""Local server for Python Robot Race.

Cross-origin isolation headers let Pyodide interrupt a stuck program
from the page without freezing it. See:
https://pyodide.org/en/stable/usage/keyboard-interrupts.html
"""

import http.server
import mimetypes
import os

HOST = "127.0.0.1"
PORT = 8765

mimetypes.add_type("text/javascript", ".js")
mimetypes.add_type("text/javascript", ".mjs")
mimetypes.add_type("application/json", ".json")
# Show the disclaimer and other docs as plain text instead of downloading them.
mimetypes.add_type("text/plain; charset=utf-8", ".md")


class Handler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cross-Origin-Opener-Policy", "same-origin")
        self.send_header("Cross-Origin-Embedder-Policy", "require-corp")
        self.send_header("Cross-Origin-Resource-Policy", "same-origin")
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()

    def log_message(self, fmt, *args):
        print(f"[{self.log_date_time_string()}] {fmt % args}")


def main():
    os.chdir(os.path.dirname(os.path.abspath(__file__)))
    server = http.server.ThreadingHTTPServer((HOST, PORT), Handler)
    print(f"Python Robot Race at http://{HOST}:{PORT}")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nStopped.")
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
