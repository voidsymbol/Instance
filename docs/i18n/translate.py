# THE DOCS PAGE IN ANOTHER LANGUAGE, FROM THE BUILT ENGLISH PAGE.   python3 docs/i18n/translate.py <site dir> <lang>
#
# Reads <site dir>/index.html as site-shell.js left it, cuts it into translatable units — the inner HTML of every
# prose block (p, headings, cells, list items, buttons, the sidebar's links and categories, the note and warning
# boxes, the hero's labels), the prose attributes (title, alt, placeholder, data-label, the <title>), and the comments
# inside the code blocks (// … and <!-- … -->) — and replaces each one with its translation from <lang>.json, keyed
# by the unit's kind and its exact English text. Code, markup, ids, links and the run records are never touched: a
# translation is refused unless it carries the same tags in the same order (title/alt/data-label values may differ)
# and the same <code> spans (in any order, since the language decides where they fall). The page-level parts follow:
# the html lang, the language switcher, the hreflang links, and the shell's string table (which is in the shell
# itself, chosen by the page's lang). Writes <site dir>/<lang>.html and prints what is missing from the table —
# a unit the English page gained or changed since the table was written stays in English until its line is added.
#
# A translation lives in docs/i18n/<lang>.json: { "<kind>\n<english inner html>": "<translated inner html>" }.
# Keep the English key byte for byte (the whitespace too): it is how a unit finds its line after the page moves.
import re, io, json, sys, html, os
from collections import Counter

if len(sys.argv) != 3: sys.exit('python3 docs/i18n/translate.py <site dir> <lang>')
SITE, LANG = sys.argv[1], sys.argv[2]
HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(SITE, 'index.html'); OUT = os.path.join(SITE, LANG + '.html')

# ---- 1. the units ---------------------------------------------------------------------------------------------------
def segment(s):
    mask = bytearray(len(s))
    for m in re.finditer(r'<(pre|script|style|svg)\b[^>]*>.*?</\1>', s, re.S): mask[m.start():m.end()] = b'\x01' * (m.end() - m.start())
    BLOCKS = ('p|h1|h2|h3|h4|li|td|th|summary|figcaption|label|button|dt|dd|caption|footer|div|tr|ul|ol|table|thead|tbody|details|'
              'blockquote|figure|section|nav|header|main|aside|contents|versus|scrollbar|bh-sim|hr|br')
    UNIT_TAGS = {'p', 'h1', 'h2', 'h3', 'h4', 'li', 'td', 'th', 'summary', 'figcaption', 'label', 'button', 'dt', 'dd', 'caption', 'footer', 'div'}
    DIV_CLASSES = {'note', 'warn', 'cat', 'prerelease', 'v', 'bh-idle', 'bh-title', 'bh-sub', 'bh-row', 'bh-row bh-hr', 'bh-row bh-fps', 'bh-horizon', ''}
    next_block = re.compile(r'<(?:%s)\b' % BLOCKS)
    def has_prose(inner):
        t = re.sub(r'<code\b[^>]*>.*?</code>', '', inner, flags=re.S); t = re.sub(r'<[^>]+>', '', t); t = html.unescape(t)
        return re.search(r'[A-Za-z]{2,}', t) is not None
    units = []; covered = bytearray(len(s))
    def add(kind, a, b):
        if a >= b or mask[a] or covered[a]: return
        text = s[a:b]
        if not has_prose(text): return
        units.append({'kind': kind, 'start': a, 'end': b, 'text': text}); covered[a:b] = b'\x02' * (b - a)
    # a block ends at its closing tag or at the next block-level opening tag, whichever comes first (HTML closes a <p>
    # by the next <p>); a div counts only when it is a prose box, not a container
    for m in re.finditer(r'<(%s)(\s[^>]*)?>' % '|'.join(sorted(UNIT_TAGS)), s):
        tag = m.group(1); attrs = m.group(2) or ''
        if mask[m.start()]: continue
        if tag == 'div':
            cls = (re.search(r'class="([^"]*)"', attrs) or [None, ''])[1]
            if cls not in DIV_CLASSES: continue
        a = m.end(); close = s.find('</%s>' % tag, a); nb = next_block.search(s, a)
        b = min(close if close != -1 else len(s), nb.start() if nb else len(s))
        if tag == 'div' and close != -1 and b != close: continue
        add(tag, a, b)
    for pat, kind in [(r'<a class="(?:api|part)[^"]*"[^>]*>(.*?)</a>', 'nav'), (r'<a href="#[^"]*">(.*?)</a>', 'nav'),
                      (r'<span class="(?:vs-me|fill|since)"[^>]*>(?:<svg.*?</svg>)?(.*?)</span>', 'span')]:
        for m in re.finditer(pat, s, re.S): add(kind, m.start(1), m.end(1))
    for pat, kind in [(r'<(?:a|abbr|span|img|button|input)\b[^>]*?\b(?:title|alt|placeholder|aria-label)="([^"]*)"', 'attr'),
                      (r'<title>(.*?)</title>', 'title'), (r'<meta name="description" content="([^"]*)"', 'attr')]:
        for m in re.finditer(pat, s, re.S):
            a, b = m.start(1), m.end(1)
            if mask[a] or not has_prose(m.group(1)): continue
            units.append({'kind': kind, 'start': a, 'end': b, 'text': m.group(1)}); covered[a:b] = b'\x02' * (b - a)
    for m in re.finditer(r'<pre\b[^>]*>(.*?)</pre>', s, re.S):
        body = m.group(1); base = m.start(1)
        for c in re.finditer(r'(?<![:"\'\\])//[^\n]*', body):
            txt = c.group(0)
            if not re.search(r'[A-Za-z]{3,}', txt) or '://' in txt: continue
            units.append({'kind': 'comment', 'start': base + c.start(), 'end': base + c.end(), 'text': txt})
        for c in re.finditer(r'&lt;!--.*?--&gt;', body, re.S):
            units.append({'kind': 'comment', 'start': base + c.start(), 'end': base + c.end(), 'text': c.group(0)})
    units.sort(key=lambda u: u['start'])
    # a unit inside another (a tooltip attribute inside a paragraph) is carried by the outer one
    out = []; outer = None
    for u in sorted(units, key=lambda u: (u['start'], -u['end'])):
        if outer and u['start'] >= outer['start'] and u['end'] <= outer['end']: continue
        out.append(u); outer = u
    return out

