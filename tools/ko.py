#!/usr/bin/env python3
"""Build the Korean pages (/ko/...) from the English ones + tools/ko/<page>.json {English: Korean}.
영어 페이지와 번역 파일로 한국어 페이지(/ko/...)를 만든다.

  python3 tools/ko.py            build all pages / 전체 생성
  python3 tools/ko.py list PAGE  numbered segments with no translation yet / 번역이 없는 문장 목록
  python3 tools/ko.py add PAGE FILE   merge "N| Korean" or "N-M|=" lines (numbers from `list`) / 번역 추가

Edit the English page or the JSON, never ko/*.html. A changed English sentence fails the build until
it is translated again; "=" as the translation means "keep the English on purpose".
ko/*.html 은 직접 고치지 않는다. 영어 문장이 바뀌면 다시 번역할 때까지 빌드가 실패한다. "=" 는 일부러 영어로 둔 것."""
import json, os, posixpath, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGES = {'home': '', 'visual': 'visual/', 'about': 'about/', 'header-revamp': 'product/header-revamp/',
         'preorder': 'product/preorder/', 'pdp': 'product/pdp/', 'plp': 'product/plp/', 'ai': 'ai/',
         'atacz-holiday': 'atacz-holiday/', 'kits-bf': 'kits-bf/', 'kits-invest': 'kits-invest/', 'others': 'others/',
         'god-of-war': 'god-of-war/'}
SITE = 'https://hannnnnnnnnnnn.github.io/portfolio/'
FONTS = 'https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css'
INLINE = {'strong', 'em', 'b', 'i', 'code', 'br', 'sup', 'sub', 'a'}
SKIP = ('script', 'style', 'svg', 'pre')
ATTR = re.compile(r'(\s(?:alt|aria-label|data-label)=")([^"]*[A-Za-z][^"]*)(")')
META = re.compile(r'(<meta (?:name="description"|property="og:(?:title|description|image:alt)") content=")([^"]*)(")')
TOKEN = re.compile(r'(?s)(<!--.*?-->|<(?:%s)\b.*?</(?:%s)>|<[^>]+>)' % ('|'.join(SKIP), '|'.join(SKIP)))


def translate(html, tr):
    """Run tr(text) over every translatable run of the page. / 번역 대상 문장마다 tr 을 부른다."""
    out, run = [], []

    def flush():
        s = ''.join(run); run.clear()
        # peel tags that wrap the whole run / 문장 전체를 감싼 태그는 벗긴다
        m = re.match(r'(?s)^((?:\s|<(?!br)[a-z][^>]*>)*)(.*?)((?:\s|</[^>]+>)*)$', s)
        pre, body, post = m.groups()
        while len(re.findall(r'<(?!br|/)', pre)) != len(re.findall('</', post)) or \
                len(re.findall(r'<(?!br|/)', body)) != len(re.findall('</', body)):
            # unbalanced: give the outermost-inner tag back to the body / 짝이 안 맞으면 되돌린다
            if len(re.findall(r'<(?!br|/)', pre)) >= len(re.findall('</', post)) and '<' in pre:
                i = pre.rindex('<'); body, pre = pre[i:] + body, pre[:i]
            elif '>' in post:
                i = post.index('>') + 1; body, post = body + post[:i], post[i:]
            else: break  # an inline tag split by a <span>; the run keeps its stray tag / span 이 끼어 갈라진 인라인 태그
        text = re.sub(r'(<[^>]+>)|&[a-z#0-9]+;', '', body)
        out.append(pre + (tr(re.sub(r'\s+', ' ', body)) if re.search('[A-Za-z]', text) else body) + post)

    for tok in TOKEN.split(html):
        if not tok: continue
        if tok[0] != '<': run.append(tok); continue
        name = re.match(r'</?([a-z0-9]*)', tok).group(1)
        inline = name in INLINE and not (name == 'a' and tok[1] != '/' and 'class=' in tok)
        if name == 'a' and tok[1] == '/': inline = any(t.startswith('<a ') for t in run)
        if inline: run.append(tok)
        else: flush(); out.append(tok)
    flush()
    html = ''.join(out)
    sub = lambda m: m[1] + tr(m[2]) + m[3]
    return META.sub(sub, ATTR.sub(sub, html))


def load(page):
    path = f'{ROOT}/tools/ko/{page}.json'
    common = json.load(open(f'{ROOT}/tools/ko/common.json', encoding='utf8')) if os.path.exists(f'{ROOT}/tools/ko/common.json') else {}
    own = json.load(open(path, encoding='utf8')) if os.path.exists(path) else {}
    return common, own


def source(page):
    return open(f'{ROOT}/{PAGES[page]}index.html', encoding='utf8').read()


