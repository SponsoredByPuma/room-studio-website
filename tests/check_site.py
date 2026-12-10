"""Dependency-free checks for broken site-relative URLs and page structure."""
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlparse, unquote
import re
import sys

GENERATED = len(sys.argv) > 1
ROOT = Path(sys.argv[1]).resolve() if GENERATED else Path(__file__).resolve().parents[1]
errors=[]
class Document(HTMLParser):
    def __init__(self, path):
        super().__init__(); self.path=path; self.ids=set(); self.urls=[]; self.headings=0; self.lang=None; self.description=False
    def handle_starttag(self, tag, attrs):
        a=dict(attrs)
        if 'id' in a:
            if a['id'] in self.ids: errors.append(f'{self.path.name}: duplicate id {a["id"]}')
            self.ids.add(a['id'])
        if tag=='h1': self.headings+=1
        if tag=='html': self.lang=a.get('lang')
        if tag=='meta' and a.get('name')=='description': self.description=bool(a.get('content'))
        if tag=='img' and 'alt' not in a: errors.append(f'{self.path.name}: image without alt')
        # The generated 404 deliberately uses the deployment's absolute base.
        if tag == 'base': return
        for attr in ['href','src']:
            if attr in a: self.urls.append(a[attr])

pages={}
paths = list(ROOT.glob('*.html'))
if GENERATED:
    paths += list((ROOT / 'en').glob('*.html'))
    if {p.name for p in ROOT.glob('*.html')} != {p.name for p in (ROOT / 'en').glob('*.html')}:
        errors.append('English and German pages do not match')
for path in paths:
    doc=Document(path);doc.feed(path.read_text());pages[path.resolve()]=doc
    if doc.headings!=1: errors.append(f'{path.name}: expected one h1, got {doc.headings}')
    language = 'en' if path.parent == ROOT / 'en' else 'de'
    if doc.lang!=language: errors.append(f'{path}: expected language {language}')
    if not doc.description: errors.append(f'{path.name}: missing description')
for path,doc in pages.items():
    for url in doc.urls:
        parsed=urlparse(url)
        if parsed.scheme or parsed.netloc: continue
        if parsed.path.startswith('/'): errors.append(f'{path.name}: root-relative URL breaks project Pages: {url}');continue
        target=(path.parent/unquote(parsed.path)).resolve() if parsed.path else path
        if not target.is_file(): errors.append(f'{path.name}: missing {url}');continue
        if parsed.fragment and target in pages and parsed.fragment not in pages[target].ids:
            errors.append(f'{path.name}: missing fragment {url}')
for path in (ROOT/'assets/js').glob('*.js'):
    for specifier in re.findall(r'''(?:from\s*|import\s*\()\s*['"](\.[^'"]+)['"]''',path.read_text()):
        if not (path.parent/specifier).resolve().is_file(): errors.append(f'{path.name}: missing module {specifier}')
if errors:
    print('\n'.join(errors));sys.exit(1)
print(f'PASS: {len(pages)} pages, local links, fragments, module imports, language, metadata and image alternatives.')
