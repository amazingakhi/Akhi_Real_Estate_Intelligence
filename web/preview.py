"""Loopback-only AREI browser preview, with optional GitHub fast-forward."""
import argparse
import hashlib
import os
import subprocess
import threading
import webbrowser
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from export import export, FEED, ROOT

OUT = Path(__file__).resolve().parent / 'dist'
WATCH = [ROOT/'data/raw/gurugram_real_estate.csv', FEED]
BRANCH = 'feature/delhi-ncr-markets'
BUILD_LOCK = threading.Lock()


def signature(paths):
    result = []
    for path in paths:
        try:
            stat = path.stat()
            result.append((str(path), stat.st_mtime_ns, stat.st_size))
        except FileNotFoundError:
            result.append((str(path), None))
    return tuple(result)


def version():
    paths = sorted(p for p in OUT.rglob('*') if p.suffix in {'.js', '.css', '.html', '.svg', '.webp', '.png'})
    return hashlib.sha256(repr(signature(paths + WATCH)).encode()).hexdigest()


RELOAD = """<script>
(() => {
  const start = 'STAMP';
  let dirty = false;
  document.addEventListener('input', e => { if(e.target.closest('dialog')) dirty = true });
  document.addEventListener('close', () => { dirty = false }, true);
  async function tick() {
    try {
      const r = await fetch('/__arei_version', {cache:'no-store'});
      if (r.ok && (await r.text()) !== start && !dirty && !document.querySelector('dialog[open]')) {
        const active = document.querySelector('[data-tab].active');
        if (active) sessionStorage.setItem('arei.preview.tab', active.dataset.tab);
        location.reload();
        return;
      }
    } catch {}
    setTimeout(tick, 1000);
  }
  addEventListener('load', () => {
    const tab = sessionStorage.getItem('arei.preview.tab');
    sessionStorage.removeItem('arei.preview.tab');
    let tries = 0;
    if (tab) {
      const timer = setInterval(() => {
        const button = [...document.querySelectorAll('[data-tab]')].find(b => b.dataset.tab === tab);
        if (button?.onclick) { clearInterval(timer); button.click() }
        else if (++tries > 100) clearInterval(timer);
      }, 80);
    }
  });
  setTimeout(tick, 1000);
})();
</script>"""


class Dashboard(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()

    def respond(self, text, mime):
        data = text.encode()
        self.send_response(200)
        self.send_header('Content-Type', mime+'; charset=utf-8')
        self.send_header('Content-Length', str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def log_request(self, *args):
        if self.path != '/__arei_version':
            super().log_request(*args)

    def do_GET(self):
        path = self.path.split('?')[0]
        if path == '/__arei_version':
            return self.respond(version(), 'text/plain')
        if path in ('/', '/index.html'):
            stamp = version()
            html = (OUT/'index.html').read_text(encoding='utf8')
            return self.respond(html.replace('</html>', RELOAD.replace('STAMP', stamp)+'</html>'), 'text/html')
        if path == '/data.json':
            with BUILD_LOCK:
                stamp = signature(WATCH)
                if self.server.stamp != stamp:
                    try:
                        export(OUT)
                    except (ValueError, OSError, KeyError) as error:
                        print('CSV update skipped:', error)
                    else:
                        self.server.stamp = stamp
        super().do_GET()


def git(*args):
    return subprocess.run(['git', *args], cwd=ROOT, check=True, capture_output=True,
                          text=True, timeout=40, env={**os.environ, 'GIT_TERMINAL_PROMPT':'0'}).stdout.strip()


def update():
    def ready():
        return git('branch','--show-current') == BRANCH and not git('status','--porcelain','--untracked-files=no')
    if not ready():
        return 'Sync paused. Save and commit tracked edits on '+BRANCH
    remote = git('remote','get-url','origin').lower().removesuffix('.git')
    repo = 'amazingakhi/akhi_real_estate_intelligence'
    if remote not in ('https://github.com/'+repo, 'git@github.com:'+repo):
        return 'Sync paused. Check the AREI origin URL.'
    git('fetch','--no-tags','origin',BRANCH)
    commit = git('rev-parse','FETCH_HEAD')
    if not ready():
        return 'Sync paused. Local changes detected.'
    if git('rev-parse','HEAD') != commit:
        print(git('merge','--ff-only','--no-overwrite-ignore',commit), flush=True)
    return 'Watching GitHub every 60 seconds. Commit local changes to resume paused sync.'


def watch():
    previous = ''
    while True:
        try:
            status = update()
        except (OSError, subprocess.SubprocessError):
            status = 'Sync paused. Check Git authentication, network and branch history.'
        if previous != status:
            print(status, flush=True)
            previous = status
        threading.Event().wait(60)


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--open', action='store_true')
    parser.add_argument('--sync', action='store_true')
    args = parser.parse_args()
    with ThreadingHTTPServer(('127.0.0.1', 8080), partial(Dashboard, directory=str(OUT))) as server:
        export(OUT)
        server.stamp = signature(WATCH)
        url = 'http://127.0.0.1:8080'
        print('AREI live preview', url, flush=True)
        if args.sync:
            threading.Thread(target=watch,daemon=True).start()
        if args.open:
            webbrowser.open(url)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
