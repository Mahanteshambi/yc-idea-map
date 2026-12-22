"""Put a fresh version on the file links, so browsers don't reuse old copies:  python3 tools/stamp.py
The version is a hash of the scripts and data. Run it before committing a change to either."""
import hashlib, re
from pathlib import Path
R = Path(__file__).resolve().parents[1]
files = sorted(R.glob('*.js')) + [R / 'data' / n for n in ('companies.json', 'vectors.bin', 'layout3d.bin')]
version = hashlib.sha256(b''.join(f.name.encode() + f.read_bytes() for f in files)).hexdigest()[:10]
page = R / 'index.html'; html, n = re.subn(r'app\.js\?v=\w+', 'app.js?v=' + version, page.read_text('utf-8'))
if n != 1: raise SystemExit('index.html should load app.js?v=... exactly once')
page.write_text(html, 'utf-8'); print('version', version)
