"""Regenerate the service worker asset list and content version after editing the project."""
from pathlib import Path
import hashlib, json, re
root=Path(__file__).resolve().parents[1]
files=sorted([root/'index.html',root/'manifest.webmanifest']+[p for d in ('css','js','img','vendor') for p in (root/d).rglob('*') if p.is_file() and p.suffix.lower() in ('.css','.js','.png','.svg','.jpg','.webp','.woff2')])
h=hashlib.sha256()
for p in files: h.update(p.relative_to(root).as_posix().encode()); h.update(p.read_bytes())
path=root/'sw.js'; s=path.read_text(); h.update(re.sub(r'const FILES = .*?;\n|const VERSION = \'[^\']+\';', '', s, flags=re.S).encode()); s=re.sub(r"const VERSION = '[^']+';",f"const VERSION = 'v4-{h.hexdigest()[:12]}';",s); s=re.sub(r'const FILES = .*?;\n',lambda m:'const FILES = '+json.dumps([p.relative_to(root).as_posix() for p in files],ensure_ascii=False)+';\n',s,flags=re.S);path.write_text(s);print(f'{len(files)} assets: v4-{h.hexdigest()[:12]}')
