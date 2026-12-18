#!/usr/bin/env python3
"""يدمج index.html مع كل ملفات data/ في ملف واحد (للنشر كـArtifact على claude.ai).
الاستعمال: python3 mushaf/tools/build-single.py  → mushaf/dist/index.html"""
import glob, os
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
html = open(os.path.join(D, 'index.html'), encoding='utf-8').read()
blocks = []
for f in sorted(glob.glob(os.path.join(D, 'data', '*.json'))):
    name = os.path.basename(f)[:-5]
    data = open(f, encoding='utf-8').read().replace('<', '\\u003c')
    blocks.append('<script type="application/json" id="d-%s">%s</script>' % (name, data))
marker = '<script>\n{'
assert marker in html
html = html.replace(marker, '\n'.join(blocks) + '\n' + marker, 1)
os.makedirs(os.path.join(D, 'dist'), exist_ok=True)
out = os.path.join(D, 'dist', 'index.html')
open(out, 'w', encoding='utf-8').write(html)
print(out, round(len(html.encode()) / 1e6, 2), 'MB')
