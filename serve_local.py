"""Loopback-only preview server for built site; not production hosting."""
from pathlib import Path
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlsplit, unquote
import os
ROOT=Path(__file__).resolve().parent/"site"
class Handler(SimpleHTTPRequestHandler):
    def __init__(self,*a,**kw):super().__init__(*a,directory=str(ROOT),**kw)
    def end_headers(self):
        self.send_header("X-Content-Type-Options","nosniff")
        self.send_header("X-Frame-Options","DENY")
        self.send_header("Referrer-Policy","no-referrer")
        self.send_header("Cache-Control","no-store")
        self.send_header("Permissions-Policy","camera=(), microphone=(), geolocation=()")
        super().end_headers()
    def list_directory(self,path):
        self.send_error(403,"Directory listing disabled")
        return None
    def send_head(self):
        if self.headers.get("Host","") not in ("127.0.0.1:8080","localhost:8080"):
            self.send_error(403,"Unexpected Host")
            return None
        target=Path(self.translate_path(self.path))
        if not target.resolve().is_relative_to(ROOT.resolve()) or any(p.is_symlink() for p in [target,*target.parents] if p!=ROOT and p.is_relative_to(ROOT)):
            self.send_error(403,"Invalid path")
            return None
        return super().send_head()
if __name__=="__main__":
    if not (ROOT/"index.html").is_file():raise SystemExit("Run npm run build first")
    with ThreadingHTTPServer(("127.0.0.1",8080),Handler) as httpd:
        print("Local preview: http://127.0.0.1:8080 (Ctrl+C to stop)",flush=True)
        try:httpd.serve_forever()
        except KeyboardInterrupt:pass
