/* まなびのもり 算数（1〜6年）
 * 単元ごとに gen(rng) が1問を作る（数は毎回ランダム）。
 * check は tools/verify_math.mjs が別の計算で正解を確かめるための情報。
 * 1・2年の問題文は ひらがな・カタカナ、3年以上は漢字に {漢字|よみ} でふりがな。 */
(function () {
  'use strict';
  var M = window.MANABI;
  var F = M.frac, MX = M.mixed;

  /* ================= 共通 ================= */
  function fin(q) { // 読み上げ文をつける
    if (!q.say) q.say = M.sayMath(M.plain(q.q));
    if (q.explain && !q.explainSay) q.explainSay = M.sayMath(M.plain(q.explain));
    q.ansSay = M.sayMath(M.plain(q.choices[q.answer]));
    return q;
  }
  // 数の問題。o = { q, fig, ans, wrong[], unit, fmt, explain, key, expr, min }
  function num(rng, o) {
    var u = o.unit || '';
    var fmt = o.fmt || D;
    var wr = (o.wrong || []).slice();
    M.nearNums(o.ans, rng, { min: o.min === undefined ? 0 : o.min, steps: o.steps }).forEach(function (v) { wr.push(v); });
    var c = M.makeChoices(fmt(o.ans) + u, wr.filter(function (w) { return w !== o.ans && w >= (o.min === undefined ? 0 : o.min) && isFinite(w); })
      .map(function (w) { return fmt(w) + u; }), rng);
    return fin({ q: o.q, fig: o.fig, choices: c.choices, answer: c.answer, explain: o.explain, key: o.key,
      check: o.check || { t: 'num', expr: o.expr, unit: u } });
  }
  // 文字の選択肢の問題
  function pick(rng, o) {
    var c = M.makeChoices(o.ans, o.wrong, rng);
    return fin({ q: o.q, fig: o.fig, choices: c.choices, answer: c.answer, explain: o.explain, key: o.key, check: o.check, wide: o.wide });
  }
  function D(x) { return String(+(+x).toFixed(6)); }      // 小数の表示（誤差を消す）
  function dec(n, scale) { return n / scale; }              // 整数 n を scale でわった小数
  var OPS = { '+': 'たす', '−': 'ひく', '×': 'かける', '÷': 'わる' };
  function sayEq(a, op, b) { return a + ' ' + OPS[op] + ' ' + b + ' は？'; }
  function big(s) { return M.fig.big(s); }
  function hour12(h) { h = ((h - 1) % 12 + 12) % 12 + 1; return h; }

  // 分数 [分子, 分母]
  function red(n, d) { var g = M.gcd(n, d) || 1; return [n / g, d / g]; }
  function fhtml(n, d) { // 約分して表示（仮分数は帯分数に）
    var r = red(n, d); n = r[0]; d = r[1];
    if (d === 1) return String(n);
    if (n > d) return MX(Math.floor(n / d), n % d, d);
    return F(n, d);
  }
  function fexpr(n, d) { return '(' + n + '/' + d + ')'; }
  function lcm(a, b) { return a / M.gcd(a, b) * b; }

  /* ================= 図 ================= */
  var SVG = function (w, h, body, cls) {
    return '<svg class="mfig ' + (cls || '') + '" viewBox="0 0 ' + w + ' ' + h + '" width="' + w + '" height="' + h + '">' + body + '</svg>';
  };
  var STROKE = 'stroke="#2F78C4" stroke-width="4" fill="#DDEEFF"';
  function T(x, y, s, o) { return '<text x="' + x + '" y="' + y + '" text-anchor="' + ((o && o.a) || 'middle') + '" font-size="' + ((o && o.fs) || 20) + '" font-weight="700" fill="#2B3445">' + s + '</text>'; }
  function hissan(a, op, b) {
    var sa = String(a), sb = String(b), w = Math.max(sa.length, sb.length) + 1, h = '';
    function row(s, lead) {
      var out = '';
      for (var i = 0; i < w; i++) {
        var k = i - (w - s.length);
        out += '<span>' + (i === 0 && lead ? lead : (k >= 0 ? s[k] : '')) + '</span>';
      }
      return out;
    }
    h += row(sa, '') + row(sb, op) + '<span class="ln"></span>';
    return '<div class="hissan" style="--w:' + w + '">' + h + '</div>';
  }
  function rectFig(wl, hl, wr, hr) { // 長方形（wr:hr は見た目の比）
    var W = 220, H = 140, k = Math.min(W / wr, H / hr), w = Math.max(60, wr * k), h = Math.max(40, hr * k);
    var x = (260 - w) / 2, y = 20;
    return SVG(260, h + 60, '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" ' + STROKE + '/>' +
      T(x + w / 2, y + h + 28, wl) + T(x + w + 6, y + h / 2 + 7, hl, { a: 'start' }));
  }
  function triFig(bl, hl) {
    return SVG(280, 190, '<polygon points="30,160 230,160 170,30" ' + STROKE + '/>' +
      '<line x1="170" y1="30" x2="170" y2="160" stroke="#E4572E" stroke-width="3" stroke-dasharray="7 5"/>' +
      '<rect x="170" y="146" width="14" height="14" fill="none" stroke="#E4572E" stroke-width="2"/>' +
      T(130, 186, bl) + T(178, 104, hl, { a: 'start' }));
  }
  function paraFig(bl, hl) {
    return SVG(290, 190, '<polygon points="30,160 210,160 260,40 80,40" ' + STROKE + '/>' +
      '<line x1="210" y1="40" x2="210" y2="160" stroke="#E4572E" stroke-width="3" stroke-dasharray="7 5"/>' +
      T(120, 186, bl) + T(216, 108, hl, { a: 'start' }));
  }
  function trapFig(tl, bl, hl) {
    return SVG(290, 200, '<polygon points="30,160 260,160 200,50 90,50" ' + STROKE + '/>' +
      '<line x1="200" y1="50" x2="200" y2="160" stroke="#E4572E" stroke-width="3" stroke-dasharray="7 5"/>' +
      T(145, 38, tl) + T(145, 188, bl) + T(206, 112, hl, { a: 'start' }));
  }
  function rhombFig(d1, d2) {
    return SVG(280, 200, '<polygon points="140,15 255,100 140,185 25,100" ' + STROKE + '/>' +
      '<line x1="25" y1="100" x2="255" y2="100" stroke="#E4572E" stroke-width="3" stroke-dasharray="7 5"/>' +
      '<line x1="140" y1="15" x2="140" y2="185" stroke="#E4572E" stroke-width="3" stroke-dasharray="7 5"/>' +
      T(200, 92, d1) + T(148, 150, d2, { a: 'start' }));
  }
  function circleFig(label, kind) {
    var line = kind === 'd' ? '<line x1="40" y1="100" x2="200" y2="100" stroke="#E4572E" stroke-width="4"/>' :
      '<line x1="120" y1="100" x2="200" y2="100" stroke="#E4572E" stroke-width="4"/>';
    return SVG(240, 200, '<circle cx="120" cy="100" r="80" ' + STROKE + '/>' + line +
      '<circle cx="120" cy="100" r="4" fill="#2B3445"/>' + T(kind === 'd' ? 120 : 160, 90, label));
  }
  function angleFig(deg) {
    var r = 110, a = deg * Math.PI / 180, cx = 40, cy = 150;
    if (deg > 90) cx = 150;
    var x2 = cx + r * Math.cos(a), y2 = cy - r * Math.sin(a);
    var ar = 34, ax = cx + ar * Math.cos(a), ay = cy - ar * Math.sin(a);
    return SVG(300, 175, '<line x1="' + cx + '" y1="' + cy + '" x2="' + (cx + r + 30) + '" y2="' + cy + '" stroke="#2B3445" stroke-width="5" stroke-linecap="round"/>' +
      '<line x1="' + cx + '" y1="' + cy + '" x2="' + x2.toFixed(1) + '" y2="' + y2.toFixed(1) + '" stroke="#2B3445" stroke-width="5" stroke-linecap="round"/>' +
      (deg === 90 ? '<rect x="' + cx + '" y="' + (cy - 26) + '" width="26" height="26" fill="none" stroke="#E4572E" stroke-width="3"/>' :
        '<path d="M ' + (cx + ar) + ' ' + cy + ' A ' + ar + ' ' + ar + ' 0 0 0 ' + ax.toFixed(1) + ' ' + ay.toFixed(1) + '" fill="none" stroke="#E4572E" stroke-width="4"/>'), 'angle');
  }
  function cuboidFig(a, b, c) { // よこ・おく・高さ
    return SVG(290, 210, '<polygon points="30,70 190,70 190,180 30,180" ' + STROKE + '/>' +
      '<polygon points="30,70 80,30 240,30 190,70" fill="#C7E0FA" stroke="#2F78C4" stroke-width="4"/>' +
      '<polygon points="190,70 240,30 240,140 190,180" fill="#B3D4F5" stroke="#2F78C4" stroke-width="4"/>' +
      T(110, 202, a) + T(232, 172, b, { a: 'start' }) + T(24, 130, c, { a: 'end' }), 'cuboid');
  }
  function cylFig(rl, hl) {
    return SVG(260, 220, '<rect x="50" y="40" width="140" height="140" fill="#DDEEFF"/>' +
      '<ellipse cx="120" cy="180" rx="70" ry="20" fill="#DDEEFF" stroke="#2F78C4" stroke-width="4"/>' +
      '<line x1="50" y1="40" x2="50" y2="180" stroke="#2F78C4" stroke-width="4"/><line x1="190" y1="40" x2="190" y2="180" stroke="#2F78C4" stroke-width="4"/>' +
      '<ellipse cx="120" cy="40" rx="70" ry="20" fill="#C7E0FA" stroke="#2F78C4" stroke-width="4"/>' +
      '<line x1="120" y1="40" x2="190" y2="40" stroke="#E4572E" stroke-width="3"/>' + T(155, 32, rl) + T(198, 116, hl, { a: 'start' }));
  }
  function fracFig(d, k) { // 円を d 等分して k こ ぬる
    var s = '', cx = 100, cy = 100, r = 85;
    for (var i = 0; i < d; i++) {
      var a0 = -Math.PI / 2 + i * 2 * Math.PI / d, a1 = a0 + 2 * Math.PI / d;
      var x0 = cx + r * Math.cos(a0), y0 = cy + r * Math.sin(a0), x1 = cx + r * Math.cos(a1), y1 = cy + r * Math.sin(a1);
      s += '<path d="M' + cx + ' ' + cy + ' L' + x0.toFixed(1) + ' ' + y0.toFixed(1) + ' A' + r + ' ' + r + ' 0 0 1 ' + x1.toFixed(1) + ' ' + y1.toFixed(1) + ' Z" fill="' + (i < k ? '#FFB703' : '#fff') + '" stroke="#2F78C4" stroke-width="3"/>';
    }
    return '<svg class="mfig" data-d="' + d + '" data-k="' + k + '" viewBox="0 0 200 200" width="200" height="200">' + s + '</svg>';
  }
  function triSides(a, b, c, la, lb, lc) { // 3辺の長さから三角形をかく（a=底辺）
    var cosA = (a * a + c * c - b * b) / (2 * a * c); // 底辺の左はしの角
    var x3 = c * cosA, y3 = c * Math.sqrt(Math.max(0, 1 - cosA * cosA));
    var k = Math.min(200 / a, 140 / Math.max(y3, 1)), ox = (280 - a * k) / 2, oy = 170;
    var P = [[ox, oy], [ox + a * k, oy], [ox + x3 * k, oy - y3 * k]];
    var pts = P.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ');
    return SVG(280, 200, '<polygon points="' + pts + '" ' + STROKE + '/>' +
      T((P[0][0] + P[1][0]) / 2, oy + 24, la) +
      T((P[1][0] + P[2][0]) / 2 + 12, (P[1][1] + P[2][1]) / 2, lb, { a: 'start' }) +
      T((P[0][0] + P[2][0]) / 2 - 12, (P[0][1] + P[2][1]) / 2, lc, { a: 'end' }));
  }
  function table(rows) {
    var h = '<table class="mtable">';
    rows.forEach(function (r) { h += '<tr>' + r.map(function (c, i) { return (i === 0 ? '<th>' : '<td>') + c + (i === 0 ? '</th>' : '</td>'); }).join('') + '</tr>'; });
    return h + '</table>';
  }

  /* ================= 1年 ================= */
  var EMO = ['🍎', '🍓', '🐟', '🚗', '🌷', '⭐', '🍙', '🐤', '🎈', '🍩'];
  function fun(n) { return [0, 1, 3, 4, 6, 8].indexOf(n % 10) >= 0 ? 'ぷん' : 'ふん'; }
  function fmtClock(h, m) {
    if (m === 0) return h + 'じ';
    if (m === 30) return h + 'じはん';
    return h + 'じ' + m + (m % 10 === 0 ? 'ぷん' : 'ふん');
  }
  M.addUnits('math', 1, [
    { id: 'kazu10', title: 'かずを かぞえよう', icon: '🍎', gen: function (r) {
      var n = r.int(1, 10), e = r.pick(EMO);
      return num(r, { q: 'いくつ あるかな？', fig: M.fig.objects(e, n, 5), ans: n, min: 1, steps: [1, -1, 2, -2, 3, -3],
        explain: 'ひとつずつ かぞえると ' + n + 'こ。', key: e + n, check: { t: 'count' } });
    } },
    { id: 'ikutsu', title: 'いくつと いくつ', icon: '🧩', gen: function (r) {
      var t = r.int(5, 10), a = r.int(1, t - 1);
      return num(r, { q: t + 'は ' + a + 'と いくつ？', fig: big(t + ' は ' + a + ' と □'), ans: t - a, min: 0, wrong: [t, a],
        explain: a + 'と ' + (t - a) + 'で ' + t + '。', key: t + '-' + a, expr: t + '-' + a });
    } },
    { id: 'tashi', title: 'たしざん', icon: '➕', gen: function (r) {
      var a, b;
      if (r.chance(0.6)) { a = r.int(1, 9); b = r.int(1, 10 - a); } else { a = 10 + r.int(0, 8); b = r.int(1, 19 - a); }
      return num(r, { q: a + ' + ' + b + ' = ？', say: sayEq(a, '+', b), fig: big(a + ' + ' + b + ' = □'), ans: a + b, min: 1,
        explain: a + 'に ' + b + 'を たすと ' + (a + b) + '。', key: a + '+' + b, expr: a + '+' + b });
    } },
    { id: 'hiki', title: 'ひきざん', icon: '➖', gen: function (r) {
      var a, b;
      if (r.chance(0.6)) { a = r.int(2, 10); b = r.int(1, a); } else { a = 10 + r.int(1, 9); b = r.int(1, a - 10); }
      return num(r, { q: a + ' − ' + b + ' = ？', say: sayEq(a, '−', b), fig: big(a + ' − ' + b + ' = □'), ans: a - b, min: 0, wrong: [a + b],
        explain: a + 'から ' + b + 'を ひくと ' + (a - b) + '。', key: a + '-' + b, expr: a + '-' + b });
    } },
    { id: 'kuriagari', title: 'くりあがりの ある たしざん', icon: '🔟', gen: function (r) {
      var a = r.int(2, 9), b = r.int(Math.max(2, 11 - a), 9), need = 10 - a, rest = b - need;
      return num(r, { q: a + ' + ' + b + ' = ？', say: sayEq(a, '+', b), fig: big(a + ' + ' + b + ' = □'), ans: a + b, min: 1, wrong: [a + b - 10],
        explain: a + 'は あと ' + need + 'で 10。' + b + 'を ' + need + 'と ' + rest + 'に わけて、10と ' + rest + 'で ' + (a + b) + '。',
        key: a + '+' + b, expr: a + '+' + b });
    } },
    { id: 'kurisagari', title: 'くりさがりの ある ひきざん', icon: '🔙', gen: function (r) {
      var b = r.int(2, 9), o = r.int(1, b - 1), a = 10 + o;
      return num(r, { q: a + ' − ' + b + ' = ？', say: sayEq(a, '−', b), fig: big(a + ' − ' + b + ' = □'), ans: a - b, min: 0, wrong: [b - o, a - b + 10],
        explain: a + 'を 10と ' + o + 'に わける。10 − ' + b + ' = ' + (10 - b) + '、' + (10 - b) + ' + ' + o + ' = ' + (a - b) + '。',
        key: a + '-' + b, expr: a + '-' + b });
    } },
    { id: 'ookii', title: 'おおきい かず（120まで）', icon: '💯', gen: function (r) {
      var k = r.int(0, 2);
      if (k === 0) {
        var t = r.int(1, 9), o = r.int(0, 9), ans = t * 10 + o;
        return num(r, { q: '10が ' + t + 'こと 1が ' + o + 'こで いくつ？', ans: ans, min: 1, wrong: [o * 10 + t, t + o],
          fig: '<div class="objs-wrap">' + M.fig.objects('🔟', t, 5) + (o ? M.fig.objects('🔹', o, 5) : '') + '</div>',
          explain: '10が ' + t + 'こで ' + (t * 10) + '。' + (t * 10) + 'と ' + o + 'で ' + ans + '。', key: 'tn' + ans, expr: t + '*10+' + o });
      }
      if (k === 1) {
        var d = r.pick([1, 2, 5, 10]), s = r.int(1, 120 - 3 * d), seq = [s, s + d, '□', s + 3 * d];
        return num(r, { q: '□に はいる かずは？', fig: big(seq.join('　')), ans: s + 2 * d, min: 1, wrong: [s + 2 * d + 1, s + 2 * d - 1, s + 3 * d + d],
          explain: d + 'ずつ ふえて いるよ。' + (s + d) + 'の つぎは ' + (s + 2 * d) + '。', key: 'sq' + s + '-' + d, expr: (s + 2 * d) + '' });
      }
      var base = r.int(20, 110), nums = r.shuffle([base, base + r.int(1, 5), base - r.int(1, 9), base + 10]).filter(function (v) { return v <= 120; });
      while (nums.length < 4) nums.push(Math.max(1, base - 10 - nums.length));
      var mx = Math.max.apply(null, nums);
      return pick(r, { q: 'いちばん おおきい かずは どれ？', ans: String(mx), wrong: nums.filter(function (v) { return v !== mx; }).map(String),
        explain: '10の くらいから くらべよう。いちばん おおきいのは ' + mx + '。', key: 'mx' + nums.join(','), check: { t: 'max' } });
    } },
    { id: 'tokei', title: 'とけい', icon: '🕐', gen: function (r) {
      var h = r.int(1, 12), m = r.chance(0.7) ? r.pick([0, 30]) : r.pick([5, 10, 15, 20, 25, 35, 40, 45, 50, 55]);
      var wr;
      if (m === 0) wr = [fmtClock(hour12(h + 1), 0), fmtClock(h, 30), fmtClock(hour12(h - 1), 0), '12じ'];
      else if (m === 30) wr = [fmtClock(hour12(h + 1), 30), fmtClock(h, 0), fmtClock(hour12(h + 1), 0), fmtClock(hour12(h - 1), 30)];
      else wr = [h + 'じ' + (m / 5) + fun(m / 5), fmtClock(hour12(h + 1), m), fmtClock(h, (m + 5) % 60 || 5), fmtClock(m / 5, h * 5 % 60 || 5)];
      return pick(r, { q: 'なんじ（なんじ なんぷん）かな？', fig: M.fig.clock(h, m), ans: fmtClock(h, m), wrong: wr,
        explain: 'みじかい はりで 「なんじ」、ながい はりで 「なんぷん」を よむよ。' + (m === 30 ? 'ながい はりが 6の ときは 「はん」。' : ''),
        key: h + ':' + m, check: { t: 'clock', h: h, m: m } });
    } },
    { id: 'katachi', title: 'かたち', icon: '🔷', gen: function (r) {
      if (r.chance(0.5)) {
        var S = [
          ['まる', '<circle cx="110" cy="80" r="62" ' + STROKE + '/>'],
          ['さんかく', '<polygon points="110,15 190,145 30,145" ' + STROKE + '/>'],
          ['ましかく', '<rect x="45" y="15" width="130" height="130" ' + STROKE + '/>'],
          ['ながしかく', '<rect x="15" y="40" width="190" height="90" ' + STROKE + '/>']
        ];
        var s = r.pick(S);
        return pick(r, { q: 'この かたちの なまえは？', fig: SVG(220, 160, s[1]), ans: s[0], wrong: S.filter(function (x) { return x !== s; }).map(function (x) { return x[0]; }),
          explain: 'これは 「' + s[0] + '」の かたち。', key: s[0], check: { t: 'shape', name: s[0] } });
      }
      var T3 = [['📦', 'はこの かたち'], ['🎲', 'さいころの かたち'], ['🥫', 'つつの かたち'], ['⚽', 'ボールの かたち']];
      var t3 = r.pick(T3);
      return pick(r, { q: 'これは どの かたちの なかま？', fig: M.fig.big(t3[0], 'emoji'), ans: t3[1], wrong: T3.filter(function (x) { return x !== t3; }).map(function (x) { return x[1]; }),
        explain: t3[0] + ' は 「' + t3[1] + '」。', key: t3[0], check: { t: 'shape', name: t3[1] } });
    } }
  ]);

  /* ================= 2年 ================= */
  function addNoCarry(a, b) { // くりあがりを わすれた こたえ
    var s = 0, p = 1;
    while (a > 0 || b > 0) { s += ((a % 10 + b % 10) % 10) * p; a = Math.floor(a / 10); b = Math.floor(b / 10); p *= 10; }
    return s;
  }
  function subAbsDigits(a, b) { // 大きいほうから ひく まちがい
    var s = 0, p = 1;
    while (a > 0 || b > 0) { s += Math.abs(a % 10 - b % 10) * p; a = Math.floor(a / 10); b = Math.floor(b / 10); p *= 10; }
    return s;
  }
  function fmtLen(mm) { // mm → 「1m20cm」「3cm5mm」
    var m = Math.floor(mm / 1000), cm = Math.floor(mm % 1000 / 10), r = mm % 10, s = '';
    if (m) s += m + 'm'; if (cm) s += cm + 'cm'; if (r) s += r + 'mm';
    return s || '0cm';
  }
  function fmtVol(ml) { // mL → 「1L5dL」
    var L = Math.floor(ml / 1000), dl = Math.floor(ml % 1000 / 100), r = ml % 100, s = '';
    if (L) s += L + 'L'; if (dl) s += dl + 'dL'; if (r) s += r + 'mL';
    return s || '0L';
  }
  function fmtHM(min) { var h = Math.floor(min / 60), m = min % 60; return (h ? h + 'じかん' : '') + (m ? m + fun(m) : ''); }
  function fmtClock2(h, m) { return h + 'じ' + (m === 0 ? '' : m + fun(m)); }

  M.addUnits('math', 2, [
    { id: 'hissan2', title: '2けたの たしざん・ひきざん', icon: '✏️', gen: function (r) {
      if (r.chance(0.5)) {
        var a = r.int(10, 99), b = r.int(10, 99), s = a + b, o1 = a % 10 + b % 10;
        return num(r, { q: 'ひっさんで けいさんしよう。', say: sayEq(a, '+', b), fig: hissan(a, '+', b), ans: s, min: 1, wrong: [addNoCarry(a, b), s + 10, s - 10],
          explain: 'いちの くらい ' + (a % 10) + '+' + (b % 10) + '=' + o1 + (o1 >= 10 ? '（10の くらいに 1 くりあがる）' : '') + '。じゅうの くらいも たして ' + s + '。',
          key: a + '+' + b, expr: a + '+' + b });
      }
      var x = r.int(20, 99), y = r.int(10, x - 1);
      return num(r, { q: 'ひっさんで けいさんしよう。', say: sayEq(x, '−', y), fig: hissan(x, '−', y), ans: x - y, min: 0, wrong: [subAbsDigits(x, y), x - y + 10, x - y - 10],
        explain: (x % 10 < y % 10 ? 'いちの くらいが ひけないので、10の くらいから 1 くりさげる。' : 'いちの くらいから じゅんに ひく。') + 'こたえは ' + (x - y) + '。',
        key: x + '-' + y, expr: x + '-' + y });
    } },
    { id: 'hissan3', title: '100より {大|おお}きい かずの けいさん', icon: '🧮', gen: function (r) {
      var k = r.int(0, 2), a, b, op;
      if (k === 0) { a = r.int(1, 8) * 100; b = r.int(1, (1000 - a) / 100) * 100; op = '+'; }
      else if (k === 1) { a = r.int(100, 989); b = r.int(2, 9); op = '+'; }
      else { a = r.int(102, 999); b = r.int(2, 9); op = '−'; }
      var ans = op === '+' ? a + b : a - b;
      return num(r, { q: a + ' ' + op + ' ' + b + ' = ？', say: sayEq(a, op, b), fig: big(a + ' ' + op + ' ' + b + ' = □'), ans: ans, min: 0,
        wrong: [ans + 10, ans - 10, ans + 100, ans - 100], steps: [1, -1, 10, -10, 100, -100],
        explain: k === 0 ? '100が ' + (a / 100) + 'こと ' + (b / 100) + 'こで、100が ' + (ans / 100) + 'こ。' : 'いちの くらいから けいさんすると ' + ans + '。',
        key: a + op + b, expr: a + (op === '+' ? '+' : '-') + b });
    } },
    { id: 'kuku', title: 'かけ{算|ざん}{九九|くく}', icon: '✖️', gen: function (r) {
      var a = r.int(1, 9), b = r.int(1, 9), p = a * b;
      return num(r, { q: a + ' × ' + b + ' = ？', say: sayEq(a, '×', b), fig: big(a + ' × ' + b + ' = □'), ans: p, min: 0,
        wrong: [a * (b + 1), a * (b - 1), (a + 1) * b, (a - 1) * b, a + b],
        explain: a + ' × ' + b + ' は、' + a + 'を ' + b + 'かい たした かず。' + a + 'の だんで ' + p + '。', key: a + 'x' + b, expr: a + '*' + b });
    } },
    { id: 'nagasa', title: 'ながさ（cm・mm・m）', icon: '📏', gen: function (r) {
      var k = r.int(0, 3);
      if (k === 0) { var c = r.int(1, 15), m = r.int(1, 9), v = c * 10 + m;
        return num(r, { q: c + 'cm' + m + 'mm は なんmm？', ans: v, unit: 'mm', min: 1, wrong: [c + m, c * 100 + m, (c + m) * 10],
          explain: '1cm = 10mm。' + c + 'cm = ' + (c * 10) + 'mm、あわせて ' + v + 'mm。', key: 'cmmm' + v, check: { t: 'qty', base: 'mm', value: v } }); }
      if (k === 1) { var mm = r.int(11, 99); if (mm % 10 === 0) mm++;
        return pick(r, { q: mm + 'mm は なんcm なんmm？', ans: fmtLen(mm), wrong: [fmtLen(mm % 10 * 10 + Math.floor(mm / 10)), fmtLen(mm * 10), fmtLen(mm + 10), fmtLen(mm > 20 ? mm - 10 : mm + 20), fmtLen(mm % 9 === 8 ? mm - 1 : mm + 1)],
          explain: '10mm = 1cm。' + mm + 'mm は ' + fmtLen(mm) + '。', key: 'mm' + mm, check: { t: 'qty', base: 'mm', value: mm } }); }
      if (k === 2) { var M1 = r.int(1, 3), cm = r.int(1, 99), v2 = M1 * 100 + cm;
        return num(r, { q: M1 + 'm' + cm + 'cm は なんcm？', ans: v2, unit: 'cm', min: 1, wrong: [M1 * 10 + cm, M1 + cm, M1 * 1000 + cm],
          explain: '1m = 100cm。' + M1 + 'm = ' + (M1 * 100) + 'cm、あわせて ' + v2 + 'cm。', key: 'mcm' + v2, check: { t: 'qty', base: 'cm', value: v2 } }); }
      var tot = r.int(101, 399); if (tot % 100 === 0) tot++;
      return pick(r, { q: tot + 'cm は なんm なんcm？', ans: fmtLen(tot * 10), wrong: [fmtLen(Math.floor(tot / 10) * 1000 + tot % 10 * 10), fmtLen(tot % 100 * 10 + Math.floor(tot / 100) * 10), fmtLen((Math.floor(tot / 100) + 1) * 1000 + tot % 100 * 10)],
        explain: '100cm = 1m。' + tot + 'cm は ' + fmtLen(tot * 10) + '。', key: 'cm' + tot, check: { t: 'qty', base: 'mm', value: tot * 10 } });
    } },
    { id: 'kasa', title: 'かさ（L・dL・mL）', icon: '🥛', gen: function (r) {
      var k = r.int(0, 3);
      if (k === 0) { var f = r.pick([['1L', 'dL', 10], ['1dL', 'mL', 100], ['1L', 'mL', 1000]]);
        return num(r, { q: f[0] + ' は なん' + f[1] + '？', ans: f[2], unit: f[1], min: 1, wrong: [10, 100, 1000, 10000].filter(function (x) { return x !== f[2]; }),
          explain: f[0] + ' = ' + f[2] + f[1] + '。', key: f[0] + f[1], check: { t: 'qty', base: 'mL', value: f[0] === '1L' ? 1000 : 100, unit: f[1] } }); }
      if (k === 1) { var L = r.int(1, 5), d = r.int(1, 9), v = L * 10 + d;
        return num(r, { q: L + 'L' + d + 'dL は なんdL？', ans: v, unit: 'dL', min: 1, wrong: [L + d, L * 100 + d, (L + d) * 10],
          explain: '1L = 10dL。' + L + 'L = ' + (L * 10) + 'dL、あわせて ' + v + 'dL。', key: 'Ld' + v, check: { t: 'qty', base: 'mL', value: v * 100, unit: 'dL' } }); }
      if (k === 2) { var dl = r.int(11, 49); if (dl % 10 === 0) dl++;
        return pick(r, { q: dl + 'dL は なんL なんdL？', ans: fmtVol(dl * 100), wrong: [fmtVol(dl % 10 * 1000 + Math.floor(dl / 10) * 100), fmtVol(dl * 10), fmtVol((Math.floor(dl / 10) + 1) * 1000 + dl % 10 * 100), fmtVol(dl * 100 + (dl % 10 === 9 ? -100 : 100))],
          explain: '10dL = 1L。' + dl + 'dL は ' + fmtVol(dl * 100) + '。', key: 'dl' + dl, check: { t: 'qty', base: 'mL', value: dl * 100 } }); }
      var a = r.int(1, 4), b = r.int(1, 9), c = r.int(1, 4), e = r.int(1, 9), tot = (a + c) * 1000 + (b + e) * 100;
      return pick(r, { q: a + 'L' + b + 'dL + ' + c + 'L' + e + 'dL = ？', ans: fmtVol(tot), wrong: [fmtVol((a + c) * 1000 + (b + e) % 10 * 100), fmtVol((a + c) * 1000 + (b + e) * 10), fmtVol(tot + 1000), fmtVol(tot - 100), fmtVol(tot + 100)],
        explain: 'L どうし、dL どうしを たす。dL が 10 を こえたら 1L に なおす。', key: 'add' + a + b + c + e, check: { t: 'qty', base: 'mL', value: tot } });
    } },
    { id: 'jikoku', title: 'じこくと じかん', icon: '⏰', gen: function (r) {
      var k = r.int(0, 2);
      if (k === 0) { var f = r.pick([['1じかんは なんぷん？', 60, 'ぷん'], ['1にちは なんじかん？', 24, 'じかん'], ['ごぜんは なんじかん？', 12, 'じかん']]);
        return num(r, { q: f[0], ans: f[1], unit: f[2], min: 1, wrong: [100, 10, 30, 12, 24, 60].filter(function (x) { return x !== f[1]; }),
          explain: f[0].replace('？', '') + ' → ' + f[1] + f[2] + '。', key: f[0], check: { t: 'num', expr: String(f[1]), unit: f[2] } }); }
      if (k === 1) { var mins = r.int(65, 150); if (mins % 5) mins -= mins % 5;
        return pick(r, { q: mins + fun(mins) + 'は なんじかん なんぷん？', ans: fmtHM(mins), wrong: [fmtHM(mins + 60), fmtHM(mins - 10), fmtHM(mins + 10), fmtHM(mins + 40)],
          explain: '60ぷんで 1じかん。' + mins + fun(mins) + 'は ' + fmtHM(mins) + '。', key: 'hm' + mins, check: { t: 'qty', base: 'min', value: mins } }); }
      var h = r.int(1, 11), m = r.int(0, 8) * 5, d = r.pick([10, 15, 20, 30, 40]), m2 = m + d, h2 = h + Math.floor(m2 / 60); m2 = m2 % 60;
      var ans = fmtClock2(hour12(h2), m2);
      return pick(r, { q: 'この とけいの ' + d + fun(d) + 'あとの じこくは？', fig: M.fig.clock(h, m), ans: ans,
        wrong: [fmtClock2(h, (m - d + 60) % 60), fmtClock2(hour12(h2 + 1), m2), fmtClock2(hour12(h2), (m2 + 10) % 60), fmtClock2(h, m)],
        explain: 'いまは ' + fmtClock2(h, m) + '。' + d + fun(d) + 'すすめると ' + ans + '。', key: h + ':' + m + '+' + d, check: { t: 'clock', h: hour12(h2), m: m2 } });
    } },
    { id: 'kazu1000', title: '1000・10000までの かず', icon: '🔢', gen: function (r) {
      var k = r.int(0, 2);
      if (k === 0) { var h = r.int(1, 9), t = r.int(0, 9), o = r.int(0, 9), v = h * 100 + t * 10 + o;
        return num(r, { q: '100を ' + h + 'こ、10を ' + t + 'こ、1を ' + o + 'こ あわせた かずは？', ans: v, min: 1,
          wrong: [h * 10 + t + o * 100, Number(String(h) + String(t || '') + String(o)), h * 100 + o * 10 + t, v + 100],
          explain: '100の くらいが ' + h + '、10の くらいが ' + t + '、1の くらいが ' + o + 'で ' + v + '。', key: 'h' + v, expr: h + '*100+' + t + '*10+' + o }); }
      if (k === 1) { var n = r.int(2, 9), w = r.pick([[1000, '1000を ' + n + 'こ あつめた かずは？'], [100, '100を ' + (n * 10) + 'こ あつめた かずは？']]), ans = w[0] === 1000 ? n * 1000 : n * 1000;
        return num(r, { q: w[1], ans: ans, min: 1, wrong: [n * 100, n * 10000, n * 10], steps: [1000, -1000, 100, -100],
          explain: w[0] === 1000 ? '1000が ' + n + 'こで ' + ans + '。' : '100が 10こで 1000。100が ' + (n * 10) + 'こで ' + ans + '。', key: 'k' + w[1], expr: String(ans) }); }
      var step = r.pick([100, 1000]), s = r.int(1, step === 100 ? 9 : 6) * step, seq = [s, s + step, '□', s + 3 * step];
      return num(r, { q: '□に はいる かずは？', fig: big(seq.join('　')), ans: s + 2 * step, min: 1, wrong: [s + 2 * step + 10, s + 2 * step - step / 10, s + 4 * step],
        steps: [step, -step, step / 10], explain: step + 'ずつ ふえて いるよ。', key: 'sq' + s + '-' + step, expr: String(s + 2 * step) });
    } },
    { id: 'sankaku', title: '{三角形|さんかくけい}と {四角形|しかくけい}', icon: '📐', gen: function (r) {
      var names = ['{長方形|ちょうほうけい}', '{正方形|せいほうけい}', '{直角三角形|ちょっかくさんかくけい}', '{三角形|さんかくけい}'];
      if (r.chance(0.6)) {
        var k = r.int(0, 3), figs = [
          '<rect x="20" y="40" width="190" height="100" ' + STROKE + '/>',
          '<rect x="55" y="20" width="120" height="120" ' + STROKE + '/>',
          '<polygon points="40,145 200,145 40,25" ' + STROKE + '/><rect x="40" y="129" width="16" height="16" fill="none" stroke="#E4572E" stroke-width="3"/>',
          '<polygon points="30,145 200,145 140,25" ' + STROKE + '/>'];
        return pick(r, { q: 'この {形|かたち}の なまえは？', fig: SVG(230, 165, figs[k]), ans: names[k], wrong: names.filter(function (_, i) { return i !== k; }),
          explain: ['かどが ぜんぶ {直角|ちょっかく}の 四角形は {長方形|ちょうほうけい}。', 'かどが ぜんぶ {直角|ちょっかく}で、へんの 長さが ぜんぶ おなじ 四角形は {正方形|せいほうけい}。',
            '{直角|ちょっかく}の かどが ある 三角形は {直角三角形|ちょっかくさんかくけい}。', '3本の まっすぐな 線で かこまれた 形は {三角形|さんかくけい}。'][k],
          key: 'f' + k, check: { t: 'shape', name: names[k] } });
      }
      var Qs = [['{三角形|さんかくけい}の へんは いくつ？', 3], ['{三角形|さんかくけい}の ちょう点は いくつ？', 3], ['{四角形|しかくけい}の へんは いくつ？', 4],
        ['{四角形|しかくけい}の ちょう点は いくつ？', 4], ['{長方形|ちょうほうけい}の {直角|ちょっかく}の かどは いくつ？', 4], ['{直角三角形|ちょっかくさんかくけい}の {直角|ちょっかく}の かどは いくつ？', 1]];
      var x = r.pick(Qs);
      return num(r, { q: x[0], ans: x[1], min: 1, wrong: [2, 3, 4, 5, 1, 6].filter(function (v) { return v !== x[1]; }), steps: [1, -1, 2],
        explain: x[0].replace('いくつ？', '') + 'は ' + x[1] + 'つ。', key: x[0], expr: String(x[1]) });
    } },
    { id: 'bunsu2', title: 'ぶんすう（1/2・1/4）', icon: '🍕', gen: function (r) {
      var d = r.pick([2, 3, 4, 8]);
      return pick(r, { q: 'いろを ぬった ところは、もとの {大|おお}きさの なんぶんの いち？', fig: fracFig(d, 1), ans: F(1, d),
        wrong: [2, 3, 4, 8].filter(function (x) { return x !== d; }).map(function (x) { return F(1, x); }),
        explain: 'おなじ {大|おお}きさに ' + d + 'つに わけた 1つぶんは ' + d + 'ぶんの 1。', key: 'f' + d, check: { t: 'fracfig' } });
    } }
  ]);

  /* ================= 3年 ================= */
  function fmtJ(n) { // 3億5000万 などの表し方
    var parts = [[1e12, '兆'], [1e8, '億'], [1e4, '万']], s = '';
    parts.forEach(function (p) { var q = Math.floor(n / p[0]); if (q) { s += q + p[1]; n -= q * p[0]; } });
    if (n) s += n;
    return s || '0';
  }
  M.addUnits('math', 3, [
    { id: 'warizan', title: 'わり{算|ざん}', icon: '➗', gen: function (r) {
      var b = r.int(1, 9), q = r.int(1, 9), a = b * q;
      return num(r, { q: a + ' ÷ ' + b + ' = ？', say: sayEq(a, '÷', b), fig: big(a + ' ÷ ' + b + ' = □'), ans: q, min: 0, wrong: [q + 1, q - 1, a - b, b],
        explain: b + 'の だんの {九九|くく}で ' + b + ' × ' + q + ' = ' + a + '。だから ' + q + '。', key: a + '/' + b, expr: a + '/' + b });
    } },
    { id: 'amari', title: 'あまりの ある わり{算|ざん}', icon: '🍬', gen: function (r) {
      var b = r.int(2, 9), q = r.int(1, 9), rem = r.int(1, b - 1), a = b * q + rem;
      function f(x, y) { return x + ' あまり ' + y; }
      return pick(r, { q: a + ' ÷ ' + b + ' = ？', say: sayEq(a, '÷', b), fig: big(a + ' ÷ ' + b + ' = □'), ans: f(q, rem),
        wrong: [f(q - 1, rem + b), f(q + 1, rem), f(q, rem === 1 ? 2 : rem - 1), f(q + 1, b - rem)].filter(function (s, i) { return i !== 0 || q > 1; }).concat([f(q - 1, rem)]),
        explain: b + ' × ' + q + ' = ' + (b * q) + '、' + a + ' − ' + (b * q) + ' = ' + rem + '。あまりは わる数 ' + b + 'より 小さく なる。', key: a + '/' + b, check: { t: 'divmod', a: a, b: b } });
    } },
    { id: 'kakehissan', title: 'かけ{算|ざん}の {筆算|ひっさん}', icon: '✏️', gen: function (r) {
      var k = r.int(0, 2), a, b;
      if (k === 0) { a = r.int(12, 98); b = r.int(2, 9); } else if (k === 1) { a = r.int(102, 899); b = r.int(2, 9); } else { a = r.int(12, 49); b = r.int(12, 39); }
      var p = a * b, noCarry = 0, pw = 1, x = a;
      while (x > 0) { noCarry += (x % 10 * (b % 10)) % 10 * pw; x = Math.floor(x / 10); pw *= 10; }
      return num(r, { q: '{筆算|ひっさん}で {計算|けいさん}しよう。', say: sayEq(a, '×', b), fig: hissan(a, '×', b), ans: p, min: 1,
        wrong: k === 2 ? [a * (b % 10) + a * Math.floor(b / 10), p + 10, p - 10] : [noCarry, p + 10, p - 10],
        explain: k === 2 ? a + ' × ' + (b % 10) + ' = ' + (a * (b % 10)) + '、' + a + ' × ' + (b - b % 10) + ' = ' + (a * (b - b % 10)) + '。あわせて ' + p + '。' :
          '一の{位|くらい}から じゅんに かけて、くり上がりを たす。こたえは ' + p + '。', key: a + 'x' + b, expr: a + '*' + b });
    } },
    { id: 'man', title: '{大|おお}きな{数|かず}（{万|まん}）', icon: '🏙️', gen: function (r) {
      var k = r.int(0, 2);
      if (k === 0) { var a = r.int(1, 9), b = r.int(0, 9), c = r.int(1, 9), v = a * 10000 + b * 1000 + c * 100;
        return num(r, { q: '10000を ' + a + 'こ、1000を ' + b + 'こ、100を ' + c + 'こ あわせた{数|かず}は？', ans: v, min: 1, wrong: [a * 1000 + b * 100 + c * 10, a * 100000 + b * 1000 + c * 100, a * 10000 + c * 1000 + b * 100],
          explain: '{万|まん}の{位|くらい}が ' + a + '、{千|せん}の{位|くらい}が ' + b + '、{百|ひゃく}の{位|くらい}が ' + c + '。', key: 'm' + v, expr: a + '*10000+' + b + '*1000+' + c + '*100' }); }
      var n = r.int(12, 999), t = r.pick([10, 100]);
      if (k === 1) return num(r, { q: n + 'を ' + t + '{倍|ばい}した{数|かず}は？', ans: n * t, min: 1, wrong: [n * (t === 10 ? 100 : 10), n * t * 10, n + t],
        explain: t + '{倍|ばい}すると、{右|みぎ}に 0を ' + (t === 10 ? 1 : 2) + 'こ つける。', key: n + 'x' + t, expr: n + '*' + t });
      var m = r.int(12, 999) * 10;
      return num(r, { q: m + 'を 10で わった{数|かず}は？', ans: m / 10, min: 1, wrong: [m / 100, m * 10, m - 10],
        explain: '10で わると、{右|みぎ}の 0を 1こ とる。', key: m + '/10', expr: m + '/10' });
    } },
    { id: 'shosu3', title: '{小数|しょうすう}', icon: '🔹', gen: function (r) {
      var k = r.int(0, 3);
      if (k === 0) { var c = r.int(2, 29); if (c % 10 === 0) c++;
        return num(r, { q: '0.1を ' + c + 'こ {集|あつ}めた{数|かず}は？', ans: dec(c, 10), wrong: [c, dec(c, 100), dec(c + 1, 10), dec(c - 1, 10)],
          explain: '0.1が 10こで 1。0.1が ' + c + 'こで ' + D(c / 10) + '。', key: 'c' + c, expr: c + '*0.1' }); }
      if (k === 1) { var a = r.int(1, 89), b = r.int(1, 99 - a);
        return num(r, { q: D(a / 10) + ' + ' + D(b / 10) + ' = ？', fig: big(D(a / 10) + ' + ' + D(b / 10) + ' = □'), ans: dec(a + b, 10),
          wrong: [dec(a + b + 1, 10), dec(a + b - 1, 10), dec(a + b, 100), dec(a + b + 10, 10)],
          explain: '0.1が いくつ あるかで {考|かんが}える。' + a + ' + ' + b + ' = ' + (a + b) + 'で、' + D((a + b) / 10) + '。', key: a + '+' + b, expr: D(a / 10) + '+' + D(b / 10) }); }
      if (k === 2) { var x = r.int(12, 99), y = r.int(1, x - 1);
        return num(r, { q: D(x / 10) + ' − ' + D(y / 10) + ' = ？', fig: big(D(x / 10) + ' − ' + D(y / 10) + ' = □'), ans: dec(x - y, 10),
          wrong: [dec(x - y + 1, 10), dec(x - y - 1, 10), dec(x - y + 10, 10), dec(x + y, 10)],
          explain: '0.1が いくつ あるかで {考|かんが}える。' + x + ' − ' + y + ' = ' + (x - y) + 'で、' + D((x - y) / 10) + '。', key: x + '-' + y, expr: D(x / 10) + '-' + D(y / 10) }); }
      var L = r.int(11, 49); if (L % 10 === 0) L++;
      return num(r, { q: D(L / 10) + 'L は {何|なん}dL？', ans: L, unit: 'dL', min: 1, wrong: [L * 10, dec(L, 100), L + 1],
        explain: '1L = 10dL、0.1L = 1dL。だから ' + D(L / 10) + 'L = ' + L + 'dL。', key: 'L' + L, check: { t: 'qty', base: 'mL', value: L * 100, unit: 'dL' } });
    } },
    { id: 'bunsu3', title: '{分数|ぶんすう}', icon: '🍰', gen: function (r) {
      var d = r.int(3, 10), k = r.int(0, 3);
      if (k === 0) { var c = r.int(2, d);
        return pick(r, { q: F(1, d) + 'を ' + c + 'こ {集|あつ}めた{数|かず}は？', ans: c === d ? '1' : F(c, d), wrong: [F(1, d * c), F(c, d + c), F(c, d * 2), c === d ? F(d - 1, d) : F(c - 1, d)],
          explain: F(1, d) + 'が ' + c + 'こで ' + (c === d ? F(d, d) + '、つまり 1' : F(c, d)) + '。', key: 'c' + c + '/' + d, check: { t: 'num', expr: c + '/' + d } }); }
      var a = r.int(1, d - 1), b;
      if (k === 1) { b = r.int(1, d - a); var s = a + b;
        return pick(r, { q: F(a, d) + ' + ' + F(b, d) + ' = ？', fig: big(F(a, d) + ' + ' + F(b, d)), ans: s === d ? '1' : F(s, d), wrong: [F(s, d + d), F(s, d * 2 + 1), s + 1 > d ? F(s - 1, d) : (s + 1 === d ? '1' : F(s + 1, d)), F(Math.max(1, s - 1), d)],
          explain: '{分母|ぶんぼ}は そのまま、{分子|ぶんし}どうしを たす。' + a + ' + ' + b + ' = ' + s + '。', key: a + '+' + b + '/' + d, check: { t: 'num', expr: fexpr(a, d) + '+' + fexpr(b, d) } }); }
      if (k === 2) { a = r.int(2, d - 1); b = r.int(1, a - 1); var df = a - b;
        return pick(r, { q: F(a, d) + ' − ' + F(b, d) + ' = ？', fig: big(F(a, d) + ' − ' + F(b, d)), ans: F(df, d), wrong: [F(df, 0 || d * 2), F(a + b, d), F(df + 1, d), F(df, d - 1)],
          explain: '{分母|ぶんぼ}は そのまま、{分子|ぶんし}どうしを ひく。' + a + ' − ' + b + ' = ' + df + '。', key: a + '-' + b + '/' + d, check: { t: 'num', expr: fexpr(a, d) + '-' + fexpr(b, d) } }); }
      b = r.int(1, d - 1);
      return pick(r, { q: '1 − ' + F(b, d) + ' = ？', fig: big('1 − ' + F(b, d)), ans: F(d - b, d), wrong: [F(b, d), F(1, d), F(d - b, d + 1), F(d - b, d * 2), F(b, d + 1)],
        explain: '1 = ' + F(d, d) + '。' + F(d, d) + ' − ' + F(b, d) + ' = ' + F(d - b, d) + '。', key: '1-' + b + '/' + d, check: { t: 'num', expr: '1-' + fexpr(b, d) } });
    } },
    { id: 'omosa', title: '{長|なが}さと {重|おも}さ', icon: '⚖️', gen: function (r) {
      var k = r.int(0, 3);
      if (k === 0) { var f = r.pick([['1kg', 'g', 1000, 'g', 1000], ['1km', 'm', 1000, 'mm', 1000000], ['1t', 'kg', 1000, 'g', 1000000]]);
        return num(r, { q: f[0] + ' は {何|なん}' + f[1] + '？', ans: f[2], unit: f[1], min: 1, wrong: [10, 100, 10000],
          explain: f[0] + ' = ' + f[2] + f[1] + '。', key: f[0], check: { t: 'qty', base: f[3], value: f[4], unit: f[1] } }); }
      if (k === 1) { var a = r.int(1, 5), b = r.int(1, 9) * 100 + r.pick([0, 0, 50]), v = a * 1000 + b;
        return num(r, { q: a + 'kg' + b + 'g は {何|なん}g？', ans: v, unit: 'g', min: 1, wrong: [a * 100 + b, a * 10000 + b, a + b],
          explain: '1kg = 1000g。' + a + 'kg = ' + (a * 1000) + 'g、あわせて ' + v + 'g。', key: 'kg' + v, check: { t: 'qty', base: 'g', value: v } }); }
      if (k === 2) { var mm = r.int(1, 4) * 1000 + r.int(1, 9) * 100;
        var fm = function (x) { return Math.floor(x / 1000) + 'km' + (x % 1000 ? x % 1000 + 'm' : ''); };
        return pick(r, { q: mm + 'm は {何|なん}km {何|なん}m？', ans: fm(mm), wrong: [fm(Math.floor(mm / 1000) * 1000 + mm % 1000 / 10), fm(Math.floor(mm / 100) * 1000 + mm % 100), fm(mm + 1000)],
          explain: '1000m = 1km。' + mm + 'm は ' + fm(mm) + '。', key: 'km' + mm, check: { t: 'qty', base: 'm', value: mm } }); }
      var g1 = r.int(2, 9) * 100, g2 = r.int(2, 9) * 100, sum = g1 + g2;
      return num(r, { q: g1 + 'g の かごに ' + g2 + 'g の りんごを 入れました。ぜんぶで {何|なん}g？', ans: sum, unit: 'g', min: 1, wrong: [Math.abs(g1 - g2) || 50, sum + 100, sum - 100],
        explain: g1 + ' + ' + g2 + ' = ' + sum + '。', key: 'add' + g1 + '+' + g2, check: { t: 'qty', base: 'g', value: sum } });
    } },
    { id: 'en3', title: '{円|えん}と {三角形|さんかくけい}', icon: '⭕', gen: function (r) {
      var k = r.int(0, 2);
      if (k === 0) { var rad = r.int(2, 12);
        return num(r, { q: '{半径|はんけい} ' + rad + 'cm の {円|えん}の {直径|ちょっけい}は？', fig: circleFig(rad + 'cm', 'r'), ans: rad * 2, unit: 'cm', min: 1, wrong: [rad, rad + 2, rad * 4],
          explain: '{直径|ちょっけい}は {半径|はんけい}の 2{倍|ばい}。' + rad + ' × 2 = ' + (rad * 2) + '。', key: 'r' + rad, expr: rad + '*2' }); }
      if (k === 1) { var dm = r.int(2, 12) * 2;
        return num(r, { q: '{直径|ちょっけい} ' + dm + 'cm の {円|えん}の {半径|はんけい}は？', fig: circleFig(dm + 'cm', 'd'), ans: dm / 2, unit: 'cm', min: 1, wrong: [dm, dm * 2, dm / 2 + 2],
          explain: '{半径|はんけい}は {直径|ちょっけい}の {半分|はんぶん}。' + dm + ' ÷ 2 = ' + (dm / 2) + '。', key: 'd' + dm, expr: dm + '/2' }); }
      var names = ['{正三角形|せいさんかくけい}', '{二等辺三角形|にとうへんさんかくけい}', '{直角三角形|ちょっかくさんかくけい}', '{正方形|せいほうけい}'];
      var t = r.int(0, 2), sides, fig;
      if (t === 0) { var s = r.int(3, 9); sides = [s, s, s]; }
      else if (t === 1) { var e = r.int(5, 9), b = r.pick([3, 4, 6, 8, 10].filter(function (x) { return x !== e && x < 2 * e; })); sides = [b, e, e]; }
      else { var m = r.int(1, 2); sides = [4 * m, 3 * m, 5 * m]; }
      fig = t === 2 ? SVG(260, 190, '<polygon points="40,160 200,160 40,40" ' + STROKE + '/><rect x="40" y="144" width="16" height="16" fill="none" stroke="#E4572E" stroke-width="3"/>' +
        T(120, 184, sides[0] + 'cm') + T(34, 106, sides[1] + 'cm', { a: 'end' }) + T(128, 92, sides[2] + 'cm', { a: 'start' })) :
        triSides(sides[0], sides[1], sides[2], sides[0] + 'cm', sides[1] + 'cm', sides[2] + 'cm');
      return pick(r, { q: 'この {三角形|さんかくけい}の なまえは？', fig: fig, ans: names[t], wrong: names.filter(function (_, i) { return i !== t; }),
        explain: ['3つの {辺|へん}の {長|なが}さが ぜんぶ {同|おな}じ {三角形|さんかくけい}は {正三角形|せいさんかくけい}。', '2つの {辺|へん}の {長|なが}さが {同|おな}じ {三角形|さんかくけい}は {二等辺三角形|にとうへんさんかくけい}。',
          '{直角|ちょっかく}の かどが ある {三角形|さんかくけい}は {直角三角形|ちょっかくさんかくけい}。'][t], key: 't' + t + sides.join(','), check: { t: 'tri', sides: sides, right: t === 2 } });
    } },
    { id: 'shiki3', title: '□を {使|つか}った {式|しき}', icon: '🟦', gen: function (r) {
      var k = r.int(0, 3), x, a, c, eq, expl;
      if (k === 0) { x = r.int(5, 80); a = r.int(5, 80); c = x + a; eq = '□ + ' + a + ' = ' + c; expl = '□ = ' + c + ' − ' + a + ' = ' + x; }
      else if (k === 1) { a = r.int(20, 99); x = r.int(1, a - 1); c = a - x; eq = a + ' − □ = ' + c; expl = '□ = ' + a + ' − ' + c + ' = ' + x; }
      else if (k === 2) { a = r.int(2, 9); x = r.int(2, 9); c = a * x; eq = '□ × ' + a + ' = ' + c; expl = '□ = ' + c + ' ÷ ' + a + ' = ' + x; }
      else { a = r.int(2, 9); c = r.int(2, 9); x = a * c; eq = '□ ÷ ' + a + ' = ' + c; expl = '□ = ' + c + ' × ' + a + ' = ' + x; }
      return num(r, { q: '□に あてはまる{数|かず}は？', fig: big(eq), ans: x, min: 0, wrong: [c, a, k === 0 ? c + a : x + 10],
        explain: expl + '。', key: eq, check: { t: 'solve', eq: eq } });
    } }
  ]);

  /* ================= 4年 ================= */
  M.addUnits('math', 4, [
    { id: 'oku', title: '{大|おお}きな{数|かず}（{億|おく}・{兆|ちょう}）', icon: '🌏', gen: function (r) {
      var k = r.int(0, 2);
      if (k === 0) { var a = r.int(1, 9), b = r.int(1, 9), v = a * 1e8 + b * 1e7;
        return pick(r, { q: '1{億|おく}を ' + a + 'こ、1000{万|まん}を ' + b + 'こ あわせた{数|かず}は？', ans: fmtJ(v), wrong: [fmtJ(a * 1e8 + b * 1e6), fmtJ(a * 1e8 + b * 1e5), fmtJ(a * 1e9 + b * 1e8)],
          explain: '1000{万|まん}が 10こで 1{億|おく}。' + a + '{億|おく}と ' + b + '000{万|まん}で ' + fmtJ(v) + '。', key: 'o' + v, check: { t: 'jnum', value: v } }); }
      if (k === 1) { var n = r.int(2, 90), u = r.pick([[1e8, '{億|おく}'], [1e4, '{万|まん}']]), base = n * u[0];
        return pick(r, { q: n + u[1] + 'を 10{倍|ばい}した{数|かず}は？', ans: fmtJ(base * 10), wrong: [fmtJ(base * 100), fmtJ(base / 10 >= 1 && base % 10 === 0 ? base / 10 : base * 1000), fmtJ(base + 10 * u[0])],
          explain: '10{倍|ばい}すると、{位|くらい}が 1つ {上|あ}がる。', key: 'x' + n + u[0], check: { t: 'jnum', value: base * 10 } }); }
      var w = r.pick([['1{兆|ちょう}は 1000{億|おく}を いくつ {集|あつ}めた{数|かず}？', 10], ['1{億|おく}は 1000{万|まん}を いくつ {集|あつ}めた{数|かず}？', 10], ['1{兆|ちょう}は 1{億|おく}を いくつ {集|あつ}めた{数|かず}？', 10000], ['1{億|おく}は 1{万|まん}を いくつ {集|あつ}めた{数|かず}？', 10000]]);
      return num(r, { q: w[0], ans: w[1], min: 1, wrong: [10, 100, 1000, 10000].filter(function (x) { return x !== w[1]; }),
        explain: '{万|まん}・{億|おく}・{兆|ちょう}は 10000ずつ、{千|せん}{万|まん}から {億|おく}は 10{倍|ばい}。こたえは ' + w[1] + '。', key: w[0], expr: String(w[1]) });
    } },
    { id: 'warihissan', title: 'わり{算|ざん}の {筆算|ひっさん}', icon: '➗', gen: function (r) {
      var k = r.int(0, 1), b, q, rem;
      if (k === 0) { b = r.int(2, 9); q = r.int(12, 199); } else { b = r.int(11, 39); q = r.int(2, 29); }
      rem = r.chance(0.5) ? 0 : r.int(1, b - 1);
      var a = b * q + rem;
      function f(x, y) { return y ? x + ' あまり ' + y : String(x); }
      return pick(r, { q: a + ' ÷ ' + b + ' = ？', say: sayEq(a, '÷', b), fig: big(a + ' ÷ ' + b + ' = □'), ans: f(q, rem),
        wrong: [f(q + 1, rem), f(q - 1, rem + b < b * 2 && rem ? rem : 1), f(q * 10, rem), f(q, (rem + 1) % b || 1)],
        explain: b + ' × ' + q + ' = ' + (b * q) + (rem ? '、' + a + ' − ' + (b * q) + ' = ' + rem + '（あまり）' : '') + '。たしかめ：' + b + ' × ' + q + (rem ? ' + ' + rem : '') + ' = ' + a + '。',
        key: a + '/' + b, check: { t: 'divmod', a: a, b: b } });
    } },
    { id: 'gaisu', title: 'がい{数|すう}', icon: '🎯', gen: function (r) {
      var n = r.int(1000, 99999), p = r.pick([[10, '{十|じゅう}'], [100, '{百|ひゃく}'], [1000, '{千|せん}']]);
      if (n % p[0] === 0) n += 3;
      var up = Math.round(n / p[0]) * p[0], fl = Math.floor(n / p[0]) * p[0], ce = Math.ceil(n / p[0]) * p[0];
      var other = Math.round(n / (p[0] * 10)) * p[0] * 10;
      return num(r, { q: n + 'を {四捨五入|ししゃごにゅう}して、' + p[1] + 'の{位|くらい}までの がい{数|すう}に すると？', ans: up, min: 0,
        wrong: [up === fl ? ce : fl, other, up + p[0], up - p[0]], steps: [p[0], -p[0], p[0] * 10],
        explain: 'ひとつ {下|した}の{位|くらい}の {数字|すうじ}が 0〜4 なら {切|き}り{捨|す}て、5〜9 なら {切|き}り{上|あ}げ。', key: n + '@' + p[0], check: { t: 'round', n: n, p: p[0] } });
    } },
    { id: 'shosu4', title: '{小数|しょうすう}の たし{算|ざん}・ひき{算|ざん}', icon: '🔸', gen: function (r) {
      var a = r.int(101, 899), b = r.int(1, 99) * (r.chance(0.5) ? 10 : 1), plus = r.chance(0.5);
      if (!plus && b > a) { var t = a; a = b; b = t; }
      if (!plus && a === b) a += 7;
      var ans = plus ? a + b : a - b, sa = D(a / 100), sb = D(b / 100);
      var mis = plus ? (b % 10 === 0 ? a + b / 10 : a + b * 10) : (b % 10 === 0 ? a - b / 10 : a - b * 10);
      return num(r, { q: sa + (plus ? ' + ' : ' − ') + sb + ' = ？', fig: big(sa + (plus ? ' + ' : ' − ') + sb + ' = □'), ans: dec(ans, 100),
        wrong: [dec(mis, 100), dec(ans + 10, 100), dec(ans - 10, 100), dec(ans + 100, 100)].filter(function (v) { return v > 0; }), min: 0, steps: [0.01, -0.01, 0.1, -0.1, 1, -1],
        explain: '{小数点|しょうすうてん}の {位置|いち}を そろえて {計算|けいさん}する。', key: sa + plus + sb, expr: sa + (plus ? '+' : '-') + sb });
    } },
    { id: 'shosuxint', title: '{小数|しょうすう}×{整数|せいすう}・{小数|しょうすう}÷{整数|せいすう}', icon: '✖️', gen: function (r) {
      var n = r.int(2, 9);
      if (r.chance(0.5)) {
        var a = r.int(11, 99), sa = D(a / 10), p = a * n;
        return num(r, { q: sa + ' × ' + n + ' = ？', fig: big(sa + ' × ' + n + ' = □'), ans: dec(p, 10), wrong: [p, dec(p, 100), dec(p + 10, 10), dec(p - 10, 10)], min: 0,
          explain: a + ' × ' + n + ' = ' + p + 'を {計算|けいさん}して、{小数点|しょうすうてん}を 1けた {左|ひだり}に うつす。', key: sa + 'x' + n, expr: sa + '*' + n });
      }
      var q = r.int(11, 99), s = q * n, ss = D(s / 10);
      return num(r, { q: ss + ' ÷ ' + n + ' = ？', fig: big(ss + ' ÷ ' + n + ' = □'), ans: dec(q, 10), wrong: [q, dec(q, 100), dec(q + 10, 10), dec(q - 1, 10)], min: 0,
        explain: s + ' ÷ ' + n + ' = ' + q + 'を {計算|けいさん}して、{小数点|しょうすうてん}を {同|おな}じ {位置|いち}に うつ。', key: ss + '/' + n, expr: ss + '/' + n });
    } },
    { id: 'bunsu4', title: '{分数|ぶんすう}（{仮分数|かぶんすう}・{帯分数|たいぶんすう}）', icon: '🍰', gen: function (r) {
      var d = r.int(3, 9), k = r.int(0, 2);
      if (k === 0) { var w = r.int(1, 4), n = r.int(1, d - 1), num_ = w * d + n;
        return pick(r, { q: F(num_, d) + ' を {帯分数|たいぶんすう}に すると？', fig: big(F(num_, d)), ans: MX(w, n, d), wrong: [MX(w + 1, n, d), MX(w, n === 1 ? 2 : n - 1, d), MX(w > 1 ? w - 1 : w + 2, n, d), MX(w, n, d + 1)],
          explain: num_ + ' ÷ ' + d + ' = ' + w + ' あまり ' + n + '。だから ' + w + 'と ' + d + 'ぶんの' + n + '。', key: 'i' + num_ + '/' + d, check: { t: 'num', expr: num_ + '/' + d } }); }
      if (k === 1) { var w2 = r.int(1, 4), n2 = r.int(1, d - 1), im = w2 * d + n2;
        return pick(r, { q: MX(w2, n2, d) + ' を {仮分数|かぶんすう}に すると？', fig: big(MX(w2, n2, d)), ans: F(im, d), wrong: [F(w2 + n2, d), F(w2 * n2 + d, d), F(im + 1, d), F(im, d + 1)],
          explain: d + ' × ' + w2 + ' + ' + n2 + ' = ' + im + '。だから ' + d + 'ぶんの' + im + '。', key: 'm' + w2 + n2 + '/' + d, check: { t: 'num', expr: '(' + w2 + '+' + n2 + '/' + d + ')' } }); }
      var a = r.int(1, d - 1), b = r.int(d - a, d - 1) || 1, s = a + b;
      return pick(r, { q: F(a, d) + ' + ' + F(b, d) + ' = ？', fig: big(F(a, d) + ' + ' + F(b, d)), ans: s % d === 0 ? String(s / d) : MX(Math.floor(s / d), s % d, d),
        wrong: [F(s, d * 2), MX(Math.floor(s / d) + 1, s % d || 1, d), F(s + 1, d), F(s, d + 1)],
        explain: '{分子|ぶんし}どうしを たして ' + F(s, d) + '。{帯分数|たいぶんすう}に なおす。', key: a + '+' + b + '/' + d, check: { t: 'num', expr: fexpr(a, d) + '+' + fexpr(b, d) } });
    } },
    { id: 'kakudo', title: '{角|かく}の {大|おお}きさ', icon: '📐', gen: function (r) {
      var k = r.int(0, 2);
      if (k === 0) { var v = r.pick([30, 45, 60, 90, 120, 135, 150]);
        var others = [30, 45, 60, 90, 120, 135, 150].filter(function (x) { return Math.abs(x - v) >= 30; });
        return pick(r, { q: 'この{角|かく}の {大|おお}きさは {何度|なんど}？', fig: angleFig(v), ans: v + '°', wrong: r.shuffle(others).map(function (x) { return x + '°'; }),
          explain: '{直角|ちょっかく}（90°）より {大|おお}きいか {小|ちい}さいかを まず {見|み}る。こたえは ' + v + '°。', key: 'a' + v, check: { t: 'num', expr: String(v), unit: '°' } }); }
      if (k === 1) { var f = r.pick([['{直角|ちょっかく}は {何度|なんど}？', 90], ['{半回転|はんかいてん}の{角|かく}は {何度|なんど}？', 180], ['1{回転|かいてん}の{角|かく}は {何度|なんど}？', 360], ['{直角|ちょっかく} 3つ{分|ぶん}の{角|かく}は {何度|なんど}？', 270]]);
        return num(r, { q: f[0], ans: f[1], unit: '°', min: 1, wrong: [90, 180, 270, 360, 100].filter(function (x) { return x !== f[1]; }),
          explain: '{直角|ちょっかく}は 90°。{半回転|はんかいてん}は 180°、1{回転|かいてん}は 360°。', key: f[0], expr: String(f[1]) }); }
      var pair = r.pick([[45, 30, '+'], [60, 45, '+'], [90, 30, '+'], [90, 45, '+'], [45, 30, '−'], [90, 60, '−'], [60, 30, '+'], [90, 60, '+']]);
      var ans = pair[2] === '+' ? pair[0] + pair[1] : pair[0] - pair[1];
      return num(r, { q: '{三角|さんかく}じょうぎの ' + pair[0] + '°と ' + pair[1] + '°の{角|かく}を ' + (pair[2] === '+' ? 'あわせた' : 'ひいた') + ' {角度|かくど}は？', ans: ans, unit: '°', min: 1,
        wrong: [pair[2] === '+' ? pair[0] - pair[1] : pair[0] + pair[1], ans + 15, ans - 15, 90], explain: pair[0] + ' ' + pair[2] + ' ' + pair[1] + ' = ' + ans + '。', key: pair.join(''), expr: pair[0] + (pair[2] === '+' ? '+' : '-') + pair[1] });
    } },
    { id: 'menseki4', title: '{面積|めんせき}', icon: '🟩', gen: function (r) {
      var k = r.int(0, 3);
      if (k === 0) { var a = r.int(3, 15), b = r.int(2, 12); if (a === b) a++;
        return num(r, { q: 'たて ' + b + 'cm、よこ ' + a + 'cm の {長方形|ちょうほうけい}の {面積|めんせき}は？', fig: rectFig(a + 'cm', b + 'cm', a, b), ans: a * b, unit: 'cm²', min: 1, wrong: [2 * (a + b), a + b, a * b + a],
          explain: '{長方形|ちょうほうけい}の {面積|めんせき} = たて × よこ。' + b + ' × ' + a + ' = ' + (a * b) + '。', key: 'r' + a + 'x' + b, expr: a + '*' + b }); }
      if (k === 1) { var s = r.int(3, 15);
        return num(r, { q: '1{辺|ぺん}が ' + s + 'cm の {正方形|せいほうけい}の {面積|めんせき}は？', fig: rectFig(s + 'cm', s + 'cm', 1, 1), ans: s * s, unit: 'cm²', min: 1, wrong: [s * 4, s * 2, s * s + s],
          explain: '{正方形|せいほうけい}の {面積|めんせき} = 1{辺|ぺん} × 1{辺|ぺん}。' + s + ' × ' + s + ' = ' + (s * s) + '。', key: 's' + s, expr: s + '*' + s }); }
      if (k === 2) { var f = r.pick([['1m²', 'cm²', 10000], ['1a', 'm²', 100], ['1ha', 'm²', 10000], ['1km²', 'm²', 1000000]]);
        return num(r, { q: f[0] + ' は {何|なん}' + f[1] + '？', ans: f[2], unit: f[1], min: 1, wrong: [100, 1000, 10000, 1000000, 100000].filter(function (x) { return x !== f[2]; }),
          explain: f[0] + ' = ' + f[2] + f[1] + '。', key: f[0], expr: String(f[2]) }); }
      var w = r.int(3, 12), h = r.int(3, 12), S = w * h;
      return num(r, { q: '{面積|めんせき}が ' + S + 'cm² で、たてが ' + h + 'cm の {長方形|ちょうほうけい}。よこは {何|なん}cm？', ans: w, unit: 'cm', min: 1, wrong: [S - h, S / 2, w + h],
        explain: 'よこ = {面積|めんせき} ÷ たて。' + S + ' ÷ ' + h + ' = ' + w + '。', key: 'inv' + S + '/' + h, expr: S + '/' + h });
    } },
    { id: 'kimari', title: '{計算|けいさん}の きまり', icon: '🧠', gen: function (r) {
      var k = r.int(0, 3), a, b, c, d, s, e, ans, wrongs;
      if (k === 0) { a = r.int(2, 20); b = r.int(2, 9); c = r.int(2, 9); s = a + ' + ' + b + ' × ' + c; e = a + '+' + b + '*' + c; ans = a + b * c; wrongs = [(a + b) * c]; }
      else if (k === 1) { a = r.int(2, 20); b = r.int(2, 9); c = r.int(2, 9); s = '(' + a + ' + ' + b + ') × ' + c; e = '(' + a + '+' + b + ')*' + c; ans = (a + b) * c; wrongs = [a + b * c]; }
      else if (k === 2) { c = r.int(2, 9); b = c * r.int(2, 9); a = b / c + r.int(1, 30); s = a + ' − ' + b + ' ÷ ' + c; e = a + '-' + b + '/' + c; ans = a - b / c; wrongs = [(a - b) / c > 0 && (a - b) % c === 0 ? (a - b) / c : ans + c]; }
      else { a = r.int(2, 9); b = r.int(2, 9); c = r.int(2, 9); d = r.int(2, 9); if (a * b <= c * d) { var t = a; a = c; c = t; t = b; b = d; d = t; } if (a * b === c * d) a++;
        s = a + ' × ' + b + ' − ' + c + ' × ' + d; e = a + '*' + b + '-' + c + '*' + d; ans = a * b - c * d; wrongs = [(a * b - c) * d > 0 ? (a * b - c) * d : ans + 10]; }
      return num(r, { q: s + ' = ？', fig: big(s + ' = □'), ans: ans, min: 0, wrong: wrongs.concat([ans + 10, ans - 10]),
        explain: '( ) の {中|なか} → × や ÷ → + や − の じゅんに {計算|けいさん}する。', key: s, expr: e });
    } }
  ]);

  /* ================= 5年 ================= */
  M.addUnits('math', 5, [
    { id: 'baisu', title: '{倍数|ばいすう}と {約数|やくすう}', icon: '🔁', gen: function (r) {
      var k = r.int(0, 3);
      if (k === 0) { var a = r.int(2, 12), b = r.int(2, 15); if (a === b) b++; var L = lcm(a, b);
        return num(r, { q: a + 'と ' + b + 'の {最小公倍数|さいしょうこうばいすう}は？', ans: L, min: 1, wrong: [a * b === L ? L * 2 : a * b, M.gcd(a, b) === 1 ? L + a : M.gcd(a, b), L + lcm(a, b) / (a > b ? a : b) || L + 1], steps: [a, b, -a, 1],
          explain: a + 'の {倍数|ばいすう}と ' + b + 'の {倍数|ばいすう}で、いちばん {小|ちい}さい {共通|きょうつう}の {数|かず}は ' + L + '。', key: 'l' + a + ',' + b, check: { t: 'lcm', a: a, b: b } }); }
      if (k === 1) { var g = r.int(2, 9), x = r.int(1, 7), y = r.int(1, 7); while (M.gcd(x, y) !== 1 || x === y) { x = r.int(1, 7); y = r.int(1, 7); }
        var A = g * x, B = g * y;
        return num(r, { q: A + 'と ' + B + 'の {最大公約数|さいだいこうやくすう}は？', ans: g, min: 1, wrong: [g * 2, Math.max(x, y), 1, lcm(A, B)], steps: [1, -1, 2],
          explain: A + 'の {約数|やくすう}と ' + B + 'の {約数|やくすう}で、いちばん {大|おお}きい {共通|きょうつう}の {数|かず}は ' + g + '。', key: 'g' + A + ',' + B, check: { t: 'gcd', a: A, b: B } }); }
      if (k === 2) { var ev = r.chance(0.5), base = r.int(10, 199), ns = [];
        var target = ev ? base * 2 : base * 2 + 1;
        while (ns.length < 3) { var v = r.int(10, 399); if ((v % 2 === 0) !== ev && ns.indexOf(v) < 0) ns.push(v); }
        return pick(r, { q: (ev ? '{偶数|ぐうすう}' : '{奇数|きすう}') + 'は どれ？', ans: String(target), wrong: ns.map(String),
          explain: '2で わりきれる {数|かず}が {偶数|ぐうすう}、わりきれない {数|かず}が {奇数|きすう}。一の{位|くらい}を {見|み}れば わかる。', key: 'eo' + target, check: { t: ev ? 'even' : 'odd' } }); }
      var n = r.pick([12, 18, 20, 24, 28, 30, 36, 40, 42, 45, 48]), divs = [], non = [];
      for (var i = 2; i < n; i++) if (n % i === 0) divs.push(i); else if (i < n) non.push(i);
      var bad = r.pick(non.filter(function (x) { return x <= 12; }));
      return pick(r, { q: n + 'の {約数|やくすう}で ない{数|かず}は どれ？', ans: String(bad), wrong: r.shuffle(divs).map(String),
        explain: n + 'の {約数|やくすう}は ' + [1].concat(divs, [n]).join('、') + '。', key: 'nd' + n + '-' + bad, check: { t: 'notdiv', n: n } });
    } },
    { id: 'shosu5', title: '{小数|しょうすう}の かけ{算|ざん}・わり{算|ざん}', icon: '🔸', gen: function (r) {
      var k = r.int(0, 2);
      if (k === 0) { var a = r.int(11, 99), b = r.int(11, 49), sa = D(a / 10), sb = D(b / 10), p = a * b;
        return num(r, { q: sa + ' × ' + sb + ' = ？', fig: big(sa + ' × ' + sb + ' = □'), ans: dec(p, 100), wrong: [dec(p, 10), dec(p, 1000), dec(p + 10, 100), dec(p - 10, 100)], min: 0,
          explain: a + ' × ' + b + ' = ' + p + '。{小数点|しょうすうてん}の {右|みぎ}の けたは あわせて 2けた なので ' + D(p / 100) + '。', key: sa + 'x' + sb, expr: sa + '*' + sb }); }
      if (k === 1) { var q = r.int(2, 30), d = r.int(2, 9), sd = D(d / 10), sa2 = D(q * d / 10);
        return num(r, { q: sa2 + ' ÷ ' + sd + ' = ？', fig: big(sa2 + ' ÷ ' + sd + ' = □'), ans: q, wrong: [dec(q, 10), q * 10, q + 1], min: 0,
          explain: 'わる{数|かず}と わられる{数|かず}を 10{倍|ばい}して ' + (q * d) + ' ÷ ' + d + ' = ' + q + '。', key: sa2 + '/' + sd, expr: sa2 + '/' + sd }); }
      var n = r.int(2, 30), m = r.int(11, 99), sm = D(m / 100), pr = n * m;
      return num(r, { q: n + ' × ' + sm + ' = ？', fig: big(n + ' × ' + sm + ' = □'), ans: dec(pr, 100), wrong: [dec(pr, 10), dec(pr, 1000), dec(pr + 100, 100)], min: 0,
        explain: n + ' × ' + m + ' = ' + pr + '。{小数点|しょうすうてん}の {右|みぎ}は 2けた なので ' + D(pr / 100) + '。', key: n + 'x' + sm, expr: n + '*' + sm });
    } },
    { id: 'tsubun', title: '{通分|つうぶん}・{約分|やくぶん}と {分数|ぶんすう}の たし{算|ざん}・ひき{算|ざん}', icon: '🍰', gen: function (r) {
      var k = r.int(0, 2);
      if (k === 0) { var g = r.int(2, 6), n = r.int(1, 6), d = r.int(n + 1, 9); var rr = red(n, d); n = rr[0]; d = rr[1];
        return pick(r, { q: F(n * g, d * g) + ' を {約分|やくぶん}すると？', fig: big(F(n * g, d * g)), ans: F(n, d), wrong: [F(n + 1, d), F(n, d + 1), F(d, n === d ? n + 1 : n), F(n * g - 1, d * g)],
          explain: '{分母|ぶんぼ}と {分子|ぶんし}を ' + g + 'で わる。', key: 'r' + n * g + '/' + d * g, check: { t: 'reduce', n: n * g, d: d * g } }); }
      var b = r.int(2, 9), d2 = r.int(2, 9); while (d2 === b || lcm(b, d2) > 40) { b = r.int(2, 9); d2 = r.int(2, 9); }
      var a = r.int(1, b - 1), c = r.int(1, d2 - 1), L = lcm(b, d2), plus = k === 1;
      var na = a * L / b, nc = c * L / d2;
      if (!plus && na <= nc) { var t = a; a = c; c = t; t = b; b = d2; d2 = t; na = a * L / b; nc = c * L / d2; }
      if (!plus && na === nc) { return this.gen(r); }
      var top = plus ? na + nc : na - nc;
      var ans = fhtml(top, L), wrong1 = plus ? fhtml(a + c, b + d2) : (Math.abs(a - c) ? fhtml(Math.abs(a - c), Math.abs(b - d2) || 1) : fhtml(1, L + 1));
      return pick(r, { q: F(a, b) + (plus ? ' + ' : ' − ') + F(c, d2) + ' = ？', fig: big(F(a, b) + (plus ? ' + ' : ' − ') + F(c, d2)), ans: ans,
        wrong: [wrong1, fhtml(top + 1, L), fhtml(Math.max(1, top - 1) === top ? top + 2 : top - 1, L), fhtml(top, L * 2 + 1)],
        explain: '{分母|ぶんぼ}を ' + L + 'に そろえる（{通分|つうぶん}）。' + F(na, L) + (plus ? ' + ' : ' − ') + F(nc, L) + ' = ' + F(top, L) + (M.gcd(top, L) > 1 ? '。{約分|やくぶん}して ' + ans : '') + '。',
        key: a + '/' + b + (plus ? '+' : '-') + c + '/' + d2, check: { t: 'num', expr: fexpr(a, b) + (plus ? '+' : '-') + fexpr(c, d2), lowest: true } });
    } },
    { id: 'menseki5', title: '{図形|ずけい}の {面積|めんせき}', icon: '🔺', gen: function (r) {
      var k = r.int(0, 3), b, h, a, ans, q, fig, ex, e, wr;
      if (k === 0) { b = r.int(3, 14); h = r.int(2, 12); if (b * h % 2) h++; ans = b * h / 2; q = '{底辺|ていへん} ' + b + 'cm、{高|たか}さ ' + h + 'cm の {三角形|さんかくけい}の {面積|めんせき}は？'; fig = triFig(b + 'cm', h + 'cm'); ex = '{三角形|さんかくけい} = {底辺|ていへん} × {高|たか}さ ÷ 2。' + b + ' × ' + h + ' ÷ 2 = ' + ans + '。'; e = b + '*' + h + '/2'; wr = [b * h, b + h]; }
      else if (k === 1) { b = r.int(3, 14); h = r.int(2, 12); ans = b * h; q = '{底辺|ていへん} ' + b + 'cm、{高|たか}さ ' + h + 'cm の {平行四辺形|へいこうしへんけい}の {面積|めんせき}は？'; fig = paraFig(b + 'cm', h + 'cm'); ex = '{平行四辺形|へいこうしへんけい} = {底辺|ていへん} × {高|たか}さ。' + b + ' × ' + h + ' = ' + ans + '。'; e = b + '*' + h; wr = [b * h / 2, 2 * (b + h)]; }
      else if (k === 2) { a = r.int(2, 8); b = r.int(a + 2, 14); h = r.int(2, 10); if ((a + b) * h % 2) h++; ans = (a + b) * h / 2; q = '{上底|じょうてい} ' + a + 'cm、{下底|かてい} ' + b + 'cm、{高|たか}さ ' + h + 'cm の {台形|だいけい}の {面積|めんせき}は？'; fig = trapFig(a + 'cm', b + 'cm', h + 'cm'); ex = '{台形|だいけい} = ({上底|じょうてい} + {下底|かてい}) × {高|たか}さ ÷ 2。(' + a + ' + ' + b + ') × ' + h + ' ÷ 2 = ' + ans + '。'; e = '(' + a + '+' + b + ')*' + h + '/2'; wr = [(a + b) * h, a * b * h / 2]; }
      else { a = r.int(4, 14); b = r.int(4, 14); if (a * b % 2) b++; ans = a * b / 2; q = '{対角線|たいかくせん}が ' + a + 'cm と ' + b + 'cm の ひし{形|がた}の {面積|めんせき}は？'; fig = rhombFig(a + 'cm', b + 'cm'); ex = 'ひし{形|がた} = {対角線|たいかくせん} × {対角線|たいかくせん} ÷ 2。' + a + ' × ' + b + ' ÷ 2 = ' + ans + '。'; e = a + '*' + b + '/2'; wr = [a * b, a + b]; }
      return num(r, { q: q, fig: fig, ans: ans, unit: 'cm²', min: 1, wrong: wr.filter(function (x) { return x % 1 === 0; }), explain: ex, key: q, expr: e });
    } },
    { id: 'taiseki', title: '{体積|たいせき}', icon: '🧊', gen: function (r) {
      var k = r.int(0, 3);
      if (k === 0) { var a = r.int(2, 12), b = r.int(2, 10), c = r.int(2, 10), v = a * b * c;
        return num(r, { q: 'よこ ' + a + 'cm、おく ' + b + 'cm、{高|たか}さ ' + c + 'cm の {直方体|ちょくほうたい}の {体積|たいせき}は？', fig: cuboidFig(a + 'cm', b + 'cm', c + 'cm'), ans: v, unit: 'cm³', min: 1, wrong: [a + b + c, a * b + c, 2 * (a * b + b * c + a * c)],
          explain: '{直方体|ちょくほうたい} = たて × よこ × {高|たか}さ。' + a + ' × ' + b + ' × ' + c + ' = ' + v + '。', key: 'c' + a + b + c, expr: a + '*' + b + '*' + c }); }
      if (k === 1) { var s = r.int(2, 10);
        return num(r, { q: '1{辺|ぺん}が ' + s + 'cm の {立方体|りっぽうたい}の {体積|たいせき}は？', fig: cuboidFig(s + 'cm', s + 'cm', s + 'cm'), ans: s * s * s, unit: 'cm³', min: 1, wrong: [s * s, s * 3, s * s * 6],
          explain: '{立方体|りっぽうたい} = 1{辺|ぺん} × 1{辺|ぺん} × 1{辺|ぺん}。' + s + ' × ' + s + ' × ' + s + ' = ' + (s * s * s) + '。', key: 's' + s, expr: s + '*' + s + '*' + s }); }
      if (k === 2) { var f = r.pick([['1L', 'cm³', 1000], ['1m³', 'cm³', 1000000], ['1mL', 'cm³', 1], ['1m³', 'L', 1000]]);
        return num(r, { q: f[0] + ' は {何|なん}' + f[1] + '？', ans: f[2], unit: f[1], min: 1, wrong: [10, 100, 1000, 10000, 1000000].filter(function (x) { return x !== f[2]; }),
          explain: f[0] + ' = ' + f[2] + f[1] + '。', key: f[0] + f[1], expr: String(f[2]) }); }
      var x = r.int(2, 10), y = r.int(2, 10), z = r.int(2, 10), V = x * y * z;
      return num(r, { q: '{体積|たいせき}が ' + V + 'cm³ で、たて ' + x + 'cm、よこ ' + y + 'cm の {直方体|ちょくほうたい}の {高|たか}さは？', ans: z, unit: 'cm', min: 1, wrong: [V / x, V - x * y, z + x],
        explain: '{高|たか}さ = {体積|たいせき} ÷ (たて × よこ)。' + V + ' ÷ ' + (x * y) + ' = ' + z + '。', key: 'h' + V + x + y, expr: V + '/(' + x + '*' + y + ')' });
    } },
    { id: 'heikin', title: '{平均|へいきん}', icon: '📊', gen: function (r) {
      var n = r.int(4, 5), m = r.int(5, 90), data = [];
      for (var i = 0; i < n - 1; i++) data.push(m + r.int(-5, 5));
      var last = m * n - data.reduce(function (s, v) { return s + v; }, 0);
      if (last < 1) return this.gen(r);
      data.push(last); data = r.shuffle(data);
      var sum = m * n;
      return num(r, { q: '{次|つぎ}の {数|かず}の {平均|へいきん}は？', fig: big(data.join('、')), ans: m, min: 0, wrong: [sum, m + 1, m - 1, Math.round(sum / (n + 1))],
        explain: '{平均|へいきん} = {合計|ごうけい} ÷ こ{数|すう}。' + sum + ' ÷ ' + n + ' = ' + m + '。', key: data.join(','), check: { t: 'mean', data: data } });
    } },
    { id: 'hayasa', title: '{単位量|たんいりょう}あたり・{速|はや}さ', icon: '🚗', gen: function (r) {
      var k = r.int(0, 3), v, t, d;
      if (k === 0) { v = r.int(3, 12) * 10; t = r.int(2, 5);
        return num(r, { q: '{時速|じそく} ' + v + 'km で ' + t + '{時間|じかん} {走|はし}ると {何|なん}km {進|すす}む？', ans: v * t, unit: 'km', min: 1, wrong: [v + t, v / t > 1 ? Math.round(v / t) : v * 2, v * (t + 1)],
          explain: '{道|みち}のり = {速|はや}さ × {時間|じかん}。' + v + ' × ' + t + ' = ' + (v * t) + '。', key: 'd' + v + 'x' + t, expr: v + '*' + t }); }
      if (k === 1) { v = r.int(3, 12) * 10; t = r.int(2, 5); d = v * t;
        return num(r, { q: d + 'km を ' + t + '{時間|じかん}で {走|はし}る {車|くるま}の {時速|じそく}は {何|なん}km？', ans: v, unit: 'km', min: 1, wrong: [d * t, d - t, v + 10],
          explain: '{速|はや}さ = {道|みち}のり ÷ {時間|じかん}。' + d + ' ÷ ' + t + ' = ' + v + '。', key: 'v' + d + '/' + t, expr: d + '/' + t }); }
      if (k === 2) { v = r.int(6, 9) * 10; t = r.int(5, 20); d = v * t;
        return num(r, { q: d + 'm の {道|みち}を {分速|ふんそく} ' + v + 'm で {歩|ある}くと {何分|なんぷん}かかる？', ans: t, unit: '分', min: 1, wrong: [d - v, t + 5, t * 2],
          explain: '{時間|じかん} = {道|みち}のり ÷ {速|はや}さ。' + d + ' ÷ ' + v + ' = ' + t + '。', key: 't' + d + '/' + v, check: { t: 'num', expr: d + '/' + v, unit: '分' } }); }
      v = r.int(1, 12) * 6;
      return num(r, { q: '{時速|じそく} ' + v + 'km は {分速|ふんそく} {何|なん}m？', ans: v * 1000 / 60, unit: 'm', min: 1, wrong: [v * 60, v * 1000, v * 100 / 6, v * 10],
        explain: v + 'km = ' + (v * 1000) + 'm。1{時間|じかん} = 60{分|ふん}なので ' + (v * 1000) + ' ÷ 60 = ' + (v * 1000 / 60) + '。', key: 'c' + v, expr: v + '*1000/60' });
    } },
    { id: 'wariai', title: '{割合|わりあい}と {百分率|ひゃくぶんりつ}', icon: '💹', gen: function (r) {
      var k = r.int(0, 3);
      if (k === 0) { var x = r.int(1, 99);
        return num(r, { q: D(x / 100) + ' を {百分率|ひゃくぶんりつ}で {表|あらわ}すと？', ans: x, unit: '%', min: 0, wrong: [x / 10, x * 10, x + 10],
          explain: '{割合|わりあい}の 1 が 100%。' + D(x / 100) + ' × 100 = ' + x + '%。', key: 'p' + x, check: { t: 'num', expr: D(x / 100) + '*100', unit: '%' } }); }
      if (k === 1) { var base = r.int(2, 20) * 100, p = r.pick([10, 20, 25, 30, 40, 50, 60, 75, 80]), v = base * p / 100;
        return num(r, { q: base + '{円|えん}の ' + p + '%は {何円|なんえん}？', ans: v, unit: '円', min: 1, wrong: [base - v, v * 10, base + v],
          explain: p + '% = ' + D(p / 100) + '。' + base + ' × ' + D(p / 100) + ' = ' + v + '。', key: base + '@' + p, check: { t: 'num', expr: base + '*' + p + '/100', unit: '円' } }); }
      if (k === 2) { var whole = r.pick([20, 25, 40, 50, 80, 200]), pc = r.pick([10, 20, 25, 30, 40, 50, 60, 75]), part = whole * pc / 100;
        if (part % 1) return this.gen(r);
        return num(r, { q: whole + '{人|にん}の うち ' + part + '{人|にん}は {何|なん}%？', ans: pc, unit: '%', min: 1, wrong: [part, D(part / whole), whole - part],
          explain: '{割合|わりあい} = くらべる{量|りょう} ÷ もとにする{量|りょう}。' + part + ' ÷ ' + whole + ' = ' + D(part / whole) + ' → ' + pc + '%。', key: part + '/' + whole, check: { t: 'num', expr: part + '/' + whole + '*100', unit: '%' } }); }
      var pp = r.pick([20, 25, 40, 50, 80]), price = r.int(2, 30) * 100, got = price * pp / 100;
      return num(r, { q: 'ある {品物|しなもの}の ' + pp + '%が ' + got + '{円|えん}です。もとの ねだんは？', ans: price, unit: '円', min: 1, wrong: [got * pp / 100 % 1 ? got + 100 : got * pp / 100, got + pp, got * 2 === price ? got * 3 : got * 2],
        explain: 'もとにする{量|りょう} = くらべる{量|りょう} ÷ {割合|わりあい}。' + got + ' ÷ ' + D(pp / 100) + ' = ' + price + '。', key: 'b' + got + '@' + pp, check: { t: 'num', expr: got + '/(' + pp + '/100)', unit: '円' } });
    } },
    { id: 'kaku5', title: '{図形|ずけい}の{角|かく}・{円周|えんしゅう}', icon: '⭕', gen: function (r) {
      var k = r.int(0, 3);
      if (k === 0) { var a = r.int(3, 12) * 5, b = r.int(3, 16) * 5; if (a + b >= 170) b = 170 - a; var c = 180 - a - b;
        return num(r, { q: '{三角形|さんかくけい}の 2つの{角|かく}が ' + a + '°と ' + b + '°です。のこりの{角|かく}は？', ans: c, unit: '°', min: 1, wrong: [360 - a - b, a + b, c + 10],
          explain: '{三角形|さんかくけい}の 3つの{角|かく}の {和|わ}は 180°。180 − ' + a + ' − ' + b + ' = ' + c + '。', key: 't' + a + ',' + b, expr: '180-' + a + '-' + b }); }
      if (k === 1) { var x = r.int(14, 24) * 5, y = r.int(14, 24) * 5, z = r.int(10, 24) * 5, w = 360 - x - y - z;
        if (w <= 0 || w >= 180) return this.gen(r);
        return num(r, { q: '{四角形|しかくけい}の 3つの{角|かく}が ' + x + '°、' + y + '°、' + z + '°です。のこりの{角|かく}は？', ans: w, unit: '°', min: 1, wrong: [Math.abs(180 - x - y - z) || 15, w + 10, w - 10],
          explain: '{四角形|しかくけい}の 4つの{角|かく}の {和|わ}は 360°。360 − ' + x + ' − ' + y + ' − ' + z + ' = ' + w + '。', key: 'q' + x + y + z, expr: '360-' + x + '-' + y + '-' + z }); }
      if (k === 2) { var useD = r.chance(0.5), n = r.int(2, 12), d = useD ? n * 2 : n * 2, cir = d * 314;
        return num(r, { q: (useD ? '{直径|ちょっけい} ' + d : '{半径|はんけい} ' + n) + 'cm の {円|えん}の {円周|えんしゅう}は？（{円周率|えんしゅうりつ}は 3.14）', fig: circleFig((useD ? d : n) + 'cm', useD ? 'd' : 'r'),
          ans: dec(cir, 100), unit: 'cm', wrong: [dec(n * 314, 100), dec(n * n * 314, 100), dec(cir * 2, 100)], min: 0, steps: [3.14, -3.14],
          explain: '{円周|えんしゅう} = {直径|ちょっけい} × 3.14。' + d + ' × 3.14 = ' + D(cir / 100) + '。', key: (useD ? 'd' : 'r') + n, expr: d + '*3.14' }); }
      var poly = r.pick([[5, '{五角形|ごかくけい}', 540], [6, '{六角形|ろっかくけい}', 720], [8, '{八角形|はっかくけい}', 1080]]);
      return num(r, { q: poly[1] + 'の {角|かく}の {和|わ}は {何度|なんど}？', ans: poly[2], unit: '°', min: 1, wrong: [poly[0] * 90, poly[2] + 180, poly[2] - 180, 360],
        explain: '{三角形|さんかくけい}に {分|わ}けると ' + (poly[0] - 2) + 'つ。180 × ' + (poly[0] - 2) + ' = ' + poly[2] + '。', key: 'p' + poly[0], expr: '180*' + (poly[0] - 2) });
    } }
  ]);

  /* ================= 6年 ================= */
  function fact(n) { return n <= 1 ? 1 : n * fact(n - 1); }
  M.addUnits('math', 6, [
    { id: 'moji', title: '{文字|もじ}と {式|しき}', icon: '🔤', gen: function (r) {
      var k = r.int(0, 2);
      if (k === 0) { var t = r.int(0, 3), x, a, b, eq;
        if (t === 0) { x = r.int(5, 90); a = r.int(5, 90); eq = 'x + ' + a + ' = ' + (x + a); }
        else if (t === 1) { a = r.int(5, 50); x = r.int(a + 1, 99); eq = 'x − ' + a + ' = ' + (x - a); }
        else if (t === 2) { a = r.int(2, 12); x = r.int(2, 12); eq = a + ' × x = ' + (a * x); }
        else { a = r.int(2, 9); b = r.int(2, 12); x = a * b; eq = 'x ÷ ' + a + ' = ' + b; }
        return num(r, { q: 'x に あてはまる{数|かず}は？', fig: big(eq), ans: x, min: 0, wrong: [t === 0 ? x + 2 * a : x - 2 * a, t === 2 ? a * x * a : x + 10, x - 1],
          explain: '{式|しき}の {関係|かんけい}を {逆|ぎゃく}に たどって x = ' + x + '。たしかめも しよう。', key: eq, check: { t: 'solve', eq: eq.replace('x', '□') } }); }
      var n = r.int(2, 9), m = r.int(1, 9) * 10;
      var S = r.pick([
        { q: '1{本|ぽん} x{円|えん}の えんぴつを ' + n + '{本|ほん} {買|か}った ときの {代金|だいきん}を {表|あらわ}す {式|しき}は？', f: 'x*' + n, ans: 'x × ' + n, wrong: ['x + ' + n, 'x ÷ ' + n, n + ' − x'] },
        { q: '1{辺|ぺん}が x cm の {正方形|せいほうけい}の まわりの {長|なが}さを {表|あらわ}す {式|しき}は？', f: 'x*4', ans: 'x × 4', wrong: ['x + 4', 'x × x', 'x ÷ 4'] },
        { q: 'x{円|えん}の ケーキ ' + n + 'こと ' + m + '{円|えん}の {箱|はこ}の {代金|だいきん}を {表|あらわ}す {式|しき}は？', f: 'x*' + n + '+' + m, ans: 'x × ' + n + ' + ' + m, wrong: ['(x + ' + m + ') × ' + n, 'x + ' + n + ' + ' + m, 'x × ' + m + ' + ' + n] },
        { q: 'x まいの カードを ' + n + '{人|にん}で {同|おな}じ {数|かず}ずつ {分|わ}けた ときの 1{人分|にんぶん}を {表|あらわ}す {式|しき}は？', f: 'x/' + n, ans: 'x ÷ ' + n, wrong: ['x × ' + n, n + ' ÷ x', 'x − ' + n] }
      ]);
      return pick(r, { q: S.q, ans: S.ans, wrong: S.wrong, wide: true, explain: 'ことばの {式|しき}を {考|かんが}えて、{数|かず}の かわりに x を {入|い}れる。', key: S.q, check: { t: 'formula', f: S.f } });
    } },
    { id: 'bunsu6', title: '{分数|ぶんすう}の かけ{算|ざん}・わり{算|ざん}', icon: '🍰', gen: function (r) {
      var k = r.int(0, 3), a, b, c, d, n, dd, q, e, ex, wr;
      a = r.int(1, 8); b = r.int(a + 1, 9); c = r.int(1, 8); d = r.int(c + 1, 9);
      if (k === 0) { n = a * c; dd = b * d; q = F(a, b) + ' × ' + F(c, d); e = fexpr(a, b) + '*' + fexpr(c, d); ex = '{分母|ぶんぼ}どうし、{分子|ぶんし}どうしを かける。' + F(a + '×' + c, b + '×' + d) + ' = ' + fhtml(n, dd) + '。';
        wr = [fhtml(a * d, b * c), fhtml(a + c, b + d), fhtml(a * c, b + d)]; }
      else if (k === 1) { n = a * d; dd = b * c; q = F(a, b) + ' ÷ ' + F(c, d); e = fexpr(a, b) + '/' + fexpr(c, d); ex = 'わる{数|かず}の {逆数|ぎゃくすう}を かける。' + F(a, b) + ' × ' + F(d, c) + ' = ' + fhtml(n, dd) + '。';
        wr = [fhtml(a * c, b * d), fhtml(b * c, a * d), fhtml(a * c, b + d)]; }
      else if (k === 2) { var w = r.int(2, 9); n = w * a; dd = b; q = w + ' × ' + F(a, b); e = w + '*' + fexpr(a, b); ex = '{整数|せいすう}は {分子|ぶんし}に かける。' + F(w + '×' + a, b) + ' = ' + fhtml(n, dd) + '。';
        wr = [fhtml(a, w * b), fhtml(w + a, b), fhtml(w * a, w * b + 1)]; }
      else { var w2 = r.int(2, 9); n = a; dd = b * w2; q = F(a, b) + ' ÷ ' + w2; e = fexpr(a, b) + '/' + w2; ex = '{整数|せいすう}は {分母|ぶんぼ}に かける。' + F(a, b + '×' + w2) + ' = ' + fhtml(n, dd) + '。';
        wr = [fhtml(a * w2, b), fhtml(a, b + w2), fhtml(w2, a * b)]; }
      var ans = fhtml(n, dd);
      var near = red(n, dd);
      wr.push(fhtml(near[0] + 1, near[1]), fhtml(near[0], near[1] + 1));
      return pick(r, { q: q + ' = ？', fig: big(q), ans: ans, wrong: wr, explain: ex, key: q, check: { t: 'num', expr: e } });
    } },
    { id: 'enmen', title: '{円|えん}の {面積|めんせき}', icon: '🟠', gen: function (r) {
      var rad = r.int(1, 10), useD = r.chance(0.4), A = rad * rad * 314;
      return num(r, { q: (useD ? '{直径|ちょっけい} ' + rad * 2 : '{半径|はんけい} ' + rad) + 'cm の {円|えん}の {面積|めんせき}は？（{円周率|えんしゅうりつ}は 3.14）', fig: circleFig((useD ? rad * 2 : rad) + 'cm', useD ? 'd' : 'r'),
        ans: dec(A, 100), unit: 'cm²', wrong: [dec(rad * 2 * 314, 100), dec(rad * 2 * rad * 2 * 314, 100), dec(rad * 314, 100)], min: 0, steps: [3.14, -3.14, 1],
        explain: '{円|えん}の {面積|めんせき} = {半径|はんけい} × {半径|はんけい} × 3.14。' + rad + ' × ' + rad + ' × 3.14 = ' + D(A / 100) + '。', key: (useD ? 'd' : 'r') + rad, expr: rad + '*' + rad + '*3.14' });
    } },
    { id: 'kakuchu', title: '{角柱|かくちゅう}・{円柱|えんちゅう}の {体積|たいせき}', icon: '🥫', gen: function (r) {
      var k = r.int(0, 2), h = r.int(2, 12);
      if (k === 0) { var a = r.int(2, 9), b = r.int(2, 9);
        return num(r, { q: '{底面|ていめん}が たて ' + b + 'cm、よこ ' + a + 'cm の {長方形|ちょうほうけい}で、{高|たか}さ ' + h + 'cm の {四角柱|しかくちゅう}の {体積|たいせき}は？', fig: cuboidFig(a + 'cm', b + 'cm', h + 'cm'), ans: a * b * h, unit: 'cm³', min: 1, wrong: [a * b + h, (a + b) * h, a * b * h / 2],
          explain: '{角柱|かくちゅう} = {底面積|ていめんせき} × {高|たか}さ。' + (a * b) + ' × ' + h + ' = ' + (a * b * h) + '。', key: 'q' + a + b + h, expr: a + '*' + b + '*' + h }); }
      if (k === 1) { var tb = r.int(2, 10), th = r.int(2, 10); if (tb * th % 2) th++; var base = tb * th / 2;
        return num(r, { q: '{底面|ていめん}が {底辺|ていへん} ' + tb + 'cm、{高|たか}さ ' + th + 'cm の {三角形|さんかくけい}で、{高|たか}さ ' + h + 'cm の {三角柱|さんかくちゅう}の {体積|たいせき}は？', ans: base * h, unit: 'cm³', min: 1, wrong: [tb * th * h, base + h, base * h * 3],
          explain: '{底面積|ていめんせき} = ' + tb + ' × ' + th + ' ÷ 2 = ' + base + '。' + base + ' × ' + h + ' = ' + (base * h) + '。', key: 't' + tb + th + h, expr: tb + '*' + th + '/2*' + h }); }
      var rad = r.int(1, 6), V = rad * rad * 314 * h;
      return num(r, { q: '{底面|ていめん}の {半径|はんけい}が ' + rad + 'cm、{高|たか}さ ' + h + 'cm の {円柱|えんちゅう}の {体積|たいせき}は？（{円周率|えんしゅうりつ}は 3.14）', fig: cylFig(rad + 'cm', h + 'cm'),
        ans: dec(V, 100), unit: 'cm³', wrong: [dec(rad * 2 * 314 * h, 100), dec(rad * rad * 314, 100), dec(rad * 314 * h, 100)], min: 0, steps: [3.14, -3.14],
        explain: '{底面積|ていめんせき} = ' + rad + ' × ' + rad + ' × 3.14 = ' + D(rad * rad * 3.14) + '。× ' + h + ' = ' + D(V / 100) + '。', key: 'c' + rad + 'h' + h, expr: rad + '*' + rad + '*3.14*' + h });
    } },
    { id: 'hi', title: '{比|ひ}', icon: '⚖️', gen: function (r) {
      var k = r.int(0, 3);
      if (k === 0) { var g = r.int(2, 9), x = r.int(1, 9), y = r.int(1, 9); while (M.gcd(x, y) !== 1 || x === y) { x = r.int(1, 9); y = r.int(1, 9); }
        var A = x * g, B = y * g;
        return pick(r, { q: A + ' : ' + B + ' を {簡単|かんたん}な {比|ひ}に すると？', fig: big(A + ' : ' + B), ans: x + ' : ' + y, wrong: [y + ' : ' + x, (x + 1) + ' : ' + y, x + ' : ' + (y + 1), (A - B > 0 ? A - B : B - A) + ' : ' + g],
          explain: '{両方|りょうほう}を ' + g + 'で わる。', key: 's' + A + ':' + B, check: { t: 'ratio', a: A, b: B } }); }
      if (k === 1) { var a = r.int(1, 9), b = r.int(1, 9), m = r.int(2, 9); if (a === b) b++;
        return num(r, { q: a + ' : ' + b + ' = ' + (a * m) + ' : □ の □は？', fig: big(a + ' : ' + b + ' = ' + (a * m) + ' : □'), ans: b * m, min: 1, wrong: [b + (a * m - a), a * m * b, b * m + m],
          explain: a + 'を ' + m + '{倍|ばい}して ' + (a * m) + '。' + b + 'も ' + m + '{倍|ばい}して ' + (b * m) + '。', key: 'e' + a + b + m, check: { t: 'solve', eq: a + '/' + b + ' = ' + (a * m) + '/□' } }); }
      if (k === 2) { var p = r.int(1, 9), q = r.int(1, 9); if (p === q) q++;
        return pick(r, { q: p + ' : ' + q + ' の {比|ひ}の{値|あたい}は？', ans: fhtml(p, q), wrong: [fhtml(q, p), fhtml(p, p + q), fhtml(p + 1, q), String(p * q)],
          explain: '{比|ひ}の{値|あたい} = ' + p + ' ÷ ' + q + ' = ' + M.plain(fhtml(p, q)) + '。', key: 'v' + p + ':' + q, check: { t: 'num', expr: p + '/' + q } }); }
      var s = r.int(1, 5), t = r.int(1, 5); if (s === t) t++; var unit = r.int(2, 12), T = (s + t) * unit;
      return num(r, { q: T + 'まいの カードを ' + s + ' : ' + t + ' に {分|わ}けます。' + (t > s ? 'あとの' : 'はじめの') + ' {方|ほう}は {何|なん}まい？', ans: (t > s ? t : s) * unit, min: 1, wrong: [(t > s ? s : t) * unit, T / 2 % 1 ? T - 1 : T / 2, T - unit],
        explain: '{全体|ぜんたい}は ' + s + ' + ' + t + ' = ' + (s + t) + '。' + T + ' ÷ ' + (s + t) + ' × ' + (t > s ? t : s) + ' = ' + ((t > s ? t : s) * unit) + '。', key: 'b' + T + s + t, expr: T + '/' + (s + t) + '*' + (t > s ? t : s) });
    } },
    { id: 'hirei', title: '{比例|ひれい}と {反比例|はんぴれい}', icon: '📈', gen: function (r) {
      if (r.chance(0.5)) { var k = r.int(2, 9), x = r.int(5, 12);
        return num(r, { q: 'y は x に {比例|ひれい}します。x が ' + x + ' の とき、y は？', fig: table([['x', 1, 2, 3, 4, x], ['y', k, 2 * k, 3 * k, 4 * k, '□']]), ans: k * x, min: 1, wrong: [k + x, k * x + k, (x - 4) * k + 4],
          explain: 'y は いつも x の ' + k + '{倍|ばい}（y = ' + k + ' × x）。' + k + ' × ' + x + ' = ' + (k * x) + '。', key: 'p' + k + 'x' + x, expr: k + '*' + x }); }
      var c = r.pick([12, 24, 36, 48, 60]), xs = [1, 2, 3, 4].filter(function (v) { return c % v === 0; }), divs = [];
      for (var i = 5; i <= c; i++) if (c % i === 0) divs.push(i);
      var x2 = r.pick(divs);
      return num(r, { q: 'y は x に {反比例|はんぴれい}します。x が ' + x2 + ' の とき、y は？', fig: table([['x'].concat(xs, [x2]), ['y'].concat(xs.map(function (v) { return c / v; }), ['□'])]), ans: c / x2, min: 1, wrong: [c * x2 > 999 ? c - x2 : c * x2, c / x2 + 1, c - x2],
        explain: 'x × y が いつも ' + c + '（y = ' + c + ' ÷ x）。' + c + ' ÷ ' + x2 + ' = ' + (c / x2) + '。', key: 'i' + c + 'x' + x2, expr: c + '/' + x2 });
    } },
    { id: 'baai', title: '{場合|ばあい}の{数|かず}', icon: '🎲', gen: function (r) {
      var k = r.int(0, 3), n, ans, q, e, ex;
      if (k === 0) { n = r.int(3, 5); ans = fact(n); q = n + '{人|にん}が 1{列|れつ}に ならぶ ならび{方|かた}は {何通|なんとお}り？'; e = Array.from({ length: n }, function (_, i) { return n - i; }).join('*'); ex = n + ' × ' + Array.from({ length: n - 1 }, function (_, i) { return n - 1 - i; }).join(' × ') + ' = ' + ans + '。'; }
      else if (k === 1) { n = r.int(3, 7); ans = n * (n - 1) / 2; q = n + 'チームが どの チームとも 1{回|かい}ずつ {試合|しあい}を します。{全部|ぜんぶ}で {何試合|なんしあい}？'; e = n + '*' + (n - 1) + '/2'; ex = n + ' × ' + (n - 1) + ' ÷ 2 = ' + ans + '（{同|おな}じ くみあわせを 2{回|かい} {数|かぞ}えないように 2で わる）。'; }
      else if (k === 2) { n = r.int(2, 4); ans = Math.pow(2, n); q = 'コインを ' + n + '{回|かい} なげます。{表|おもて}と {裏|うら}の {出方|でかた}は {何通|なんとお}り？'; e = Array(n).fill(2).join('*'); ex = '1{回|かい}ごとに 2{通|とお}り。' + Array(n).fill(2).join(' × ') + ' = ' + ans + '。'; }
      else { n = r.int(3, 6); ans = n * (n - 1); q = n + '{人|にん}の {中|なか}から {班長|はんちょう}と {副班長|ふくはんちょう}を 1{人|ひとり}ずつ {選|えら}びます。{選|えら}び{方|かた}は {何通|なんとお}り？'; e = n + '*' + (n - 1); ex = '{班長|はんちょう}が ' + n + '{通|とお}り、{副班長|ふくはんちょう}が ' + (n - 1) + '{通|とお}り。' + n + ' × ' + (n - 1) + ' = ' + ans + '。'; }
      return num(r, { q: q, ans: ans, unit: '通り', min: 1, wrong: [ans * 2, ans / 2 % 1 ? ans + 2 : ans / 2, n * n, n + n], explain: ex, key: q, check: { t: 'num', expr: e, unit: '通り' } });
    } },
    { id: 'data6', title: 'データの {調|しら}べ{方|かた}', icon: '📊', gen: function (r) {
      var kind = r.pick(['mean', 'median', 'mode']), n = r.pick([5, 7]), data = [];
      if (kind === 'mode') { var mv = r.int(2, 9); data = [mv, mv, mv]; while (data.length < n) { var v = r.int(1, 10); if (data.indexOf(v) < 0) data.push(v); } }
      else if (kind === 'mean') { var m = r.int(4, 8); for (var i = 0; i < n - 1; i++) data.push(m + r.int(-3, 3)); var last = m * n - data.reduce(function (s, x) { return s + x; }, 0); if (last < 0 || last > 12) return this.gen(r); data.push(last); }
      else { while (data.length < n) data.push(r.int(1, 10)); }
      data = r.shuffle(data);
      var sorted = data.slice().sort(function (a, b) { return a - b; }), sum = data.reduce(function (s, x) { return s + x; }, 0);
      var mean = sum / n, median = sorted[(n - 1) / 2];
      var cnt = {}; data.forEach(function (x) { cnt[x] = (cnt[x] || 0) + 1; });
      var mode = +Object.keys(cnt).sort(function (a, b) { return cnt[b] - cnt[a]; })[0];
      var name = { mean: '{平均値|へいきんち}', median: '{中央値|ちゅうおうち}', mode: '{最頻値|さいひんち}' }[kind];
      var ans = kind === 'mean' ? mean : kind === 'median' ? median : mode;
      var others = [mean, median, mode, sorted[0], sorted[n - 1], data[(n - 1) / 2]].filter(function (x) { return x !== ans && x % 1 === 0; });
      return num(r, { q: 'ある はんの {本|ほん}を {読|よ}んだ {冊数|さっすう}です。' + name + 'は {何冊|なんさつ}？', fig: big(data.join('、')), ans: ans, unit: 'さつ', min: 0, wrong: others,
        explain: kind === 'mean' ? '{合計|ごうけい} ' + sum + ' ÷ ' + n + ' = ' + mean + '。' : kind === 'median' ? '{小|ちい}さい じゅんに ならべると ' + sorted.join('、') + '。まん{中|なか}は ' + median + '。' : 'いちばん {多|おお}く {出|で}てくる {数|かず}は ' + mode + '。',
        key: kind + data.join(','), check: { t: 'stat', kind: kind, data: data, unit: 'さつ' } });
    } },
    { id: 'kakudai', title: '{拡大図|かくだいず}と {縮図|しゅくず}', icon: '🗺️', gen: function (r) {
      var k = r.int(0, 2);
      if (k === 0) { var t = r.int(2, 4), a = r.int(2, 9);
        return num(r, { q: t + '{倍|ばい}の {拡大図|かくだいず}を かきます。もとの {辺|へん}が ' + a + 'cm の とき、{拡大図|かくだいず}の {辺|へん}は？', ans: a * t, unit: 'cm', min: 1, wrong: [a + t, a * t * t, a],
          explain: '{辺|へん}の {長|なが}さを ' + t + '{倍|ばい}する。' + a + ' × ' + t + ' = ' + (a * t) + '。', key: 'x' + t + a, expr: a + '*' + t }); }
      if (k === 1) { var b = r.int(2, 12) * 2;
        return num(r, { q: F(1, 2) + 'の {縮図|しゅくず}を かきます。もとの {辺|へん}が ' + b + 'cm の とき、{縮図|しゅくず}の {辺|へん}は？', ans: b / 2, unit: 'cm', min: 1, wrong: [b * 2, b - 2, b / 2 + 1],
          explain: '{辺|へん}の {長|なが}さを ' + F(1, 2) + 'に する。' + b + ' ÷ 2 = ' + (b / 2) + '。', key: 'h' + b, expr: b + '/2' }); }
      var S = r.pick([1000, 2000, 5000, 10000, 25000, 50000]), c = r.int(1, 8), real = c * S / 100;
      return num(r, { q: '{縮尺|しゅくしゃく} 1 : ' + S + ' の {地図|ちず}で ' + c + 'cm の {長|なが}さは、{実際|じっさい}には {何|なん}m？', ans: real, unit: 'm', min: 1, wrong: [real * 10, real / 10, c * S, real * 100],
        explain: c + 'cm × ' + S + ' = ' + (c * S) + 'cm = ' + real + 'm。', key: 's' + S + 'c' + c, check: { t: 'num', expr: c + '*' + S + '/100', unit: 'm' } });
    } }
  ]);
})();
