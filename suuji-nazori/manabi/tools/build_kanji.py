"""漢字の例語データ（tools/kanji_words.tsv）を確かめて、data/kanji.js を作る。

使い方（manabi フォルダで）:
    python3 tools/build_kanji.py          # 確認だけ
    python3 tools/build_kanji.py --write  # 確認して data/kanji.js を書き出す

必要なもの: pip install fugashi unidic-lite （読みの照合に使う形態素解析辞書 UniDic）

確かめること
  1. 学年別漢字配当表（tools/kanji_grades.json・1026字）の全字に、例語がちょうど1つある
  2. 例語にその漢字が入っている
  3. 例語の中の ほかの漢字も、その学年までに習う漢字である
  4. 読みが ひらがな だけ
  5. 読みが UniDic の読みと一致する（一致しないものは、下の VERIFIED_BY_HAND に理由つきで書いたものだけ通す）
誤答（まちがいの選択肢）
  - 読み: 同じ学年の ほかの例語の読み（送りがなの形が同じものを優先）
  - 書き: 例語の その漢字を「形のにた漢字」に入れかえた語。入れかえた語の読みが正解と同じになるものは除く
"""
import json
import os
import random
import re
import sys
import unicodedata

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TSV = os.path.join(HERE, 'tools', 'kanji_words.tsv')
GRADES = os.path.join(HERE, 'tools', 'kanji_grades.json')
OUT = os.path.join(HERE, 'data', 'kanji.js')

# UniDic の読みと ちがうが、辞書で正しいと確かめたもの（語: 理由）
VERIFIED_BY_HAND = {
    '四つ': 'よっつ。UniDic は数字を1字ずつ読む',
    '八つ': 'やっつ。UniDic は数字を1字ずつ読む',
    '六つ': 'むっつ。UniDic は数字を1字ずつ読む',
    '一回': 'いっかい。UniDic は「いち」+「かい」とつなぐだけで、つまる音にならない',
    '一丁目': 'いっちょうめ。同上',
    '一等': 'いっとう。同上',
    '一兆': 'いっちょう。同上',
    '一個': 'いっこ。同上',
    '一冊': 'いっさつ。同上',
    '日曜日': 'にちようび。UniDic は語ごとに読むので「び」に にごらない',
    '誕生日': 'たんじょうび。同上',
    '丸い': 'まるい。UniDic の区切りの誤り',
    '深い': 'ふかい。UniDic が「ぶかい」（にごる形）を返す誤り',
    '箱': 'はこ。UniDic が「ばこ」（にごる形）を返す誤り',
    '水道管': 'すいどうかん。UniDic の区切りの誤り（水/道管）',
    '言う': 'いう。UniDic の読みは発音（ゆう）。書き表すときは「いう」',
    '私': 'わたし（わたくし とも読む）。同じ学年の誤答に「わたくし」は出ない',
}

