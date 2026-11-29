#!/usr/bin/env python3
"""Resumeable, bounded Wayback mirror. Standard library plus macOS curl."""
import concurrent.futures as cf
import hashlib
import html
import json
import os
from pathlib import Path
import re
import subprocess
import time
from urllib.parse import urljoin, urlsplit, urlunsplit, unquote

ROOT = Path(__file__).resolve().parent
SITE = ROOT / 'nettstad'
RAW = ROOT / 'originalar'
STAMP = '20240417164123'
ORIGIN = 'http://www.dokpro.uio.no'
START = ORIGIN + '/ballader/lister/arkiv_gml.html'
ATTR = re.compile(r'''(?P<pre>\b(?:href|src|background|action|data)\s*=\s*)(?P<q>["'])(?P<url>.*?)(?P=q)''', re.I | re.S)
CSS = re.compile(r'''url\(\s*(["']?)([^)'"\s]+)\1\s*\)''', re.I)

def canonical(url, base=START):
    url = html.unescape(url.strip())
    url = re.sub(r'^https?://web\.archive\.org/web/\d+[a-z_]*/', '', url)
    p = urlsplit(urljoin(base, url))
    if p.hostname not in ('www.dokpro.uio.no', 'dokpro.uio.no') or p.scheme not in ('http', 'https'):
        return None
    if not (p.path.startswith('/ballader/') or p.path.startswith('/bilder/') or p.path.endswith(('.css', '.gif', '.jpg', '.png'))):
        return None
    if '..' in unquote(p.path).split('/'):
        return None
    return urlunsplit(('http', 'www.dokpro.uio.no', p.path, p.query, ''))

def local(url):
    p = urlsplit(url)
    path = p.path.lstrip('/')
    if not path or path.endswith('/'):
        path += 'index.html'
    if p.query:
        name = Path(path)
        path = str(name.with_name(name.stem + '__' + hashlib.sha256(p.query.encode()).hexdigest()[:12] + (name.suffix or '.html')))
    return Path(path)

def decode(data):
    try:
        return data.decode('utf-8')
    except UnicodeDecodeError:
        return data.decode('windows-1252', errors='replace')

def links(text, url):
    return {u for value in [m['url'] for m in ATTR.finditer(text)] + [m[2] for m in CSS.finditer(text)] if (u := canonical(value, url))}

def render(text, url):
    def target(value):
        dst = canonical(value, url)
        if not dst:
            return value
        fragment = urlsplit(html.unescape(value)).fragment
        return os.path.relpath(SITE / local(dst), (SITE / local(url)).parent) + ('#' + fragment if fragment else '')
    text = re.sub(r'<base\b[^>]*>', '', text, flags=re.I)
    text = ATTR.sub(lambda m: m['pre'] + m['q'] + html.escape(target(m['url']), quote=True) + m['q'], text)
    text = CSS.sub(lambda m: 'url("' + target(m[2]) + '")', text)
    if '<html' in text.lower():
        text = re.sub(r'<meta\b[^>]*(?:charset|http-equiv\s*=\s*["\']?content-type)[^>]*>', '', text, flags=re.I)
        text = re.sub(r'(<head\b[^>]*>)', r'\1<meta charset="utf-8">', text, count=1, flags=re.I)
    return text

def fetch(url):
    dest = RAW / local(url)
    dest.parent.mkdir(parents=True, exist_ok=True)
    if dest.exists():
        return url, True, 'cached'
    tmp = dest.with_name(dest.name + '.part')
    archive = 'https://web.archive.org/web/' + STAMP + 'id_/' + url
    result = subprocess.run(['curl', '-sS', '-L', '--connect-timeout', '15', '--max-time', '60', '-o', str(tmp), '-w', '%{http_code}\n%{url_effective}', archive], capture_output=True, text=True)
    status, _, effective = result.stdout.partition('\n')
    if result.returncode == 0 and status == '200':
        sample = tmp.read_bytes()[:15000].lower()
        if any(marker in sample for marker in (b'wayback machine has not archived', b'cannot be crawled or displayed', b'job failed', b'<title>wayback machine</title>')):
            tmp.unlink(missing_ok=True)
            return url, False, 'Wayback error page'
        tmp.replace(dest)
        return url, True, effective
    tmp.unlink(missing_ok=True)
    return url, False, status + ' ' + result.stderr[-300:]

