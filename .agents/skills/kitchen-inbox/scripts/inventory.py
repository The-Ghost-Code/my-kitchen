"""Read-only inventory. Do not extract archive paths or include recipe contents in logs."""
from pathlib import Path
import hashlib
import json
import zipfile

ROOT = Path('Recipe Inbox')
LIMIT = 8 * 1024 * 1024


def inventory():
    for path in sorted(ROOT.rglob('*')):
        if not path.is_file() or path.name in {'START HERE.txt', '.intake.json'}:
            continue
        name = path.relative_to(ROOT).as_posix()
        if path.suffix.lower() == '.zip':
            with zipfile.ZipFile(path) as z:
                for f in z.infolist():
                    if f.is_dir():
                        continue
                    yield name + '/' + f.filename, z.read(f) if f.file_size <= LIMIT else None
        else:
            yield name, path.read_bytes() if path.stat().st_size <= LIMIT else None


def scan():
    for name, raw in inventory():
        if raw is None:
            yield name, None
        else:
            yield name, hashlib.sha256(raw.replace(b'\r\n', b'\n').strip()).hexdigest()


if __name__ == '__main__':
    ledger = ROOT / '.intake.json'
    known = json.loads(ledger.read_text(encoding='utf8')) if ledger.exists() else {}
    by_digest = {val['digest']: val['id'] for val in known.values()}
    for name, digest in scan():
        state = 'manual review' if not digest else 'known ' + by_digest[digest] if digest in by_digest else 'modified' if name in known else 'new'
        print(state, name)