def missing(page):
    common, own = load(page); seen = {}
    def tr(s):
        if s not in common and s not in own: seen[s] = 1
        return s
    translate(source(page), tr)
    return list(seen)


def relink(html, d):
    """Point links at the Korean page when there is one, at the English original otherwise. / 한국어 페이지가 있으면 그쪽, 없으면 영어 원본."""
    here = 'ko/' + d
    def fix(m):
        attr, val = m[1], m[2]
        if re.match(r'(https?:|mailto:|data:|#)', val): return m[0]
        path, _, frag = val.partition('#')
        t = posixpath.normpath(posixpath.join('/' + d, path)).lstrip('/')
        if path.endswith('/') or path in ('.', '..'): t = t + '/' if t else ''
        if attr == 'href' and t in PAGES.values(): t = 'ko/' + t
        rel = posixpath.relpath('/' + t, '/' + here)
        if t.endswith('/') or not t: rel += '/'
        return f'{attr}="{rel}{"#" + frag if frag else ""}"'
    html = re.sub(r'\b(href|src|poster)="([^"]+)"', fix, html)
    html = re.sub(r'''url\((['"]?|&quot;)(\.\.?/[^)'"&]+)''', lambda m: f'url({m[1]}' + fix(('', 'src', m[2]))[5:-1], html)
    return re.sub(r'\bsrcset="([^"]+)"', lambda m: 'srcset="' + ', '.join(
        fix(('', 'src', p.split()[0]))[5:-1] + ' ' + ' '.join(p.split()[1:]) for p in m[1].split(',')) + '"', html)


def build():
    bad = 0
    for page, d in PAGES.items():
        miss = missing(page)
        if miss:
            bad += len(miss); print(f'{page}: {len(miss)} untranslated'); [print('   ', s[:110]) for s in miss[:8]]; continue
        common, own = load(page); tm = {**common, **own}
        html = translate(source(page), lambda s: s if tm[s] == '=' else tm[s])
        # the "Read with" prompts ask for a Korean answer / AI 버튼은 한국어 답변을 요청한다
        html = html.replace('Under%20300%20words.', 'Under%20300%20words.%20Answer%20in%20Korean.')
        html = html.replace('<html lang="en">', '<html lang="ko">')
        html = relink(html, d)
        # only the Korean pages carry a language link; English does not advertise /ko/ (Han, 2026-12-29) / 언어 링크는 한국어 페이지에만 넣는다
        back = posixpath.relpath('/' + d, '/ko/' + d) + '/'
        html, n = re.subn(r'(\n *)(</div>\s*</nav>)', lambda m: f'{m[1]}  <a class="link-fade" data-lang href="{back}" lang="en" hreflang="en">EN</a>{m[1]}{m[2]}', html, count=1)
        assert n == 1, f'{page}: no <nav> to put the EN link in'
        html = html.replace(f'content="{SITE}{d}"', f'content="{SITE}ko/{d}"')
        html = re.sub(r'<link rel="canonical"[^>]*>', f'<link rel="canonical" href="{SITE}ko/{d}">', html)
        css = posixpath.relpath('/css/ko.css', '/ko/' + d)
        html = html.replace('<script>document.documentElement', f'<link rel="stylesheet" href="{FONTS}">\n<link rel="stylesheet" href="{css}">\n<script>document.documentElement', 1)
        html = html.replace('<!doctype html>\n', f'<!doctype html>\n<!-- Generated by tools/ko.py from /{d}index.html. Do not edit. / 자동 생성 파일, 직접 고치지 말 것 -->\n', 1)
        os.makedirs(f'{ROOT}/ko/{d}', exist_ok=True)
        open(f'{ROOT}/ko/{d}index.html', 'w', encoding='utf8').write(html)
        print(f'ko/{d}index.html')
    sys.exit(1 if bad else 0)


if __name__ == '__main__':
    a = sys.argv[1:]
    if not a: build()
    elif a[0] == 'list':
        for i, s in enumerate(missing(a[1])): print(f'{i}| {s}')
    elif a[0] == 'add':
        miss = missing(a[1]) if a[1] in PAGES else missing('home')
        path = f'{ROOT}/tools/ko/{a[1]}.json'
        own = json.load(open(path, encoding='utf8')) if os.path.exists(path) else {}
        for line in open(a[2], encoding='utf8'):
            if line.strip():
                n, _, ko = line.rstrip('\n').partition('|'); lo, _, hi = n.partition('-')
                for i in range(int(lo), int(hi or lo) + 1): own[miss[i]] = ko.strip()
        json.dump(own, open(path, 'w', encoding='utf8'), ensure_ascii=False, indent=1)
        print(len(own), 'segments;', len(missing(a[1])) if a[1] in PAGES else '', 'left')
