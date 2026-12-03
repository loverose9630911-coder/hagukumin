/* まなびのもり 共通部品（単元の登録・4択づくり・ふりがな・図）
 * データファイル（math.js / english.js / kokugo.js）はこの MANABI を使って単元を登録する。
 *
 * Unit     = { id, title, icon, gen(rng) -> Question }
 * Question = { q, say?, fig?, choices[4], answer, explain, explainSay?, key, check? }
 *   q / explain / choices は {漢字|かんじ} 記法でふりがなを付けられる
 *   say は 読み上げ文字列（日本語）または [[文字列, 'ja'|'en'], ...]
 */
(function () {
  'use strict';
  var M = window.MANABI = window.MANABI || {};
  M.units = M.units || { math: {}, english: {}, kokugo: {} };

  M.addUnits = function (subject, grade, units) {
    var list = M.units[subject][grade] = M.units[subject][grade] || [];
    units.forEach(function (u) { list.push(u); });
  };

  /* ---------- 乱数 ---------- */
  M.rng = function (seed) {
    var s = (seed === undefined ? Math.floor(Math.random() * 2147483647) : seed) >>> 0;
    function next() { // mulberry32
      s = (s + 0x6D2B79F5) >>> 0;
      var t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
    var r = {
      next: next,
      int: function (a, b) { return a + Math.floor(next() * (b - a + 1)); },
      pick: function (arr) { return arr[Math.floor(next() * arr.length)]; },
      shuffle: function (arr) {
        var a = arr.slice();
        for (var i = a.length - 1; i > 0; i--) {
          var j = Math.floor(next() * (i + 1));
          var t = a[i]; a[i] = a[j]; a[j] = t;
        }
        return a;
      },
      sample: function (arr, n) { return r.shuffle(arr).slice(0, n); },
      chance: function (p) { return next() < p; }
    };
    return r;
  };

  /* ---------- 4択 ---------- */
  // correct と wrongs から重複のない4択を作る。足りなければ例外（データの誤りを早く見つけるため）
  // 誤答は wrongs の前のほうを優先して使う（よくある間違いを先に並べる）
  M.makeChoices = function (correct, wrongs, rng) {
    var seen = {}; var pool = [];
    var ck = M.choiceKey(correct);
    seen[ck] = true;
    for (var i = 0; i < wrongs.length; i++) {
      var w = wrongs[i];
      if (w === null || w === undefined) continue;
      var k = M.choiceKey(w);
      if (seen[k]) continue;
      seen[k] = true; pool.push(w);
    }
    if (pool.length < 3) throw new Error('4択が作れません: ' + correct + ' / ' + wrongs.join(','));
    var wr = pool.slice(0, 3);
    var all = rng.shuffle([correct].concat(wr));
    var ans = all.indexOf(correct);
    // 写真が ある ものと ない ものが まざると、写真だけ 目立って こたえの ヒントに なるので、そろわない ときは ぜんぶ 絵文字に もどす
    var ph = all.filter(function (c) { return /<img class="photo"/.test(String(c)); }).length;
    if (ph && ph < all.length) all = all.map(M.unphoto);
    return { choices: all, answer: ans };
  };
  // 見た目が同じ選択肢を同じとみなすためのキー
  M.choiceKey = function (html) {
    return String(html).replace(/<img[^>]*src="([^"]+)"[^>]*>/g, '[$1]').replace(/<[^>]*>/g, '|').replace(/\s+/g, ' ').trim();
  };
  /* 写真（Wikimedia Commons から取得し、data/photos.js に 出典が あるもの）。なければ 絵文字 */
  M.photo = function (key, emoji, alt) {
    var P = window.MANABI_PHOTOS || {};
    if (P[key]) return '<img class="photo" src="img/photos/' + key + '.jpg" alt="' + (alt || P[key].ja || '') + '" data-e="' + emoji + '" loading="lazy">';
    return emoji;
  };
  // 写真を 絵文字に もどす（data-e に 絵文字を 入れて ある）
  M.unphoto = function (html) { return String(html).replace(/<img class="photo"[^>]*data-e="([^"]*)"[^>]*>/g, '$1'); };
  M.hasPhoto = function (key) { return !!(window.MANABI_PHOTOS || {})[key]; };

  // 数の誤答候補（近い数・位のずれ）を作る。min 未満は除く
  M.nearNums = function (ans, rng, opt) {
    opt = opt || {};
    var min = opt.min === undefined ? 0 : opt.min;
    var steps = opt.steps || [1, 2, 10, -1, -2, -10, 3, -3, 5, -5, 20, -20, 100, -100];
    var out = [];
    steps.forEach(function (d) { var v = ans + d; if (v >= min && v !== ans) out.push(v); });
    return rng.shuffle(out);
  };

  /* ---------- ふりがな ---------- */
  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
  M.esc = esc;
  // {漢字|かんじ} → <ruby>。それ以外の文字はそのまま（HTML を含んでよい）
  M.ruby = function (text) {
    return String(text).replace(/\{([^|{}]+)\|([^{}]+)\}/g, function (_, base, yomi) {
      return '<ruby>' + base + '<rt>' + yomi + '</rt></ruby>';
    });
  };
  // 読み上げ用：ふりがなの読みを使い、タグを除く
  M.plain = function (text) {
    return String(text)
      .replace(/\{([^|{}]+)\|([^{}]+)\}/g, '$2')
      .replace(/<span class="mixed">(\d+)<span class="frac"><span>([^<]*)<\/span><span>([^<]*)<\/span><\/span><\/span>/g, '$1と $3ぶんの$2')
      .replace(/<span class="frac"><span>([^<]*)<\/span><span>([^<]*)<\/span><\/span>/g, '$2ぶんの$1')
      .replace(/<[^>]*>/g, ' ')
      .replace(/&nbsp;/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  };

  // 算数の読み上げ用：記号と単位を ことばに直す
  var UNIT_SAY = [
    ['cm³', 'りっぽうセンチメートル'], ['m³', 'りっぽうメートル'],
    ['km²', 'へいほうキロメートル'], ['cm²', 'へいほうセンチメートル'], ['m²', 'へいほうメートル'],
    ['km', 'キロメートル'], ['cm', 'センチメートル'], ['mm', 'ミリメートル'],
    ['kg', 'キログラム'], ['mL', 'ミリリットル'], ['dL', 'デシリットル'],
    ['ha', 'ヘクタール'], ['m', 'メートル'], ['g', 'グラム'], ['L', 'リットル'], ['a', 'アール'], ['t', 'トン']
  ];
  M.sayMath = function (s) {
    s = String(s);
    UNIT_SAY.forEach(function (u) {
      s = s.replace(new RegExp('([0-9０-９）)□xyん ])' + u[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![A-Za-z²³])', 'g'), '$1' + u[1]);
    });
    return s
      .replace(/(\d)\s*:\s*(\d)/g, '$1 たい $2')
      .replace(/＋|\+/g, ' たす ')
      .replace(/−|－|(\d) - (\d)/g, function (m, a, b) { return a ? a + ' ひく ' + b : ' ひく '; })
      .replace(/×/g, ' かける ')
      .replace(/÷/g, ' わる ')
      .replace(/＝|=/g, ' は ')
      .replace(/□/g, 'しかく')
      .replace(/°/g, 'ど')
      .replace(/%/g, 'パーセント')
      .replace(/[？?]/g, '？')
      .replace(/\s+/g, ' ')
      .trim();
  };

  /* ---------- 分数の表示 ---------- */
  M.frac = function (n, d) {
    return '<span class="frac"><span>' + n + '</span><span>' + d + '</span></span>';
  };
  M.mixed = function (w, n, d) { // 帯分数
    if (n === 0) return String(w);
    if (w === 0) return M.frac(n, d);
    return '<span class="mixed">' + w + M.frac(n, d) + '</span>';
  };
  M.gcd = function (a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { var t = a % b; a = b; b = t; } return a; };

  /* ---------- 図 ---------- */
  M.fig = {};
  // 絵文字を n こ並べる（数える問題）
  M.fig.objects = function (emoji, n, perRow) {
    perRow = perRow || 5;
    var html = '<div class="objs" style="--per:' + perRow + '">';
    for (var i = 0; i < n; i++) html += '<span>' + emoji + '</span>';
    return html + '</div>';
  };
  // とけい（アナログ）
  M.fig.clock = function (h, m) {
    var cx = 100, cy = 100, s = '';
    s += '<svg class="clock" viewBox="0 0 200 200" role="img" aria-label="とけい">';
    s += '<circle cx="100" cy="100" r="92" fill="#fff" stroke="#5B8DEF" stroke-width="8"/>';
    for (var i = 0; i < 60; i++) {
      var a = i * Math.PI / 30, r1 = i % 5 === 0 ? 74 : 80;
      s += '<line x1="' + (cx + r1 * Math.sin(a)).toFixed(1) + '" y1="' + (cy - r1 * Math.cos(a)).toFixed(1) +
        '" x2="' + (cx + 84 * Math.sin(a)).toFixed(1) + '" y2="' + (cy - 84 * Math.cos(a)).toFixed(1) +
        '" stroke="#7A8699" stroke-width="' + (i % 5 === 0 ? 3 : 1.2) + '"/>';
    }
    for (var k = 1; k <= 12; k++) {
      var b = k * Math.PI / 6;
      s += '<text x="' + (cx + 60 * Math.sin(b)).toFixed(1) + '" y="' + (cy - 60 * Math.cos(b) + 7).toFixed(1) +
        '" text-anchor="middle" font-size="20" font-weight="700" fill="#33415C">' + k + '</text>';
    }
    var ma = m * Math.PI / 30, ha = ((h % 12) + m / 60) * Math.PI / 6;
    s += '<line x1="100" y1="100" x2="' + (cx + 44 * Math.sin(ha)).toFixed(1) + '" y2="' + (cy - 44 * Math.cos(ha)).toFixed(1) +
      '" stroke="#E4572E" stroke-width="9" stroke-linecap="round"/>';
    s += '<line x1="100" y1="100" x2="' + (cx + 70 * Math.sin(ma)).toFixed(1) + '" y2="' + (cy - 70 * Math.cos(ma)).toFixed(1) +
      '" stroke="#2F6FD6" stroke-width="6" stroke-linecap="round"/>';
    s += '<circle cx="100" cy="100" r="7" fill="#33415C"/></svg>';
    return s;
  };
  // 大きな文字（式や単語を大きく見せる）
  M.fig.big = function (html, cls) {
    return '<div class="bigtext' + (cls ? ' ' + cls : '') + '">' + html + '</div>';
  };
})();
