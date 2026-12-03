"""Wikimedia Commons から 実写写真の候補を集める／選んだ写真を アプリ用に 書き出す。

使い方（manabi フォルダで。Pillow が必要: pip install pillow）
  1) 候補を集める:   python3 tools/fetch_photos.py search  <作業フォルダ>
       → <作業フォルダ>/cand/<key>_<n>.jpg と cand.json（各候補の作者・ライセンス）
  2) 目で見て選ぶ:   <作業フォルダ>/pick.json に {"dog": 2, "cat": 0, ...}（候補番号。使わない物は null）
  3) 書き出す:       python3 tools/fetch_photos.py build  <作業フォルダ>
       → img/photos/<key>.jpg（正方形 360px）と data/photos.js（出典の一覧）

使うライセンス: CC0・パブリックドメイン・CC BY・CC BY-SA（作者名とライセンスをアプリの「しゃしんの でどころ」に表示する）
通信: commons.wikimedia.org（ふつうの検索ページと ファイルの説明ページ。API は 混雑で ことわられる ことが 多いので 使わない）と
      upload.wikimedia.org（500px の 縮小画像。とれない ときだけ 元の画像）。commons へは 6秒に1回まで、ことわられたら 1分以上 待つ。
      とちゅうで 止めても、もう一度 実行すると 取れていない ものの つづきから 取る。
"""
import html
import io
import json
import os
import re
import sys
import time
import urllib.parse
import urllib.request

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
UA = 'ManabiNoMori-edu-app/1.0 (educational photo selection; low volume)'
OK_LICENSE = re.compile(r'^(CC0|Public domain|PD|CC BY(-SA)? [0-9.]+|CC BY(-SA)?)', re.I)
N_CAND = 3
WAIT = 6  # commons.wikimedia.org への 通信の あいだを あける 秒数（混雑で ことわられやすいので ゆっくり）


SEARCH = 'https://commons.wikimedia.org/w/index.php'
PAGE = 'https://commons.wikimedia.org/wiki/'


def get(url, tries=6):
    for i in range(tries):
        try:
            req = urllib.request.Request(url, headers={'User-Agent': UA})
            with urllib.request.urlopen(req, timeout=60) as r:
                return r.read()
        except urllib.error.HTTPError as e:
            if e.code in (429, 503):
                print('  待ち %d秒（%d）: %s' % (60 * (i + 1), e.code, url[:100]), file=sys.stderr, flush=True)
                time.sleep(60 * (i + 1))
                continue
            raise
        except Exception as e:
            print('  やりなおし（%s）: %s' % (type(e).__name__, url[:100]), file=sys.stderr, flush=True)
            time.sleep(5 * (i + 1))
    raise RuntimeError('取得できませんでした: ' + url)


def thumb_url(orig, w):
    """upload.wikimedia.org の 元画像 URL → 決まった大きさの 縮小画像 URL（例 500px）"""
    m = re.match(r'(https://upload\.wikimedia\.org/wikipedia/commons)/(\w/\w\w)/(.+)$', orig)
    return '%s/thumb/%s/%s/%dpx-%s' % (m.group(1), m.group(2), m.group(3), w, m.group(3)) if m else orig


def strip_html(s):
    s = html.unescape(re.sub(r'<[^>]+>', ' ', s or ''))
    return re.sub(r'\s+', ' ', s).strip()


def license_url(short):
    """ライセンスの 短い名前から 本文の URL を 決める（CC0 / CC BY / CC BY-SA）"""
    if short.upper().startswith('CC0'):
        return 'https://creativecommons.org/publicdomain/zero/1.0/'
    m = re.match(r'CC (BY(?:-SA)?) (\d\.\d)(?: ([a-z]{2}))?', short, re.I)
    if m:
        return 'https://creativecommons.org/licenses/%s/%s/%s' % (m.group(1).lower(), m.group(2), (m.group(3).lower() + '/') if m.group(3) else '')
    return ''


def search_titles(q):
    """Commons の ふつうの 検索ページ（ファイル名前空間）から 候補の 名前と 大きさを 読む"""
    url = SEARCH + '?' + urllib.parse.urlencode({'search': q, 'title': 'Special:Search', 'profile': 'advanced', 'fulltext': 1, 'ns6': 1, 'limit': 40})
    s = get(url).decode('utf-8')
    out = []
    for blk in s.split('<li class="mw-search-result mw-search-result-ns-6">')[1:]:
        t = re.search(r'title="(File:[^"]+)"', blk)
        wh = re.search(r'data-file-width="(\d+)" data-file-height="(\d+)"', blk)
        sz = re.search(r'\(([\d.,]+) (KB|MB|bytes)\)\)', blk)
        if not (t and wh):
            continue
        w, h = int(wh.group(1)), int(wh.group(2))
        size = 0
        if sz:
            v = float(sz.group(1).replace(',', ''))
            size = v * (1024 if sz.group(2) == 'KB' else 1024 * 1024 if sz.group(2) == 'MB' else 1)
        out.append({'title': html.unescape(t.group(1)), 'w': w, 'h': h, 'size': size})
    return out


