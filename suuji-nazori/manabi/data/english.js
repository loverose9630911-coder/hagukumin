/* まなびのもり 英語（1〜6年）
 * 学校の英語は3年から（3・4年 外国語活動、5・6年 外国語）。1・2年は入門として アルファベット・身近な単語。
 * 英単語・英文は英語の声（en-US）で読み上げる。
 * 出し方：絵→英語 / 英語を聞いて絵 / 英語→意味 / 意味→英語 / 文の穴うめ */
(function () {
  'use strict';
  var M = window.MANABI;
  var DG = M.dg;
  // ことばの じゅんばんの 図：ch = [[英語, 日本語, 色]...]、jo = 日本語の順
  function wo(ch, jo) { return DG.wordOrder(ch, jo); }

  /* ================= 共通 ================= */
  function pic(e) { return '<span class="pic">' + e + '</span>'; }
  function en(s) { return '<span class="en">' + s + '</span>'; }
  function mk(r, o) {
    var c = M.makeChoices(o.ans, o.wrong, r);
    return { q: o.q, say: o.say, fig: o.fig, choices: c.choices, answer: c.answer, explain: o.explain, key: o.key,
      ansSay: o.ansSay, ansLang: o.ansLang, okSay: o.okSay, check: o.check, wide: o.wide, explainFig: o.ef };
  }
  function jaPlain(s) { return M.plain(s); }
  // 写真（data/photos.js に 出典つきで ある もの）が あれば 絵文字の かわりに 使う。key は 英語から きめる
  function photoize(list, keyOf) {
    list.forEach(function (it) { var k = keyOf(it); it.emoji = it.pic; if (k) it.pic = M.photo(k, it.pic, M.plain(it.ja || '')); });
    return list;
  }
  var bare = function (s) { return s.replace(/^(an?|the) /, ''); };

  // 単語（items: {en, ja, pic}）。modes: pic2en / hear2pic / en2ja / ja2en
  function vocab(items, modes, opt) {
    opt = opt || {};
    var picQ = opt.picQ || 'この えは えいごで なんと いう？', hearQ = opt.hearQ || 'えいごを きいて、あう えを えらぼう。';
    return function (r) {
      var it = r.pick(items), mode = r.pick(modes);
      var pool = items.filter(function (x) { return x !== it && (mode.indexOf('pic') < 0 || x.pic); });
      if (mode.indexOf('pic') >= 0 && !it.pic) mode = 'ja2en';
      var others = r.shuffle(pool);
      var chk = { t: 'vocab', en: it.en, mode: mode };
      var ok = [[it.en, 'en']];
      var ef = opt.ef ? opt.ef(it) : DG.link(it.pic || '', '<span class="en">' + it.en + '</span>', it.ja);
      if (mode === 'pic2en') return mk(r, { q: picQ, fig: M.fig.big(it.pic, 'emoji'), ans: en(it.en),
        wrong: others.map(function (x) { return en(x.en); }), explain: (it.emoji || it.pic) + ' は 「' + it.en + '」（' + it.ja + '）。', key: 'p' + it.en,
        ansSay: it.en, ansLang: 'en', okSay: ok, check: chk, ef: ef });
      if (mode === 'hear2pic') return mk(r, { q: hearQ, say: [[hearQ, 'ja'], [it.en, 'en']],
        fig: M.fig.big('🎧', 'emoji'), ans: pic(it.pic), wrong: others.map(function (x) { return pic(x.pic); }),
        explain: '「' + it.en + '」は ' + it.ja + '。', key: 'h' + it.en, ansSay: it.en, ansLang: 'en', okSay: ok, check: chk, ef: ef });
      if (mode === 'en2ja') return mk(r, { q: 'この えいごの いみは？', say: [['この えいごの いみは？', 'ja'], [it.en, 'en']], fig: M.fig.big(it.en, 'en'),
        ans: it.ja, wrong: others.map(function (x) { return x.ja; }), explain: '「' + it.en + '」は ' + it.ja + '。', key: 'e' + it.en, okSay: ok, check: chk, ef: ef });
      return mk(r, { q: '「' + it.ja + '」は えいごで なんと いう？', ans: en(it.en), wrong: others.map(function (x) { return en(x.en); }),
        explain: it.ja + 'は 「' + it.en + '」。', key: 'j' + it.en, ansSay: it.en, ansLang: 'en', okSay: ok, check: chk, ef: ef });
    };
  }
  // 文（items: {ja, en, w?: [まちがいの英文], q?: 出題文}）。modes: ja2en / en2ja
  function phrases(items, modes) {
    return function (r) {
      var it = r.pick(items), mode = r.pick(modes);
      var others = r.shuffle(items.filter(function (x) { return x !== it; }));
      var ok = [[it.en, 'en']], chk = { t: 'phrase', en: it.en, mode: mode }, ef = it.ef || (it.ch ? wo(it.ch, it.jo) : undefined);
      if (mode === 'en2ja') return mk(r, { q: 'この えいごの いみは？', say: [['この えいごの いみは？', 'ja'], [it.en, 'en']], fig: M.fig.big(it.en, 'en'),
        ans: it.ja, wrong: it.wj ? r.shuffle(it.wj) : others.map(function (x) { return x.ja; }), explain: '「' + it.en + '」は 「' + it.ja + '」。', key: 'e' + it.en, okSay: ok, check: chk, wide: true, ef: ef });
      var wr = (it.w ? r.shuffle(it.w) : []).concat(others.map(function (x) { return x.en; })).map(en);
      return mk(r, { q: it.q || '「' + it.ja + '」を えいごで いうと？', ans: en(it.en), wrong: wr,
        explain: '「' + it.ja + '」は 「' + it.en + '」。', key: 'j' + it.en, ansSay: it.en, ansLang: 'en', okSay: ok, check: chk, wide: true, ef: ef });
    };
  }
  // 穴うめ（items: {s: 'I ___ to the sea.', a: 'went', w: [...], ja}）
  function fill(items) {
    return function (r) {
      var it = r.pick(items), full = it.s.replace('___', it.a);
      return mk(r, { q: '＿＿に はいる ことばは？<br><small>（' + it.ja + '）</small>', say: [['あなに はいる ことばは？', 'ja']],
        fig: M.fig.big(it.s.replace('___', '<u class="blank">　　　</u>'), 'en'), ans: en(it.a), wrong: it.w.map(en),
        explain: '「' + full + '」（' + it.ja + '）', key: 'f' + it.s, ansSay: full, ansLang: 'en', okSay: [[full, 'en']], check: { t: 'fill', a: it.a, w: it.w },
        ef: DG.timeline(0, it.w[0] + ' → ' + it.a) });
    };
  }
  function mix(gens) { return function (r) { return r.pick(gens).call(this, r); }; }

  /* ================= 1年 ================= */
  var ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
  var LETTER_SAY = { A: 'ay', B: 'bee', C: 'see', D: 'dee', E: 'ee', F: 'ef', G: 'jee', H: 'aitch', I: 'eye', J: 'jay', K: 'kay', L: 'el', M: 'em',
    N: 'en', O: 'oh', P: 'pee', Q: 'cue', R: 'ar', S: 'ess', T: 'tee', U: 'you', V: 'vee', W: 'double you', X: 'ex', Y: 'why', Z: 'zee' };
  // まちがえやすい文字（形が にている）
  var LOOK = { b: ['d', 'p', 'q'], d: ['b', 'p', 'q'], p: ['q', 'b', 'd'], q: ['p', 'g', 'd'], m: ['n', 'w', 'h'], n: ['m', 'h', 'u'],
    u: ['n', 'v', 'w'], h: ['n', 'b', 'k'], i: ['j', 'l', 't'], j: ['i', 'g', 'y'], g: ['q', 'j', 'y'], a: ['d', 'o', 'e'], e: ['c', 'a', 'o'],
    f: ['t', 'l', 'k'], t: ['f', 'l', 'i'], l: ['i', 't', 'j'], v: ['u', 'w', 'y'], w: ['m', 'v', 'u'], y: ['g', 'v', 'j'], c: ['e', 'o', 'a'],
    o: ['c', 'a', 'e'], r: ['n', 'v', 'f'], s: ['z', 'c', 'e'], z: ['s', 'x', 'n'], x: ['z', 'k', 'y'], k: ['h', 'x', 'l'] };
  function letterUnit(lower) {
    return function (r) {
      var L = r.pick(ABC), l = L.toLowerCase(), mode = r.int(0, 2);
      var near = function (ch) { var i = ABC.indexOf(ch.toUpperCase()); return [ABC[(i + 1) % 26], ABC[(i + 25) % 26], ABC[(i + 2) % 26], ABC[(i + 24) % 26]]; };
      if (!lower) {
        if (mode === 2) { var i = r.int(0, 24);
          return mk(r, { q: '「' + ABC[i] + '」の つぎの もじは？', say: [['この もじの つぎの もじは？', 'ja'], [LETTER_SAY[ABC[i]], 'en']], fig: M.fig.big(ABC[i] + ' → □', 'en xl'),
            ans: en(ABC[i + 1]), wrong: r.shuffle([ABC[(i + 2) % 26], ABC[(i + 25) % 26], ABC[(i + 3) % 26], ABC[(i + 24) % 26]]).map(en),
            explain: 'A B C D E F G … の じゅん。' + ABC[i] + 'の つぎは ' + ABC[i + 1] + '。', key: 'n' + ABC[i], ansSay: LETTER_SAY[ABC[i + 1]], ansLang: 'en', check: { t: 'next', from: ABC[i] }, ef: DG.abc(i, { next: true }) }); }
        return mk(r, { q: 'きこえた もじは どれ？', say: [['きこえた もじは どれ？', 'ja'], [LETTER_SAY[L], 'en']], fig: M.fig.big('🎧', 'emoji'),
          ans: en(L), wrong: r.shuffle(near(L)).map(en), explain: '「' + L + '」は 「' + LETTER_SAY[L] + '」と よむよ。', key: 'h' + L,
          ansSay: LETTER_SAY[L], ansLang: 'en', okSay: [[LETTER_SAY[L], 'en']], check: { t: 'letter', ch: L }, ef: DG.abc(ABC.indexOf(L)) });
      }
      var wl = (LOOK[l] || []).concat(near(l).map(function (x) { return x.toLowerCase(); }));
      var lef = DG.abc(ABC.indexOf(L), { lower: true, note: 'bdpq'.indexOf(l) >= 0 ? 'b・d・p・q は まるが どちらに あるかを みよう' : 'うえが おおもじ、したが こもじ' });
      if (mode === 2 || mode === 1) return mk(r, { q: 'おおもじ「' + L + '」の こもじは どれ？', fig: M.fig.big(L, 'en xl'),
        ans: en(l), wrong: wl.map(en), explain: '「' + L + '」の こもじは 「' + l + '」。' + ('bdpq'.indexOf(l) >= 0 ? 'b・d・p・q は むきに ちゅうい！' : ''),
        key: 'u' + L, ansSay: LETTER_SAY[L], ansLang: 'en', okSay: [[LETTER_SAY[L], 'en']], check: { t: 'letter', ch: l }, ef: lef });
      return mk(r, { q: 'きこえた もじの こもじは どれ？', say: [['きこえた もじの こもじは どれ？', 'ja'], [LETTER_SAY[L], 'en']], fig: M.fig.big('🎧', 'emoji'),
        ans: en(l), wrong: wl.map(en), explain: '「' + LETTER_SAY[L] + '」は 「' + L + '・' + l + '」。', key: 'h' + l,
        ansSay: LETTER_SAY[L], ansLang: 'en', okSay: [[LETTER_SAY[L], 'en']], check: { t: 'letter', ch: l }, ef: lef });
    };
  }

  var COLORS = [
    { en: 'red', ja: 'あか', pic: '🔴' }, { en: 'blue', ja: 'あお', pic: '🔵' }, { en: 'yellow', ja: 'きいろ', pic: '🟡' },
    { en: 'green', ja: 'みどり', pic: '🟢' }, { en: 'orange', ja: 'オレンジ', pic: '🟠' }, { en: 'purple', ja: 'むらさき', pic: '🟣' },
    { en: 'black', ja: 'くろ', pic: '⚫' }, { en: 'white', ja: 'しろ', pic: '⚪' }, { en: 'brown', ja: 'ちゃいろ', pic: '🟤' }, { en: 'pink', ja: 'ピンク', pic: '💗' }
  ];
  var NUM_EN = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten',
    'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];
  // かずの カード：● を 5こずつ ならべて 「いくつ」を 見せる
  function dots(n) { var s = ''; for (var i = 0; i < n; i++) s += (i && i % 5 === 0 ? ' ' : '') + '●'; return '<span class="dots">' + s + '</span>'; }
  var NUMQ = { picQ: 'この かずは えいごで なんと いう？', hearQ: 'えいごを きいて、あう かずを えらぼう。',
    ef: function (it) { return DG.link(dots(+it.ja), '<span class="en">' + it.en + '</span>', it.ja); } };
  function nums(a, b) {
    var out = [];
    for (var i = a; i <= b; i++) out.push({ en: NUM_EN[i], ja: String(i), pic: '<b class="num">' + i + '</b>' });
    return out;
  }

  M.addUnits('english', 1, [
    { id: 'abc1', title: 'アルファベット（おおもじ）', icon: '🔤', gen: letterUnit(false) },
    { id: 'iro', title: 'いろ', icon: '🎨', gen: vocab(COLORS, ['pic2en', 'hear2pic', 'hear2pic'], { picQ: 'この いろは えいごで なんと いう？', hearQ: 'えいごを きいて、あう いろを えらぼう。' }) },
    { id: 'kazu1', title: 'かず（1〜10）', icon: '🔢', gen: vocab(nums(1, 10), ['pic2en', 'hear2pic'], NUMQ) }
  ]);

  /* ================= 2年 ================= */
  var ANIMALS = [
    { en: 'dog', ja: 'いぬ', pic: '🐶' }, { en: 'cat', ja: 'ねこ', pic: '🐱' }, { en: 'rabbit', ja: 'うさぎ', pic: '🐰' },
    { en: 'bear', ja: 'くま', pic: '🐻' }, { en: 'lion', ja: 'ライオン', pic: '🦁' }, { en: 'tiger', ja: 'トラ', pic: '🐯' },
    { en: 'elephant', ja: 'ぞう', pic: '🐘' }, { en: 'monkey', ja: 'さる', pic: '🐵' }, { en: 'panda', ja: 'パンダ', pic: '🐼' },
    { en: 'giraffe', ja: 'キリン', pic: '🦒' }, { en: 'pig', ja: 'ぶた', pic: '🐷' }, { en: 'cow', ja: 'うし', pic: '🐮' },
    { en: 'horse', ja: 'うま', pic: '🐴' }, { en: 'sheep', ja: 'ひつじ', pic: '🐑' }, { en: 'bird', ja: 'とり', pic: '🐦' },
    { en: 'fish', ja: 'さかな', pic: '🐟' }, { en: 'frog', ja: 'かえる', pic: '🐸' }, { en: 'mouse', ja: 'ねずみ', pic: '🐭' },
    { en: 'duck', ja: 'あひる', pic: '🦆' }, { en: 'penguin', ja: 'ペンギン', pic: '🐧' }
  ];
  photoize(ANIMALS, function (it) { return it.en; });
  var FOODS = [
    { en: 'apple', ja: 'りんご', pic: '🍎' }, { en: 'banana', ja: 'バナナ', pic: '🍌' }, { en: 'orange', ja: 'オレンジ', pic: '🍊' },
    { en: 'grapes', ja: 'ぶどう', pic: '🍇' }, { en: 'strawberry', ja: 'いちご', pic: '🍓' }, { en: 'peach', ja: 'もも', pic: '🍑' },
    { en: 'lemon', ja: 'レモン', pic: '🍋' }, { en: 'cherry', ja: 'さくらんぼ', pic: '🍒' }, { en: 'watermelon', ja: 'すいか', pic: '🍉' },
    { en: 'pineapple', ja: 'パイナップル', pic: '🍍' }, { en: 'bread', ja: 'パン', pic: '🍞' }, { en: 'rice', ja: 'ごはん', pic: '🍚' },
    { en: 'egg', ja: 'たまご', pic: '🥚' }, { en: 'milk', ja: 'ぎゅうにゅう', pic: '🥛' }, { en: 'cake', ja: 'ケーキ', pic: '🍰' },
    { en: 'carrot', ja: 'にんじん', pic: '🥕' }, { en: 'tomato', ja: 'トマト', pic: '🍅' }, { en: 'corn', ja: 'とうもろこし', pic: '🌽' },
    { en: 'pizza', ja: 'ピザ', pic: '🍕' }, { en: 'ice cream', ja: 'アイスクリーム', pic: '🍨' }
  ];
  photoize(FOODS, function (it) { return it.en.replace(' ', ''); });
  M.addUnits('english', 2, [
    { id: 'abc2', title: 'アルファベット（こもじ）', icon: '🔡', gen: letterUnit(true) },
    { id: 'doubutsu', title: 'どうぶつ', icon: '🐶', gen: vocab(ANIMALS, ['pic2en', 'hear2pic', 'hear2pic']) },
    { id: 'tabemono', title: 'くだもの・たべもの', icon: '🍎', gen: vocab(FOODS, ['pic2en', 'hear2pic', 'hear2pic']) }
  ]);

  /* ================= 3年 ================= */
  // w: 英語の誤答、wj: 意味の誤答。場面によっては正解に なりうる あいさつ（Hello と Good morning など）は 入れない
  var GREET = [
    { q: 'あさ、ともだちに あった ときの あいさつは？', ja: 'おはよう', en: 'Good morning.', w: ['Good night.', 'Goodbye.', 'Thank you.'], wj: ['おやすみなさい', 'さようなら', 'ありがとう'] },
    { q: 'ねる まえの あいさつは？', ja: 'おやすみなさい', en: 'Good night.', w: ['Good morning.', 'Thank you.', 'How are you?'], wj: ['おはよう', 'ありがとう', 'げんきですか？'] },
    { q: 'わかれる ときの あいさつは？', ja: 'さようなら', en: 'Goodbye.', w: ['Good morning.', 'Thank you.', 'Nice to meet you.'], wj: ['おはよう', 'ありがとう', 'はじめまして'] },
    { q: '「こんにちは」を えいごで いうと？', ja: 'こんにちは', en: 'Hello.', w: ['Goodbye.', 'Thank you.', "I'm sorry."], wj: ['さようなら', 'ありがとう', 'ごめんなさい'] },
    { q: '「ありがとう」を えいごで いうと？', ja: 'ありがとう', en: 'Thank you.', w: ['Hello.', "I'm sorry.", 'Goodbye.'], wj: ['こんにちは', 'ごめんなさい', 'さようなら'] },
    { q: 'はじめて あった ひとに いう ことばは？', ja: 'はじめまして', en: 'Nice to meet you.', w: ['Thank you.', 'Goodbye.', "I'm sorry."], wj: ['ありがとう', 'さようなら', 'ごめんなさい'] },
    { q: '「げんき？」と きく ときは？', ja: 'げんきですか？', en: 'How are you?', w: ["I'm fine.", 'Thank you.', 'Goodbye.'], wj: ['げんきです', 'ありがとう', 'さようなら'] },
    { q: '「げんきです」と こたえる ときは？', ja: 'げんきです', en: "I'm fine.", w: ['How are you?', "I'm sad.", "I'm sleepy."], wj: ['げんきですか？', 'かなしいです', 'ねむいです'] },
    { q: '「うれしいです」を えいごで いうと？', ja: 'うれしいです', en: "I'm happy.", w: ["I'm sad.", "I'm sleepy.", "I'm hungry."], wj: ['かなしいです', 'ねむいです', 'おなかが すいています'] },
    { q: '「かなしいです」を えいごで いうと？', ja: 'かなしいです', en: "I'm sad.", w: ["I'm happy.", "I'm hungry.", "I'm fine."], wj: ['うれしいです', 'おなかが すいています', 'げんきです'] },
    { q: '「ねむいです」を えいごで いうと？', ja: 'ねむいです', en: "I'm sleepy.", w: ["I'm hungry.", "I'm happy.", "I'm sad."], wj: ['おなかが すいています', 'うれしいです', 'かなしいです'] },
    { q: '「おなかが すいています」を えいごで いうと？', ja: 'おなかが すいています', en: "I'm hungry.", w: ["I'm sleepy.", "I'm happy.", "I'm sad."], wj: ['ねむいです', 'うれしいです', 'かなしいです'] },
    { q: '「つかれています」を えいごで いうと？', ja: 'つかれています', en: "I'm tired.", w: ["I'm hungry.", "I'm happy.", "I'm fine."], wj: ['おなかが すいています', 'うれしいです', 'げんきです'] },
    { q: '「ごめんなさい」を えいごで いうと？', ja: 'ごめんなさい', en: "I'm sorry.", w: ['Thank you.', "I'm fine.", 'Hello.'], wj: ['ありがとう', 'げんきです', 'こんにちは'] }
  ];
  var FEEL = { "I'm fine.": 'げんき', "I'm happy.": 'うれしい', "I'm sad.": 'かなしい', "I'm sleepy.": 'ねむい', "I'm hungry.": 'おなかが すいた', "I'm tired.": 'つかれた' };
  var SCENE = { 'Goodbye.': 'わかれる とき', 'Thank you.': 'ありがとうの きもち', 'Nice to meet you.': 'はじめて あった とき', "I'm sorry.": 'あやまる とき' };
  GREET.forEach(function (g) {
    var d = { 'Good morning.': 0, 'Hello.': 1, 'Good night.': 2 }[g.en];
    if (d !== undefined) g.ef = DG.dayStrip(d);
    else if (SCENE[g.en]) g.ef = DG.scene(SCENE[g.en], g.en);
    else if (FEEL[g.en]) { g.ch = [["I'm", 'わたしは 〜です', 'blue'], [g.en.slice(4, -1), FEEL[g.en], 'green']]; g.jo = [0, 1]; }
    else if (g.en === 'How are you?') { g.ch = [['How', 'どう', 'pink'], ['are you', 'あなたは 〜ですか', 'blue']]; g.jo = [1, 0]; }
  });
  var SHAPES = [
    { en: 'circle', ja: 'まる', pic: '⭕' }, { en: 'triangle', ja: 'さんかく', pic: '🔺' }, { en: 'square', ja: 'しかく', pic: '🟦' },
    { en: 'star', ja: 'ほし', pic: '⭐' }, { en: 'heart', ja: 'ハート', pic: '❤️' }, { en: 'diamond', ja: 'ひしがた', pic: '🔶' }
  ];
  var LIKES = [
    { ja: 'いぬが すきです。', en: 'I like dogs.', w: ['I like cats.', "I don't like dogs.", 'I have dogs.'] },
    { ja: 'ねこが すきです。', en: 'I like cats.', w: ['I like dogs.', "I don't like cats.", 'I like rabbits.'] },
    { ja: 'りんごが すきです。', en: 'I like apples.', w: ['I like bananas.', "I don't like apples.", 'I like oranges.'] },
    { ja: 'サッカーが すきです。', en: 'I like soccer.', w: ['I like baseball.', "I don't like soccer.", 'I play soccer.'] },
    { ja: 'あおが すきです。', en: 'I like blue.', w: ['I like red.', "I don't like blue.", 'I like green.'] },
    { ja: 'バナナは すきでは ありません。', en: "I don't like bananas.", w: ['I like bananas.', "I don't like apples.", 'Do you like bananas?'] },
    { ja: 'あなたは いちごが すきですか？', en: 'Do you like strawberries?', w: ['I like strawberries.', 'Do you like peaches?', "I don't like strawberries."] },
    { ja: 'はい、すきです。', en: 'Yes, I do.', w: ["No, I don't.", 'Yes, I am.', 'Yes, you do.'] }
  ];
  LIKES.forEach(function (it) {
    var m;
    if ((m = it.en.match(/^I like (\w+)\.$/))) { it.ch = [['I', 'わたしは', 'blue'], ['like', 'すきです', 'green'], [m[1], it.ja.replace(/が すきです。$/, '') + 'が', 'orange']]; it.jo = [0, 2, 1]; }
    else if ((m = it.en.match(/^I don't like (\w+)\.$/))) { it.ch = [['I', 'わたしは', 'blue'], ["don't like", 'すきでは ありません', 'pink'], [m[1], it.ja.replace(/は すきでは ありません。$/, '') + 'は', 'orange']]; it.jo = [0, 2, 1]; }
    else if ((m = it.en.match(/^Do you like (\w+)\?$/))) { it.ch = [['Do', '〜か？（きく）', 'pink'], ['you', 'あなたは', 'blue'], ['like', 'すきです', 'green'], [m[1], it.ja.replace(/^あなたは (.+?)が すきですか？$/, '$1') + 'が', 'orange']]; it.jo = [1, 3, 2, 0]; }
    else if (it.en === 'Yes, I do.') { it.ch = [['Yes', 'はい', 'green'], ['I do', '（わたしは）すきです', 'blue']]; it.jo = [0, 1]; }
  });
  M.addUnits('english', 3, [
    { id: 'aisatsu', title: 'あいさつ・きもち', icon: '👋', gen: phrases(GREET, ['ja2en', 'ja2en', 'en2ja']) },
    { id: 'kazu3', title: 'かず（11〜20）', icon: '🔢', gen: vocab(nums(11, 20), ['pic2en', 'hear2pic', 'pic2en'], NUMQ) },
    { id: 'suki', title: 'かたち・すきな もの（I like 〜）', icon: '⭐', gen: mix([vocab(SHAPES, ['pic2en', 'hear2pic']), phrases(LIKES, ['ja2en', 'ja2en', 'en2ja'])]) }
  ]);

  /* ================= 4年 ================= */
  var DAYS = [
    { en: 'Sunday', ja: 'にちようび' }, { en: 'Monday', ja: 'げつようび' }, { en: 'Tuesday', ja: 'かようび' },
    { en: 'Wednesday', ja: 'すいようび' }, { en: 'Thursday', ja: 'もくようび' }, { en: 'Friday', ja: 'きんようび' }, { en: 'Saturday', ja: 'どようび' }
  ];
  var WEATHER = [
    { en: 'sunny', ja: 'はれ', pic: '☀️' }, { en: 'rainy', ja: 'あめ', pic: '☔' }, { en: 'cloudy', ja: 'くもり', pic: '☁️' },
    { en: 'snowy', ja: 'ゆき', pic: '⛄' }, { en: 'windy', ja: 'かぜが つよい', pic: '🌬️' }
  ];
  photoize(WEATHER, function (it) { return it.en; });
  var STATIONERY = [
    { en: 'pencil', ja: 'えんぴつ', pic: '✏️', a: 'a pencil' }, { en: 'pen', ja: 'ペン', pic: '🖊️', a: 'a pen' },
    { en: 'ruler', ja: 'じょうぎ', pic: '📏', a: 'a ruler' }, { en: 'notebook', ja: 'ノート', pic: '📓', a: 'a notebook' },
    { en: 'scissors', ja: 'はさみ', pic: '✂️', a: 'scissors' }, { en: 'crayon', ja: 'クレヨン', pic: '🖍️', a: 'a crayon' },
    { en: 'book', ja: 'ほん', pic: '📕', a: 'a book' }, { en: 'bag', ja: 'かばん', pic: '🎒', a: 'a bag' }
  ];
  photoize(STATIONERY, function (it) { return it.en; });
  var HAVE = STATIONERY.map(function (s) {
    return { ja: s.ja + 'を もって いますか？', en: 'Do you have ' + s.a + '?',
      w: ['I have ' + s.a + '.', "I don't have " + s.a + '.', 'Do you like ' + (s.en === 'scissors' ? 'scissors' : s.en + 's') + '?'],
      ch: [['Do', '〜か？（きく）', 'pink'], ['you', 'あなたは', 'blue'], ['have', 'もって います', 'green'], [s.a, s.ja + 'を', 'orange']], jo: [1, 3, 2, 0] };
  }).concat(STATIONERY.slice(0, 4).map(function (s) {
    return { ja: s.ja + 'を もって います。', en: 'I have ' + s.a + '.', w: ['Do you have ' + s.a + '?', "I don't have " + s.a + '.', 'I like ' + s.en + 's.'],
      ch: [['I', 'わたしは', 'blue'], ['have', 'もって います', 'green'], [s.a, s.ja + 'を', 'orange']], jo: [0, 2, 1] };
  }));
  var HOUR_EN = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
  var MIN_EN = { 0: "o'clock", 15: 'fifteen', 30: 'thirty', 45: 'forty-five' };
  function timeEn(h, m) { return "It's " + HOUR_EN[h] + ' ' + MIN_EN[m] + '.'; }
  function timeUnit(r) {
    var h = r.int(1, 12), m = r.pick([0, 0, 30, 30, 15, 45]);
    var h1 = h % 12 + 1, h0 = (h + 10) % 12 + 1;
    var ms = [0, 15, 30, 45].filter(function (x) { return x !== m; });
    var ans = timeEn(h, m);
    return mk(r, { q: 'What time is it?（なんじ？）', say: [['なんじ かな？', 'ja'], ['What time is it?', 'en']], fig: M.fig.clock(h, m),
      ans: en(ans), wrong: [timeEn(h1, m), timeEn(h, r.pick(ms)), timeEn(h0, m), timeEn(h1, r.pick(ms))].map(en),
      explain: (m === 0 ? 'みじかい はりが ' + h + '、ながい はりが 12。' : 'みじかい はりは ' + h + 'と ' + h1 + 'の あいだ、ながい はりが ' + (m / 5) + '。') + '「' + ans + '」', key: h + ':' + m, ansSay: ans, ansLang: 'en', okSay: [[ans, 'en']], check: { t: 'time', h: h, m: m }, wide: true,
      ef: DG.clockNote(h, m, HOUR_EN[h] + '（' + h + '）', MIN_EN[m] + (m ? '（' + m + '）' : '（ちょうど）')) });
  }
  M.addUnits('english', 4, [
    { id: 'youbi', title: 'ようび', icon: '📅', gen: vocab(DAYS, ['ja2en', 'en2ja'], { ef: function (it) { return DG.table2(DAYS.map(function (d) { return [d.ja, d.en]; }), DAYS.indexOf(it)); } }) },
    { id: 'tenki', title: 'てんき', icon: '☀️', gen: vocab(WEATHER, ['pic2en', 'hear2pic']) },
    { id: 'jikoku4', title: 'じこく（What time is it?）', icon: '🕐', gen: timeUnit },
    { id: 'motimono', title: 'もちもの（Do you have 〜?）', icon: '✏️', gen: mix([vocab(STATIONERY, ['pic2en', 'hear2pic']), phrases(HAVE, ['ja2en', 'ja2en', 'en2ja'])]) }
  ]);

  /* ================= 5年 ================= */
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var MONTH_YOMI = ['いちがつ', 'にがつ', 'さんがつ', 'しがつ', 'ごがつ', 'ろくがつ', 'しちがつ', 'はちがつ', 'くがつ', 'じゅうがつ', 'じゅういちがつ', 'じゅうにがつ'];
  var MONTH_ITEMS = MONTHS.map(function (m, i) { return { en: m, ja: '{' + (i + 1) + '月|' + MONTH_YOMI[i] + '}' }; });
  var BIRTH = MONTHS.map(function (m, i) {
    return { ja: 'わたしの {誕生日|たんじょうび}は ' + MONTH_ITEMS[i].ja + 'です。', en: 'My birthday is in ' + m + '.',
      w: ['My birthday is in ' + MONTHS[(i + 1) % 12] + '.', 'My birthday is in ' + MONTHS[(i + 11) % 12] + '.', 'When is your birthday?'],
      ch: [['My birthday', 'わたしの たんじょうびは', 'blue'], ['is in', '〜です', 'green'], [m, MONTH_ITEMS[i].ja, 'orange']], jo: [0, 2, 1] };
  }).concat([{ ja: 'あなたの {誕生日|たんじょうび}は いつですか？', en: 'When is your birthday?', w: ['What is your name?', 'My birthday is in May.', 'How old are you?'],
    ch: [['When', 'いつ', 'orange'], ['is', 'ですか', 'green'], ['your birthday', 'あなたの たんじょうびは', 'blue']], jo: [2, 0, 1] }]);
  var SUBJECTS = [
    { en: 'Japanese', ja: '{国語|こくご}', pic: '📖' }, { en: 'math', ja: '{算数|さんすう}', pic: '➗' }, { en: 'science', ja: '{理科|りか}', pic: '🔬' },
    { en: 'social studies', ja: '{社会|しゃかい}', pic: '🗾' }, { en: 'English', ja: '{英語|えいご}', pic: '🔤' }, { en: 'music', ja: '{音楽|おんがく}', pic: '🎵' },
    { en: 'P.E.', ja: '{体育|たいいく}', pic: '🏃' }, { en: 'arts and crafts', ja: '{図工|ずこう}', pic: '🎨' }, { en: 'home economics', ja: '{家庭科|かていか}', pic: '🍳' },
    { en: 'calligraphy', ja: '{書写|しょしゃ}', pic: '🖌️' }
  ];
  var CAN = [
    { v: 'swim', ja: '{泳|およ}ぐ', pic: '🏊' }, { v: 'run fast', ja: '{速|はや}く {走|はし}る', pic: '🏃' }, { v: 'cook', ja: '{料理|りょうり}を する', pic: '🍳' },
    { v: 'sing well', ja: 'じょうずに {歌|うた}う', pic: '🎤' }, { v: 'dance', ja: 'おどる', pic: '💃' }, { v: 'play the piano', ja: 'ピアノを ひく', pic: '🎹' },
    { v: 'ride a bike', ja: '{自転車|じてんしゃ}に {乗|の}る', pic: '🚲' }, { v: 'skate', ja: 'スケートを する', pic: '⛸️' }, { v: 'ski', ja: 'スキーを する', pic: '⛷️' }
  ];
  photoize(CAN, function (it) { return { 'run fast': 'run', 'sing well': 'sing', 'play the piano': 'piano', 'ride a bike': 'bike' }[it.v] || it.v; });
  var CAN_P = [];
  function canCh(c, kind) {
    var act = [c.v, c.ja + ' ことが', 'orange'];
    if (kind === 'q') return { ch: [['Can', 'できますか', 'pink'], ['you', 'あなたは', 'blue'], act], jo: [1, 2, 0] };
    return { ch: [['I', 'わたしは', 'blue'], kind === 'not' ? ["can't", 'できません', 'pink'] : ['can', 'できます', 'green'], act], jo: [0, 2, 1] };
  }
  CAN.forEach(function (c, i) {
    var o = CAN[(i + 1) % CAN.length].v, a = canCh(c, 'can'), n = canCh(c, 'not'), q = canCh(c, 'q');
    CAN_P.push({ ja: c.ja + 'ことが できます。', en: 'I can ' + c.v + '.', w: ["I can't " + c.v + '.', 'Can you ' + c.v + '?', 'I can ' + o + '.'], ch: a.ch, jo: a.jo });
    CAN_P.push({ ja: c.ja + 'ことが できません。', en: "I can't " + c.v + '.', w: ['I can ' + c.v + '.', 'Can you ' + c.v + '?', "I can't " + o + '.'], ch: n.ch, jo: n.jo });
    CAN_P.push({ ja: c.ja + 'ことが できますか？', en: 'Can you ' + c.v + '?', w: ['I can ' + c.v + '.', "I can't " + c.v + '.', 'Can you ' + o + '?'], ch: q.ch, jo: q.jo });
  });
  var CAN_PIC = CAN.map(function (c) { return { s: 'I can ___.', a: c.v, w: CAN.filter(function (x) { return x !== c; }).map(function (x) { return x.v; }), ja: c.ja + 'ことが できます。', pic: c.pic, c: c }; });
  function canPic(r) {
    var it = r.pick(CAN_PIC), full = 'I can ' + it.a + '.';
    return mk(r, { q: 'えに あう えいごは？', fig: M.fig.big(it.pic, 'emoji'), ans: en(full), wrong: r.shuffle(it.w).map(function (v) { return en('I can ' + v + '.'); }),
      explain: '「' + full + '」（' + it.ja + '）', key: 'c' + it.a, ansSay: full, ansLang: 'en', okSay: [[full, 'en']], check: { t: 'phrase', en: full }, wide: true,
      ef: wo(canCh(it.c, 'can').ch, canCh(it.c, 'can').jo) });
  }
  var PLACES = [
    { en: 'station', ja: '{駅|えき}', pic: '🚉' }, { en: 'hospital', ja: '{病院|びょういん}', pic: '🏥' }, { en: 'school', ja: '{学校|がっこう}', pic: '🏫' },
    { en: 'post office', ja: '{郵便局|ゆうびんきょく}', pic: '🏣' }, { en: 'convenience store', ja: 'コンビニ', pic: '🏪' }, { en: 'bank', ja: '{銀行|ぎんこう}', pic: '🏦' },
    { en: 'hotel', ja: 'ホテル', pic: '🏨' }, { en: 'library', ja: '{図書館|としょかん}', pic: '📚' }
  ];
  photoize(PLACES, function (it) { return { 'post office': 'postoffice', 'convenience store': 'konbini' }[it.en] || it.en; });
  var DIRECTIONS = [
    { ja: 'まっすぐ {行|い}ってください。', en: 'Go straight.', pic: '⬆️', w: ['Turn right.', 'Turn left.', 'Stop.'], wp: ['Turn right.', 'Turn left.', 'Stop.'] },
    { ja: '{右|みぎ}に {曲|ま}がってください。', en: 'Turn right.', pic: '➡️', w: ['Turn left.', 'Go straight.', "It's on your right."], wp: ['Turn left.', 'Go straight.', 'Stop.'] },
    { ja: '{左|ひだり}に {曲|ま}がってください。', en: 'Turn left.', pic: '⬅️', w: ['Turn right.', 'Go straight.', "It's on your left."], wp: ['Turn right.', 'Go straight.', 'Stop.'] },
    { ja: '{右|みぎ}がわに あります。', en: "It's on your right.", w: ["It's on your left.", 'Turn right.', 'Go straight.'] },
    { ja: '{左|ひだり}がわに あります。', en: "It's on your left.", w: ["It's on your right.", 'Turn left.', 'Go straight.'] },
    { ja: '{駅|えき}は どこですか？', en: 'Where is the station?', w: ['What is the station?', 'Where is the hospital?', 'This is the station.'] },
    { ja: '{病院|びょういん}は どこですか？', en: 'Where is the hospital?', w: ['Where is the station?', 'What is the hospital?', 'This is the hospital.'] }
  ];
  DIRECTIONS.forEach(function (d) {
    var r = { 'Go straight.': 'straight', 'Turn right.': 'right', 'Turn left.': 'left' }[d.en];
    if (r) d.ef = DG.route(r);
    else if (d.en === "It's on your right.") d.ef = DG.side('right');
    else if (d.en === "It's on your left.") d.ef = DG.side('left');
    else { d.ch = [['Where', 'どこ', 'orange'], ['is', 'ですか', 'green'], [d.en.replace(/^Where is (.+)\?$/, '$1'), d.en.indexOf('station') >= 0 ? 'えきは' : 'びょういんは', 'blue']]; d.jo = [2, 0, 1]; }
  });
  function dirPic(r) {
    var it = r.pick(DIRECTIONS.slice(0, 3));
    return mk(r, { q: 'やじるしに あう えいごは？', fig: M.fig.big(it.pic, 'emoji'), ans: en(it.en), wrong: it.wp.map(en),
      explain: '「' + it.en + '」（' + it.ja + '）', key: 'a' + it.en, ansSay: it.en, ansLang: 'en', okSay: [[it.en, 'en']], check: { t: 'phrase', en: it.en }, ef: it.ef });
  }
  var MENU = [
    { en: 'a hamburger', ja: 'ハンバーガー', pic: '🍔' }, { en: 'spaghetti', ja: 'スパゲッティ', pic: '🍝' }, { en: 'pizza', ja: 'ピザ', pic: '🍕' },
    { en: 'a salad', ja: 'サラダ', pic: '🥗' }, { en: 'French fries', ja: 'フライドポテト', pic: '🍟' }, { en: 'ice cream', ja: 'アイスクリーム', pic: '🍨' },
    { en: 'curry and rice', ja: 'カレーライス', pic: '🍛' }, { en: 'a sandwich', ja: 'サンドイッチ', pic: '🥪' }, { en: 'orange juice', ja: 'オレンジジュース', pic: '🧃' }
  ];
  photoize(MENU, function (it) { return { 'French fries': 'fries', 'ice cream': 'icecream', 'curry and rice': 'curry', 'orange juice': 'juice' }[it.en] || bare(it.en); });
  var ORDER = MENU.map(function (m, i) {
    return { ja: m.ja + 'を おねがいします。', en: "I'd like " + m.en + '.', pic: m.pic,
      w: ["I'd like " + MENU[(i + 1) % MENU.length].en + '.', "I'd like " + MENU[(i + MENU.length - 1) % MENU.length].en + '.', 'What would you like?'],
      ch: [["I'd like", '〜を おねがいします', 'green'], [m.en, m.ja, 'orange']], jo: [1, 0] };
  }).concat([
    { ja: '{何|なに}に しますか？（お{店|みせ}の {人|ひと}）', en: 'What would you like?', w: ['How much is it?', "I'd like pizza.", 'What do you like?'],
      ch: [['What', 'なにに', 'orange'], ['would you like', 'しますか', 'green']], jo: [0, 1] },
    { ja: 'いくらですか？', en: 'How much is it?', w: ['How many?', 'What would you like?', "It's 500 yen."], ch: [['How much', 'いくら', 'orange'], ['is it', 'ですか', 'green']], jo: [0, 1] },
    { ja: '500{円|えん}です。', en: "It's 500 yen.", w: ["It's 50 yen.", 'How much is it?', "It's 5,000 yen."], ch: [["It's", '〜です', 'green'], ['500 yen', '500えん', 'orange']], jo: [1, 0] }
  ]);
  function orderPic(r) {
    var it = r.pick(ORDER.slice(0, MENU.length));
    return mk(r, { q: 'この りょうりを ちゅうもんする ときは？', fig: M.fig.big(it.pic, 'emoji'), ans: en(it.en), wrong: it.w.map(en),
      explain: '「' + it.en + '」（' + jaPlain(it.ja) + '）', key: 'o' + it.en, ansSay: it.en, ansLang: 'en', okSay: [[it.en, 'en']], check: { t: 'phrase', en: it.en }, wide: true, ef: wo(it.ch, it.jo) });
  }
  M.addUnits('english', 5, [
    { id: 'tsuki', title: '{月|つき}・{誕生日|たんじょうび}', icon: '🎂', gen: mix([vocab(MONTH_ITEMS, ['ja2en', 'en2ja'], { ef: function (it) { return DG.table2(MONTH_ITEMS.map(function (d) { return [d.ja, d.en]; }), MONTH_ITEMS.indexOf(it), 2); } }), phrases(BIRTH, ['ja2en'])]) },
    { id: 'kyouka', title: '{教科|きょうか}', icon: '📚', gen: vocab(SUBJECTS, ['ja2en', 'en2ja']) },
    { id: 'dekiru', title: 'できること（can）', icon: '🏊', gen: mix([canPic, phrases(CAN_P, ['ja2en', 'ja2en', 'en2ja'])]) },
    { id: 'michi', title: '{道|みち}あんない', icon: '🗺️', gen: mix([dirPic, phrases(DIRECTIONS, ['ja2en', 'en2ja']), vocab(PLACES, ['pic2en', 'hear2pic'])]) },
    { id: 'chumon', title: 'ちゅうもん（I\'d like 〜）', icon: '🍔', gen: mix([orderPic, phrases(ORDER, ['ja2en', 'en2ja'])]) }
  ]);

  /* ================= 6年 ================= */
  var SELF = [
    { ja: 'わたしの {名前|なまえ}は ケンです。', en: 'My name is Ken.', w: ['His name is Ken.', 'Your name is Ken.', 'Are you Ken?'] },
    { ja: '{日本|にほん}{出身|しゅっしん}です。', en: "I'm from Japan.", w: ["I'm in Japan.", "I'm from China.", 'I like Japan.'] },
    { ja: '12さいです。', en: "I'm twelve years old.", w: ["I'm twenty years old.", 'I have twelve pencils.', "I'm two years old."] },
    { ja: 'サッカーが {得意|とくい}です。', en: "I'm good at soccer.", w: ["I'm good at baseball.", 'I like soccer.', 'I play soccer.'] },
    { ja: 'わたしの {好|す}きな {教科|きょうか}は {算数|さんすう}です。', en: 'My favorite subject is math.', w: ['My favorite subject is science.', 'My favorite sport is math.', 'I study math.'] },
    { ja: '{犬|いぬ}を {飼|か}って います。', en: 'I have a dog.', w: ['I like dogs.', 'I have a cat.', 'I want a dog.'] },
    { ja: '{誕生日|たんじょうび}は 4{月|がつ}10{日|か}です。', en: 'My birthday is April 10th.', w: ['My birthday is August 10th.', 'My birthday is April 1st.', 'Today is April 10th.'] },
    { ja: 'ピアノを ひくことが できます。', en: 'I can play the piano.', w: ["I can't play the piano.", 'I play the guitar.', 'Can you play the piano?'] }
  ];
  var SELF_CH = [
    [[['My name', 'わたしの なまえは', 'blue'], ['is', 'です', 'green'], ['Ken', 'ケン', 'orange']], [0, 2, 1]],
    [[["I'm", 'わたしは', 'blue'], ['from', '〜から きた（しゅっしん）', 'green'], ['Japan', 'にほん', 'orange']], [0, 2, 1]],
    [[["I'm", 'わたしは 〜です', 'blue'], ['twelve years old', '12さい', 'orange']], [0, 1]],
    [[["I'm", 'わたしは', 'blue'], ['good at', 'とくいです', 'green'], ['soccer', 'サッカーが', 'orange']], [0, 2, 1]],
    [[['My favorite subject', 'わたしの すきな きょうかは', 'blue'], ['is', 'です', 'green'], ['math', 'さんすう', 'orange']], [0, 2, 1]],
    [[['I', 'わたしは', 'blue'], ['have', 'かって います', 'green'], ['a dog', 'いぬを', 'orange']], [0, 2, 1]],
    [[['My birthday', 'たんじょうびは', 'blue'], ['is', 'です', 'green'], ['April 10th', '4がつ10か', 'orange']], [0, 2, 1]],
    [[['I', 'わたしは', 'blue'], ['can', 'できます', 'green'], ['play the piano', 'ピアノを ひく ことが', 'orange']], [0, 2, 1]]
  ];
  SELF.forEach(function (it, i) { it.ch = SELF_CH[i][0]; it.jo = SELF_CH[i][1]; });
  var PAST = [
    { s: 'I ___ to the sea.', a: 'went', w: ['go', 'goes', 'going'], ja: '{海|うみ}に {行|い}きました。' },
    { s: 'I ___ fireworks.', a: 'saw', w: ['see', 'sees', 'seeing'], ja: '{花火|はなび}を {見|み}ました。' },
    { s: 'I ___ watermelon.', a: 'ate', w: ['eat', 'eats', 'eating'], ja: 'スイカを {食|た}べました。' },
    { s: 'I ___ camping.', a: 'enjoyed', w: ['enjoy', 'enjoys', 'enjoying'], ja: 'キャンプを {楽|たの}しみました。' },
    { s: 'I ___ soccer with my friends.', a: 'played', w: ['play', 'plays', 'playing'], ja: '{友|とも}だちと サッカーを しました。' },
    { s: 'It ___ fun.', a: 'was', w: ['is', 'are', 'were'], ja: '{楽|たの}しかったです。' },
    { s: 'I ___ my grandparents.', a: 'visited', w: ['visit', 'visits', 'visiting'], ja: 'そふぼの {家|いえ}を たずねました。' },
    { s: 'I ___ a big fish.', a: 'caught', w: ['catch', 'catches', 'catching'], ja: '{大|おお}きな {魚|さかな}を つかまえました。' }
  ];
  var PAST_P = [
    { ja: '{夏休|なつやす}みは どうでしたか？', en: 'How was your summer vacation?', w: ['How is your summer vacation?', 'Where did you go?', 'What do you like?'] },
    { ja: 'どこへ {行|い}きましたか？', en: 'Where did you go?', w: ['Where do you go?', 'What did you eat?', 'How was it?'] },
    { ja: '{海|うみ}に {行|い}きました。', en: 'I went to the sea.', w: ['I go to the sea.', 'I went to the mountains.', 'I want to go to the sea.'] },
    { ja: '{楽|たの}しかったです。', en: 'It was fun.', w: ['It is fun.', 'It was hot.', 'It will be fun.'] }
  ];
  var PAST_CH = [
    [[['How', 'どう', 'pink'], ['was', 'でしたか', 'green'], ['your summer vacation', 'なつやすみは', 'blue']], [2, 0, 1]],
    [[['Where', 'どこへ', 'orange'], ['did you go', 'いきましたか', 'green']], [0, 1]],
    [[['I', 'わたしは', 'blue'], ['went', 'いきました', 'green'], ['to the sea', 'うみに', 'orange']], [0, 2, 1]],
    [[['It', 'それは', 'blue'], ['was fun', 'たのしかった', 'green']], [0, 1]]
  ];
  PAST_P.forEach(function (it, i) { it.ch = PAST_CH[i][0]; it.jo = PAST_CH[i][1]; });
  var JOBS = [
    { en: 'a teacher', ja: '{先生|せんせい}', pic: '🧑‍🏫' }, { en: 'a doctor', ja: '{医者|いしゃ}', pic: '🧑‍⚕️' }, { en: 'a cook', ja: '{料理人|りょうりにん}', pic: '🧑‍🍳' },
    { en: 'a pilot', ja: 'パイロット', pic: '🧑‍✈️' }, { en: 'a farmer', ja: '{農家|のうか}の {人|ひと}', pic: '🧑‍🌾' }, { en: 'a police officer', ja: '{警察官|けいさつかん}', pic: '👮' },
    { en: 'a firefighter', ja: '{消防士|しょうぼうし}', pic: '🧑‍🚒' }, { en: 'a singer', ja: '{歌手|かしゅ}', pic: '🎤' }, { en: 'a soccer player', ja: 'サッカー{選手|せんしゅ}', pic: '⚽' },
    { en: 'a scientist', ja: '{科学者|かがくしゃ}', pic: '🧑‍🔬' }, { en: 'an astronaut', ja: '{宇宙飛行士|うちゅうひこうし}', pic: '🧑‍🚀' }, { en: 'an artist', ja: '{画家|がか}', pic: '🧑‍🎨' }
  ];
  photoize(JOBS, function (it) { return { 'a cook': 'chef', 'a police officer': 'police', 'a soccer player': 'soccer' }[it.en] || bare(it.en); });
  function dream(r) {
    var it = r.pick(JOBS), others = r.shuffle(JOBS.filter(function (x) { return x !== it; }));
    var full = 'I want to be ' + it.en + '.', ef = wo([['I', 'わたしは', 'blue'], ['want to be', 'なりたい', 'green'], [it.en, it.ja + 'に', 'orange']], [0, 2, 1]);
    if (r.chance(0.5)) return mk(r, { q: 'えに あう {夢|ゆめ}は？', fig: M.fig.big(it.pic, 'emoji'), ans: en(full),
      wrong: others.map(function (x) { return en('I want to be ' + x.en + '.'); }), explain: '「' + full + '」（' + it.ja + 'に なりたいです。）', key: 'p' + it.en,
      ansSay: full, ansLang: 'en', okSay: [[full, 'en']], check: { t: 'phrase', en: full }, wide: true, ef: ef });
    return mk(r, { q: '「' + it.ja + 'に なりたいです。」を {英語|えいご}で {言|い}うと？', ans: en(full),
      wrong: ['I want ' + it.en + '.', 'I am ' + it.en + '.', 'I want to be ' + others[0].en + '.'].map(en),
      explain: '「〜に なりたい」は 「I want to be 〜.」', key: 'j' + it.en, ansSay: full, ansLang: 'en', okSay: [[full, 'en']], check: { t: 'phrase', en: full }, wide: true, ef: ef });
  }
  var TOWN = [
    { en: 'a park', ja: '{公園|こうえん}', pic: '🏞️' }, { en: 'a library', ja: '{図書館|としょかん}', pic: '📚' }, { en: 'a zoo', ja: '{動物園|どうぶつえん}', pic: '🦁' },
    { en: 'an aquarium', ja: '{水族館|すいぞくかん}', pic: '🐠' }, { en: 'a stadium', ja: 'スタジアム', pic: '🏟️' }, { en: 'a museum', ja: '{博物館|はくぶつかん}', pic: '🏛️' },
    { en: 'a castle', ja: 'お{城|しろ}', pic: '🏯' }, { en: 'an amusement park', ja: '{遊園地|ゆうえんち}', pic: '🎡' }, { en: 'a swimming pool', ja: 'プール', pic: '🏊' }
  ];
  photoize(TOWN, function (it) { return { 'an amusement park': 'amusement', 'a swimming pool': 'pool' }[it.en] || bare(it.en); });
  function plural(w) { return /[^aeiou]y$/.test(w) ? w.slice(0, -1) + 'ies' : w + 's'; }
  function town(r) {
    var it = r.pick(TOWN), others = r.shuffle(TOWN.filter(function (x) { return x !== it; }));
    var have = r.chance(0.6), full = have ? 'We have ' + it.en + '.' : "We don't have " + it.en + '.';
    return mk(r, { q: '「わたしたちの {町|まち}には ' + it.ja + 'が ' + (have ? 'あります' : 'ありません') + '。」を {英語|えいご}で {言|い}うと？', fig: M.fig.big(it.pic, 'emoji'),
      ans: en(full), wrong: [have ? "We don't have " + it.en + '.' : 'We have ' + it.en + '.', (have ? 'We have ' : "We don't have ") + others[0].en + '.', 'We like ' + plural(it.en.replace(/^an? /, '')) + '.'].map(en),
      explain: '「〜が あります」は We have 〜.、「〜が ありません」は We don\'t have 〜.', key: (have ? 'h' : 'n') + it.en,
      ansSay: full, ansLang: 'en', okSay: [[full, 'en']], check: { t: 'phrase', en: full }, wide: true,
      ef: wo([['We', 'わたしたちの まちには', 'blue'], have ? ['have', 'あります', 'green'] : ["don't have", 'ありません', 'pink'], [it.en, it.ja + 'が', 'orange']], [0, 2, 1]) });
  }
  M.addUnits('english', 6, [
    { id: 'jiko', title: '{自己紹介|じこしょうかい}', icon: '🙋', gen: phrases(SELF, ['ja2en', 'ja2en', 'en2ja']) },
    { id: 'kako', title: '{過去|かこ}の できごと', icon: '🏖️', gen: mix([fill(PAST), fill(PAST), phrases(PAST_P, ['ja2en', 'en2ja'])]) },
    { id: 'yume', title: '{将来|しょうらい}の {夢|ゆめ}', icon: '🧑‍🚀', gen: mix([dream, vocab(JOBS.map(function (j) { return { en: j.en.replace(/^an? /, ''), ja: j.ja, pic: j.pic, emoji: j.emoji }; }), ['pic2en', 'ja2en'])]) },
    { id: 'machi', title: '{町|まち}しょうかい', icon: '🏙️', gen: mix([town, vocab(TOWN.map(function (t) { return { en: t.en.replace(/^an? /, ''), ja: t.ja, pic: t.pic, emoji: t.emoji }; }), ['pic2en', 'ja2en', 'hear2pic'])]) }
  ]);
})();