# ---- 2. the checks ---------------------------------------------------------------------------------------------------
tags = lambda t: [re.sub(r'\b(title|alt|data-label)="[^"]*"', r'\1=""', x) for x in re.findall(r'<[^>]+>', t)]
codes = lambda t: sorted(re.findall(r'<code\b[^>]*>.*?</code>', t, re.S))
def refused(u, t):
    o = u['text']
    if tags(t) != tags(o): return 'tags differ'
    if codes(t) != codes(o): return 'code spans differ'
    if u['kind'] == 'comment' and (not t.startswith(o[:2]) or '\n' in t): return 'comment shape'
    if u['kind'] == 'attr' and ('"' in t or '<' in t): return 'attribute quoting'
    if re.search(r'&(?![a-zA-Z#][a-zA-Z0-9]*;)', re.sub(r'<[^>]+>', '', t)): return 'bare ampersand'
    return None

# ---- 3. the page-level parts, per language ---------------------------------------------------------------------------
FLAGS = {
    'en': None, 'de': None,   # the English and German flags are read from the English page's own switcher
    'tr': ('<svg class="flag tr" viewBox="0 0 30 20" width="15" height="10" aria-hidden="true"><rect width="30" height="20" fill="#e30a17"/>'
           '<circle cx="10.5" cy="10" r="6" fill="#fff"/><circle cx="12" cy="10" r="4.8" fill="#e30a17"/>'
           '<polygon fill="#fff" points="18.9,10 15.2,8.8 17.5,12 17.5,8 15.2,11.2"/></svg>'),
}
NAMES = {'en': 'English', 'de': 'Deutsch', 'tr': 'Türkçe'}
PAGES = {'en': 'index.html', 'de': 'de.html', 'tr': 'tr.html'}

s = io.open(SRC, encoding='utf-8', newline='').read()
table = json.load(io.open(os.path.join(HERE, LANG + '.json'), encoding='utf-8'))
units = segment(s)
missing, bad, applied = [], [], 0
for u in sorted(units, key=lambda u: -u['start']):   # from the end, so earlier offsets stay valid
    t = table.get(u['kind'] + '\n' + u['text'])
    if t is None: missing.append(u); continue
    why = refused(u, t)
    if why: bad.append((u['kind'], u['text'][:60], why)); continue
    s = s[:u['start']] + t + s[u['end']:]; applied += 1

s = s.replace('<html lang="en">', '<html lang="%s">' % LANG, 1)
m = re.search(r'<div class="lang-switch">(<svg class="speech".*?</svg>)<span class="here" lang="en">(<svg class="flag en".*?</svg>)English</span>(.*?)</div>', s, re.S)
assert m, 'the language switcher was not found on the English page'
flags = {'en': m.group(2)}
for lm in re.finditer(r'<a href="([^"]+)" hreflang="([a-z]+)" lang="[a-z]+">(<svg.*?</svg>)[^<]*</a>', m.group(3), re.S): flags[lm.group(2)] = lm.group(3)
flags.update({k: v for k, v in FLAGS.items() if v})
order = ['en', 'de', 'tr']
parts = ['<span class="here" lang="%s">%s%s</span>' % (LANG, flags[LANG], NAMES[LANG])]
for l in order:
    if l != LANG: parts.append('<a href="%s" hreflang="%s" lang="%s">%s%s →</a>' % (PAGES[l], l, l, flags[l], NAMES[l]))
s = s[:m.start()] + '<div class="lang-switch">' + m.group(1) + '<span class="sep">·</span>'.join(parts) + '</div>' + s[m.end():]
if '<link rel="alternate" hreflang="%s"' % LANG not in s:
    links = ''.join('  <link rel="alternate" hreflang="%s" href="%s">\n' % (l, PAGES[l]) for l in order)
    s = re.sub(r'  <link rel="alternate" hreflang="[a-z]+" href="[^"]+">\n', '', s)
    s = s.replace('</style>\n', '</style>\n' + links, 1)
assert "%s: { run:" % LANG in s, 'the shell has no string table for %s: add one to docs/docs-shell.js' % LANG
io.open(OUT, 'w', encoding='utf-8', newline='').write(s)
print('%s: %d units, %d translated, %d refused, %d left in English' % (OUT, len(units), applied, len(bad), len(missing)))
for kind, text, why in bad: print('  refused [%s] %s — %s' % (kind, text, why))
for u in missing: print('  missing [%s] %s' % (u['kind'], u['text'][:70].replace('\n', ' ')))
