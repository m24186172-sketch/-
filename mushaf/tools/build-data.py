#!/usr/bin/env python3
"""يبني ملفات بيانات «مصحف التسميع» من المصادر المفتوحة.

المصادر (تُنزَّل يدوياً، لا تُحفظ في المستودع):
  1) حزمة npm  quran-qcf4@1.1.0  (بيانات صفحات مصحف المدينة، رخصة MIT للبيانات)
     https://registry.npmjs.org/quran-qcf4/-/quran-qcf4-1.1.0.tgz
  2) التفسير الميسر (مجمع الملك فهد) من fawazahmed0/quran-api:
     https://raw.githubusercontent.com/fawazahmed0/quran-api/1/editions/ara-kingfahadquranc.json

الاستعمال:
  python3 mushaf/tools/build-data.py <qcf4-package-dir> <ara-kingfahadquranc.json>

الناتج:
  mushaf/data/c01.json .. c31.json  (كل ملف 20 صفحة + تفسير آياتها)
  mushaf/data/meta.json             (السور والأجزاء)
الخطوط نفسها لا تُنسخ: الصفحة تحمّلها من cdn.jsdelivr.net/npm/quran-qcf4@1.1.0.
"""
import json, os, re, sys

PKG, TAFSIR = sys.argv[1], sys.argv[2]
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'data')
os.makedirs(OUT, exist_ok=True)
CHUNK = 20

HARAKAT = re.compile('[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u08d3-\u08ff\u0640\u200c-\u200f]')

def plain(t):
    return HARAKAT.sub('', t).strip()

def fontnum(name):
    if name == 'QCF4_QBSML':
        return 0
    return int(name.rsplit('_', 1)[1])

tafsir = {}
for v in json.load(open(TAFSIR, encoding='utf-8'))['quran']:
    tafsir['%d:%d' % (v['chapter'], v['verse'])] = v['text'].strip()

TYPES = {'word': 0, 'end': 1, 'quarter': 2, 'surah_header': 3, 'bismillah': 4}
pages = []
juz_start = {}
for n in range(1, 605):
    p = json.load(open(os.path.join(PKG, 'pages', '%03d.json' % n), encoding='utf-8'))
    pf = fontnum(p['font'])
    lines = []
    for l in p['lines']:
        toks = []
        for w in l['words']:
            t = TYPES[w['type']]
            if t == 0 and not re.search('[\u0621-\u064a]', w['text']):
                t = 2  # علامة السجدة ۩ تجي ككلمة في المصدر: نعاملها كعلامة
            tok = [t, w['code'] - 0xF100]
            if t in (0, 1, 2):
                s, a = map(int, w['verse_key'].split(':'))
                tok += [s, a]
                if t == 0:
                    tok.append(plain(w['text']))
            else:
                tok.append(w['sura'])
            f = fontnum(w['font'])
            if f != pf:
                tok.append(f)  # آخر عنصر رقم الخط إذا اختلف عن خط الصفحة
            toks.append(tok)
        lines.append(toks)
    pages.append({'p': n, 'f': pf, 'l': lines})

for ci in range(0, 604, CHUNK):
    chunk = pages[ci:ci + CHUNK]
    keys = []
    for pg in chunk:
        for line in pg['l']:
            for tok in line:
                if tok[0] == 1:
                    keys.append('%d:%d' % (tok[2], tok[3]))
    data = {'pages': chunk, 'tafsir': {k: tafsir[k] for k in keys}}
    name = 'c%02d.json' % (ci // CHUNK + 1)
    with open(os.path.join(OUT, name), 'w', encoding='utf-8') as fh:
        json.dump(data, fh, ensure_ascii=False, separators=(',', ':'))

# فهرس البحث: كلمات كل صفحة (بدون تشكيل) بنفس ترتيب الكلمات في الصفحة، مفصولة بـ|
search = ['|'.join(tok[4] for line in pg['l'] for tok in line if tok[0] == 0) for pg in pages]
with open(os.path.join(OUT, 'search.json'), 'w', encoding='utf-8') as fh:
    json.dump(search, fh, ensure_ascii=False, separators=(',', ':'))

idx = json.load(open(os.path.join(PKG, 'index.json'), encoding='utf-8'))
surahs = [[c['name_arabic'], c['verses_count'], c['pages'][0], 1 if c['revelation_place'] == 'makkah' else 0]
          for c in idx['chapters']]

# بداية كل جزء من بيانات fawazahmed0 info.json إن وُجد بجانب التفسير، وإلا من صفحات ثابتة
JUZ_PAGES = [1, 22, 42, 62, 82, 102, 121, 142, 162, 182, 201, 222, 242, 262, 282, 302, 322, 342, 362, 382,
             402, 422, 442, 462, 482, 502, 522, 542, 562, 582]
with open(os.path.join(OUT, 'meta.json'), 'w', encoding='utf-8') as fh:
    json.dump({'surahs': surahs, 'juz': JUZ_PAGES, 'chunk': CHUNK}, fh, ensure_ascii=False, separators=(',', ':'))

print('ok', len(pages), 'pages', len(tafsir), 'tafsir')