def file_info(title):
    """ファイルの 説明ページから ライセンス・作者・元の画像の URL を 読む"""
    page = PAGE + urllib.parse.quote(title.replace(' ', '_'), safe=':/')
    s = get(page).decode('utf-8').replace('&#95;', '_')
    shorts = [strip_html(x) for x in re.findall(r'<span class="licensetpl_short"[^>]*>(.*?)</span>', s, re.S)]
    lic = next((x for x in shorts if OK_LICENSE.match(x)), None)
    attr = re.search(r'<span class="licensetpl_attr"[^>]*>(.*?)</span>', s, re.S)
    aut = re.search(r'id="fileinfotpl_aut"[^>]*>.*?</td>\s*<td[^>]*>(.*?)</td>', s, re.S)
    artist = strip_html(attr.group(1)) if attr else (strip_html(aut.group(1)) if aut else '')
    orig = re.search(r'href="(https://upload\.wikimedia\.org/wikipedia/commons/[^"?]+)\?[^"]*utm_content=original"', s)
    mime = re.search(r'MIME type: <span class="mime-type">([^<]+)</span>', s)
    return {'page': page, 'license': lic, 'all_licenses': shorts, 'artist': artist[:160], 'orig': orig.group(1) if orig else None,
            'mime': mime.group(1) if mime else ''}


def search(work):
    from PIL import Image
    man = json.load(open(os.path.join(HERE, 'tools', 'photos_manifest.json'), encoding='utf-8'))['items']
    os.makedirs(os.path.join(work, 'cand'), exist_ok=True)
    os.makedirs(os.path.join(work, 'big'), exist_ok=True)
    out_path = os.path.join(work, 'cand.json')
    cand = json.load(open(out_path, encoding='utf-8')) if os.path.exists(out_path) else {}
    for it in man:
        if it['key'] in cand:
            continue
        q = it['q'] + ' filetype:bitmap -drawing -illustration -map -diagram -logo -icon -cartoon -clipart'
        try:
            hits = search_titles(q)
        except RuntimeError as e:
            print(it['key'], 'とばす（あとで もう一度 実行すると つづきから）:', e, flush=True)
            continue
        time.sleep(WAIT)
        picks, looked = [], 0
        for c in hits:
            if len(picks) >= N_CAND or looked >= 8:
                break
            if not re.search(r'\.(jpe?g|png)$', c['title'], re.I):
                continue
            if c['w'] < 500 or c['h'] < 400 or not (0.55 <= c['w'] / max(c['h'], 1) <= 1.9) or c['size'] > 7_000_000:
                continue
            looked += 1
            try:
                info = file_info(c['title'])
            except RuntimeError:
                continue
            time.sleep(WAIT)
            if not info['license'] or not info['orig'] or info['mime'] not in ('image/jpeg', 'image/png'):
                continue
            needs_name = re.match(r'CC BY', info['license'], re.I)
            if needs_name and not info['artist']:
                continue  # 作者名を 表示できない CC BY は 使わない
            c.update(info)
            c['license_url'] = license_url(info['license'])
            c['artist'] = info['artist'] or '（パブリックドメイン）'
            n = len(picks)
            # サムネイルは 混んでいると ことわられるので、元の画像を とって ここで 小さく する
            # 元の画像は 混雑で ことわられやすい（retry-after 600秒）ので、決まった大きさ（500px）の 縮小画像を とる
            raw = None
            first = 500 if c['h'] >= c['w'] * 0.72 else 960  # 横長は 短い辺が 360px 以上に なる 大きさで
            for u in (thumb_url(c['orig'], first), thumb_url(c['orig'], 960), c['orig']):
                try:
                    raw = get(u, tries=3)
                    break
                except (RuntimeError, urllib.error.HTTPError):
                    continue
            if raw is None:
                continue
            time.sleep(1.5)
            im = Image.open(io.BytesIO(raw))
            im.draft('RGB', (1200, 1200))
            im = im.convert('RGB')
            im.thumbnail((800, 800))
            im.save(os.path.join(work, 'big', '%s_%d.jpg' % (it['key'], n)), quality=88)
            im.thumbnail((330, 330))
            im.save(os.path.join(work, 'cand', '%s_%d.jpg' % (it['key'], n)), quality=80)
            picks.append(c)
        cand[it['key']] = picks
        json.dump(cand, open(out_path, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
        print(it['key'], len(picks), flush=True)


def build(work):
    from PIL import Image
    man = {it['key']: it for it in json.load(open(os.path.join(HERE, 'tools', 'photos_manifest.json'), encoding='utf-8'))['items']}
    cand = json.load(open(os.path.join(work, 'cand.json'), encoding='utf-8'))
    pick = json.load(open(os.path.join(work, 'pick.json'), encoding='utf-8'))
    od = os.path.join(HERE, 'img', 'photos')
    os.makedirs(od, exist_ok=True)
    credits = {}
    for key, n in pick.items():
        if n is None:
            continue
        c = cand[key][n]
        im = Image.open(os.path.join(work, 'big', '%s_%d.jpg' % (key, n))).convert('RGB')
        w, h = im.size
        s = min(w, h)
        im = im.crop(((w - s) // 2, (h - s) // 2, (w - s) // 2 + s, (h - s) // 2 + s)).resize((360, 360), Image.LANCZOS)
        im.save(os.path.join(od, key + '.jpg'), quality=78, optimize=True, progressive=True)
        credits[key] = {'ja': man[key]['ja'], 'title': c['title'].replace('File:', ''), 'artist': c['artist'][:120],
                        'license': c['license'], 'license_url': c['license_url'], 'page': c['page']}
        print('build', key, flush=True)
    js = ('/* まなびのもり 写真の出典（tools/fetch_photos.py で自動生成。直接編集しない）\n'
          ' * 写真は Wikimedia Commons より。正方形に切り抜き・縮小して使用。 */\n'
          'window.MANABI_PHOTOS = ' + json.dumps(credits, ensure_ascii=False, indent=1) + ';\n')
    open(os.path.join(HERE, 'data', 'photos.js'), 'w', encoding='utf-8').write(js)
    print('photos:', len(credits))


if __name__ == '__main__':
    if len(sys.argv) < 3 or sys.argv[1] not in ('search', 'build'):
        sys.exit(__doc__)
    (search if sys.argv[1] == 'search' else build)(sys.argv[2])
