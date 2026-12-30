#!/usr/bin/env python3
"""Rewrite public/offline.appcache. The iPad only fetches a new version when this file changes."""
import hashlib
from pathlib import Path

root = Path(__file__).resolve().parent.parent / 'public'
manifest = root / 'offline.appcache'


def build():
    files = sorted(p for p in root.rglob('*') if p.is_file() and p != manifest)
    digest = hashlib.sha256()
    for path in files:
        digest.update(path.relative_to(root).as_posix().encode() + b'\0' + path.read_bytes() + b'\0')
    names = [path.relative_to(root).as_posix() for path in files]
    # The page is cached by the address people open, which ends in a slash.
    names = ['./' if name == 'index.html' else name for name in names]
    return '\n'.join(['CACHE MANIFEST', '# ' + digest.hexdigest()[:16], '', 'CACHE:', *names, '', 'NETWORK:', '*', ''])


if __name__ == '__main__':
    manifest.write_text(build())
    print(manifest)