# 形がにている漢字（書きの誤答に使う）
SIMILAR = [
    '休体本木末未', '土士王玉主', '日目白百自', '大犬太天夫', '人入八', '千干午牛', '力刀万方',
    '右石左在', '間問聞門開閉関', '晴清静精', '持待特時詩', '鳥島鳴', '矢失先', '理里黒', '衣表',
    '祭察際', '健建', '練連', '復後腹複', '識織職', '績積責', '提題', '勤動働', '準進', '象像',
    '均坂', '拾捨', '低底', '官管館', '帳張', '線級緑綿練', '貨貸資', '栄営労', '険検験',
    '往住注柱主', '想相箱', '季委', '刊干', '治始台', '測側則', '輪論輸', '今令会', '貝見具',
    '名各', '古右', '才寸', '字学', '校交', '町村', '林森', '雨雪雲電', '花化', '草早', '気汽',
    '円内肉', '生星', '青晴清', '夕名多', '田由申', '正止', '立位', '歩走', '親新', '読続売',
    '話語詩', '教数', '頭頂', '弟第', '姉妹', '遠園', '海毎梅', '絵給', '計針', '記紀起',
    '社神', '首道', '帰婦', '近遠', '京高', '兄見', '原源願', '考老孝', '谷容浴', '細紙組',
    '市布', '室屋', '秋私', '週調', '書昼', '場湯陽', '食飯飲館', '心必', '池地他', '知短',
    '茶答', '長張帳', '朝潮', '直真植', '通痛', '店点庭', '刀切', '冬終', '同洞', '馬駅',
    '買員貨', '半羊', '番畑', '分公', '米来', '北比', '明朝', '毛手', '夜液', '野予', '友反支',
    '用角', '暑署', '寒寄', '悪思', '安案', '暗音', '医区', '育肯', '院完', '泳永', '温湯',
    '荷何', '界介', '階陛', '漢難', '岸炭', '期旗', '客各', '急争', '球救求', '橋根', '業葉',
    '局届', '銀根', '苦若', '軽経', '血皿', '決快', '研形', '県具', '湖胡', '向回', '幸辛',
    '港巷', '号考', '使便', '始治', '指持', '歯止', '次欠', '事争', '式試', '実宝', '写字',
    '者暑', '取最', '酒油', '受愛', '州川', '終冬', '習羽', '集進', '住往', '重動', '宿宮',
    '所新', '助組', '昭照', '消清', '商適', '章意', '勝券', '乗垂', '植直', '申神', '身射',
    '深探', '世些', '整敷', '昔借', '全金', '送関', '息鼻', '速束', '族旗', '打灯', '対付',
    '代伐', '題提', '炭岸', '短豆', '談話', '着差', '注柱', '丁町', '調週', '追退', '定走',
    '笛由', '鉄失', '転伝', '都部', '度席', '投役', '豆頭', '湯場', '登発', '等待', '童重',
    '農豊', '波皮', '配酒', '倍部', '箱相', '畑畠', '発登', '坂板反', '悲非', '美羊', '筆書',
    '氷水永', '秒少', '病痛', '品口', '負員', '服報', '福副', '物牛', '平半', '返反', '勉免',
    '放方', '味未', '命令', '面画', '役投', '薬楽', '油由', '有右', '遊旅', '洋羊', '葉業',
    '様横', '落洛', '流旅', '両雨', '緑録', '礼札', '列例', '路略', '和私',
]


def to_hira(s):
    return ''.join(chr(ord(c) - 0x60) if 'ァ' <= c <= 'ヶ' else c for c in s)


def is_kanji(c):
    return 'CJK UNIFIED' in unicodedata.name(c, '') or c == '々'


def load():
    grades = json.load(open(GRADES, encoding='utf-8'))
    gmap = {}
    for g, chars in grades.items():
        for c in chars:
            gmap[c] = int(g)
    rows = []
    for ln, line in enumerate(open(TSV, encoding='utf-8'), 1):
        line = line.rstrip('\n')
        if not line or line.startswith('#'):
            continue
        parts = line.split('\t')
        if len(parts) != 4:
            sys.exit(f'{ln}行目: 列の数が4ではありません: {line}')
        g, k, w, y = parts
        rows.append({'g': int(g), 'k': k, 'w': w, 'y': y, 'ln': ln})
    return grades, gmap, rows


