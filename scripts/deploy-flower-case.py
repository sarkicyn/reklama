#!/usr/bin/env python3
"""Add the reviewed flower case to existing server pages, preserving their shell."""
import argparse
from datetime import datetime, timezone
import hashlib
from html import escape
from html.parser import HTMLParser
import json
import os
from pathlib import Path
import re
import stat
import tempfile

SLUG = 'flowers-moscow-spb-vk'
TITLE = 'Продвижение цветочного магазина во ВКонтакте · Артём Саркисян · Реклама для бизнеса'
DESCRIPTION = 'Москва и Санкт-Петербург, октябрь 2026: 305 вступлений и 13 сообщений по итоговой сводке проекта. Объявления и отчёт VK Рекламы.'


def sha(data):
    return hashlib.sha256(data).hexdigest()


class GridStart(HTMLParser):
    def __init__(self, source):
        super().__init__(convert_charrefs=False)
        self.source = source
        self.positions = [0]
        self.grid_offset = None
        self.sections = []
        for line in source.splitlines(keepends=True):
            self.positions.append(self.positions[-1] + len(line))

    def handle_starttag(self, tag, attrs):
        attributes = dict(attrs)
        if tag == 'section':
            self.sections.append(attributes.get('id'))
        if (tag == 'div' and 'case-grid' in attributes.get('class', '').split()
                and 'projects' in self.sections):
            if self.grid_offset is not None:
                raise ValueError('More than one case grid inside #projects; inspect before publishing.')
            line, column = self.getpos()
            self.grid_offset = self.positions[line - 1] + column + len(self.get_starttag_text())

    def handle_endtag(self, tag):
        if tag == 'section' and self.sections:
            self.sections.pop()


def write_atomic(path, data):
    # Create only the new case directory; keep existing public directories intact.
    if not path.parent.exists():
        path.parent.mkdir(mode=0o755)
        path.parent.chmod(0o755)
    mode = stat.S_IMODE(path.stat().st_mode) if path.exists() else 0o644
    fd, temporary = tempfile.mkstemp(prefix='.case-publish-', dir=path.parent)
    try:
        with os.fdopen(fd, 'wb') as stream:
            stream.write(data)
            stream.flush()
            os.fsync(stream.fileno())
        os.chmod(temporary, mode)
        os.replace(temporary, path)
    finally:
        if os.path.exists(temporary):
            os.unlink(temporary)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--root', type=Path, default=Path('/var/www/adbuyingsarkicyn.ru'))
    parser.add_argument('--bundle', type=Path, default=Path(__file__).resolve().parent)
    parser.add_argument('--backup-root', type=Path, default=Path.home() / 'site-case-backups')
    parser.add_argument('--apply', action='store_true')
    args = parser.parse_args()
    root = args.root.resolve(strict=True)
    bundle = args.bundle.resolve(strict=True)
    manifest = json.loads((bundle / 'manifest.json').read_text(encoding='utf-8'))
    payload = {}
    for name, digest in manifest.items():
        if Path(name).name != name:
            raise SystemExit('Unexpected bundle path.')
        payload[name] = (bundle / name).read_bytes()
        if sha(payload[name]) != digest:
            raise SystemExit('Bundle checksum mismatch: ' + name)
    index = root / 'cases/index.html'
    original_index = index.read_bytes()
    source = original_index.decode('utf-8')
    card = payload['card.html'].decode('utf-8')
    marker = 'data-case="' + SLUG + '"'
    if marker in source:
        begin = source.rfind('<article', 0, source.index(marker))
        end = source.index('</article>', begin) + len('</article>')
        updated_index = source[:begin] + card + source[end:]
    elif '/cases/' + SLUG + '/' in source:
        raise SystemExit('A case with this URL already exists without the release marker; inspect it first.')
    else:
        grid = GridStart(source)
        grid.feed(source)
        if grid.grid_offset is None:
            raise SystemExit('The live case grid inside #projects was not found; no files were written.')
        updated_index = source[:grid.grid_offset] + '\n' + card + source[grid.grid_offset:]
    detail, count = re.subn(r'(<main\b[^>]*>)[\s\S]*?(</main>)', lambda m: m[1]+payload['body.html'].decode('utf-8')+m[2], source)
    if count != 1:
        raise SystemExit('Expected exactly one main element in the live page.')
    detail = re.sub(r'<title>[\s\S]*?</title>', '<title>'+escape(TITLE)+'</title>', detail, count=1)
    for name, value in [('description', DESCRIPTION), ('og:title', TITLE), ('og:description', DESCRIPTION)]:
        pattern = r'(<meta\s+(?:name|property)="'+re.escape(name)+r'"\s+content=")[^"]*(")'
        detail = re.sub(pattern, lambda m: m[1]+escape(value, quote=True)+m[2], detail)
    detail = detail.replace('href="/cases/" aria-current="page"', 'href="/cases/" aria-current="location"')
    detail = detail.replace('https://adbuyingsarkicyn.ru/cases/"', 'https://adbuyingsarkicyn.ru/cases/'+SLUG+'/"')
    desired = {
        root/'assets/cases/flowers-moscow-spb-ads.jpg':payload['flowers-moscow-spb-ads.jpg'],
        root/'assets/cases/flowers-moscow-spb-stats.png':payload['flowers-moscow-spb-stats.png'],
        root/'cases'/SLUG/'index.html':detail.encode('utf-8'),
        index:updated_index.encode('utf-8'),
    }
    changes = []
    for path, data in desired.items():
        if root not in path.resolve().parents or path.is_symlink():
            raise SystemExit('Unexpected or symbolic destination: '+str(path))
        before = path.read_bytes() if path.exists() else None
        if before != data:
            changes.append((path, before, data))
    print(json.dumps({'mode':'apply' if args.apply else 'dry_run','changed_files':len(changes),'url':'https://adbuyingsarkicyn.ru/cases/'+SLUG+'/'},ensure_ascii=False))
    if not args.apply or not changes:
        return
    backup_root = args.backup_root.resolve()
    if backup_root == root or root in backup_root.parents:
        raise SystemExit('Backups must be outside the public directory.')
    backup = backup_root / ('flowers-'+datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%S%fZ'))
    backup.mkdir(parents=True, exist_ok=False)
    saved = []
    for path, before, data in changes:
        relative = path.relative_to(root)
        if before is not None:
            destination = backup/relative
            destination.parent.mkdir(parents=True, exist_ok=True)
            destination.write_bytes(before)
        saved.append({'path':relative.as_posix(),'created':before is None,'sha256':sha(data)})
    (backup/'manifest.json').write_text(json.dumps(saved,indent=2),encoding='utf-8')
    applied = []
    try:
        for path, before, data in changes:
            current = path.read_bytes() if path.exists() else None
            if current != before:
                raise RuntimeError('A destination changed during publication: '+str(path))
            applied.append((path, before, data))
            write_atomic(path, data)
    except Exception:
        for path, before, data in reversed(applied):
            if path.exists() and path.read_bytes() == data:
                if before is None:
                    path.unlink()
                else:
                    write_atomic(path, before)
        raise
    print(json.dumps({'status':'published','backup':str(backup)},ensure_ascii=False))


if __name__ == '__main__':
    main()
