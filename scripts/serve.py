"""Development server. The published build uses the platform's /sdk.js."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


class LocalGame(SimpleHTTPRequestHandler):
    def do_GET(self):
        path = self.path.split('?')[0]
        if path == '/sdk.js':
            data, mime = b'window.YaGames={init:async()=>null}', 'text/javascript'
        elif path == '/assets/manifest.json':
            assets = ROOT / 'assets'
            files = sorted(p.relative_to(assets).as_posix() for p in assets.glob('*/*.webp'))
            data, mime = json.dumps(dict(files=files)).encode(), 'application/json'
        else:
            return super().do_GET()
        self.send_response(200)
        self.send_header('Content-type', mime)
        self.send_header('Cache-Control', 'no-store')
        self.end_headers()
        self.wfile.write(data)


if __name__ == '__main__':
    with ThreadingHTTPServer(('127.0.0.1', 8080), partial(LocalGame, directory=str(ROOT))) as server:
        print('http://127.0.0.1:8080', flush=True)
        server.serve_forever()