def main():
    write = '--write' in sys.argv
    import fugashi
    tagger = fugashi.Tagger()

    def reading(word):
        out = []
        for t in tagger(word):
            kana = getattr(t.feature, 'kana', None)
            if not kana or kana == '*':
                kana = t.surface
            out.append(to_hira(kana))
        return ''.join(out)

    grades, gmap, rows = load()
    errors, warns = [], []
    seen = {}
    for r in rows:
        if r['k'] in seen:
            errors.append(f"{r['ln']}行目 {r['k']}: 2回目の登録（{seen[r['k']]}行目にもある）")
        seen[r['k']] = r['ln']
        if gmap.get(r['k']) != r['g']:
            errors.append(f"{r['ln']}行目 {r['k']}: 学年が配当表と合わない（配当表 {gmap.get(r['k'])}年）")
        if r['k'] not in r['w']:
            errors.append(f"{r['ln']}行目 {r['k']}: 例語「{r['w']}」に その漢字がない")
        for c in r['w']:
            if is_kanji(c) and c != '々' and (c not in gmap or gmap[c] > r['g']):
                errors.append(f"{r['ln']}行目 {r['k']}: 例語「{r['w']}」の「{c}」は {gmap.get(c, '配当表にない')}年の漢字")
        if not re.fullmatch(r'[ぁ-ゖー]+', r['y']):
            errors.append(f"{r['ln']}行目 {r['k']}: 読み「{r['y']}」が ひらがな だけではない")
        u = reading(r['w'])
        r['unidic'] = u
        if u != r['y']:
            if r['w'] in VERIFIED_BY_HAND:
                warns.append(f"{r['w']}: UniDic「{u}」・登録「{r['y']}」→ 手で確認済み（{VERIFIED_BY_HAND[r['w']]}）")
            else:
                errors.append(f"{r['ln']}行目 {r['k']}: 「{r['w']}」の読み 登録「{r['y']}」・UniDic「{u}」")
    missing = [c for g in grades.values() for c in g if c not in seen]
    for c in missing:
        errors.append(f'{c}（{gmap[c]}年）の例語がない')

    for w in warns:
        print('注意:', w)
    if errors:
        print(f'\n問題 {len(errors)} 件:')
        for e in errors:
            print(' ', e)
        sys.exit(1)
    print(f'確認OK: {len(rows)}字（' + ' / '.join(f'{g}年 {len(v)}字' for g, v in grades.items()) + '）')

    # ---------- 誤答をつくる ----------
    rnd = random.Random(20261129)
    sim = {}
    for grp in SIMILAR:
        for c in grp:
            sim.setdefault(c, [])
            sim[c] += [x for x in grp if x != c and x not in sim[c]]
    by_grade = {}
    for r in rows:
        by_grade.setdefault(r['g'], []).append(r)
    out = {}
    for g, items in sorted(by_grade.items()):
        lst = []
        for r in items:
            tail = re.sub(r'^.*[^ぁ-ゖ]', '', r['w'])  # 送りがな（例語の最後の ひらがな部分）
            # 読みの誤答
            cands = [x['y'] for x in items if x is not r and x['y'] != r['y']]
            same_tail = [y for y in cands if tail and y.endswith(tail) and abs(len(y) - len(r['y'])) <= 1]
            same_len = [y for y in cands if abs(len(y) - len(r['y'])) <= 1 and y not in same_tail]
            rnd.shuffle(same_tail)
            rnd.shuffle(same_len)
            rest = [y for y in cands if y not in same_tail and y not in same_len]
            rnd.shuffle(rest)
            read_d = []
            for y in same_tail + same_len + rest:
                if y not in read_d:
                    read_d.append(y)
                if len(read_d) >= 6:
                    break
            # 書きの誤答（その漢字を形のにた漢字に入れかえる）
            pool = [c for c in sim.get(r['k'], []) if c in gmap and gmap[c] <= g]
            others = [x['k'] for x in items if x['k'] != r['k']]
            rnd.shuffle(others)
            write_d = []
            for c in pool + others:
                if c in r['w']:
                    continue  # 例語に もともと入っている漢字（「討討」のようになる）は使わない
                cand = r['w'].replace(r['k'], c)
                if cand == r['w'] or cand in write_d:
                    continue
                if reading(cand) == r['y']:
                    continue  # 同じ読みになる語は 正解がふたつに なるので使わない
                if any(x['w'] == cand and x['y'] == r['y'] for x in rows):
                    continue
                write_d.append(cand)
                if len(write_d) >= 5:
                    break
            if len(read_d) < 3 or len(write_d) < 3:
                sys.exit(f"{r['k']}: 誤答が足りない")
            lst.append([r['k'], r['w'], r['y'], read_d, write_d])
        out[str(g)] = lst
    if write:
        js = ('/* まなびのもり 漢字データ（tools/build_kanji.py で自動生成。直接編集しない）\n'
              ' * 学年別漢字配当表（小学校学習指導要領 平成29年告示・1026字）の各字に例語1つ。\n'
              ' * [漢字, 例語, 読み, 読みの誤答候補, 書きの誤答候補] */\n'
              'window.MANABI_KANJI = ' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n')
        with open(OUT, 'w', encoding='utf-8') as f:
            f.write(js)
        print('書き出し:', OUT, f'{len(js.encode("utf-8"))} バイト')


if __name__ == '__main__':
    main()