def main():
    import argparse
    ap = argparse.ArgumentParser()
    ap.add_argument('--retry-failed', action='store_true')
    ap.add_argument('--workers', type=int, default=1)
    ap.add_argument('--attempts', type=int, default=6)
    ap.add_argument('--pause', type=float, default=3)
    ap.add_argument('--backoff', type=float, default=30)
    args = ap.parse_args()
    statefile = ROOT / 'status.json'
    state = json.loads(statefile.read_text()) if statefile.exists() else {}
    pending = {START}
    for u, entry in state.items():
        if entry['ok']:
            p = RAW / local(u)
            if p.exists() and p.suffix.lower() in ('.html', '.htm', '.css'):
                pending.update(links(decode(p.read_bytes()), u))
        elif args.retry_failed:
            pending.add(u)
    done = {u for u, e in state.items() if e['ok'] or not args.retry_failed}
    pending -= done
    consecutive_failures = 0
    outages = 0
    attempts = {}
    ready_at = {}
    with cf.ThreadPoolExecutor(max_workers=args.workers) as pool:
        while pending:
            eligible = [u for u in pending if ready_at.get(u, 0) <= time.monotonic()]
            if not eligible:
                wait = min(60, max(0.1, min(ready_at[u] for u in pending) - time.monotonic()))
                print(f'Ventar {wait:.0f} sekund før neste forsøk.', flush=True)
                time.sleep(wait)
                continue
            batch = sorted(eligible, key=lambda u: (attempts.get(u, 0), u in state, u))[:args.workers]
            pending.difference_update(batch)
            for u, ok, detail in pool.map(fetch, batch):
                attempts[u] = attempts.get(u, 0) + 1
                state[u] = {'ok': ok, 'source': detail, 'path': str(local(u))}
                transient = not ok and (detail.startswith(('000 ', '408 ', '429 ', '500 ', '502 ', '503 ', '504 ')))
                if transient and attempts[u] < args.attempts:
                    ready_at[u] = time.monotonic() + min(300, args.backoff * 2 ** (attempts[u] - 1))
                    pending.add(u)
                done.add(u)
                consecutive_failures = 0 if ok else consecutive_failures + 1
                if ok:
                    outages = 0
                    p = RAW / local(u)
                    out = SITE / local(u)
                    out.parent.mkdir(parents=True, exist_ok=True)
                    if p.suffix.lower() in ('.html', '.htm', '.css'):
                        text = decode(p.read_bytes())
                        pending.update(links(text, u) - done - set(batch))
                        out.write_text(render(text, u), encoding='utf-8')
                    else:
                        out.write_bytes(p.read_bytes())
            temp = statefile.with_suffix('.tmp')
            temp.write_text(json.dumps(state, ensure_ascii=False, indent=2))
            temp.replace(statefile)
            print(f"Henta {sum(e['ok'] for e in state.values())}; feil {sum(not e['ok'] for e in state.values())}; i kø {len(pending)}", flush=True)
            if consecutive_failures >= 16:
                outages += 1
                if outages >= 6:
                    print('Vedvarande tilkoplingsproblem etter fem lengre pausar. Framdrifta er lagra; køyr med --retry-failed seinare.', flush=True)
                    break
                cooldown = min(300, args.backoff * 2 ** (outages - 1))
                print(f'Tilkoplingsproblem: tek pause i {cooldown:.0f} sekund og prøver automatisk igjen.', flush=True)
                time.sleep(cooldown)
                consecutive_failures = 0
            time.sleep(args.pause)
    (SITE / 'index.html').write_text('<!doctype html><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=ballader/lister/arkiv_gml.html"><a href="ballader/lister/arkiv_gml.html">Opne Balladearkivet</a>')
    audit(state)

def audit(state):
    missing = []
    for u, e in state.items():
        p = SITE / local(u)
        if e['ok'] and p.suffix.lower() in ('.html', '.htm', '.css'):
            for target in links(decode((RAW / local(u)).read_bytes()), u):
                if not (SITE / local(target)).exists():
                    missing.append({'from': u, 'to': target})
    report = {'downloaded': sum(e['ok'] for e in state.values()), 'failed': {u:e for u,e in state.items() if not e['ok']}, 'missing_links': missing}
    (ROOT / 'kontroll.json').write_text(json.dumps(report, ensure_ascii=False, indent=2))
    print('Kontroll:', report['downloaded'], 'filer,', len(report['failed']), 'feil,', len(missing), 'lenkjer til manglande filer', flush=True)

if __name__ == '__main__':
    main()
