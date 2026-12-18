"""Serve the local AREI research UI. Rebuild after approved CSV replacements."""
from functools import partial
from http.server import HTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from export import export, FEED, ROOT

OUT = Path(__file__).parent / 'dist'
WATCH = [ROOT/'data/raw/gurugram_real_estate.csv', FEED]

def signature():
    return tuple(path.stat().st_mtime_ns if path.exists() else None for path in WATCH)

class Dashboard(SimpleHTTPRequestHandler):
    def do_GET(self):
        if self.path.split('?')[0] == '/data.json':
            stamp = signature()
            if self.server.stamp != stamp:
                try:
                    export(OUT)
                except (ValueError, OSError, KeyError) as error:
                    print("Update skipped. Retaining previous snapshot.", error)
                else:
                    self.server.stamp = stamp
        super().do_GET()

if __name__ == "__main__":
    export(OUT)
    with HTTPServer(('127.0.0.1', 8080), partial(Dashboard, directory=str(OUT))) as server:
        server.stamp = signature()
        print('AREI research preview at http://127.0.0.1:8080')
        server.serve_forever()
