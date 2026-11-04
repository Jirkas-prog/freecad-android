"""Rebuild the unmodified, pinned FreeCAD Czech catalogs with Qt lrelease 6.8.3."""
import hashlib
import json
from pathlib import Path
import subprocess
import sys

root=Path(__file__).resolve().parents[1]
translations=root/'runtime/translations'
manifest=json.loads((translations/'manifest.json').read_text(encoding='utf-8'))
compiler=sys.argv[1] if len(sys.argv)>1 else 'lrelease'
version=subprocess.check_output([compiler,'-version'],text=True).strip()
if version!='lrelease version 6.8.3':raise SystemExit('The pinned catalogs use Qt lrelease 6.8.3')
out=root/'build/translations'
out.mkdir(parents=True,exist_ok=True)
for entry in manifest['catalogs']:
    source=translations/'src'/entry['source']
    if hashlib.sha256(source.read_bytes()).hexdigest()!=entry['source_sha256']:
        raise SystemExit('Source checksum mismatch: '+entry['source'])
    target=out/entry['qm']
    subprocess.run([compiler,str(source),'-qm',str(target)],check=True,capture_output=True)
    if hashlib.sha256(target.read_bytes()).hexdigest()!=entry['qm_sha256']:
        raise SystemExit('Compiled checksum mismatch: '+entry['qm'])
    if target.read_bytes()!=(translations/'cs'/entry['qm']).read_bytes():
        raise SystemExit('Packaged catalog differs: '+entry['qm'])
print('Verified all',len(manifest['catalogs']),'source and compiled catalogs')
