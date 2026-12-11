#!/usr/bin/env python3
"""Apply the reviewed stylesheet and cache revision to existing server HTML."""
import argparse
from datetime import datetime, timezone
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import tempfile

EXPECTED_BASE = 'ba256697948147b00809f0b9a790569baa9f5770f94a0b32d0ad681e97cd1f07'


def sha(data):
    return hashlib.sha256(data).hexdigest()


def atomic_write(path, data):
    info = path.stat()
    descriptor, temporary = tempfile.mkstemp(prefix='.style-update-', dir=path.parent)
    try:
        with os.fdopen(descriptor, 'wb') as stream:
            stream.write(data)
            stream.flush()
            os.fsync(stream.fileno())
        os.chmod(temporary, info.st_mode)
        if hasattr(os, 'chown'):
            os.chown(temporary, info.st_uid, info.st_gid)
        os.replace(temporary, path)
    finally:
        if os.path.exists(temporary):
            os.unlink(temporary)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--root', type=Path, default=Path('/var/www/adbuyingsarkicyn.ru'))
    parser.add_argument('--css', type=Path)
    parser.add_argument('--backup-root', type=Path, default=Path.home() / 'site-style-backups')
    parser.add_argument('--apply', action='store_true', help='Write changes; otherwise show a dry run.')
    args = parser.parse_args()
    root = args.root.resolve(strict=True)
    target = root / 'assets/site.css'
    if target.is_symlink() or target.resolve().parent != root / 'assets':
        raise SystemExit('Refusing to replace a symlink or an unexpected CSS path.')
    css_source = args.css or Path(__file__).with_name('site.css')
    if not css_source.exists():
        css_source = Path(__file__).resolve().parents[1] / 'public/assets/site.css'
    replacement = css_source.read_bytes()
    if b'/* Warm visual system.' not in replacement:
        raise SystemExit('The selected CSS is not the reviewed warm theme.')
    replacement_hash = sha(replacement)
    old_css = target.read_bytes()
    if sha(old_css) not in (EXPECTED_BASE, replacement_hash):
        raise SystemExit('Server CSS changed since review. Compare it before deploying; no files were written.')
    changes = []
    if old_css != replacement:
        changes.append((target, old_css, replacement))
    link_pattern = re.compile(r'''(href=["'])/assets/site\.css(?:\?[^"']*)?(["'])''')
    matched_pages = 0
    for path in sorted(root.rglob('*.html')):
        if path.is_symlink():
            raise SystemExit('Refusing to edit a symbolic link: ' + str(path))
        original = path.read_bytes()
        text = original.decode('utf-8')
        updated, count = link_pattern.subn(lambda m: m[1]+'/assets/site.css?v='+replacement_hash[:12]+m[2], text)
        if count:
            matched_pages += 1
        if updated != text:
            changes.append((path, original, updated.encode('utf-8')))
    if not matched_pages:
        raise SystemExit('No stylesheet links found in HTML; no files were written.')
    print(json.dumps({'mode':'apply' if args.apply else 'dry_run', 'root':str(root),
                      'css_sha256':replacement_hash, 'html_pages':matched_pages,
                      'changed_files':len(changes)}, ensure_ascii=False))
    if not args.apply or not changes:
        return
    backup_root = args.backup_root.resolve()
    if backup_root == root or root in backup_root.parents:
        raise SystemExit('Backups must stay outside the public site directory.')
    stamp = datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%S%fZ')
    backup = backup_root / ('warm-' + stamp)
    backup.mkdir(parents=True, exist_ok=False)
    manifest = []
    for path, before, after in changes:
        destination = backup / path.relative_to(root)
        destination.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(path, destination)
        if destination.read_bytes() != before:
            raise SystemExit('A file changed during backup; deployment stopped: ' + str(path))
        manifest.append({'path':path.relative_to(root).as_posix(), 'before':sha(before), 'after':sha(after)})
    (backup / 'manifest.json').write_text(json.dumps({'root':str(root),'files':manifest}, indent=2), encoding='utf-8')
    applied = []
    try:
        for path, before, after in changes:
            if path.read_bytes() != before:
                raise RuntimeError('A file changed during deployment: ' + str(path))
            applied.append((path, before, after))
            atomic_write(path, after)
            if path.read_bytes() != after:
                raise RuntimeError('Written bytes do not match: ' + str(path))
    except Exception:
        for path, before, after in reversed(applied):
            if path.read_bytes() == after:
                atomic_write(path, before)
        raise
    print(json.dumps({'status':'deployed','backup':str(backup),'css_sha256':replacement_hash,
                      'changed_files':len(changes)}, ensure_ascii=False))


if __name__ == '__main__':
    main()
