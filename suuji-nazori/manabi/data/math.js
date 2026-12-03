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
    return fin({ q: o.q, fig: o.fig, choices: c.choices, answer: c.answer, explain: o.explain, explainFig: o.ef, key: o.key,
      check: o.check || { t: 'num', expr: o.expr, unit: u } });
  }
  // 文字の選択肢の問題
  function pick(rng, o) {
    var c = M.makeChoices(o.ans, o.wrong, rng);
    return fin({ q: o.q, fig: o.fig, choices: c.choices, answer: c.answer, explain: o.explain, explainFig: o.ef, key: o.key, check: o.check, wide: o.wide });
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

  /* ================= 解説の図（答えたあとの パネルに 出す） ================= */
  var DG = M.dg, CC = M.dg.C, TT = M.dg.t;
  function tw2(s, fs) { var w = 0; for (var i = 0; i < s.length; i++) w += s.charCodeAt(i) > 0x2E7F ? fs : fs * 0.6; return w; }
  // かぞえる：ひとつずつ 番号を つけて見せる
  function countFig(e, n) {
    var h = '<div class="countfig">';
    for (var i = 1; i <= n; i++) h += '<span>' + e + '<small>' + i + '</small></span>';
    return h + '</div>';
  }
  // とけい：みじかい はり／ながい はり の よみかた
  function clockLegend(h, m) {
    return '<div class="legend">' + M.fig.clock(h, m) + '<ul><li class="s">🔴 みじかい はり → ' + h + 'じ</li><li class="l">🔵 ながい はり → ' +
      (m === 0 ? '12（ちょうど）' : m === 30 ? '6（はん）' : m + (m % 10 === 0 ? 'ぷん' : 'ふん')) + '</li></ul></div>';
  }
  // 筆算：くりあがり（1）・くりさがり（−1／+10）を 小さく 書いて 見せる
  function hissanFig(a, op, b) {
    var res = op === '+' ? a + b : op === '−' ? a - b : a * b, A = String(a), B = String(b), R = String(res);
    var n = Math.max(A.length, B.length, R.length), cw = 36, W = (n + 1) * cw + 40, top = {}, i, c = 0;
    var dA = function (k) { return +(A[A.length - 1 - k] || 0); }, dB = function (k) { return +(B[B.length - 1 - k] || 0); };
    if (op === '+') for (i = 0; i < n; i++) { var s = dA(i) + dB(i) + c; c = s >= 10 ? 1 : 0; if (c) top[i + 1] = '1'; }
    if (op === '×') for (i = 0; i < A.length; i++) { var p = dA(i) * b + c; c = Math.floor(p / 10); if (c && i + 1 < n) top[i + 1] = String(c); }
    if (op === '−') { var bor = 0; for (i = 0; i < n; i++) { var da = dA(i) - bor; if (da < dB(i)) { top[i] = (top[i] ? top[i] + ' ' : '') + '+10'; top[i + 1] = '−1'; bor = 1; } else bor = 0; } }
    var X = function (k) { return 20 + (n - k) * cw + cw / 2; }, g = '';
    for (i = 0; i < n; i++) g += '<rect x="' + (X(i) - cw / 2) + '" y="4" width="' + cw + '" height="168" fill="' + (i === 0 ? '#FFF1E8' : (i === 1 ? '#EEF6FF' : '#F2FBF4')) + '"/>';
    for (var k in top) g += TT(X(+k), 22, top[k], { fs: 13, c: CC.orange });
    for (i = 0; i < A.length; i++) g += TT(X(i), 60, dA(i), { fs: 28 });
    for (i = 0; i < B.length; i++) g += TT(X(i), 98, dB(i), { fs: 28 });
    g += TT(X(n), 98, op, { fs: 26 }) + '<line x1="' + (X(n) - cw / 2) + '" y1="110" x2="' + (X(0) + cw / 2) + '" y2="110" stroke="' + CC.ink + '" stroke-width="3"/>';
    for (i = 0; i < R.length; i++) g += TT(X(i), 146, R[R.length - 1 - i], { fs: 28, c: CC.orange });
    var names = ['いち', 'じゅう', 'ひゃく', 'せん'];
    for (i = 0; i < Math.min(n, 4); i++) g += TT(X(i), 168, names[i], { fs: 10, c: CC.sub });
    var note = op === '+' ? (Object.keys(top).length ? '10を こえたら となりへ 1 くりあがる' : 'みぎ（いちの くらい）から じゅんに たす') :
      op === '−' ? (Object.keys(top).length ? 'ひけない ときは となりから 10 かりる' : 'みぎ（いちの くらい）から じゅんに ひく') : 'みぎから かけて、くりあがりを たす';
    g += TT(W / 2 + 60, 190, note, { fs: 13, c: CC.orange });
    return DG.svg(Math.max(W, 300), 198, g);
  }
  // かたち：かど（ちょう点）に 番号を つけて 数を 見せる
  function shapeFeature(name) {
    var P = { 'さんかく': [[110, 18], [190, 140], [30, 140]], 'ましかく': [[50, 15], [170, 15], [170, 135], [50, 135]], 'ながしかく': [[15, 35], [205, 35], [205, 125], [15, 125]] };
    if (!P[name]) return DG.svg(220, 160, '<circle cx="110" cy="78" r="62" fill="' + CC.light + '" stroke="' + CC.blue + '" stroke-width="4"/>' + TT(110, 84, 'かどが ない', { fs: 16 }));
    var pts = P[name], g = '<polygon points="' + pts.map(function (p) { return p.join(','); }).join(' ') + '" fill="' + CC.light + '" stroke="' + CC.blue + '" stroke-width="4"/>';
    pts.forEach(function (p, i) { g += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="11" fill="' + CC.orange + '"/>' + TT(p[0], p[1] + 5, i + 1, { fs: 13, c: '#fff' }); });
    return DG.svg(220, 175, g + TT(110, 170, 'かどが ' + pts.length + 'つ', { fs: 15, c: CC.orange }));
  }
  // 三角形・四角形：見分ける ところ（直角の しるし・同じ長さの しるし）
  function shapeFeature2(k) {
    var R = function (x, y) { return '<rect x="' + x + '" y="' + y + '" width="12" height="12" fill="none" stroke="' + CC.orange + '" stroke-width="2.5"/>'; };
    var f = [
      '<rect x="20" y="30" width="190" height="100" fill="' + CC.light + '" stroke="' + CC.blue + '" stroke-width="4"/>' + R(20, 30) + R(198, 30) + R(20, 118) + R(198, 118) + TT(115, 155, 'かどが 4つとも ちょっかく', { fs: 14, c: CC.orange }),
      '<rect x="55" y="15" width="120" height="120" fill="' + CC.light + '" stroke="' + CC.blue + '" stroke-width="4"/>' + R(55, 15) + R(163, 15) + R(55, 123) + R(163, 123) +
        ['M115 10 l0 10', 'M115 130 l0 10', 'M50 75 l10 0', 'M170 75 l10 0'].map(function (d) { return '<path d="' + d + '" stroke="' + CC.green + '" stroke-width="3"/>'; }).join('') + TT(115, 156, 'かどが ぜんぶ ちょっかく ＋', { fs: 13, c: CC.orange }) + TT(115, 174, 'へんが ぜんぶ おなじ ながさ', { fs: 13, c: CC.orange }),
      '<polygon points="40,135 200,135 40,15" fill="' + CC.light + '" stroke="' + CC.blue + '" stroke-width="4"/>' + R(40, 123) + TT(115, 158, 'ちょっかくの かどが ある', { fs: 14, c: CC.orange }),
      '<polygon points="30,135 200,135 140,15" fill="' + CC.light + '" stroke="' + CC.blue + '" stroke-width="4"/>' + TT(115, 158, 'まっすぐな せん 3本で かこむ', { fs: 14, c: CC.orange })];
    return DG.svg(230, k === 1 ? 182 : 168, f[k]);
  }
  // 立体（はこ・さいころ・つつ・ボール）：4つを ならべて 答えの 形に 色
  function solidsFig(k) {
    var g = '', names = ['はこ', 'さいころ', 'つつ', 'ボール'], notes = ['たいらな めんだけ（ながしかくの めん）', 'おなじ ましかくの めんが 6つ', 'たいらな めん と まるい めん → ころがる', 'ぜんぶ まるい → どの むきにも ころがる'];
    for (var i = 0; i < 4; i++) {
      var x = 8 + i * 80, on = i === k, st = 'fill="' + (on ? CC.lorange : CC.light) + '" stroke="' + (on ? CC.orange : CC.blue) + '" stroke-width="2.5"';
      if (on) g += '<rect x="' + (x - 2) + '" y="2" width="78" height="110" rx="10" fill="none" stroke="' + CC.orange + '" stroke-width="3"/>';
      if (i === 0) g += '<polygon points="' + [x + 8, 40, x + 52, 40, x + 68, 28, x + 24, 28].join(',').replace(/(\d+),(\d+),?/g, '$1,$2 ') + '" ' + st + '/><rect x="' + (x + 8) + '" y="40" width="44" height="36" ' + st + '/><polygon points="' + (x + 52) + ',40 ' + (x + 68) + ',28 ' + (x + 68) + ',64 ' + (x + 52) + ',76" ' + st + '/>';
      if (i === 1) g += '<polygon points="' + (x + 14) + ',36 ' + (x + 48) + ',36 ' + (x + 62) + ',24 ' + (x + 28) + ',24" ' + st + '/><rect x="' + (x + 14) + '" y="36" width="34" height="34" ' + st + '/><polygon points="' + (x + 48) + ',36 ' + (x + 62) + ',24 ' + (x + 62) + ',58 ' + (x + 48) + ',70" ' + st + '/>';
      if (i === 2) g += '<rect x="' + (x + 16) + '" y="30" width="44" height="46" ' + st + '/><ellipse cx="' + (x + 38) + '" cy="76" rx="22" ry="7" ' + st + '/><ellipse cx="' + (x + 38) + '" cy="30" rx="22" ry="7" ' + st + '/>';
      if (i === 3) g += '<circle cx="' + (x + 38) + '" cy="52" r="26" ' + st + '/><ellipse cx="' + (x + 30) + '" cy="42" rx="8" ry="5" fill="#fff" opacity="0.8"/>';
      g += TT(x + 38, 104, names[i], { fs: 14, c: on ? CC.orange : CC.sub });
    }
    return DG.svg(330, 146, g + TT(165, 136, notes[k], { fs: 13, c: CC.orange }));
  }
  // 三角形・四角形の へん・ちょう点・直角を 数える：番号を ふる
  function partsFig(j) {
    var tri = [[110, 18], [195, 140], [25, 140]], quad = [[40, 25], [190, 35], [170, 140], [25, 120]], rect = [[25, 30], [205, 30], [205, 130], [25, 130]], rt = [[40, 140], [200, 140], [40, 20]];
    var pts = [tri, tri, quad, quad, rect, rt][j], g = '<polygon points="' + pts.map(function (p) { return p.join(','); }).join(' ') + '" fill="' + CC.light + '" stroke="' + CC.blue + '" stroke-width="4"/>';
    var R = function (x, y) { return '<rect x="' + x + '" y="' + y + '" width="14" height="14" fill="' + CC.lorange + '" stroke="' + CC.orange + '" stroke-width="2.5"/>'; };
    var label;
    if (j === 0 || j === 2) {
      pts.forEach(function (p, i) { var q = pts[(i + 1) % pts.length], mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2;
        g += '<line x1="' + p[0] + '" y1="' + p[1] + '" x2="' + q[0] + '" y2="' + q[1] + '" stroke="' + CC.green + '" stroke-width="6"/><circle cx="' + mx + '" cy="' + my + '" r="11" fill="' + CC.green + '"/>' + TT(mx, my + 5, i + 1, { fs: 13, c: '#fff' }); });
      label = 'へん（まっすぐな せん）が ' + pts.length + 'つ';
    } else if (j === 1 || j === 3) {
      pts.forEach(function (p, i) { g += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="11" fill="' + CC.orange + '"/>' + TT(p[0], p[1] + 5, i + 1, { fs: 13, c: '#fff' }); });
      label = 'ちょう点（かど）が ' + pts.length + 'つ';
    } else if (j === 4) { g += R(25, 30) + R(191, 30) + R(191, 116) + R(25, 116); label = 'ちょっかくの かどが 4つ'; }
    else { g += R(40, 126); label = 'ちょっかくの かどは 1つ'; }
    return DG.svg(230, 172, g + TT(115, 166, label, { fs: 14, c: CC.orange }));
  }
  // テープ図で □ を さがす（□+a=c など）
  function tapeEq(k, x, a, c, sym) {
    sym = sym || '□';
    if (k === 0) return DG.tape([{ label: sym, q: true, size: x }, { label: String(a), size: a }], { label: String(c) }, { note: sym + ' ＝ ' + c + ' − ' + a });
    if (k === 1) return DG.tape([{ label: String(c), size: c }, { label: sym, q: true, size: x }], { label: String(a) }, { note: sym + ' ＝ ' + a + ' − ' + c });
    var parts = [], i;
    if (k === 2) { for (i = 0; i < a; i++) parts.push({ label: sym, q: true }); return DG.tape(parts, { label: String(c) }, { note: sym + ' が ' + a + 'こで ' + c + ' → ' + sym + ' ＝ ' + c + ' ÷ ' + a }); }
    for (i = 0; i < a; i++) parts.push({ label: String(c) });
    return DG.tape(parts, { label: sym, q: true }, { note: c + ' が ' + a + 'こ → ' + sym + ' ＝ ' + c + ' × ' + a });
  }
  // 円：半径と直径
  function circleRD(r) {
    var g = '<circle cx="110" cy="95" r="80" fill="' + CC.light + '" stroke="' + CC.blue + '" stroke-width="4"/><circle cx="110" cy="95" r="5" fill="' + CC.ink + '"/>' +
      DG.arrow(110, 95, 186, 95, 'orange') + TT(150, 86, 'はんけい ' + r, { fs: 14, c: CC.orange }) +
      DG.arrow(110, 128, 32, 128, 'green') + DG.arrow(110, 128, 188, 128, 'green') + TT(110, 150, 'ちょっけい ' + (r * 2), { fs: 14, c: CC.green }) +
      TT(300, 60, 'ちょっけい', { a: 'end', fs: 14, c: CC.green }) + TT(300, 82, '＝ はんけい × 2', { a: 'end', fs: 14, c: CC.green });
    return DG.svg(310, 184, g);
  }
  // 三角形の なかま：3つを ならべて くらべる（えらんだ 答えを 光らせる）
  function triCompare(t) {
    var mark = function (x1, y1, x2, y2) { var mx = (x1 + x2) / 2, my = (y1 + y2) / 2, dx = -(y2 - y1), dy = x2 - x1, L = Math.hypot(dx, dy); return '<line x1="' + (mx - dx / L * 6) + '" y1="' + (my - dy / L * 6) + '" x2="' + (mx + dx / L * 6) + '" y2="' + (my + dy / L * 6) + '" stroke="' + CC.green + '" stroke-width="3"/>'; };
    var g = '', items = [
      ['せいさんかくけい', [[55, 20], [95, 90], [15, 90]], '3つの へんが おなじ', [[0, 1], [1, 2], [2, 0]]],
      ['にとうへん', [[165, 15], [195, 90], [135, 90]], '2つの へんが おなじ', [[0, 1], [2, 0]]],
      ['ちょっかく', [[245, 90], [315, 90], [245, 25]], 'ちょっかくが ある', []]];
    items.forEach(function (it, i) {
      var on = i === t;
      g += '<polygon points="' + it[1].map(function (p) { return p.join(','); }).join(' ') + '" fill="' + (on ? CC.lyellow : CC.light) + '" stroke="' + (on ? CC.orange : CC.blue) + '" stroke-width="' + (on ? 4 : 2.5) + '"/>';
      it[3].forEach(function (e) { g += mark(it[1][e[0]][0], it[1][e[0]][1], it[1][e[1]][0], it[1][e[1]][1]); });
      if (i === 2) g += '<rect x="245" y="78" width="12" height="12" fill="none" stroke="' + CC.orange + '" stroke-width="2.5"/>';
      var cx = i === 0 ? 55 : (i === 1 ? 165 : 280);
      g += TT(cx, 112, it[0], { fs: 12, c: on ? CC.orange : CC.ink }) + TT(cx, 130, it[2], { fs: 10, c: CC.sub });
    });
    return DG.svg(330, 140, g + '');
  }
  // 位取り：10倍・1/10 で けたが うごく
  function shiftFig(n, m, label) {
    var cols = ['十万', '万', '千', '百', '十', '一'], dn = String(n), dm = String(m);
    var pad = function (s) { var a = []; for (var i = 0; i < cols.length; i++) { var k = i - (cols.length - s.length); a.push(k >= 0 ? s[k] : ''); } return a; };
    return DG.placeValue(cols, pad(dn), { below: pad(dm), belowLabel: label });
  }
  // がい数：数直線で どちらに 近いか
  function roundFig(n, p, up) {
    var lo = Math.floor(n / p) * p, hi = lo + p;
    return DG.numberLine({ min: lo, max: hi, step: p / 10, labelEvery: 5, marks: [{ v: n, label: String(n) }, { v: lo + p / 2, label: 'まんなか', c: CC.green }], jumps: [{ from: n, to: up, label: 'ちかい ほう', c: 'blue' }] });
  }
  // 小数の たし算・ひき算：小数点を そろえる
  function decAlign(sa, sb, plus) {
    var parts = function (s) { var p = s.split('.'); return [p[0], (p[1] || '') + '00'].map(function (x, i) { return i ? x.slice(0, 2) : x; }); };
    var A = parts(sa), B = parts(sb), g = '';
    var row = function (y, a, op) { return TT(118, y, op || '', { fs: 26 }) + TT(170, y, a[0], { a: 'end', fs: 28 }) + TT(178, y, '.', { fs: 30, c: CC.orange }) + TT(186, y, a[1][0], { a: 'start', fs: 28 }) + TT(206, y, a[1][1] === '0' && op === undefined ? a[1][1] : a[1][1], { a: 'start', fs: 28 }); };
    g += '<rect x="174" y="8" width="10" height="100" fill="' + CC.lorange + '"/>';
    g += row(46, A) + row(86, B, plus ? '+' : '−') + '<line x1="110" y1="98" x2="232" y2="98" stroke="' + CC.ink + '" stroke-width="3"/>';
    g += TT(165, 130, 'てん（.）の ばしょを たてに そろえる', { fs: 14, c: CC.orange });
    return DG.svg(330, 140, g);
  }
  // 仮分数・帯分数：1つ分の テープを ならべる
  function improperBars(w, n, d) {
    var rows = [];
    for (var i = 0; i < w; i++) rows.push({ n: d, d: d, label: '1' });
    if (n) rows.push({ n: n, d: d, label: n + '/' + d, c: '#9ED8B5' });
    return DG.fracBars(rows);
  }
  // 角度：直角（90°）と くらべる
  function angleCompare(v) {
    var cx = 60, cy = 150, r = 110, a = v * Math.PI / 180, g = '';
    if (v > 90) cx = 170;
    g += '<line x1="' + cx + '" y1="' + cy + '" x2="' + (cx + r + 20) + '" y2="' + cy + '" stroke="' + CC.ink + '" stroke-width="4"/>';
    g += '<line x1="' + cx + '" y1="' + cy + '" x2="' + cx + '" y2="' + (cy - r) + '" stroke="' + CC.green + '" stroke-width="2.5" stroke-dasharray="6 5"/>' + TT(cx + 6, cy - r + 4, '90°', { a: 'start', fs: 13, c: CC.green });
    g += '<line x1="' + cx + '" y1="' + cy + '" x2="' + (cx + r * Math.cos(a)).toFixed(1) + '" y2="' + (cy - r * Math.sin(a)).toFixed(1) + '" stroke="' + CC.ink + '" stroke-width="4"/>';
    g += '<path d="M' + (cx + 40) + ' ' + cy + ' A40 40 0 0 0 ' + (cx + 40 * Math.cos(a)).toFixed(1) + ' ' + (cy - 40 * Math.sin(a)).toFixed(1) + '" fill="none" stroke="' + CC.orange + '" stroke-width="4"/>';
    g += TT(cx + 58 * Math.cos(a / 2), cy - 58 * Math.sin(a / 2) + 5, v + '°', { fs: 16, c: CC.orange });
    g += TT(165, 176, v < 90 ? '90°より ちいさい' : v === 90 ? 'ちょうど ちょっかく' : '90°より おおきい', { fs: 14, c: CC.sub });
    return DG.svg(330, 186, g);
  }
  function rotationsFig(ans) {
    var g = '', items = [[90, '1/4かいてん'], [180, 'はんかいてん'], [270, '3/4かいてん'], [360, '1かいてん']];
    items.forEach(function (it, i) {
      var cx = 45 + i * 80, cy = 60, on = it[0] === ans, a = it[0] * Math.PI / 180;
      var large = it[0] > 180 ? 1 : 0, ex = cx + 32 * Math.cos(-a), ey = cy + 32 * Math.sin(-a);
      g += '<circle cx="' + cx + '" cy="' + cy + '" r="32" fill="none" stroke="' + CC.line + '" stroke-width="2"/>';
      g += it[0] === 360 ? '<circle cx="' + cx + '" cy="' + cy + '" r="32" fill="' + (on ? CC.lorange : CC.light) + '" stroke="' + (on ? CC.orange : CC.blue) + '" stroke-width="3"/>' :
        '<path d="M' + cx + ' ' + cy + ' L' + (cx + 32) + ' ' + cy + ' A32 32 0 ' + large + ' 0 ' + ex.toFixed(1) + ' ' + ey.toFixed(1) + ' Z" fill="' + (on ? CC.lorange : CC.light) + '" stroke="' + (on ? CC.orange : CC.blue) + '" stroke-width="3"/>';
      g += TT(cx, 112, it[0] + '°', { fs: 15, c: on ? CC.orange : CC.ink }) + TT(cx, 130, it[1], { fs: 11, c: CC.sub });
    });
    return DG.svg(330, 140, g);
  }
  function angleSumFig(x, y, op) {
    // 90°より 大きい ときは かどを まんなかに おいて、線が 左に はみ出さないように する
    var tot = op === '+' ? x + y : x - y, big = (op === '+' ? x + y : x) > 90, cx = big ? 165 : 60, cy = 172, r = 110, g = '';
    var ray = function (deg, col, w) { var a = deg * Math.PI / 180; return '<line x1="' + cx + '" y1="' + cy + '" x2="' + (cx + r * Math.cos(a)).toFixed(1) + '" y2="' + (cy - r * Math.sin(a)).toFixed(1) + '" stroke="' + col + '" stroke-width="' + (w || 3.5) + '"/>'; };
    var arcp = function (d0, d1, rr, col) { var a0 = d0 * Math.PI / 180, a1 = d1 * Math.PI / 180; return '<path d="M' + (cx + rr * Math.cos(a0)).toFixed(1) + ' ' + (cy - rr * Math.sin(a0)).toFixed(1) + ' A' + rr + ' ' + rr + ' 0 0 0 ' + (cx + rr * Math.cos(a1)).toFixed(1) + ' ' + (cy - rr * Math.sin(a1)).toFixed(1) + '" fill="none" stroke="' + col + '" stroke-width="5"/>'; };
    if (op === '+') {
      g += ray(0, CC.ink) + ray(x, CC.ink, 2.5) + ray(x + y, CC.ink) + arcp(0, x, 40, CC.blue) + arcp(x, x + y, 52, CC.green);
      g += TT(cx + 70 * Math.cos(x / 2 * Math.PI / 180), cy - 70 * Math.sin(x / 2 * Math.PI / 180), x + '°', { fs: 14, c: CC.blue });
      g += TT(cx + 82 * Math.cos((x + y / 2) * Math.PI / 180), cy - 82 * Math.sin((x + y / 2) * Math.PI / 180), y + '°', { fs: 14, c: CC.green });
    } else {
      g += ray(0, CC.ink) + ray(y, CC.ink, 2.5) + ray(x, CC.ink) + arcp(0, y, 40, CC.blue) + arcp(y, x, 54, CC.orange);
      g += TT(cx + 70 * Math.cos(y / 2 * Math.PI / 180), cy - 70 * Math.sin(y / 2 * Math.PI / 180), y + '°', { fs: 14, c: CC.blue });
    }
    g += TT(big ? 165 : 230, big ? 20 : 60, (op === '+' ? x + '° と ' + y + '° を あわせて' : x + '° から ' + y + '° を ひいて'), { fs: 13 }) + TT(big ? 165 : 230, big ? 44 : 84, '→ ' + tot + '°', { fs: 18, c: CC.orange });
    return DG.svg(330, 182, g);
  }
  // 計算の じゅんばん
  function orderFlow(k, a, b, c, d, ans, s) {
    var st = k === 0 ? [s, '① かけ算が さき：' + b + ' × ' + c + ' ＝ ' + b * c, '② ' + a + ' ＋ ' + b * c + ' ＝ ' + ans] :
      k === 1 ? [s, '① （ ）の 中が さき：' + a + ' ＋ ' + b + ' ＝ ' + (a + b), '② ' + (a + b) + ' × ' + c + ' ＝ ' + ans] :
      k === 2 ? [s, '① わり算が さき：' + b + ' ÷ ' + c + ' ＝ ' + b / c, '② ' + a + ' − ' + b / c + ' ＝ ' + ans] :
      [s, '① かけ算を さきに：' + a + '×' + b + '＝' + a * b + '、' + c + '×' + d + '＝' + c * d, '② ' + a * b + ' − ' + c * d + ' ＝ ' + ans];
    return DG.flow(st, { hl: 1, lastOk: true });
  }
  // 倍数：数直線に 2つの 数の 倍数を ならべ、はじめて かさなる ところ
  function multiplesFig(a, b, L) {
    var marks = [], max = L + Math.min(a, b);
    for (var v = a; v <= max; v += a) marks.push({ v: v, c: CC.blue });
    for (v = b; v <= max; v += b) marks.push({ v: v, c: CC.green });
    marks.push({ v: L, label: 'はじめて かさなる ' + L, c: CC.orange });
    var nl = DG.numberLine({ min: 0, max: max, step: 1, labelEvery: max > 40 ? 10 : 5, marks: marks });
    return nl + DG.svg(330, 26, TT(80, 18, '● ' + a + 'の ばいすう', { fs: 13, c: CC.blue }) + TT(240, 18, '● ' + b + 'の ばいすう', { fs: 13, c: CC.green }));
  }
  // 約数：2つの 数の 約数を ならべて、共通を ○で かこむ
  function divisorsFig(A, B, g) {
    var dv = function (n) { var o = []; for (var i = 1; i <= n; i++) if (n % i === 0) o.push(i); return o; };
    var da = dv(A), db = dv(B), s = '', row = function (y, n, list, col) {
      var h = TT(8, y + 5, n + 'の やくすう', { a: 'start', fs: 13, c: col });
      list.forEach(function (v, i) {
        var x = 108 + i * (210 / Math.max(list.length, 1)), common = A % v === 0 && B % v === 0;
        if (common) h += '<circle cx="' + x + '" cy="' + y + '" r="13" fill="' + (v === g ? CC.lorange : '#fff') + '" stroke="' + (v === g ? CC.orange : CC.line) + '" stroke-width="2.5"/>';
        h += TT(x, y + 5, v, { fs: 14 });
      });
      return h;
    };
    s += row(24, A, da, CC.blue) + row(64, B, db, CC.green) + TT(165, 100, '○が りょうほうに ある かず → いちばん おおきいのは ' + g, { fs: tw2('○が りょうほうに ある かず → いちばん おおきいのは ' + g, 13) > 320 ? 12 : 13, c: CC.orange });
    return DG.svg(330, 110, s);
  }
  function pairsFig(n, bad) {
    var s = '', ps = [];
    for (var i = 1; i * i <= n; i++) if (n % i === 0) ps.push([i, n / i]);
    ps.forEach(function (p, k) { var x = 14 + (k % 3) * 106, y = 8 + Math.floor(k / 3) * 44; s += DG.box(x, y, 98, 34, CC.light, CC.blue) + TT(x + 49, y + 23, p[0] + ' × ' + p[1], { fs: 15 }); });
    var y = 8 + Math.ceil(ps.length / 3) * 44;
    s += TT(165, y + 18, bad + ' は ' + n + 'を わりきれない（ペアに ない）', { fs: 13, c: CC.orange });
    return DG.svg(330, y + 28, s);
  }
  // 面積の公式：どう 考えるか（三角形＝長方形の半分 など）
  function shapeAreaFig(k, a, b, h) {
    var s = '';
    if (k === 0) {
      s = '<rect x="40" y="30" width="200" height="110" fill="none" stroke="' + CC.line + '" stroke-width="2" stroke-dasharray="6 4"/>' +
        '<polygon points="40,140 240,140 170,30" fill="' + CC.light + '" stroke="' + CC.blue + '" stroke-width="3"/>' +
        '<polygon points="40,140 170,30 40,30" fill="' + CC.lyellow + '"/><polygon points="240,140 170,30 240,30" fill="' + CC.lyellow + '"/>' +
        '<line x1="170" y1="30" x2="170" y2="140" stroke="' + CC.green + '" stroke-width="2.5" stroke-dasharray="5 4"/>' +
        TT(176, 96, 'たかさ ' + h, { a: 'start', fs: 12, c: CC.green, halo: true }) + TT(140, 157, 'ていへん ' + b, { fs: 12, c: CC.blue }) +
        TT(165, 180, 'ながしかくの はんぶん → ' + b + ' × ' + h + ' ÷ 2', { fs: 13, c: CC.orange }) + TT(296, 90, '÷2', { fs: 20, c: CC.orange });
    } else if (k === 1) {
      s = '<polygon points="30,140 200,140 250,40 80,40" fill="' + CC.light + '" stroke="' + CC.blue + '" stroke-width="3"/>' +
        '<polygon points="30,140 80,140 80,40" fill="' + CC.lorange + '" stroke="' + CC.orange + '" stroke-width="2" stroke-dasharray="5 4"/>' +
        '<path d="M58 118 Q 150 190 222 118" fill="none" stroke="' + CC.orange + '" stroke-width="2.5" marker-end="url(#MKorange)"/>' +
        TT(160, 172, 'きって うごかすと ながしかく → ていへん × たかさ', { fs: 12, c: CC.orange });
    } else if (k === 2) {
      s = '<polygon points="20,120 150,120 120,40 60,40" fill="' + CC.light + '" stroke="' + CC.blue + '" stroke-width="3"/>' +
        '<polygon points="150,120 280,120 240,40 180,40" fill="' + CC.lyellow + '" stroke="' + CC.orange + '" stroke-width="3" stroke-dasharray="5 4"/>' +
        TT(150, 150, 'おなじ だいけいを 2つ → へいこうしへんけい', { fs: 13, c: CC.orange }) + TT(150, 170, '（じょうてい＋かてい）× たかさ ÷ 2', { fs: 13, c: CC.orange });
    } else {
      s = '<rect x="60" y="20" width="200" height="130" fill="' + CC.lyellow + '" stroke="' + CC.line + '" stroke-width="2" stroke-dasharray="6 4"/>' +
        '<polygon points="160,20 260,85 160,150 60,85" fill="' + CC.light + '" stroke="' + CC.blue + '" stroke-width="3"/>' +
        TT(160, 172, 'たいかくせんの ながしかくの はんぶん（÷2）', { fs: 13, c: CC.orange });
    }
    return DG.svg(330, 190, s);
  }
  // 三角形・四角形・多角形の 角
  function triAngles(a, b) {
    // ほんとうの 角の 大きさで 三角形を かき、3つの 角を 切りとって ならべると まっすぐ（180°）に なる ことを 見せる
    var c = 180 - a - b, R = Math.PI / 180, L = 150;
    var t = L * Math.sin(b * R) / Math.sin((a + b) * R), cx = t * Math.cos(a * R), cy = t * Math.sin(a * R);
    var sc = Math.min(1, 112 / cy), Ax = 14, By = 150, Bx = Ax + L * sc, Px = Ax + cx * sc, Py = By - cy * sc;
    if (Px < 8) { var dx = 8 - Px; Ax += dx; Bx += dx; Px += dx; }
    if (Px > 165) { var dx2 = Px - 165; Ax -= dx2; Bx -= dx2; Px -= dx2; }
    function wedge(x, y, r, from, to, col) { // from→to は 度（右が 0、上が 90）
      var x1 = x + r * Math.cos(from * R), y1 = y - r * Math.sin(from * R), x2 = x + r * Math.cos(to * R), y2 = y - r * Math.sin(to * R);
      return '<path d="M' + x + ' ' + y + ' L' + x1.toFixed(1) + ' ' + y1.toFixed(1) + ' A' + r + ' ' + r + ' 0 0 0 ' + x2.toFixed(1) + ' ' + y2.toFixed(1) + ' Z" fill="' + col + '" opacity="0.85"/>';
    }
    var s = '<polygon points="' + Ax + ',' + By + ' ' + Bx.toFixed(1) + ',' + By + ' ' + Px.toFixed(1) + ',' + Py.toFixed(1) + '" fill="#fff" stroke="' + CC.ink + '" stroke-width="2.5"/>' +
      wedge(Ax, By, 22, 0, a, CC.blue) + wedge(Bx, By, 22, 180 - b, 180, CC.green) +
      wedge(Px, Py, 22, 180 + a, 360 - b, CC.orange);
    s += TT(Ax + 34, By - 6, a + '°', { fs: 13, c: CC.blue, halo: true }) + TT(Bx - 32, By - 6, b + '°', { fs: 13, c: CC.green, halo: true }) + TT(Px, Py - 8, '？', { fs: 16, c: CC.orange });
    // 右がわ：3つを ならべた 半円
    var Ox = 262, Oy = 150, r = 50;
    s += wedge(Ox, Oy, r, 180 - a, 180, CC.blue) + wedge(Ox, Oy, r, b, 180 - a, CC.orange) + wedge(Ox, Oy, r, 0, b, CC.green);
    s += '<line x1="' + (Ox - r - 10) + '" y1="' + Oy + '" x2="' + (Ox + r + 10) + '" y2="' + Oy + '" stroke="' + CC.ink + '" stroke-width="3"/>';
    function lab(mid, size, txt, col) {
      if (size >= 40) return TT(Ox + r * 0.62 * Math.cos(mid * R), Oy - r * 0.62 * Math.sin(mid * R) + 5, txt, { fs: 13, c: '#fff' });
      var rr = r + 14; return TT(Math.max(196, Math.min(316, Ox + rr * Math.cos(mid * R))), Math.min(Oy - 8, Oy - rr * Math.sin(mid * R) + 5), txt, { fs: 13, c: col, halo: true });
    }
    s += lab(180 - a / 2, a, a + '°', CC.blue) + lab(b + c / 2, c, '？', CC.orange) + lab(b / 2, b, b + '°', CC.green);
    s += '<line x1="176" y1="100" x2="208" y2="100" stroke="' + CC.ink + '" stroke-width="2.5" marker-end="url(#MKink)"/>' + TT(194, 90, 'あつめると', { fs: 11, c: CC.sub });
    s += TT(Ox, Oy + 20, 'まっすぐ ＝ 180°', { fs: 13, c: CC.ink });
    s += TT(165, 196, a + ' ＋ ' + b + ' ＋ ？ ＝ 180', { fs: 16, c: CC.orange }) + TT(165, 216, 'さんかくの 3つの かどを あわせると いつも 180°', { fs: 12, c: CC.sub });
    return DG.svg(330, 224, s);
  }
  function quadSplit() {
    var s = '<polygon points="30,140 290,140 250,30 70,40" fill="' + CC.light + '" stroke="' + CC.blue + '" stroke-width="3"/>' +
      '<line x1="30" y1="140" x2="250" y2="30" stroke="' + CC.orange + '" stroke-width="3" stroke-dasharray="7 5"/>' +
      TT(110, 80, '180°', { fs: 16, c: CC.orange }) + TT(220, 110, '180°', { fs: 16, c: CC.orange }) + TT(160, 168, 'さんかく 2つ ぶん → 180 × 2 ＝ 360°', { fs: 14, c: CC.orange });
    return DG.svg(330, 176, s);
  }
  function polySplit(n) {
    var cx = 110, cy = 92, r = 78, pts = [], s = '';
    for (var i = 0; i < n; i++) { var a = -Math.PI / 2 + i * 2 * Math.PI / n; pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); }
    s += '<polygon points="' + pts.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ') + '" fill="' + CC.light + '" stroke="' + CC.blue + '" stroke-width="3"/>';
    for (i = 2; i < n - 1; i++) s += '<line x1="' + pts[0][0].toFixed(1) + '" y1="' + pts[0][1].toFixed(1) + '" x2="' + pts[i][0].toFixed(1) + '" y2="' + pts[i][1].toFixed(1) + '" stroke="' + CC.orange + '" stroke-width="2.5" stroke-dasharray="6 4"/>';
    s += TT(260, 70, 'さんかくが', { fs: 14 }) + TT(260, 94, (n - 2) + 'つ', { fs: 22, c: CC.orange }) + TT(260, 122, '180 × ' + (n - 2), { fs: 14 }) + TT(260, 144, '＝ ' + 180 * (n - 2) + '°', { fs: 16, c: CC.orange });
    return DG.svg(330, 180, s);
  }
  function circumFig(d) {
    var s = '<circle cx="70" cy="70" r="50" fill="' + CC.light + '" stroke="' + CC.blue + '" stroke-width="4"/>' + DG.arrow(20, 70, 120, 70, 'green') + TT(70, 62, 'ちょっけい ' + d, { fs: 12, c: CC.green }) +
      DG.arrow(132, 70, 150, 70, 'ink') + '<line x1="160" y1="70" x2="320" y2="70" stroke="' + CC.blue + '" stroke-width="5"/>' +
      [0, 1, 2].map(function (i) { return '<line x1="' + (160 + i * 50.9) + '" y1="80" x2="' + (160 + (i + 1) * 50.9) + '" y2="80" stroke="' + CC.green + '" stroke-width="3"/>'; }).join('') +
      [0, 1, 2].map(function (i) { return TT(160 + i * 50.9 + 25, 96, (i + 1) + 'つめ', { fs: 11, c: CC.green }); }).join('') + '<line x1="313" y1="80" x2="320" y2="80" stroke="' + CC.orange + '" stroke-width="3"/>' + TT(322, 108, '＋すこし', { a: 'end', fs: 10, c: CC.orange }) +
      TT(240, 54, 'ころがして まっすぐに すると', { fs: 12 }) + TT(165, 122, 'ちょっけいの 3つぶんと すこし（やく 3.14ばい）', { fs: 12, c: CC.orange });
    return DG.svg(330, 132, s);
  }
  // 分数のかけ算（面積で）・わり算（ひっくり返す）
  function areaModel(a, b, c, d) {
    var W = 200, H = 140, x0 = 60, y0 = 10, s = '';
    for (var i = 0; i < b; i++) for (var j = 0; j < d; j++) {
      var on = i < a && j < c;
      s += '<rect x="' + (x0 + i * W / b) + '" y="' + (y0 + j * H / d) + '" width="' + W / b + '" height="' + H / d + '" fill="' + (on ? CC.yellow : (i < a ? '#FFF4D1' : '#fff')) + '" stroke="' + CC.blue + '" stroke-width="1.2"/>';
    }
    s += TT(x0 + W * a / b / 2, y0 + H + 18, a + '/' + b, { fs: 14, c: CC.blue }) + TT(30, y0 + H * c / d / 2 + 5, c + '/' + d, { fs: 14, c: CC.green });
    s += TT(165, y0 + H + 40, 'ぬった ところ ' + a * c + 'こ ／ ぜんぶ ' + b * d + 'こ', { fs: 13, c: CC.orange });
    return DG.svg(330, H + 58, s);
  }
  function divFlip(a, b, c, d) {
    var s = TT(70, 40, a + '/' + b + ' ÷ ' + c + '/' + d, { fs: 22 }) + DG.arrow(140, 34, 182, 34, 'orange') + TT(250, 40, a + '/' + b + ' × ' + d + '/' + c, { fs: 22, c: CC.orange });
    s += '<path d="M118 52 Q 218 96 300 52" fill="none" stroke="' + CC.green + '" stroke-width="2.5" marker-end="url(#MKgreen)"/>' + TT(210, 102, 'わる かずを ひっくりかえして かける', { fs: 13, c: CC.green });
    return DG.svg(330, 112, s);
  }
  // 円の面積：おうぎを ならべかえて 長方形に
  function circleToRect(r) {
    // えんを 8つの おうぎに 切って、さかさに ならべると ながしかくに ちかくなる
    var s = '<circle cx="62" cy="68" r="50" fill="' + CC.light + '" stroke="' + CC.blue + '" stroke-width="3"/>';
    for (var i = 0; i < 8; i++) { var a = i * Math.PI / 4; s += '<line x1="62" y1="68" x2="' + (62 + 50 * Math.cos(a)).toFixed(1) + '" y2="' + (68 + 50 * Math.sin(a)).toFixed(1) + '" stroke="' + CC.blue + '" stroke-width="1.5"/>'; }
    s += '<line x1="62" y1="68" x2="112" y2="68" stroke="' + CC.green + '" stroke-width="3.5"/>' + TT(87, 62, 'はんけい ' + r, { fs: 11, c: CC.green, halo: true });
    s += DG.arrow(118, 68, 146, 68, 'orange');
    var x = 150;
    for (i = 0; i < 8; i++) { var up = i % 2 === 0; s += '<path d="M' + (x + i * 18) + ' ' + (up ? 108 : 28) + ' L' + (x + i * 18 + 9) + ' ' + (up ? 28 : 108) + ' L' + (x + i * 18 + 18) + ' ' + (up ? 108 : 28) + '" fill="' + (up ? CC.light : CC.lyellow) + '" stroke="' + CC.blue + '" stroke-width="1.5"/>'; }
    // たて＝はんけい（右の みどりの 線）、よこ＝えんしゅうの はんぶん（下の オレンジの 線）
    s += '<line x1="298" y1="28" x2="298" y2="108" stroke="' + CC.green + '" stroke-width="3"/>' + TT(302, 62, 'たて', { a: 'start', fs: 11, c: CC.green }) + TT(302, 80, '＝' + r, { a: 'start', fs: 11, c: CC.green });
    s += '<line x1="150" y1="116" x2="294" y2="116" stroke="' + CC.orange + '" stroke-width="3"/>' +
      TT(222, 133, 'よこ ＝ えんしゅうの はんぶん', { fs: 12, c: CC.orange }) + TT(222, 149, '＝ はんけい × 3.14', { fs: 12, c: CC.orange });
    s += TT(165, 174, 'たて × よこ ＝ はんけい × はんけい × 3.14', { fs: 14, c: CC.orange });
    return DG.svg(330, 182, s);
  }
  // 比：テープで 何こ分か
  function ratioBars(A, B, x, y, g) {
    var parts = [], i;
    for (i = 0; i < x; i++) parts.push({ label: String(g) });
    var p2 = [];
    for (i = 0; i < y; i++) p2.push({ label: String(g), c: CC.lgreen });
    var big = Math.max(x, y);
    var row = function (ps, lab, yy) { var w = 260 / big, s = TT(6, yy + 22, lab, { a: 'start', fs: 14 }); ps.forEach(function (p, k) { s += '<rect x="' + (60 + k * w) + '" y="' + yy + '" width="' + w + '" height="32" fill="' + (p.c || CC.light) + '" stroke="' + CC.blue + '" stroke-width="1.5"/>' + TT(60 + k * w + w / 2, yy + 22, p.label, { fs: 12 }); }); return s; };
    var s = row(parts, String(A), 8) + row(p2, String(B), 50) + TT(165, 104, g + ' の まとまりで ' + x + 'こ と ' + y + 'こ → ' + x + ' : ' + y, { fs: 13, c: CC.orange });
    return DG.svg(330, 112, s);
  }
  // 拡大図・縮図
  function scaleFig(a, t) {
    var w1 = 50, h1 = 34, w2 = w1 * t, h2 = h1 * t, s = '';
    s += '<rect x="20" y="' + (150 - h1) + '" width="' + w1 + '" height="' + h1 + '" fill="' + CC.light + '" stroke="' + CC.blue + '" stroke-width="3"/>' + TT(45, 168, a + 'cm', { fs: 13 });
    s += '<rect x="' + (110) + '" y="' + (150 - h2) + '" width="' + w2 + '" height="' + h2 + '" fill="' + CC.lyellow + '" stroke="' + CC.orange + '" stroke-width="3"/>' + TT(110 + w2 / 2, 168, (a * t) + 'cm', { fs: 13, c: CC.orange });
    s += DG.arrow(74, 120, 106, 120, 'orange') + TT(90, 108, '×' + t, { fs: 15, c: CC.orange });
    s += TT(20, 22, 'かたちは おなじ', { a: 'start', fs: 13 }) + TT(20, 40, 'へんが ぜんぶ ' + t + 'ばい', { a: 'start', fs: 13, c: CC.orange });
    return DG.svg(330, 176, s);
  }
  // 時こく：〇分あとを 時間の線で
  function timeJump(h, m, d, h2, m2) {
    var start = h * 60 + m, sx = function (t) { return 44 + (t - start) / (d + 10) * 256; }, s = '';
    s += '<line x1="34" y1="80" x2="314" y2="80" stroke="' + CC.ink + '" stroke-width="2.5" marker-end="url(#MKink)"/>';
    for (var t = start; t <= start + d + 10; t += 5) s += '<line x1="' + sx(t) + '" y1="' + (t % 15 === 0 ? 72 : 75) + '" x2="' + sx(t) + '" y2="' + (t % 15 === 0 ? 88 : 85) + '" stroke="' + CC.ink + '"/>';
    s += '<circle cx="' + sx(start) + '" cy="80" r="7" fill="' + CC.blue + '"/>' + TT(sx(start), 110, h + 'じ' + (m ? m + 'ふん' : ''), { fs: 13, c: CC.blue });
    s += '<circle cx="' + sx(start + d) + '" cy="80" r="7" fill="' + CC.orange + '"/>' + TT(sx(start + d), 110, h2 + 'じ' + (m2 ? m2 + 'ふん' : ''), { fs: 13, c: CC.orange });
    s += DG.arc(sx(start), sx(start + d), 74, 42, 'orange', d + 'ふん（ぷん） すすむ');
    return DG.svg(330, 120, s);
  }


  // 文字と式：x を テープ図で
  function mojiTape(t, x, a, b) {
    var parts = [], i;
    if (t === 0) return DG.tape([{ label: 'x', q: true, size: x }, { label: String(a), size: a }], { label: String(x + a) }, { note: 'x ＝ ' + (x + a) + ' − ' + a });
    if (t === 1) return DG.tape([{ label: String(x - a), size: x - a }, { label: String(a), size: a }], { label: 'x', q: true }, { note: 'x ＝ ' + (x - a) + ' ＋ ' + a });
    if (t === 2) { for (i = 0; i < a; i++) parts.push({ label: 'x', q: true }); return DG.tape(parts, { label: String(a * x) }, { note: 'x が ' + a + 'こで ' + a * x + ' → x ＝ ' + a * x + ' ÷ ' + a }); }
    for (i = 0; i < a; i++) parts.push({ label: String(b) });
    return DG.tape(parts, { label: 'x', q: true }, { note: 'x を ' + a + 'つに わけると ' + b + ' → x ＝ ' + b + ' × ' + a });
  }
  function formulaTape(f) {
    var m, parts = [], i;
    if ((m = f.match(/^x\*(\d+)\+(\d+)$/))) { for (i = 0; i < +m[1]; i++) parts.push({ label: 'x' }); parts.push({ label: m[2], c: CC.lgreen, size: 1.4 }); return DG.tape(parts, { label: 'ぜんぶの だいきん' }, { note: 'x が ' + m[1] + 'こ と ' + m[2] + ' → x × ' + m[1] + ' ＋ ' + m[2] }); }
    if ((m = f.match(/^x\*(\d+)$/))) { for (i = 0; i < +m[1]; i++) parts.push({ label: 'x' }); return DG.tape(parts, { label: 'ぜんぶ' }, { note: 'x が ' + m[1] + 'こ → x × ' + m[1] }); }
    if ((m = f.match(/^x\/(\d+)$/))) { for (i = 0; i < +m[1]; i++) parts.push({ label: i ? '' : '1人ぶん', q: !i }); return DG.tape(parts, { label: 'x まい' }, { note: 'x を ' + m[1] + 'つに わける → x ÷ ' + m[1] }); }
    return '';
  }
  // 比で わける：全体を ○こ分に わけて 1こ分を 出す
  function splitTape(s, t, unit, T) {
    var parts = [], i;
    for (i = 0; i < s; i++) parts.push({ label: String(unit) });
    for (i = 0; i < t; i++) parts.push({ label: String(unit), c: CC.lgreen });
    return DG.tape(parts, { label: 'ぜんぶで ' + T + 'まい' }, { note: s + ' + ' + t + ' ＝ ' + (s + t) + 'こぶん。1こぶん ＝ ' + T + ' ÷ ' + (s + t) + ' ＝ ' + unit });
  }
  // 反比例：x が 2ばい → y は はんぶん
  function invChart(c, x) {
    var pts = [], xmax = Math.max(12, x);
    for (var v = 1; v <= xmax; v += 0.25) pts.push([v, c / v]);
    var ys = c <= 24 ? 4 : (c <= 48 ? 8 : 12);
    return DG.xyChart(pts.filter(function (p) { return p[1] <= c; }), xmax, c, { ystep: ys, xstep: xmax > 12 ? 4 : 2, dots: [[1, c], [2, c / 2], [3, c / 3]], hl: [x, c / x], hlLabel: 'x=' + x + ' → y=' + c / x, title: 'x が ふえると y が へる（はんぴれい）' });
  }
  // 場合の数：樹形図・くみあわせ・コインの 木
  function baaiFig(k, n, ans) {
    var L = ['A', 'B', 'C', 'D', 'E', 'F', 'G'].slice(0, n);
    if (k === 0) return DG.tree(L, Math.min(n, 3), { note: n + ' × ' + (n - 1) + (n > 2 ? ' × …' : '') + ' ＝ ' + ans + 'とおり' });
    if (k === 3) return DG.tree(L, 2, { note: 'はんちょう ' + n + 'とおり × ふくはんちょう ' + (n - 1) + 'とおり ＝ ' + ans });
    if (k === 2) {
      var s = '', leaves = Math.pow(2, n), W = 330, rows = n + 1;
      for (var d = 0; d <= n; d++) {
        var cnt = Math.pow(2, d);
        for (var i = 0; i < cnt; i++) {
          var x = 10 + (i + 0.5) * (W - 20) / cnt, y = 16 + d * 34;
          if (d) s += TT(x, y + 5, i % 2 ? 'う' : 'お', { fs: 13, c: i % 2 ? CC.green : CC.blue });
          else s += TT(x, y + 5, 'スタート', { fs: 12 });
          if (d < n) for (var j = 0; j < 2; j++) { var x2 = 10 + (i * 2 + j + 0.5) * (W - 20) / (cnt * 2); s += '<line x1="' + x + '" y1="' + (y + 8) + '" x2="' + x2 + '" y2="' + (y + 24) + '" stroke="' + CC.line + '" stroke-width="1.5"/>'; }
        }
      }
      s += TT(165, rows * 34 + 10, 'お＝おもて、う＝うら。いちばん したに ' + leaves + 'とおり', { fs: 13, c: CC.orange });
      return DG.svg(W, rows * 34 + 20, s);
    }
    var pairs = [];
    for (var a = 0; a < n; a++) for (var b = a + 1; b < n; b++) pairs.push(L[a] + '-' + L[b]);
    var g = '';
    pairs.forEach(function (p, i) { var x = 12 + (i % 5) * 62, y = 8 + Math.floor(i / 5) * 34; g += DG.box(x, y, 56, 26, CC.light, CC.blue) + TT(x + 28, y + 18, p, { fs: 13 }); });
    var yy = 8 + Math.ceil(pairs.length / 5) * 34;
    g += TT(165, yy + 16, 'おなじ くみあわせは 1かいだけ → ' + ans + 'しあい', { fs: 13, c: CC.orange });
    return DG.svg(330, yy + 26, g);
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
        ef: countFig(e, n), explain: 'ひとつずつ かぞえると ' + n + 'こ。', key: e + n, check: { t: 'count' } });
    } },
    { id: 'ikutsu', title: 'いくつと いくつ', icon: '🧩', gen: function (r) {
      var t = r.int(5, 10), a = r.int(1, t - 1);
      return num(r, { q: t + 'は ' + a + 'と いくつ？', fig: big(t + ' は ' + a + ' と □'), ans: t - a, min: 0, wrong: [t, a],
        ef: DG.cherry(t, a, t - a, { caption: a + ' と ' + (t - a) + ' で ' + t }), explain: a + 'と ' + (t - a) + 'で ' + t + '。', key: t + '-' + a, expr: t + '-' + a });
    } },
    { id: 'tashi', title: 'たしざん', icon: '➕', gen: function (r) {
      var a, b;
      if (r.chance(0.6)) { a = r.int(1, 9); b = r.int(1, 10 - a); } else { a = 10 + r.int(0, 8); b = r.int(1, 19 - a); }
      return num(r, { q: a + ' + ' + b + ' = ？', say: sayEq(a, '+', b), fig: big(a + ' + ' + b + ' = □'), ans: a + b, min: 1,
        ef: DG.numberLine({ min: 0, max: a + b <= 10 ? 10 : 20, step: 1, labelEvery: a + b <= 10 ? 1 : 5, marks: [{ v: a, label: 'はじめ', c: CC.blue }, { v: a + b, label: 'こたえ' }], jumps: [{ from: a, to: a + b, label: '+' + b }] }), explain: a + 'に ' + b + 'を たすと ' + (a + b) + '。', key: a + '+' + b, expr: a + '+' + b });
    } },
    { id: 'hiki', title: 'ひきざん', icon: '➖', gen: function (r) {
      var a, b;
      if (r.chance(0.6)) { a = r.int(2, 10); b = r.int(1, a); } else { a = 10 + r.int(1, 9); b = r.int(1, a - 10); }
      return num(r, { q: a + ' − ' + b + ' = ？', say: sayEq(a, '−', b), fig: big(a + ' − ' + b + ' = □'), ans: a - b, min: 0, wrong: [a + b],
        ef: DG.numberLine({ min: 0, max: a <= 10 ? 10 : 20, step: 1, labelEvery: a <= 10 ? 1 : 5, marks: [{ v: a, label: 'はじめ', c: CC.blue }, { v: a - b, label: 'こたえ' }], jumps: [{ from: a, to: a - b, label: '−' + b }] }), explain: a + 'から ' + b + 'を ひくと ' + (a - b) + '。', key: a + '-' + b, expr: a + '-' + b });
    } },
    { id: 'kuriagari', title: 'くりあがりの ある たしざん', icon: '🔟', gen: function (r) {
      var a = r.int(2, 9), b = r.int(Math.max(2, 11 - a), 9), need = 10 - a, rest = b - need;
      return num(r, { q: a + ' + ' + b + ' = ？', say: sayEq(a, '+', b), fig: big(a + ' + ' + b + ' = □'), ans: a + b, min: 1, wrong: [a + b - 10],
        ef: DG.makeTen(a, b), explain: a + 'は あと ' + need + 'で 10。' + b + 'を ' + need + 'と ' + rest + 'に わけて、10と ' + rest + 'で ' + (a + b) + '。',
        key: a + '+' + b, expr: a + '+' + b });
    } },
    { id: 'kurisagari', title: 'くりさがりの ある ひきざん', icon: '🔙', gen: function (r) {
      var b = r.int(2, 9), o = r.int(1, b - 1), a = 10 + o;
      return num(r, { q: a + ' − ' + b + ' = ？', say: sayEq(a, '−', b), fig: big(a + ' − ' + b + ' = □'), ans: a - b, min: 0, wrong: [b - o, a - b + 10],
        ef: DG.takeFromTen(a, b), explain: a + 'を 10と ' + o + 'に わける。10 − ' + b + ' = ' + (10 - b) + '、' + (10 - b) + ' + ' + o + ' = ' + (a - b) + '。',
        key: a + '-' + b, expr: a + '-' + b });
    } },
    { id: 'ookii', title: 'おおきい かず（120まで）', icon: '💯', gen: function (r) {
      var k = r.int(0, 2);
      if (k === 0) {
        var t = r.int(1, 9), o = r.int(0, 9), ans = t * 10 + o;
        return num(r, { q: '10が ' + t + 'こと 1が ' + o + 'こで いくつ？', ans: ans, min: 1, wrong: [o * 10 + t, t + o],
          fig: '<div class="objs-wrap">' + M.fig.objects('🔟', t, 5) + (o ? M.fig.objects('🔹', o, 5) : '') + '</div>',
          ef: DG.placeValue(['十', '一'], [t, o]), explain: '10が ' + t + 'こで ' + (t * 10) + '。' + (t * 10) + 'と ' + o + 'で ' + ans + '。', key: 'tn' + ans, expr: t + '*10+' + o });
      }
      if (k === 1) {
        var d = r.pick([1, 2, 5, 10]), s = r.int(1, 120 - 3 * d), seq = [s, s + d, '□', s + 3 * d];
        return num(r, { q: '□に はいる かずは？', fig: big(seq.join('　')), ans: s + 2 * d, min: 1, wrong: [s + 2 * d + 1, s + 2 * d - 1, s + 3 * d + d],
          ef: DG.numberLine({ min: s, max: s + 3 * d, step: d, marks: [{ v: s + 2 * d, label: '？' }], jumps: [{ from: s, to: s + d, label: '+' + d, c: 'blue' }, { from: s + d, to: s + 2 * d, label: '+' + d }] }), explain: d + 'ずつ ふえて いるよ。' + (s + d) + 'の つぎは ' + (s + 2 * d) + '。', key: 'sq' + s + '-' + d, expr: (s + 2 * d) + '' });
      }
      var base = r.int(20, 110), nums = r.shuffle([base, base + r.int(1, 5), base - r.int(1, 9), base + 10]).filter(function (v) { return v <= 120; });
      while (nums.length < 4) nums.push(Math.max(1, base - 10 - nums.length));
      var mx = Math.max.apply(null, nums);
      return pick(r, { q: 'いちばん おおきい かずは どれ？', ans: String(mx), wrong: nums.filter(function (v) { return v !== mx; }).map(String),
        ef: DG.numberLine({ min: Math.floor(Math.min.apply(null, nums) / 10) * 10, max: Math.ceil((mx + 1) / 10) * 10, step: 1, labelEvery: 10, marks: nums.map(function (v) { return { v: v, label: v === mx ? 'いちばん おおきい ' + v : '', c: v === mx ? CC.orange : CC.blue }; }) }), explain: '10の くらいから くらべよう。いちばん おおきいのは ' + mx + '。', key: 'mx' + nums.join(','), check: { t: 'max' } });
    } },
    { id: 'tokei', title: 'とけい', icon: '🕐', gen: function (r) {
      var h = r.int(1, 12), m = r.chance(0.7) ? r.pick([0, 30]) : r.pick([5, 10, 15, 20, 25, 35, 40, 45, 50, 55]);
      var wr;
      if (m === 0) wr = [fmtClock(hour12(h + 1), 0), fmtClock(h, 30), fmtClock(hour12(h - 1), 0), '12じ'];
      else if (m === 30) wr = [fmtClock(hour12(h + 1), 30), fmtClock(h, 0), fmtClock(hour12(h + 1), 0), fmtClock(hour12(h - 1), 30)];
      else wr = [h + 'じ' + (m / 5) + fun(m / 5), fmtClock(hour12(h + 1), m), fmtClock(h, (m + 5) % 60 || 5), fmtClock(m / 5, h * 5 % 60 || 5)];
      return pick(r, { q: 'なんじ（なんじ なんぷん）かな？', fig: M.fig.clock(h, m), ans: fmtClock(h, m), wrong: wr,
        ef: clockLegend(h, m), explain: 'みじかい はりで 「なんじ」、ながい はりで 「なんぷん」を よむよ。' + (m === 30 ? 'ながい はりが 6の ときは 「はん」。' : ''),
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
          ef: shapeFeature(s[0]), explain: 'これは 「' + s[0] + '」の かたち。', key: s[0], check: { t: 'shape', name: s[0] } });
      }
      var T3 = [['📦', 'はこの かたち'], ['🎲', 'さいころの かたち'], ['🥫', 'つつの かたち'], ['⚽', 'ボールの かたち']];
      var t3 = r.pick(T3);
      return pick(r, { q: 'これは どの かたちの なかま？', fig: M.fig.big(t3[0], 'emoji'), ans: t3[1], wrong: T3.filter(function (x) { return x !== t3; }).map(function (x) { return x[1]; }),
        explain: t3[0] + ' は 「' + t3[1] + '」。', key: t3[0], check: { t: 'shape', name: t3[1] }, ef: solidsFig(T3.indexOf(t3)) });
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
          ef: hissanFig(a, '+', b), explain: 'いちの くらい ' + (a % 10) + '+' + (b % 10) + '=' + o1 + (o1 >= 10 ? '（10の くらいに 1 くりあがる）' : '') + '。じゅうの くらいも たして ' + s + '。',
          key: a + '+' + b, expr: a + '+' + b });
      }
      var x = r.int(20, 99), y = r.int(10, x - 1);
      return num(r, { q: 'ひっさんで けいさんしよう。', say: sayEq(x, '−', y), fig: hissan(x, '−', y), ans: x - y, min: 0, wrong: [subAbsDigits(x, y), x - y + 10, x - y - 10],
        ef: hissanFig(x, '−', y), explain: (x % 10 < y % 10 ? 'いちの くらいが ひけないので、10の くらいから 1 くりさげる。' : 'いちの くらいから じゅんに ひく。') + 'こたえは ' + (x - y) + '。',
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
        ef: hissanFig(a, op, b), explain: k === 0 ? '100が ' + (a / 100) + 'こと ' + (b / 100) + 'こで、100が ' + (ans / 100) + 'こ。' : 'いちの くらいから けいさんすると ' + ans + '。',
        key: a + op + b, expr: a + (op === '+' ? '+' : '-') + b });
    } },
    { id: 'kuku', title: 'かけ{算|ざん}{九九|くく}', icon: '✖️', gen: function (r) {
      var a = r.int(1, 9), b = r.int(1, 9), p = a * b;
      return num(r, { q: a + ' × ' + b + ' = ？', say: sayEq(a, '×', b), fig: big(a + ' × ' + b + ' = □'), ans: p, min: 0,
        wrong: [a * (b + 1), a * (b - 1), (a + 1) * b, (a - 1) * b, a + b],
        ef: DG.groups(b, a, { count: function (g) { return a * (g + 1); } }), explain: a + ' × ' + b + ' は、' + a + 'を ' + b + 'かい たした かず。' + a + 'の だんで ' + p + '。', key: a + 'x' + b, expr: a + '*' + b });
    } },
    { id: 'nagasa', title: 'ながさ（cm・mm・m）', icon: '📏', gen: function (r) {
      var k = r.int(0, 3);
      if (k === 0) { var c = r.int(1, 15), m = r.int(1, 9), v = c * 10 + m;
        return num(r, { q: c + 'cm' + m + 'mm は なんmm？', ans: v, unit: 'mm', min: 1, wrong: [c + m, c * 100 + m, (c + m) * 10],
          ef: DG.tape([{ label: c + 'cm＝' + (c * 10) + 'mm', size: c * 10 }, { label: m + 'mm', size: Math.max(m, 6) }], { label: '？mm', q: true }), explain: '1cm = 10mm。' + c + 'cm = ' + (c * 10) + 'mm、あわせて ' + v + 'mm。', key: 'cmmm' + v, check: { t: 'qty', base: 'mm', value: v } }); }
      if (k === 1) { var mm = r.int(11, 99); if (mm % 10 === 0) mm++;
        return pick(r, { q: mm + 'mm は なんcm なんmm？', ans: fmtLen(mm), wrong: [fmtLen(mm % 10 * 10 + Math.floor(mm / 10)), fmtLen(mm * 10), fmtLen(mm + 10), fmtLen(mm > 20 ? mm - 10 : mm + 20), fmtLen(mm % 9 === 8 ? mm - 1 : mm + 1)],
          ef: DG.tape([{ label: Math.floor(mm / 10) * 10 + 'mm＝' + Math.floor(mm / 10) + 'cm', size: Math.floor(mm / 10) * 10 }, { label: mm % 10 + 'mm', size: Math.max(mm % 10, 6) }], { label: mm + 'mm' }), explain: '10mm = 1cm。' + mm + 'mm は ' + fmtLen(mm) + '。', key: 'mm' + mm, check: { t: 'qty', base: 'mm', value: mm } }); }
      if (k === 2) { var M1 = r.int(1, 3), cm = r.int(1, 99), v2 = M1 * 100 + cm;
        return num(r, { q: M1 + 'm' + cm + 'cm は なんcm？', ans: v2, unit: 'cm', min: 1, wrong: [M1 * 10 + cm, M1 + cm, M1 * 1000 + cm],
          ef: DG.tape([{ label: M1 + 'm＝' + M1 * 100 + 'cm', size: M1 * 100 }, { label: cm + 'cm', size: Math.max(cm, 30) }], { label: '？cm', q: true }), explain: '1m = 100cm。' + M1 + 'm = ' + (M1 * 100) + 'cm、あわせて ' + v2 + 'cm。', key: 'mcm' + v2, check: { t: 'qty', base: 'cm', value: v2 } }); }
      var tot = r.int(101, 399); if (tot % 100 === 0) tot++;
      return pick(r, { q: tot + 'cm は なんm なんcm？', ans: fmtLen(tot * 10), wrong: [fmtLen(Math.floor(tot / 10) * 1000 + tot % 10 * 10), fmtLen(tot % 100 * 10 + Math.floor(tot / 100) * 10), fmtLen((Math.floor(tot / 100) + 1) * 1000 + tot % 100 * 10)],
        ef: DG.tape([{ label: Math.floor(tot / 100) * 100 + 'cm＝' + Math.floor(tot / 100) + 'm', size: Math.floor(tot / 100) * 100 }, { label: tot % 100 + 'cm', size: Math.max(tot % 100, 30) }], { label: tot + 'cm' }), explain: '100cm = 1m。' + tot + 'cm は ' + fmtLen(tot * 10) + '。', key: 'cm' + tot, check: { t: 'qty', base: 'mm', value: tot * 10 } });
    } },
    { id: 'kasa', title: 'かさ（L・dL・mL）', icon: '🥛', gen: function (r) {
      var k = r.int(0, 3);
      if (k === 0) { var f = r.pick([['1L', 'dL', 10], ['1dL', 'mL', 100], ['1L', 'mL', 1000]]);
        return num(r, { q: f[0] + ' は なん' + f[1] + '？', ans: f[2], unit: f[1], min: 1, wrong: [10, 100, 1000, 10000].filter(function (x) { return x !== f[2]; }),
          ef: DG.flow(['1L', '＝ 10dL（1dLが 10こ）', '＝ 1000mL（1dL ＝ 100mL）'], { hl: f[2] === 10 ? 1 : (f[2] === 1000 ? 2 : 2) }), explain: f[0] + ' = ' + f[2] + f[1] + '。', key: f[0] + f[1], check: { t: 'qty', base: 'mL', value: f[0] === '1L' ? 1000 : 100, unit: f[1] } }); }
      if (k === 1) { var L = r.int(1, 5), d = r.int(1, 9), v = L * 10 + d;
        return num(r, { q: L + 'L' + d + 'dL は なんdL？', ans: v, unit: 'dL', min: 1, wrong: [L + d, L * 100 + d, (L + d) * 10],
          ef: DG.tape([{ label: L + 'L＝' + L * 10 + 'dL', size: L * 10 }, { label: d + 'dL', size: Math.max(d, 4) }], { label: '？dL', q: true }), explain: '1L = 10dL。' + L + 'L = ' + (L * 10) + 'dL、あわせて ' + v + 'dL。', key: 'Ld' + v, check: { t: 'qty', base: 'mL', value: v * 100, unit: 'dL' } }); }
      if (k === 2) { var dl = r.int(11, 49); if (dl % 10 === 0) dl++;
        return pick(r, { q: dl + 'dL は なんL なんdL？', ans: fmtVol(dl * 100), wrong: [fmtVol(dl % 10 * 1000 + Math.floor(dl / 10) * 100), fmtVol(dl * 10), fmtVol((Math.floor(dl / 10) + 1) * 1000 + dl % 10 * 100), fmtVol(dl * 100 + (dl % 10 === 9 ? -100 : 100))],
          ef: DG.tape([{ label: Math.floor(dl / 10) * 10 + 'dL＝' + Math.floor(dl / 10) + 'L', size: Math.floor(dl / 10) * 10 }, { label: dl % 10 + 'dL', size: Math.max(dl % 10, 4) }], { label: dl + 'dL' }), explain: '10dL = 1L。' + dl + 'dL は ' + fmtVol(dl * 100) + '。', key: 'dl' + dl, check: { t: 'qty', base: 'mL', value: dl * 100 } }); }
      var a = r.int(1, 4), b = r.int(1, 9), c = r.int(1, 4), e = r.int(1, 9), tot = (a + c) * 1000 + (b + e) * 100;
      return pick(r, { q: a + 'L' + b + 'dL + ' + c + 'L' + e + 'dL = ？', ans: fmtVol(tot), wrong: [fmtVol((a + c) * 1000 + (b + e) % 10 * 100), fmtVol((a + c) * 1000 + (b + e) * 10), fmtVol(tot + 1000), fmtVol(tot - 100), fmtVol(tot + 100)],
        ef: DG.flow([a + 'L ＋ ' + c + 'L ＝ ' + (a + c) + 'L', b + 'dL ＋ ' + e + 'dL ＝ ' + (b + e) + 'dL', (b + e >= 10 ? '10dL で 1L に なおして ' : 'あわせて ') + fmtVol(tot)], { lastOk: true }), explain: 'L どうし、dL どうしを たす。dL が 10 を こえたら 1L に なおす。', key: 'add' + a + b + c + e, check: { t: 'qty', base: 'mL', value: tot } });
    } },
    { id: 'jikoku', title: 'じこくと じかん', icon: '⏰', gen: function (r) {
      var k = r.int(0, 2);
      if (k === 0) { var f = r.pick([['1じかんは なんぷん？', 60, 'ぷん'], ['1にちは なんじかん？', 24, 'じかん'], ['ごぜんは なんじかん？', 12, 'じかん']]);
        return num(r, { q: f[0], ans: f[1], unit: f[2], min: 1, wrong: [100, 10, 30, 12, 24, 60].filter(function (x) { return x !== f[1]; }),
          ef: f[1] === 60 ? DG.tape([{ label: '60ぷん' }], { label: '1じかん' }) : DG.tape([{ label: 'ごぜん 12じかん', c: CC.lyellow }, { label: 'ごご 12じかん' }], { label: '1にち ＝ 24じかん' }), explain: f[0].replace('？', '') + ' → ' + f[1] + f[2] + '。', key: f[0], check: { t: 'num', expr: String(f[1]), unit: f[2] } }); }
      if (k === 1) { var mins = r.int(65, 150); if (mins % 5) mins -= mins % 5;
        return pick(r, { q: mins + fun(mins) + 'は なんじかん なんぷん？', ans: fmtHM(mins), wrong: [fmtHM(mins + 60), fmtHM(mins - 10), fmtHM(mins + 10), fmtHM(mins + 40)],
          ef: DG.tape([{ label: '60ぷん＝1じかん', size: 60 }].concat(mins >= 120 ? [{ label: '60ぷん＝1じかん', size: 60 }] : []).concat(mins % 60 ? [{ label: mins % 60 + fun(mins % 60), size: Math.max(mins % 60, 20) }] : []), { label: mins + fun(mins) }), explain: '60ぷんで 1じかん。' + mins + fun(mins) + 'は ' + fmtHM(mins) + '。', key: 'hm' + mins, check: { t: 'qty', base: 'min', value: mins } }); }
      var h = r.int(1, 11), m = r.int(0, 8) * 5, d = r.pick([10, 15, 20, 30, 40]), m2 = m + d, h2 = h + Math.floor(m2 / 60); m2 = m2 % 60;
      var ans = fmtClock2(hour12(h2), m2);
      return pick(r, { q: 'この とけいの ' + d + fun(d) + 'あとの じこくは？', fig: M.fig.clock(h, m), ans: ans,
        wrong: [fmtClock2(h, (m - d + 60) % 60), fmtClock2(hour12(h2 + 1), m2), fmtClock2(hour12(h2), (m2 + 10) % 60), fmtClock2(h, m)],
        ef: timeJump(h, m, d, hour12(h2), m2), explain: 'いまは ' + fmtClock2(h, m) + '。' + d + fun(d) + 'すすめると ' + ans + '。', key: h + ':' + m + '+' + d, check: { t: 'clock', h: hour12(h2), m: m2 } });
    } },
    { id: 'kazu1000', title: '1000・10000までの かず', icon: '🔢', gen: function (r) {
      var k = r.int(0, 2);
      if (k === 0) { var h = r.int(1, 9), t = r.int(0, 9), o = r.int(0, 9), v = h * 100 + t * 10 + o;
        return num(r, { q: '100を ' + h + 'こ、10を ' + t + 'こ、1を ' + o + 'こ あわせた かずは？', ans: v, min: 1,
          wrong: [h * 10 + t + o * 100, Number(String(h) + String(t || '') + String(o)), h * 100 + o * 10 + t, v + 100],
          ef: DG.placeValue(['百', '十', '一'], [h, t, o]), explain: '100の くらいが ' + h + '、10の くらいが ' + t + '、1の くらいが ' + o + 'で ' + v + '。', key: 'h' + v, expr: h + '*100+' + t + '*10+' + o }); }
      if (k === 1) { var n = r.int(2, 9), w = r.pick([[1000, '1000を ' + n + 'こ あつめた かずは？'], [100, '100を ' + (n * 10) + 'こ あつめた かずは？']]), ans = w[0] === 1000 ? n * 1000 : n * 1000;
        return num(r, { q: w[1], ans: ans, min: 1, wrong: [n * 100, n * 10000, n * 10], steps: [1000, -1000, 100, -100],
          ef: DG.placeValue(['千', '百', '十', '一'], [n, 0, 0, 0]), explain: w[0] === 1000 ? '1000が ' + n + 'こで ' + ans + '。' : '100が 10こで 1000。100が ' + (n * 10) + 'こで ' + ans + '。', key: 'k' + w[1], expr: String(ans) }); }
      var step = r.pick([100, 1000]), s = r.int(1, step === 100 ? 9 : 6) * step, seq = [s, s + step, '□', s + 3 * step];
      return num(r, { q: '□に はいる かずは？', fig: big(seq.join('　')), ans: s + 2 * step, min: 1, wrong: [s + 2 * step + 10, s + 2 * step - step / 10, s + 4 * step],
        steps: [step, -step, step / 10], ef: DG.numberLine({ min: s, max: s + 3 * step, step: step, marks: [{ v: s + 2 * step, label: '？' }], jumps: [{ from: s, to: s + step, label: '+' + step, c: 'blue' }, { from: s + step, to: s + 2 * step, label: '+' + step }] }), explain: step + 'ずつ ふえて いるよ。', key: 'sq' + s + '-' + step, expr: String(s + 2 * step) });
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
          ef: shapeFeature2(k), explain: ['かどが ぜんぶ {直角|ちょっかく}の 四角形は {長方形|ちょうほうけい}。', 'かどが ぜんぶ {直角|ちょっかく}で、へんの 長さが ぜんぶ おなじ 四角形は {正方形|せいほうけい}。',
            '{直角|ちょっかく}の かどが ある 三角形は {直角三角形|ちょっかくさんかくけい}。', '3本の まっすぐな 線で かこまれた 形は {三角形|さんかくけい}。'][k],
          key: 'f' + k, check: { t: 'shape', name: names[k] } });
      }
      var Qs = [['{三角形|さんかくけい}の へんは いくつ？', 3], ['{三角形|さんかくけい}の ちょう点は いくつ？', 3], ['{四角形|しかくけい}の へんは いくつ？', 4],
        ['{四角形|しかくけい}の ちょう点は いくつ？', 4], ['{長方形|ちょうほうけい}の {直角|ちょっかく}の かどは いくつ？', 4], ['{直角三角形|ちょっかくさんかくけい}の {直角|ちょっかく}の かどは いくつ？', 1]];
      var x = r.pick(Qs);
      return num(r, { q: x[0], ans: x[1], min: 1, wrong: [2, 3, 4, 5, 1, 6].filter(function (v) { return v !== x[1]; }), steps: [1, -1, 2],
        explain: x[0].replace('いくつ？', '') + 'は ' + x[1] + 'つ。', key: x[0], expr: String(x[1]), ef: partsFig(Qs.indexOf(x)) });
    } },
    { id: 'bunsu2', title: 'ぶんすう（1/2・1/4）', icon: '🍕', gen: function (r) {
      var d = r.pick([2, 3, 4, 8]);
      return pick(r, { q: 'いろを ぬった ところは、もとの {大|おお}きさの なんぶんの いち？', fig: fracFig(d, 1), ans: F(1, d),
        wrong: [2, 3, 4, 8].filter(function (x) { return x !== d; }).map(function (x) { return F(1, x); }),
        ef: DG.fracBar(1, d, { label: 'おなじ 大きさに ' + d + 'つ → その 1つ ＝ ' + d + 'ぶんの1' }), explain: 'おなじ {大|おお}きさに ' + d + 'つに わけた 1つぶんは ' + d + 'ぶんの 1。', key: 'f' + d, check: { t: 'fracfig' } });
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
        ef: DG.groups(b, q, { count: function () { return q; } }), explain: b + 'の だんの {九九|くく}で ' + b + ' × ' + q + ' = ' + a + '。だから ' + q + '。', key: a + '/' + b, expr: a + '/' + b });
    } },
    { id: 'amari', title: 'あまりの ある わり{算|ざん}', icon: '🍬', gen: function (r) {
      var b = r.int(2, 9), q = r.int(1, 9), rem = r.int(1, b - 1), a = b * q + rem;
      function f(x, y) { return x + ' あまり ' + y; }
      return pick(r, { q: a + ' ÷ ' + b + ' = ？', say: sayEq(a, '÷', b), fig: big(a + ' ÷ ' + b + ' = □'), ans: f(q, rem),
        wrong: [f(q - 1, rem + b), f(q + 1, rem), f(q, rem === 1 ? 2 : rem - 1), f(q + 1, b - rem)].filter(function (s, i) { return i !== 0 || q > 1; }).concat([f(q - 1, rem)]),
        ef: DG.groups(q, b, { left: rem, count: function (g) { return b * (g + 1); } }), explain: b + ' × ' + q + ' = ' + (b * q) + '、' + a + ' − ' + (b * q) + ' = ' + rem + '。あまりは わる数 ' + b + 'より 小さく なる。', key: a + '/' + b, check: { t: 'divmod', a: a, b: b } });
    } },
    { id: 'kakehissan', title: 'かけ{算|ざん}の {筆算|ひっさん}', icon: '✏️', gen: function (r) {
      var k = r.int(0, 2), a, b;
      if (k === 0) { a = r.int(12, 98); b = r.int(2, 9); } else if (k === 1) { a = r.int(102, 899); b = r.int(2, 9); } else { a = r.int(12, 49); b = r.int(12, 39); }
      var p = a * b, noCarry = 0, pw = 1, x = a;
      while (x > 0) { noCarry += (x % 10 * (b % 10)) % 10 * pw; x = Math.floor(x / 10); pw *= 10; }
      return num(r, { q: '{筆算|ひっさん}で {計算|けいさん}しよう。', say: sayEq(a, '×', b), fig: hissan(a, '×', b), ans: p, min: 1,
        wrong: k === 2 ? [a * (b % 10) + a * Math.floor(b / 10), p + 10, p - 10] : [noCarry, p + 10, p - 10],
        ef: k === 2 ? DG.flow([a + ' × ' + (b % 10) + ' ＝ ' + a * (b % 10), a + ' × ' + (b - b % 10) + ' ＝ ' + a * (b - b % 10), 'あわせて ' + p], { lastOk: true }) : hissanFig(a, '×', b), explain: k === 2 ? a + ' × ' + (b % 10) + ' = ' + (a * (b % 10)) + '、' + a + ' × ' + (b - b % 10) + ' = ' + (a * (b - b % 10)) + '。あわせて ' + p + '。' :
          '一の{位|くらい}から じゅんに かけて、くり上がりを たす。こたえは ' + p + '。', key: a + 'x' + b, expr: a + '*' + b });
    } },
    { id: 'man', title: '{大|おお}きな{数|かず}（{万|まん}）', icon: '🏙️', gen: function (r) {
      var k = r.int(0, 2);
      if (k === 0) { var a = r.int(1, 9), b = r.int(0, 9), c = r.int(1, 9), v = a * 10000 + b * 1000 + c * 100;
        return num(r, { q: '10000を ' + a + 'こ、1000を ' + b + 'こ、100を ' + c + 'こ あわせた{数|かず}は？', ans: v, min: 1, wrong: [a * 1000 + b * 100 + c * 10, a * 100000 + b * 1000 + c * 100, a * 10000 + c * 1000 + b * 100],
          ef: DG.placeValue(['万', '千', '百', '十', '一'], [a, b, c, 0, 0]), explain: '{万|まん}の{位|くらい}が ' + a + '、{千|せん}の{位|くらい}が ' + b + '、{百|ひゃく}の{位|くらい}が ' + c + '。', key: 'm' + v, expr: a + '*10000+' + b + '*1000+' + c + '*100' }); }
      var n = r.int(12, 999), t = r.pick([10, 100]);
      if (k === 1) return num(r, { q: n + 'を ' + t + '{倍|ばい}した{数|かず}は？', ans: n * t, min: 1, wrong: [n * (t === 10 ? 100 : 10), n * t * 10, n + t],
        ef: shiftFig(n, n * t, t + 'ばい → ひだりへ ' + (t === 10 ? 1 : 2) + 'けた うごく'), explain: t + '{倍|ばい}すると、{右|みぎ}に 0を ' + (t === 10 ? 1 : 2) + 'こ つける。', key: n + 'x' + t, expr: n + '*' + t });
      var m = r.int(12, 999) * 10;
      return num(r, { q: m + 'を 10で わった{数|かず}は？', ans: m / 10, min: 1, wrong: [m / 100, m * 10, m - 10],
        ef: shiftFig(m, m / 10, '10で わる → みぎへ 1けた うごく'), explain: '10で わると、{右|みぎ}の 0を 1こ とる。', key: m + '/10', expr: m + '/10' });
    } },
    { id: 'shosu3', title: '{小数|しょうすう}', icon: '🔹', gen: function (r) {
      var k = r.int(0, 3);
      if (k === 0) { var c = r.int(2, 29); if (c % 10 === 0) c++;
        return num(r, { q: '0.1を ' + c + 'こ {集|あつ}めた{数|かず}は？', ans: dec(c, 10), wrong: [c, dec(c, 100), dec(c + 1, 10), dec(c - 1, 10)],
          ef: DG.numberLine({ min: 0, max: Math.ceil(c / 10), step: 0.1, labelEvery: 10, marks: [{ v: c / 10, label: D(c / 10) + '（0.1が ' + c + 'こ）' }] }), explain: '0.1が 10こで 1。0.1が ' + c + 'こで ' + D(c / 10) + '。', key: 'c' + c, expr: c + '*0.1' }); }
      if (k === 1) { var a = r.int(1, 89), b = r.int(1, 99 - a);
        return num(r, { q: D(a / 10) + ' + ' + D(b / 10) + ' = ？', fig: big(D(a / 10) + ' + ' + D(b / 10) + ' = □'), ans: dec(a + b, 10),
          wrong: [dec(a + b + 1, 10), dec(a + b - 1, 10), dec(a + b, 100), dec(a + b + 10, 10)],
          ef: DG.numberLine({ min: Math.floor(a / 10), max: Math.ceil((a + b) / 10), step: 0.1, labelEvery: 10, marks: [{ v: a / 10, c: CC.blue }, { v: (a + b) / 10, label: D((a + b) / 10) }], jumps: [{ from: a / 10, to: (a + b) / 10, label: '+' + D(b / 10) }] }), explain: '0.1が いくつ あるかで {考|かんが}える。' + a + ' + ' + b + ' = ' + (a + b) + 'で、' + D((a + b) / 10) + '。', key: a + '+' + b, expr: D(a / 10) + '+' + D(b / 10) }); }
      if (k === 2) { var x = r.int(12, 99), y = r.int(1, x - 1);
        return num(r, { q: D(x / 10) + ' − ' + D(y / 10) + ' = ？', fig: big(D(x / 10) + ' − ' + D(y / 10) + ' = □'), ans: dec(x - y, 10),
          wrong: [dec(x - y + 1, 10), dec(x - y - 1, 10), dec(x - y + 10, 10), dec(x + y, 10)],
          ef: DG.numberLine({ min: Math.floor((x - y) / 10), max: Math.ceil(x / 10), step: 0.1, labelEvery: 10, marks: [{ v: x / 10, c: CC.blue }, { v: (x - y) / 10, label: D((x - y) / 10) }], jumps: [{ from: x / 10, to: (x - y) / 10, label: '−' + D(y / 10) }] }), explain: '0.1が いくつ あるかで {考|かんが}える。' + x + ' − ' + y + ' = ' + (x - y) + 'で、' + D((x - y) / 10) + '。', key: x + '-' + y, expr: D(x / 10) + '-' + D(y / 10) }); }
      var L = r.int(11, 49); if (L % 10 === 0) L++;
      return num(r, { q: D(L / 10) + 'L は {何|なん}dL？', ans: L, unit: 'dL', min: 1, wrong: [L * 10, dec(L, 100), L + 1],
        ef: DG.tape([{ label: Math.floor(L / 10) + 'L＝' + Math.floor(L / 10) * 10 + 'dL', size: Math.floor(L / 10) * 10 }, { label: (L % 10) + 'dL', size: Math.max(L % 10, 4) }], { label: D(L / 10) + 'L' }), explain: '1L = 10dL、0.1L = 1dL。だから ' + D(L / 10) + 'L = ' + L + 'dL。', key: 'L' + L, check: { t: 'qty', base: 'mL', value: L * 100, unit: 'dL' } });
    } },
    { id: 'bunsu3', title: '{分数|ぶんすう}', icon: '🍰', gen: function (r) {
      var d = r.int(3, 10), k = r.int(0, 3);
      if (k === 0) { var c = r.int(2, d);
        return pick(r, { q: F(1, d) + 'を ' + c + 'こ {集|あつ}めた{数|かず}は？', ans: c === d ? '1' : F(c, d), wrong: [F(1, d * c), F(c, d + c), F(c, d * 2), c === d ? F(d - 1, d) : F(c - 1, d)],
          ef: DG.fracBar(c, d, { label: d + 'ぶんの1 が ' + c + 'こ' }), explain: F(1, d) + 'が ' + c + 'こで ' + (c === d ? F(d, d) + '、つまり 1' : F(c, d)) + '。', key: 'c' + c + '/' + d, check: { t: 'num', expr: c + '/' + d } }); }
      var a = r.int(1, d - 1), b;
      if (k === 1) { b = r.int(1, d - a); var s = a + b;
        return pick(r, { q: F(a, d) + ' + ' + F(b, d) + ' = ？', fig: big(F(a, d) + ' + ' + F(b, d)), ans: s === d ? '1' : F(s, d), wrong: [F(s, d + d), F(s, d * 2 + 1), s + 1 > d ? F(s - 1, d) : (s + 1 === d ? '1' : F(s + 1, d)), F(Math.max(1, s - 1), d)],
          ef: DG.fracBars([{ n: a, d: d, label: a + '/' + d }, { n: b, d: d, label: '＋' + b + '/' + d, c: '#9ED8B5' }, { n: a + b, d: d, label: 'あわせて', c: CC.orange }]), explain: '{分母|ぶんぼ}は そのまま、{分子|ぶんし}どうしを たす。' + a + ' + ' + b + ' = ' + s + '。', key: a + '+' + b + '/' + d, check: { t: 'num', expr: fexpr(a, d) + '+' + fexpr(b, d) } }); }
      if (k === 2) { a = r.int(2, d - 1); b = r.int(1, a - 1); var df = a - b;
        return pick(r, { q: F(a, d) + ' − ' + F(b, d) + ' = ？', fig: big(F(a, d) + ' − ' + F(b, d)), ans: F(df, d), wrong: [F(df, 0 || d * 2), F(a + b, d), F(df + 1, d), F(df, d - 1)],
          ef: DG.fracBars([{ n: a, d: d, label: a + '/' + d }, { n: b, d: d, label: '−' + b + '/' + d, c: '#F7B2A0' }, { n: df, d: d, label: 'のこり', c: CC.orange }]), explain: '{分母|ぶんぼ}は そのまま、{分子|ぶんし}どうしを ひく。' + a + ' − ' + b + ' = ' + df + '。', key: a + '-' + b + '/' + d, check: { t: 'num', expr: fexpr(a, d) + '-' + fexpr(b, d) } }); }
      b = r.int(1, d - 1);
      return pick(r, { q: '1 − ' + F(b, d) + ' = ？', fig: big('1 − ' + F(b, d)), ans: F(d - b, d), wrong: [F(b, d), F(1, d), F(d - b, d + 1), F(d - b, d * 2), F(b, d + 1)],
        ef: DG.fracBars([{ n: d, d: d, label: '1' }, { n: b, d: d, label: '−' + b + '/' + d, c: '#F7B2A0' }, { n: d - b, d: d, label: 'のこり', c: CC.orange }]), explain: '1 = ' + F(d, d) + '。' + F(d, d) + ' − ' + F(b, d) + ' = ' + F(d - b, d) + '。', key: '1-' + b + '/' + d, check: { t: 'num', expr: '1-' + fexpr(b, d) } });
    } },
    { id: 'omosa', title: '{長|なが}さと {重|おも}さ', icon: '⚖️', gen: function (r) {
      var k = r.int(0, 3);
      if (k === 0) { var f = r.pick([['1kg', 'g', 1000, 'g', 1000], ['1km', 'm', 1000, 'mm', 1000000], ['1t', 'kg', 1000, 'g', 1000000]]);
        return num(r, { q: f[0] + ' は {何|なん}' + f[1] + '？', ans: f[2], unit: f[1], min: 1, wrong: [10, 100, 10000],
          ef: DG.flow([f[0], '＝ ' + f[2] + f[1], { '1kg': '1000g あつまって 1kg', '1km': '1000m あつまって 1km', '1t': '1000kg あつまって 1t' }[f[0]]]), explain: f[0] + ' = ' + f[2] + f[1] + '。', key: f[0], check: { t: 'qty', base: f[3], value: f[4], unit: f[1] } }); }
      if (k === 1) { var a = r.int(1, 5), b = r.int(1, 9) * 100 + r.pick([0, 0, 50]), v = a * 1000 + b;
        return num(r, { q: a + 'kg' + b + 'g は {何|なん}g？', ans: v, unit: 'g', min: 1, wrong: [a * 100 + b, a * 10000 + b, a + b],
          ef: DG.tape([{ label: a + 'kg＝' + a * 1000 + 'g', size: a * 1000 }, { label: b + 'g', size: Math.max(b, 300) }], { label: '？g', q: true }), explain: '1kg = 1000g。' + a + 'kg = ' + (a * 1000) + 'g、あわせて ' + v + 'g。', key: 'kg' + v, check: { t: 'qty', base: 'g', value: v } }); }
      if (k === 2) { var mm = r.int(1, 4) * 1000 + r.int(1, 9) * 100;
        var fm = function (x) { return Math.floor(x / 1000) + 'km' + (x % 1000 ? x % 1000 + 'm' : ''); };
        return pick(r, { q: mm + 'm は {何|なん}km {何|なん}m？', ans: fm(mm), wrong: [fm(Math.floor(mm / 1000) * 1000 + mm % 1000 / 10), fm(Math.floor(mm / 100) * 1000 + mm % 100), fm(mm + 1000)],
          ef: DG.tape([{ label: Math.floor(mm / 1000) * 1000 + 'm＝' + Math.floor(mm / 1000) + 'km', size: Math.floor(mm / 1000) * 1000 }, { label: mm % 1000 + 'm', size: Math.max(mm % 1000, 300) }], { label: mm + 'm' }), explain: '1000m = 1km。' + mm + 'm は ' + fm(mm) + '。', key: 'km' + mm, check: { t: 'qty', base: 'm', value: mm } }); }
      var g1 = r.int(2, 9) * 100, g2 = r.int(2, 9) * 100, sum = g1 + g2;
      return num(r, { q: g1 + 'g の かごに ' + g2 + 'g の りんごを 入れました。ぜんぶで {何|なん}g？', ans: sum, unit: 'g', min: 1, wrong: [Math.abs(g1 - g2) || 50, sum + 100, sum - 100],
        ef: DG.tape([{ label: 'かご ' + g1 + 'g', size: g1 }, { label: 'りんご ' + g2 + 'g', size: g2 }], { label: '？g', q: true }), explain: g1 + ' + ' + g2 + ' = ' + sum + '。', key: 'add' + g1 + '+' + g2, check: { t: 'qty', base: 'g', value: sum } });
    } },
    { id: 'en3', title: '{円|えん}と {三角形|さんかくけい}', icon: '⭕', gen: function (r) {
      var k = r.int(0, 2);
      if (k === 0) { var rad = r.int(2, 12);
        return num(r, { q: '{半径|はんけい} ' + rad + 'cm の {円|えん}の {直径|ちょっけい}は？', fig: circleFig(rad + 'cm', 'r'), ans: rad * 2, unit: 'cm', min: 1, wrong: [rad, rad + 2, rad * 4],
          ef: circleRD(rad), explain: '{直径|ちょっけい}は {半径|はんけい}の 2{倍|ばい}。' + rad + ' × 2 = ' + (rad * 2) + '。', key: 'r' + rad, expr: rad + '*2' }); }
      if (k === 1) { var dm = r.int(2, 12) * 2;
        return num(r, { q: '{直径|ちょっけい} ' + dm + 'cm の {円|えん}の {半径|はんけい}は？', fig: circleFig(dm + 'cm', 'd'), ans: dm / 2, unit: 'cm', min: 1, wrong: [dm, dm * 2, dm / 2 + 2],
          ef: circleRD(dm / 2), explain: '{半径|はんけい}は {直径|ちょっけい}の {半分|はんぶん}。' + dm + ' ÷ 2 = ' + (dm / 2) + '。', key: 'd' + dm, expr: dm + '/2' }); }
      var names = ['{正三角形|せいさんかくけい}', '{二等辺三角形|にとうへんさんかくけい}', '{直角三角形|ちょっかくさんかくけい}', '{正方形|せいほうけい}'];
      var t = r.int(0, 2), sides, fig;
      if (t === 0) { var s = r.int(3, 9); sides = [s, s, s]; }
      else if (t === 1) { var e = r.int(5, 9), b = r.pick([3, 4, 6, 8, 10].filter(function (x) { return x !== e && x < 2 * e; })); sides = [b, e, e]; }
      else { var m = r.int(1, 2); sides = [4 * m, 3 * m, 5 * m]; }
      fig = t === 2 ? SVG(260, 190, '<polygon points="40,160 200,160 40,40" ' + STROKE + '/><rect x="40" y="144" width="16" height="16" fill="none" stroke="#E4572E" stroke-width="3"/>' +
        T(120, 184, sides[0] + 'cm') + T(34, 106, sides[1] + 'cm', { a: 'end' }) + T(128, 92, sides[2] + 'cm', { a: 'start' })) :
        triSides(sides[0], sides[1], sides[2], sides[0] + 'cm', sides[1] + 'cm', sides[2] + 'cm');
      return pick(r, { q: 'この {三角形|さんかくけい}の なまえは？', fig: fig, ans: names[t], wrong: names.filter(function (_, i) { return i !== t; }),
        ef: triCompare(t), explain: ['3つの {辺|へん}の {長|なが}さが ぜんぶ {同|おな}じ {三角形|さんかくけい}は {正三角形|せいさんかくけい}。', '2つの {辺|へん}の {長|なが}さが {同|おな}じ {三角形|さんかくけい}は {二等辺三角形|にとうへんさんかくけい}。',
          '{直角|ちょっかく}の かどが ある {三角形|さんかくけい}は {直角三角形|ちょっかくさんかくけい}。'][t], key: 't' + t + sides.join(','), check: { t: 'tri', sides: sides, right: t === 2 } });
    } },
    { id: 'shiki3', title: '□を {使|つか}った {式|しき}', icon: '🟦', gen: function (r) {
      var k = r.int(0, 3), x, a, c, eq, expl;
      if (k === 0) { x = r.int(5, 80); a = r.int(5, 80); c = x + a; eq = '□ + ' + a + ' = ' + c; expl = '□ = ' + c + ' − ' + a + ' = ' + x; }
      else if (k === 1) { a = r.int(20, 99); x = r.int(1, a - 1); c = a - x; eq = a + ' − □ = ' + c; expl = '□ = ' + a + ' − ' + c + ' = ' + x; }
      else if (k === 2) { a = r.int(2, 9); x = r.int(2, 9); c = a * x; eq = '□ × ' + a + ' = ' + c; expl = '□ = ' + c + ' ÷ ' + a + ' = ' + x; }
      else { a = r.int(2, 9); c = r.int(2, 9); x = a * c; eq = '□ ÷ ' + a + ' = ' + c; expl = '□ = ' + c + ' × ' + a + ' = ' + x; }
      return num(r, { q: '□に あてはまる{数|かず}は？', fig: big(eq), ans: x, min: 0, wrong: [c, a, k === 0 ? c + a : x + 10],
        ef: tapeEq(k, x, a, c), explain: expl + '。', key: eq, check: { t: 'solve', eq: eq } });
    } }
  ]);

  /* ================= 4年 ================= */
  M.addUnits('math', 4, [
    { id: 'oku', title: '{大|おお}きな{数|かず}（{億|おく}・{兆|ちょう}）', icon: '🌏', gen: function (r) {
      var k = r.int(0, 2);
      if (k === 0) { var a = r.int(1, 9), b = r.int(1, 9), v = a * 1e8 + b * 1e7;
        return pick(r, { q: '1{億|おく}を ' + a + 'こ、1000{万|まん}を ' + b + 'こ あわせた{数|かず}は？', ans: fmtJ(v), wrong: [fmtJ(a * 1e8 + b * 1e6), fmtJ(a * 1e8 + b * 1e5), fmtJ(a * 1e9 + b * 1e8)],
          ef: DG.placeValue(['十億', '億', '千万', '百万', '十万', '万'], ['', a, b, 0, 0, 0]), explain: '1000{万|まん}が 10こで 1{億|おく}。' + a + '{億|おく}と ' + b + '000{万|まん}で ' + fmtJ(v) + '。', key: 'o' + v, check: { t: 'jnum', value: v } }); }
      if (k === 1) { var n = r.int(2, 90), u = r.pick([[1e8, '{億|おく}'], [1e4, '{万|まん}']]), base = n * u[0];
        return pick(r, { q: n + u[1] + 'を 10{倍|ばい}した{数|かず}は？', ans: fmtJ(base * 10), wrong: [fmtJ(base * 100), fmtJ(base / 10 >= 1 && base % 10 === 0 ? base / 10 : base * 1000), fmtJ(base + 10 * u[0])],
          ef: DG.flow([M.plain(fmtJ(base)), '× 10（くらいが 1つ 上がる）', M.plain(fmtJ(base * 10))], { lastOk: true }), explain: '10{倍|ばい}すると、{位|くらい}が 1つ {上|あ}がる。', key: 'x' + n + u[0], check: { t: 'jnum', value: base * 10 } }); }
      var w = r.pick([['1{兆|ちょう}は 1000{億|おく}を いくつ {集|あつ}めた{数|かず}？', 10], ['1{億|おく}は 1000{万|まん}を いくつ {集|あつ}めた{数|かず}？', 10], ['1{兆|ちょう}は 1{億|おく}を いくつ {集|あつ}めた{数|かず}？', 10000], ['1{億|おく}は 1{万|まん}を いくつ {集|あつ}めた{数|かず}？', 10000]]);
      return num(r, { q: w[0], ans: w[1], min: 1, wrong: [10, 100, 1000, 10000].filter(function (x) { return x !== w[1]; }),
        ef: DG.flow(['1万 が 10000こ → 1億', '1億 が 10000こ → 1兆', '1000万 が 10こ → 1億 ／ 1000億 が 10こ → 1兆']), explain: '{万|まん}・{億|おく}・{兆|ちょう}は 10000ずつ、{千|せん}{万|まん}から {億|おく}は 10{倍|ばい}。こたえは ' + w[1] + '。', key: w[0], expr: String(w[1]) });
    } },
    { id: 'warihissan', title: 'わり{算|ざん}の {筆算|ひっさん}', icon: '➗', gen: function (r) {
      var k = r.int(0, 1), b, q, rem;
      if (k === 0) { b = r.int(2, 9); q = r.int(12, 199); } else { b = r.int(11, 39); q = r.int(2, 29); }
      rem = r.chance(0.5) ? 0 : r.int(1, b - 1);
      var a = b * q + rem;
      function f(x, y) { return y ? x + ' あまり ' + y : String(x); }
      return pick(r, { q: a + ' ÷ ' + b + ' = ？', say: sayEq(a, '÷', b), fig: big(a + ' ÷ ' + b + ' = □'), ans: f(q, rem),
        wrong: [f(q + 1, rem), f(q - 1, rem + b < b * 2 && rem ? rem : 1), f(q * 10, rem), f(q, (rem + 1) % b || 1)],
        ef: DG.flow([a + ' ÷ ' + b + ' ＝ ？', b + ' × ' + q + ' ＝ ' + (b * q) + '（' + b + 'が ' + q + 'こ ぶん）'].concat(rem ? [a + ' − ' + (b * q) + ' ＝ ' + rem + '（あまり）'] : []).concat(['たしかめ：' + b + ' × ' + q + (rem ? ' ＋ ' + rem : '') + ' ＝ ' + a]), { lastOk: true }), explain: b + ' × ' + q + ' = ' + (b * q) + (rem ? '、' + a + ' − ' + (b * q) + ' = ' + rem + '（あまり）' : '') + '。たしかめ：' + b + ' × ' + q + (rem ? ' + ' + rem : '') + ' = ' + a + '。',
        key: a + '/' + b, check: { t: 'divmod', a: a, b: b } });
    } },
    { id: 'gaisu', title: 'がい{数|すう}', icon: '🎯', gen: function (r) {
      var n = r.int(1000, 99999), p = r.pick([[10, '{十|じゅう}'], [100, '{百|ひゃく}'], [1000, '{千|せん}']]);
      if (n % p[0] === 0) n += 3;
      var up = Math.round(n / p[0]) * p[0], fl = Math.floor(n / p[0]) * p[0], ce = Math.ceil(n / p[0]) * p[0];
      var other = Math.round(n / (p[0] * 10)) * p[0] * 10;
      return num(r, { q: n + 'を {四捨五入|ししゃごにゅう}して、' + p[1] + 'の{位|くらい}までの がい{数|すう}に すると？', ans: up, min: 0,
        wrong: [up === fl ? ce : fl, other, up + p[0], up - p[0]], steps: [p[0], -p[0], p[0] * 10],
        ef: roundFig(n, p[0], up), explain: 'ひとつ {下|した}の{位|くらい}の {数字|すうじ}が 0〜4 なら {切|き}り{捨|す}て、5〜9 なら {切|き}り{上|あ}げ。', key: n + '@' + p[0], check: { t: 'round', n: n, p: p[0] } });
    } },
    { id: 'shosu4', title: '{小数|しょうすう}の たし{算|ざん}・ひき{算|ざん}', icon: '🔸', gen: function (r) {
      var a = r.int(101, 899), b = r.int(1, 99) * (r.chance(0.5) ? 10 : 1), plus = r.chance(0.5);
      if (!plus && b > a) { var t = a; a = b; b = t; }
      if (!plus && a === b) a += 7;
      var ans = plus ? a + b : a - b, sa = D(a / 100), sb = D(b / 100);
      var mis = plus ? (b % 10 === 0 ? a + b / 10 : a + b * 10) : (b % 10 === 0 ? a - b / 10 : a - b * 10);
      return num(r, { q: sa + (plus ? ' + ' : ' − ') + sb + ' = ？', fig: big(sa + (plus ? ' + ' : ' − ') + sb + ' = □'), ans: dec(ans, 100),
        wrong: [dec(mis, 100), dec(ans + 10, 100), dec(ans - 10, 100), dec(ans + 100, 100)].filter(function (v) { return v > 0; }), min: 0, steps: [0.01, -0.01, 0.1, -0.1, 1, -1],
        ef: decAlign(sa, sb, plus), explain: '{小数点|しょうすうてん}の {位置|いち}を そろえて {計算|けいさん}する。', key: sa + plus + sb, expr: sa + (plus ? '+' : '-') + sb });
    } },
    { id: 'shosuxint', title: '{小数|しょうすう}×{整数|せいすう}・{小数|しょうすう}÷{整数|せいすう}', icon: '✖️', gen: function (r) {
      var n = r.int(2, 9);
      if (r.chance(0.5)) {
        var a = r.int(11, 99), sa = D(a / 10), p = a * n;
        return num(r, { q: sa + ' × ' + n + ' = ？', fig: big(sa + ' × ' + n + ' = □'), ans: dec(p, 10), wrong: [p, dec(p, 100), dec(p + 10, 10), dec(p - 10, 10)], min: 0,
          ef: DG.flow([sa + ' × ' + n, '10ばいして ' + a + ' × ' + n + ' ＝ ' + p, '10で わって もどす → ' + D(p / 10)], { lastOk: true }), explain: a + ' × ' + n + ' = ' + p + 'を {計算|けいさん}して、{小数点|しょうすうてん}を 1けた {左|ひだり}に うつす。', key: sa + 'x' + n, expr: sa + '*' + n });
      }
      var q = r.int(11, 99), s = q * n, ss = D(s / 10);
      return num(r, { q: ss + ' ÷ ' + n + ' = ？', fig: big(ss + ' ÷ ' + n + ' = □'), ans: dec(q, 10), wrong: [q, dec(q, 100), dec(q + 10, 10), dec(q - 1, 10)], min: 0,
        ef: DG.flow([ss + ' ÷ ' + n, '10ばいして ' + s + ' ÷ ' + n + ' ＝ ' + q, '10で わって もどす → ' + D(q / 10)], { lastOk: true }), explain: s + ' ÷ ' + n + ' = ' + q + 'を {計算|けいさん}して、{小数点|しょうすうてん}を {同|おな}じ {位置|いち}に うつ。', key: ss + '/' + n, expr: ss + '/' + n });
    } },
    { id: 'bunsu4', title: '{分数|ぶんすう}（{仮分数|かぶんすう}・{帯分数|たいぶんすう}）', icon: '🍰', gen: function (r) {
      var d = r.int(3, 9), k = r.int(0, 2);
      if (k === 0) { var w = r.int(1, 4), n = r.int(1, d - 1), num_ = w * d + n;
        return pick(r, { q: F(num_, d) + ' を {帯分数|たいぶんすう}に すると？', fig: big(F(num_, d)), ans: MX(w, n, d), wrong: [MX(w + 1, n, d), MX(w, n === 1 ? 2 : n - 1, d), MX(w > 1 ? w - 1 : w + 2, n, d), MX(w, n, d + 1)],
          ef: improperBars(w, n, d), explain: num_ + ' ÷ ' + d + ' = ' + w + ' あまり ' + n + '。だから ' + w + 'と ' + d + 'ぶんの' + n + '。', key: 'i' + num_ + '/' + d, check: { t: 'num', expr: num_ + '/' + d } }); }
      if (k === 1) { var w2 = r.int(1, 4), n2 = r.int(1, d - 1), im = w2 * d + n2;
        return pick(r, { q: MX(w2, n2, d) + ' を {仮分数|かぶんすう}に すると？', fig: big(MX(w2, n2, d)), ans: F(im, d), wrong: [F(w2 + n2, d), F(w2 * n2 + d, d), F(im + 1, d), F(im, d + 1)],
          ef: improperBars(w2, n2, d), explain: d + ' × ' + w2 + ' + ' + n2 + ' = ' + im + '。だから ' + d + 'ぶんの' + im + '。', key: 'm' + w2 + n2 + '/' + d, check: { t: 'num', expr: '(' + w2 + '+' + n2 + '/' + d + ')' } }); }
      var a = r.int(1, d - 1), b = r.int(d - a, d - 1) || 1, s = a + b;
      return pick(r, { q: F(a, d) + ' + ' + F(b, d) + ' = ？', fig: big(F(a, d) + ' + ' + F(b, d)), ans: s % d === 0 ? String(s / d) : MX(Math.floor(s / d), s % d, d),
        wrong: [F(s, d * 2), MX(Math.floor(s / d) + 1, s % d || 1, d), F(s + 1, d), F(s, d + 1)],
        ef: improperBars(Math.floor(s / d), s % d, d), explain: '{分子|ぶんし}どうしを たして ' + F(s, d) + '。{帯分数|たいぶんすう}に なおす。', key: a + '+' + b + '/' + d, check: { t: 'num', expr: fexpr(a, d) + '+' + fexpr(b, d) } });
    } },
    { id: 'kakudo', title: '{角|かく}の {大|おお}きさ', icon: '📐', gen: function (r) {
      var k = r.int(0, 2);
      if (k === 0) { var v = r.pick([30, 45, 60, 90, 120, 135, 150]);
        var others = [30, 45, 60, 90, 120, 135, 150].filter(function (x) { return Math.abs(x - v) >= 30; });
        return pick(r, { q: 'この{角|かく}の {大|おお}きさは {何度|なんど}？', fig: angleFig(v), ans: v + '°', wrong: r.shuffle(others).map(function (x) { return x + '°'; }),
          ef: angleCompare(v), explain: '{直角|ちょっかく}（90°）より {大|おお}きいか {小|ちい}さいかを まず {見|み}る。こたえは ' + v + '°。', key: 'a' + v, check: { t: 'num', expr: String(v), unit: '°' } }); }
      if (k === 1) { var f = r.pick([['{直角|ちょっかく}は {何度|なんど}？', 90], ['{半回転|はんかいてん}の{角|かく}は {何度|なんど}？', 180], ['1{回転|かいてん}の{角|かく}は {何度|なんど}？', 360], ['{直角|ちょっかく} 3つ{分|ぶん}の{角|かく}は {何度|なんど}？', 270]]);
        return num(r, { q: f[0], ans: f[1], unit: '°', min: 1, wrong: [90, 180, 270, 360, 100].filter(function (x) { return x !== f[1]; }),
          ef: rotationsFig(f[1]), explain: '{直角|ちょっかく}は 90°。{半回転|はんかいてん}は 180°、1{回転|かいてん}は 360°。', key: f[0], expr: String(f[1]) }); }
      var pair = r.pick([[45, 30, '+'], [60, 45, '+'], [90, 30, '+'], [90, 45, '+'], [45, 30, '−'], [90, 60, '−'], [60, 30, '+'], [90, 60, '+']]);
      var ans = pair[2] === '+' ? pair[0] + pair[1] : pair[0] - pair[1];
      return num(r, { q: '{三角|さんかく}じょうぎの ' + pair[0] + '°と ' + pair[1] + '°の{角|かく}を ' + (pair[2] === '+' ? 'あわせた' : 'ひいた') + ' {角度|かくど}は？', ans: ans, unit: '°', min: 1,
        wrong: [pair[2] === '+' ? pair[0] - pair[1] : pair[0] + pair[1], ans + 15, ans - 15, 90], ef: angleSumFig(pair[0], pair[1], pair[2]), explain: pair[0] + ' ' + pair[2] + ' ' + pair[1] + ' = ' + ans + '。', key: pair.join(''), expr: pair[0] + (pair[2] === '+' ? '+' : '-') + pair[1] });
    } },
    { id: 'menseki4', title: '{面積|めんせき}', icon: '🟩', gen: function (r) {
      var k = r.int(0, 3);
      if (k === 0) { var a = r.int(3, 15), b = r.int(2, 12); if (a === b) a++;
        return num(r, { q: 'たて ' + b + 'cm、よこ ' + a + 'cm の {長方形|ちょうほうけい}の {面積|めんせき}は？', fig: rectFig(a + 'cm', b + 'cm', a, b), ans: a * b, unit: 'cm²', min: 1, wrong: [2 * (a + b), a + b, a * b + a],
          ef: DG.areaGrid(a, b, { note: '1cm²の ますが ' + b + ' × ' + a + ' ＝ ' + a * b + 'こ' }), explain: '{長方形|ちょうほうけい}の {面積|めんせき} = たて × よこ。' + b + ' × ' + a + ' = ' + (a * b) + '。', key: 'r' + a + 'x' + b, expr: a + '*' + b }); }
      if (k === 1) { var s = r.int(3, 15);
        return num(r, { q: '1{辺|ぺん}が ' + s + 'cm の {正方形|せいほうけい}の {面積|めんせき}は？', fig: rectFig(s + 'cm', s + 'cm', 1, 1), ans: s * s, unit: 'cm²', min: 1, wrong: [s * 4, s * 2, s * s + s],
          ef: DG.areaGrid(s, s, { note: '1cm²の ますが ' + s + ' × ' + s + ' ＝ ' + s * s + 'こ' }), explain: '{正方形|せいほうけい}の {面積|めんせき} = 1{辺|ぺん} × 1{辺|ぺん}。' + s + ' × ' + s + ' = ' + (s * s) + '。', key: 's' + s, expr: s + '*' + s }); }
      if (k === 2) { var f = r.pick([['1m²', 'cm²', 10000], ['1a', 'm²', 100], ['1ha', 'm²', 10000], ['1km²', 'm²', 1000000]]);
        return num(r, { q: f[0] + ' は {何|なん}' + f[1] + '？', ans: f[2], unit: f[1], min: 1, wrong: [100, 1000, 10000, 1000000, 100000].filter(function (x) { return x !== f[2]; }),
          ef: DG.flow({ '1m²': ['1m × 1m の ひろさ', '1m ＝ 100cm → 100cm × 100cm', '＝ 10000cm²'], '1a': ['1a ＝ 10m × 10m の ひろさ', '10 × 10', '＝ 100m²'], '1ha': ['1ha ＝ 100m × 100m の ひろさ', '100 × 100', '＝ 10000m²'], '1km²': ['1km × 1km の ひろさ', '1000m × 1000m', '＝ 1000000m²'] }[f[0]], { lastOk: true }), explain: f[0] + ' = ' + f[2] + f[1] + '。', key: f[0], expr: String(f[2]) }); }
      var w = r.int(3, 12), h = r.int(3, 12), S = w * h;
      return num(r, { q: '{面積|めんせき}が ' + S + 'cm² で、たてが ' + h + 'cm の {長方形|ちょうほうけい}。よこは {何|なん}cm？', ans: w, unit: 'cm', min: 1, wrong: [S - h, S / 2, w + h],
        ef: DG.areaGrid(w, h, { wl: '？cm', note: S + 'こ の ますを ' + h + 'れつに ならべると よこ ' + w + 'こ' }), explain: 'よこ = {面積|めんせき} ÷ たて。' + S + ' ÷ ' + h + ' = ' + w + '。', key: 'inv' + S + '/' + h, expr: S + '/' + h });
    } },
    { id: 'kimari', title: '{計算|けいさん}の きまり', icon: '🧠', gen: function (r) {
      var k = r.int(0, 3), a, b, c, d, s, e, ans, wrongs;
      if (k === 0) { a = r.int(2, 20); b = r.int(2, 9); c = r.int(2, 9); s = a + ' + ' + b + ' × ' + c; e = a + '+' + b + '*' + c; ans = a + b * c; wrongs = [(a + b) * c]; }
      else if (k === 1) { a = r.int(2, 20); b = r.int(2, 9); c = r.int(2, 9); s = '(' + a + ' + ' + b + ') × ' + c; e = '(' + a + '+' + b + ')*' + c; ans = (a + b) * c; wrongs = [a + b * c]; }
      else if (k === 2) { c = r.int(2, 9); b = c * r.int(2, 9); a = b / c + r.int(1, 30); s = a + ' − ' + b + ' ÷ ' + c; e = a + '-' + b + '/' + c; ans = a - b / c; wrongs = [(a - b) / c > 0 && (a - b) % c === 0 ? (a - b) / c : ans + c]; }
      else { a = r.int(2, 9); b = r.int(2, 9); c = r.int(2, 9); d = r.int(2, 9); if (a * b <= c * d) { var t = a; a = c; c = t; t = b; b = d; d = t; } if (a * b === c * d) a++;
        s = a + ' × ' + b + ' − ' + c + ' × ' + d; e = a + '*' + b + '-' + c + '*' + d; ans = a * b - c * d; wrongs = [(a * b - c) * d > 0 ? (a * b - c) * d : ans + 10]; }
      return num(r, { q: s + ' = ？', fig: big(s + ' = □'), ans: ans, min: 0, wrong: wrongs.concat([ans + 10, ans - 10]),
        ef: orderFlow(k, a, b, c, d, ans, s), explain: '( ) の {中|なか} → × や ÷ → + や − の じゅんに {計算|けいさん}する。', key: s, expr: e });
    } }
  ]);

  /* ================= 5年 ================= */
  M.addUnits('math', 5, [
    { id: 'baisu', title: '{倍数|ばいすう}と {約数|やくすう}', icon: '🔁', gen: function (r) {
      var k = r.int(0, 3);
      if (k === 0) { var a = r.int(2, 12), b = r.int(2, 15); if (a === b) b++; var L = lcm(a, b);
        return num(r, { q: a + 'と ' + b + 'の {最小公倍数|さいしょうこうばいすう}は？', ans: L, min: 1, wrong: [a * b === L ? L * 2 : a * b, M.gcd(a, b) === 1 ? L + a : M.gcd(a, b), L + lcm(a, b) / (a > b ? a : b) || L + 1], steps: [a, b, -a, 1],
          ef: multiplesFig(a, b, L), explain: a + 'の {倍数|ばいすう}と ' + b + 'の {倍数|ばいすう}で、いちばん {小|ちい}さい {共通|きょうつう}の {数|かず}は ' + L + '。', key: 'l' + a + ',' + b, check: { t: 'lcm', a: a, b: b } }); }
      if (k === 1) { var g = r.int(2, 9), x = r.int(1, 7), y = r.int(1, 7); while (M.gcd(x, y) !== 1 || x === y) { x = r.int(1, 7); y = r.int(1, 7); }
        var A = g * x, B = g * y;
        return num(r, { q: A + 'と ' + B + 'の {最大公約数|さいだいこうやくすう}は？', ans: g, min: 1, wrong: [g * 2, Math.max(x, y), 1, lcm(A, B)], steps: [1, -1, 2],
          ef: divisorsFig(A, B, g), explain: A + 'の {約数|やくすう}と ' + B + 'の {約数|やくすう}で、いちばん {大|おお}きい {共通|きょうつう}の {数|かず}は ' + g + '。', key: 'g' + A + ',' + B, check: { t: 'gcd', a: A, b: B } }); }
      if (k === 2) { var ev = r.chance(0.5), base = r.int(10, 199), ns = [];
        var target = ev ? base * 2 : base * 2 + 1;
        while (ns.length < 3) { var v = r.int(10, 399); if ((v % 2 === 0) !== ev && ns.indexOf(v) < 0) ns.push(v); }
        return pick(r, { q: (ev ? '{偶数|ぐうすう}' : '{奇数|きすう}') + 'は どれ？', ans: String(target), wrong: ns.map(String),
          ef: DG.flow([target + ' ÷ 2', target % 2 ? 'あまり 1 → きすう' : 'わりきれる → ぐうすう', 'いちの くらいが 0・2・4・6・8 なら ぐうすう'], { lastOk: true }), explain: '2で わりきれる {数|かず}が {偶数|ぐうすう}、わりきれない {数|かず}が {奇数|きすう}。一の{位|くらい}を {見|み}れば わかる。', key: 'eo' + target, check: { t: ev ? 'even' : 'odd' } }); }
      var n = r.pick([12, 18, 20, 24, 28, 30, 36, 40, 42, 45, 48]), divs = [], non = [];
      for (var i = 2; i < n; i++) if (n % i === 0) divs.push(i); else if (i < n) non.push(i);
      var bad = r.pick(non.filter(function (x) { return x <= 12; }));
      return pick(r, { q: n + 'の {約数|やくすう}で ない{数|かず}は どれ？', ans: String(bad), wrong: r.shuffle(divs).map(String),
        ef: pairsFig(n, bad), explain: n + 'の {約数|やくすう}は ' + [1].concat(divs, [n]).join('、') + '。', key: 'nd' + n + '-' + bad, check: { t: 'notdiv', n: n } });
    } },
    { id: 'shosu5', title: '{小数|しょうすう}の かけ{算|ざん}・わり{算|ざん}', icon: '🔸', gen: function (r) {
      var k = r.int(0, 2);
      if (k === 0) { var a = r.int(11, 99), b = r.int(11, 49), sa = D(a / 10), sb = D(b / 10), p = a * b;
        return num(r, { q: sa + ' × ' + sb + ' = ？', fig: big(sa + ' × ' + sb + ' = □'), ans: dec(p, 100), wrong: [dec(p, 10), dec(p, 1000), dec(p + 10, 100), dec(p - 10, 100)], min: 0,
          ef: DG.flow([sa + ' × ' + sb, 'てんを とって ' + a + ' × ' + b + ' ＝ ' + p, 'てんの みぎは 1けた ＋ 1けた ＝ 2けた', '→ ' + D(p / 100)], { lastOk: true }), explain: a + ' × ' + b + ' = ' + p + '。{小数点|しょうすうてん}の {右|みぎ}の けたは あわせて 2けた なので ' + D(p / 100) + '。', key: sa + 'x' + sb, expr: sa + '*' + sb }); }
      if (k === 1) { var q = r.int(2, 30), d = r.int(2, 9), sd = D(d / 10), sa2 = D(q * d / 10);
        return num(r, { q: sa2 + ' ÷ ' + sd + ' = ？', fig: big(sa2 + ' ÷ ' + sd + ' = □'), ans: q, wrong: [dec(q, 10), q * 10, q + 1], min: 0,
          ef: DG.flow([sa2 + ' ÷ ' + sd, 'どちらも 10ばい（こたえは おなじ）', (q * d) + ' ÷ ' + d + ' ＝ ' + q], { lastOk: true }), explain: 'わる{数|かず}と わられる{数|かず}を 10{倍|ばい}して ' + (q * d) + ' ÷ ' + d + ' = ' + q + '。', key: sa2 + '/' + sd, expr: sa2 + '/' + sd }); }
      var n = r.int(2, 30), m = r.int(11, 99), sm = D(m / 100), pr = n * m;
      return num(r, { q: n + ' × ' + sm + ' = ？', fig: big(n + ' × ' + sm + ' = □'), ans: dec(pr, 100), wrong: [dec(pr, 10), dec(pr, 1000), dec(pr + 100, 100)], min: 0,
        ef: DG.flow([n + ' × ' + sm, n + ' × ' + m + ' ＝ ' + pr, 'てんの みぎは 2けた → ' + D(pr / 100)], { lastOk: true }), explain: n + ' × ' + m + ' = ' + pr + '。{小数点|しょうすうてん}の {右|みぎ}は 2けた なので ' + D(pr / 100) + '。', key: n + 'x' + sm, expr: n + '*' + sm });
    } },
    { id: 'tsubun', title: '{通分|つうぶん}・{約分|やくぶん}と {分数|ぶんすう}の たし{算|ざん}・ひき{算|ざん}', icon: '🍰', gen: function (r) {
      var k = r.int(0, 2);
      if (k === 0) { var g = r.int(2, 6), n = r.int(1, 6), d = r.int(n + 1, 9); var rr = red(n, d); n = rr[0]; d = rr[1];
        return pick(r, { q: F(n * g, d * g) + ' を {約分|やくぶん}すると？', fig: big(F(n * g, d * g)), ans: F(n, d), wrong: [F(n + 1, d), F(n, d + 1), F(d, n === d ? n + 1 : n), F(n * g - 1, d * g)],
          ef: DG.fracBars([{ n: n * g, d: d * g, label: n * g + '/' + d * g }, { n: n, d: d, label: n + '/' + d, c: '#9ED8B5' }]), explain: '{分母|ぶんぼ}と {分子|ぶんし}を ' + g + 'で わる。', key: 'r' + n * g + '/' + d * g, check: { t: 'reduce', n: n * g, d: d * g } }); }
      var b = r.int(2, 9), d2 = r.int(2, 9); while (d2 === b || lcm(b, d2) > 40) { b = r.int(2, 9); d2 = r.int(2, 9); }
      var a = r.int(1, b - 1), c = r.int(1, d2 - 1), L = lcm(b, d2), plus = k === 1;
      var na = a * L / b, nc = c * L / d2;
      if (!plus && na <= nc) { var t = a; a = c; c = t; t = b; b = d2; d2 = t; na = a * L / b; nc = c * L / d2; }
      if (!plus && na === nc) { return this.gen(r); }
      var top = plus ? na + nc : na - nc;
      var ans = fhtml(top, L), wrong1 = plus ? fhtml(a + c, b + d2) : (Math.abs(a - c) ? fhtml(Math.abs(a - c), Math.abs(b - d2) || 1) : fhtml(1, L + 1));
      return pick(r, { q: F(a, b) + (plus ? ' + ' : ' − ') + F(c, d2) + ' = ？', fig: big(F(a, b) + (plus ? ' + ' : ' − ') + F(c, d2)), ans: ans,
        wrong: [wrong1, fhtml(top + 1, L), fhtml(Math.max(1, top - 1) === top ? top + 2 : top - 1, L), fhtml(top, L * 2 + 1)],
        ef: DG.fracBars([{ n: a, d: b, label: a + '/' + b }, { n: na, d: L, label: '＝' + na + '/' + L, c: '#9ED8B5' }, { n: c, d: d2, label: c + '/' + d2, c: CC.yellow }, { n: nc, d: L, label: '＝' + nc + '/' + L, c: '#9ED8B5' }]), explain: '{分母|ぶんぼ}を ' + L + 'に そろえる（{通分|つうぶん}）。' + F(na, L) + (plus ? ' + ' : ' − ') + F(nc, L) + ' = ' + F(top, L) + (M.gcd(top, L) > 1 ? '。{約分|やくぶん}して ' + ans : '') + '。',
        key: a + '/' + b + (plus ? '+' : '-') + c + '/' + d2, check: { t: 'num', expr: fexpr(a, b) + (plus ? '+' : '-') + fexpr(c, d2), lowest: true } });
    } },
    { id: 'menseki5', title: '{図形|ずけい}の {面積|めんせき}', icon: '🔺', gen: function (r) {
      var k = r.int(0, 3), b, h, a, ans, q, fig, ex, e, wr;
      if (k === 0) { b = r.int(3, 14); h = r.int(2, 12); if (b * h % 2) h++; ans = b * h / 2; q = '{底辺|ていへん} ' + b + 'cm、{高|たか}さ ' + h + 'cm の {三角形|さんかくけい}の {面積|めんせき}は？'; fig = triFig(b + 'cm', h + 'cm'); ex = '{三角形|さんかくけい} = {底辺|ていへん} × {高|たか}さ ÷ 2。' + b + ' × ' + h + ' ÷ 2 = ' + ans + '。'; e = b + '*' + h + '/2'; wr = [b * h, b + h]; }
      else if (k === 1) { b = r.int(3, 14); h = r.int(2, 12); ans = b * h; q = '{底辺|ていへん} ' + b + 'cm、{高|たか}さ ' + h + 'cm の {平行四辺形|へいこうしへんけい}の {面積|めんせき}は？'; fig = paraFig(b + 'cm', h + 'cm'); ex = '{平行四辺形|へいこうしへんけい} = {底辺|ていへん} × {高|たか}さ。' + b + ' × ' + h + ' = ' + ans + '。'; e = b + '*' + h; wr = [b * h / 2, 2 * (b + h)]; }
      else if (k === 2) { a = r.int(2, 8); b = r.int(a + 2, 14); h = r.int(2, 10); if ((a + b) * h % 2) h++; ans = (a + b) * h / 2; q = '{上底|じょうてい} ' + a + 'cm、{下底|かてい} ' + b + 'cm、{高|たか}さ ' + h + 'cm の {台形|だいけい}の {面積|めんせき}は？'; fig = trapFig(a + 'cm', b + 'cm', h + 'cm'); ex = '{台形|だいけい} = ({上底|じょうてい} + {下底|かてい}) × {高|たか}さ ÷ 2。(' + a + ' + ' + b + ') × ' + h + ' ÷ 2 = ' + ans + '。'; e = '(' + a + '+' + b + ')*' + h + '/2'; wr = [(a + b) * h, a * b * h / 2]; }
      else { a = r.int(4, 14); b = r.int(4, 14); if (a * b % 2) b++; ans = a * b / 2; q = '{対角線|たいかくせん}が ' + a + 'cm と ' + b + 'cm の ひし{形|がた}の {面積|めんせき}は？'; fig = rhombFig(a + 'cm', b + 'cm'); ex = 'ひし{形|がた} = {対角線|たいかくせん} × {対角線|たいかくせん} ÷ 2。' + a + ' × ' + b + ' ÷ 2 = ' + ans + '。'; e = a + '*' + b + '/2'; wr = [a * b, a + b]; }
      return num(r, { q: q, fig: fig, ans: ans, unit: 'cm²', min: 1, wrong: wr.filter(function (x) { return x % 1 === 0; }), ef: shapeAreaFig(k, a, b, h), explain: ex, key: q, expr: e });
    } },
    { id: 'taiseki', title: '{体積|たいせき}', icon: '🧊', gen: function (r) {
      var k = r.int(0, 3);
      if (k === 0) { var a = r.int(2, 12), b = r.int(2, 10), c = r.int(2, 10), v = a * b * c;
        return num(r, { q: 'よこ ' + a + 'cm、おく ' + b + 'cm、{高|たか}さ ' + c + 'cm の {直方体|ちょくほうたい}の {体積|たいせき}は？', fig: cuboidFig(a + 'cm', b + 'cm', c + 'cm'), ans: v, unit: 'cm³', min: 1, wrong: [a + b + c, a * b + c, 2 * (a * b + b * c + a * c)],
          ef: DG.flow(['1だんめ：' + a + ' × ' + b + ' ＝ ' + a * b + 'こ（1cm³の つみき）', c + 'だん つむ', a * b + ' × ' + c + ' ＝ ' + v + 'cm³'], { lastOk: true }), explain: '{直方体|ちょくほうたい} = たて × よこ × {高|たか}さ。' + a + ' × ' + b + ' × ' + c + ' = ' + v + '。', key: 'c' + a + b + c, expr: a + '*' + b + '*' + c }); }
      if (k === 1) { var s = r.int(2, 10);
        return num(r, { q: '1{辺|ぺん}が ' + s + 'cm の {立方体|りっぽうたい}の {体積|たいせき}は？', fig: cuboidFig(s + 'cm', s + 'cm', s + 'cm'), ans: s * s * s, unit: 'cm³', min: 1, wrong: [s * s, s * 3, s * s * 6],
          ef: DG.flow(['1だんめ：' + s + ' × ' + s + ' ＝ ' + s * s + 'こ', s + 'だん つむ', s * s + ' × ' + s + ' ＝ ' + s * s * s + 'cm³'], { lastOk: true }), explain: '{立方体|りっぽうたい} = 1{辺|ぺん} × 1{辺|ぺん} × 1{辺|ぺん}。' + s + ' × ' + s + ' × ' + s + ' = ' + (s * s * s) + '。', key: 's' + s, expr: s + '*' + s + '*' + s }); }
      if (k === 2) { var f = r.pick([['1L', 'cm³', 1000], ['1m³', 'cm³', 1000000], ['1mL', 'cm³', 1], ['1m³', 'L', 1000]]);
        return num(r, { q: f[0] + ' は {何|なん}' + f[1] + '？', ans: f[2], unit: f[1], min: 1, wrong: [10, 100, 1000, 10000, 1000000].filter(function (x) { return x !== f[2]; }),
          ef: DG.flow({ '1Lcm³': ['1L ＝ 10cm × 10cm × 10cm の はこ', '＝ 1000cm³'], '1m³cm³': ['1m ＝ 100cm', '100 × 100 × 100', '＝ 1000000cm³'], '1mLcm³': ['1mL ＝ 1cm³（おなじ りょう）'], '1m³L': ['1m³ ＝ 1000000cm³', '1000cm³ ＝ 1L', '→ 1000L'] }[f[0] + f[1]], { lastOk: true }), explain: f[0] + ' = ' + f[2] + f[1] + '。', key: f[0] + f[1], expr: String(f[2]) }); }
      var x = r.int(2, 10), y = r.int(2, 10), z = r.int(2, 10), V = x * y * z;
      return num(r, { q: '{体積|たいせき}が ' + V + 'cm³ で、たて ' + x + 'cm、よこ ' + y + 'cm の {直方体|ちょくほうたい}の {高|たか}さは？', ans: z, unit: 'cm', min: 1, wrong: [V / x, V - x * y, z + x],
        ef: DG.flow([V + 'cm³', 'そこの ひろさ ' + x + ' × ' + y + ' ＝ ' + x * y + 'cm²', V + ' ÷ ' + x * y + ' ＝ ' + z + 'cm（たかさ）'], { lastOk: true }), explain: '{高|たか}さ = {体積|たいせき} ÷ (たて × よこ)。' + V + ' ÷ ' + (x * y) + ' = ' + z + '。', key: 'h' + V + x + y, expr: V + '/(' + x + '*' + y + ')' });
    } },
    { id: 'heikin', title: '{平均|へいきん}', icon: '📊', gen: function (r) {
      var n = r.int(4, 5), m = r.int(5, 90), data = [];
      for (var i = 0; i < n - 1; i++) data.push(m + r.int(-5, 5));
      var last = m * n - data.reduce(function (s, v) { return s + v; }, 0);
      if (last < 1) return this.gen(r);
      data.push(last); data = r.shuffle(data);
      var sum = m * n;
      return num(r, { q: '{次|つぎ}の {数|かず}の {平均|へいきん}は？', fig: big(data.join('、')), ans: m, min: 0, wrong: [sum, m + 1, m - 1, Math.round(sum / (n + 1))],
        ef: DG.barChart(data.map(function (v, i) { return { label: (i + 1) + 'ばんめ', v: v }; }), { max: Math.ceil(Math.max.apply(null, data) / 10) * 10 + 10, step: 10, showVals: true, avg: m }), explain: '{平均|へいきん} = {合計|ごうけい} ÷ こ{数|すう}。' + sum + ' ÷ ' + n + ' = ' + m + '。', key: data.join(','), check: { t: 'mean', data: data } });
    } },
    { id: 'hayasa', title: '{単位量|たんいりょう}あたり・{速|はや}さ', icon: '🚗', gen: function (r) {
      var k = r.int(0, 3), v, t, d;
      if (k === 0) { v = r.int(3, 12) * 10; t = r.int(2, 5);
        return num(r, { q: '{時速|じそく} ' + v + 'km で ' + t + '{時間|じかん} {走|はし}ると {何|なん}km {進|すす}む？', ans: v * t, unit: 'km', min: 1, wrong: [v + t, v / t > 1 ? Math.round(v / t) : v * 2, v * (t + 1)],
          ef: DG.doubleLine({ label: 'みちのり', vals: ['0', v + 'km', '？km'] }, { label: 'じかん', vals: ['0', '1じかん', t + 'じかん'] }, { pos: [0, 1, t], times: '×' + t }), explain: '{道|みち}のり = {速|はや}さ × {時間|じかん}。' + v + ' × ' + t + ' = ' + (v * t) + '。', key: 'd' + v + 'x' + t, expr: v + '*' + t }); }
      if (k === 1) { v = r.int(3, 12) * 10; t = r.int(2, 5); d = v * t;
        return num(r, { q: d + 'km を ' + t + '{時間|じかん}で {走|はし}る {車|くるま}の {時速|じそく}は {何|なん}km？', ans: v, unit: 'km', min: 1, wrong: [d * t, d - t, v + 10],
          ef: DG.doubleLine({ label: 'みちのり', vals: ['0', '？km', d + 'km'] }, { label: 'じかん', vals: ['0', '1じかん', t + 'じかん'] }, { pos: [0, 1, t], times: '÷' + t }), explain: '{速|はや}さ = {道|みち}のり ÷ {時間|じかん}。' + d + ' ÷ ' + t + ' = ' + v + '。', key: 'v' + d + '/' + t, expr: d + '/' + t }); }
      if (k === 2) { v = r.int(6, 9) * 10; t = r.int(5, 20); d = v * t;
        return num(r, { q: d + 'm の {道|みち}を {分速|ふんそく} ' + v + 'm で {歩|ある}くと {何分|なんぷん}かかる？', ans: t, unit: '分', min: 1, wrong: [d - v, t + 5, t * 2],
          ef: DG.doubleLine({ label: 'みちのり', vals: ['0', v + 'm', d + 'm'] }, { label: 'じかん', vals: ['0', '1ぷん', '？ふん'] }, { pos: [0, 1, t] }), explain: '{時間|じかん} = {道|みち}のり ÷ {速|はや}さ。' + d + ' ÷ ' + v + ' = ' + t + '。', key: 't' + d + '/' + v, check: { t: 'num', expr: d + '/' + v, unit: '分' } }); }
      v = r.int(1, 12) * 6;
      return num(r, { q: '{時速|じそく} ' + v + 'km は {分速|ふんそく} {何|なん}m？', ans: v * 1000 / 60, unit: 'm', min: 1, wrong: [v * 60, v * 1000, v * 100 / 6, v * 10],
        ef: DG.doubleLine({ label: 'みちのり', vals: ['0', '？m', v * 1000 + 'm'] }, { label: 'じかん', vals: ['0', '1ぷん', '60ぷん'] }, { pos: [0, 1, 6], times: '÷60' }), explain: v + 'km = ' + (v * 1000) + 'm。1{時間|じかん} = 60{分|ふん}なので ' + (v * 1000) + ' ÷ 60 = ' + (v * 1000 / 60) + '。', key: 'c' + v, expr: v + '*1000/60' });
    } },
    { id: 'wariai', title: '{割合|わりあい}と {百分率|ひゃくぶんりつ}', icon: '💹', gen: function (r) {
      var k = r.int(0, 3);
      if (k === 0) { var x = r.int(1, 99);
        return num(r, { q: D(x / 100) + ' を {百分率|ひゃくぶんりつ}で {表|あらわ}すと？', ans: x, unit: '%', min: 0, wrong: [x / 10, x * 10, x + 10],
          ef: DG.doubleLine({ label: 'わりあい', vals: ['0', D(x / 100), '1'] }, { label: 'ひゃくぶんりつ', vals: ['0%', '？%', '100%'] }, { pos: [0, x, 100] }), explain: '{割合|わりあい}の 1 が 100%。' + D(x / 100) + ' × 100 = ' + x + '%。', key: 'p' + x, check: { t: 'num', expr: D(x / 100) + '*100', unit: '%' } }); }
      if (k === 1) { var base = r.int(2, 20) * 100, p = r.pick([10, 20, 25, 30, 40, 50, 60, 75, 80]), v = base * p / 100;
        return num(r, { q: base + '{円|えん}の ' + p + '%は {何円|なんえん}？', ans: v, unit: '円', min: 1, wrong: [base - v, v * 10, base + v],
          ef: DG.doubleLine({ label: 'ねだん', vals: ['0', '？円', base + '円'] }, { label: 'わりあい', vals: ['0%', p + '%', '100%'] }, { pos: [0, p, 100] }), explain: p + '% = ' + D(p / 100) + '。' + base + ' × ' + D(p / 100) + ' = ' + v + '。', key: base + '@' + p, check: { t: 'num', expr: base + '*' + p + '/100', unit: '円' } }); }
      if (k === 2) { var whole = r.pick([20, 25, 40, 50, 80, 200]), pc = r.pick([10, 20, 25, 30, 40, 50, 60, 75]), part = whole * pc / 100;
        if (part % 1) return this.gen(r);
        return num(r, { q: whole + '{人|にん}の うち ' + part + '{人|にん}は {何|なん}%？', ans: pc, unit: '%', min: 1, wrong: [part, D(part / whole), whole - part],
          ef: DG.doubleLine({ label: 'にんずう', vals: ['0', part + '人', whole + '人'] }, { label: 'わりあい', vals: ['0%', '？%', '100%'] }, { pos: [0, pc, 100] }), explain: '{割合|わりあい} = くらべる{量|りょう} ÷ もとにする{量|りょう}。' + part + ' ÷ ' + whole + ' = ' + D(part / whole) + ' → ' + pc + '%。', key: part + '/' + whole, check: { t: 'num', expr: part + '/' + whole + '*100', unit: '%' } }); }
      var pp = r.pick([20, 25, 40, 50, 80]), price = r.int(2, 30) * 100, got = price * pp / 100;
      return num(r, { q: 'ある {品物|しなもの}の ' + pp + '%が ' + got + '{円|えん}です。もとの ねだんは？', ans: price, unit: '円', min: 1, wrong: [got * pp / 100 % 1 ? got + 100 : got * pp / 100, got + pp, got * 2 === price ? got * 3 : got * 2],
        ef: DG.doubleLine({ label: 'ねだん', vals: ['0', got + '円', '？円'] }, { label: 'わりあい', vals: ['0%', pp + '%', '100%'] }, { pos: [0, pp, 100] }), explain: 'もとにする{量|りょう} = くらべる{量|りょう} ÷ {割合|わりあい}。' + got + ' ÷ ' + D(pp / 100) + ' = ' + price + '。', key: 'b' + got + '@' + pp, check: { t: 'num', expr: got + '/(' + pp + '/100)', unit: '円' } });
    } },
    { id: 'kaku5', title: '{図形|ずけい}の{角|かく}・{円周|えんしゅう}', icon: '⭕', gen: function (r) {
      var k = r.int(0, 3);
      if (k === 0) { var a = r.int(3, 12) * 5, b = r.int(3, 16) * 5; if (a + b >= 170) b = 170 - a; var c = 180 - a - b;
        return num(r, { q: '{三角形|さんかくけい}の 2つの{角|かく}が ' + a + '°と ' + b + '°です。のこりの{角|かく}は？', ans: c, unit: '°', min: 1, wrong: [360 - a - b, a + b, c + 10],
          ef: triAngles(a, b), explain: '{三角形|さんかくけい}の 3つの{角|かく}の {和|わ}は 180°。180 − ' + a + ' − ' + b + ' = ' + c + '。', key: 't' + a + ',' + b, expr: '180-' + a + '-' + b }); }
      if (k === 1) { var x = r.int(14, 24) * 5, y = r.int(14, 24) * 5, z = r.int(10, 24) * 5, w = 360 - x - y - z;
        if (w <= 0 || w >= 180) return this.gen(r);
        return num(r, { q: '{四角形|しかくけい}の 3つの{角|かく}が ' + x + '°、' + y + '°、' + z + '°です。のこりの{角|かく}は？', ans: w, unit: '°', min: 1, wrong: [Math.abs(180 - x - y - z) || 15, w + 10, w - 10],
          ef: quadSplit(), explain: '{四角形|しかくけい}の 4つの{角|かく}の {和|わ}は 360°。360 − ' + x + ' − ' + y + ' − ' + z + ' = ' + w + '。', key: 'q' + x + y + z, expr: '360-' + x + '-' + y + '-' + z }); }
      if (k === 2) { var useD = r.chance(0.5), n = r.int(2, 12), d = useD ? n * 2 : n * 2, cir = d * 314;
        return num(r, { q: (useD ? '{直径|ちょっけい} ' + d : '{半径|はんけい} ' + n) + 'cm の {円|えん}の {円周|えんしゅう}は？（{円周率|えんしゅうりつ}は 3.14）', fig: circleFig((useD ? d : n) + 'cm', useD ? 'd' : 'r'),
          ans: dec(cir, 100), unit: 'cm', wrong: [dec(n * 314, 100), dec(n * n * 314, 100), dec(cir * 2, 100)], min: 0, steps: [3.14, -3.14],
          ef: circumFig(d), explain: '{円周|えんしゅう} = {直径|ちょっけい} × 3.14。' + d + ' × 3.14 = ' + D(cir / 100) + '。', key: (useD ? 'd' : 'r') + n, expr: d + '*3.14' }); }
      var poly = r.pick([[5, '{五角形|ごかくけい}', 540], [6, '{六角形|ろっかくけい}', 720], [8, '{八角形|はっかくけい}', 1080]]);
      return num(r, { q: poly[1] + 'の {角|かく}の {和|わ}は {何度|なんど}？', ans: poly[2], unit: '°', min: 1, wrong: [poly[0] * 90, poly[2] + 180, poly[2] - 180, 360],
        ef: polySplit(poly[0]), explain: '{三角形|さんかくけい}に {分|わ}けると ' + (poly[0] - 2) + 'つ。180 × ' + (poly[0] - 2) + ' = ' + poly[2] + '。', key: 'p' + poly[0], expr: '180*' + (poly[0] - 2) });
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
          ef: mojiTape(t, x, a, b), explain: '{式|しき}の {関係|かんけい}を {逆|ぎゃく}に たどって x = ' + x + '。たしかめも しよう。', key: eq, check: { t: 'solve', eq: eq.replace('x', '□') } }); }
      var n = r.int(2, 9), m = r.int(1, 9) * 10;
      var S = r.pick([
        { q: '1{本|ぽん} x{円|えん}の えんぴつを ' + n + '{本|ほん} {買|か}った ときの {代金|だいきん}を {表|あらわ}す {式|しき}は？', f: 'x*' + n, ans: 'x × ' + n, wrong: ['x + ' + n, 'x ÷ ' + n, n + ' − x'] },
        { q: '1{辺|ぺん}が x cm の {正方形|せいほうけい}の まわりの {長|なが}さを {表|あらわ}す {式|しき}は？', f: 'x*4', ans: 'x × 4', wrong: ['x + 4', 'x × x', 'x ÷ 4'] },
        { q: 'x{円|えん}の ケーキ ' + n + 'こと ' + m + '{円|えん}の {箱|はこ}の {代金|だいきん}を {表|あらわ}す {式|しき}は？', f: 'x*' + n + '+' + m, ans: 'x × ' + n + ' + ' + m, wrong: ['(x + ' + m + ') × ' + n, 'x + ' + n + ' + ' + m, 'x × ' + m + ' + ' + n] },
        { q: 'x まいの カードを ' + n + '{人|にん}で {同|おな}じ {数|かず}ずつ {分|わ}けた ときの 1{人分|にんぶん}を {表|あらわ}す {式|しき}は？', f: 'x/' + n, ans: 'x ÷ ' + n, wrong: ['x × ' + n, n + ' ÷ x', 'x − ' + n] }
      ]);
      return pick(r, { q: S.q, ans: S.ans, wrong: S.wrong, wide: true, ef: formulaTape(S.f), explain: 'ことばの {式|しき}を {考|かんが}えて、{数|かず}の かわりに x を {入|い}れる。', key: S.q, check: { t: 'formula', f: S.f } });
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
      return pick(r, { q: q + ' = ？', fig: big(q), ans: ans, wrong: wr, ef: k === 0 ? areaModel(a, b, c, d) : k === 1 ? divFlip(a, b, c, d) : DG.flow(k === 2 ? ['せいすうは ぶんしに かける', w + ' × ' + a + '/' + b + ' ＝ ' + (w * a) + '/' + b] : ['せいすうは ぶんぼに かける', a + '/' + b + ' ÷ ' + w2 + ' ＝ ' + a + '/' + (b * w2)], { lastOk: true }), explain: ex, key: q, check: { t: 'num', expr: e } });
    } },
    { id: 'enmen', title: '{円|えん}の {面積|めんせき}', icon: '🟠', gen: function (r) {
      var rad = r.int(1, 10), useD = r.chance(0.4), A = rad * rad * 314;
      return num(r, { q: (useD ? '{直径|ちょっけい} ' + rad * 2 : '{半径|はんけい} ' + rad) + 'cm の {円|えん}の {面積|めんせき}は？（{円周率|えんしゅうりつ}は 3.14）', fig: circleFig((useD ? rad * 2 : rad) + 'cm', useD ? 'd' : 'r'),
        ans: dec(A, 100), unit: 'cm²', wrong: [dec(rad * 2 * 314, 100), dec(rad * 2 * rad * 2 * 314, 100), dec(rad * 314, 100)], min: 0, steps: [3.14, -3.14, 1],
        ef: circleToRect(rad), explain: '{円|えん}の {面積|めんせき} = {半径|はんけい} × {半径|はんけい} × 3.14。' + rad + ' × ' + rad + ' × 3.14 = ' + D(A / 100) + '。', key: (useD ? 'd' : 'r') + rad, expr: rad + '*' + rad + '*3.14' });
    } },
    { id: 'kakuchu', title: '{角柱|かくちゅう}・{円柱|えんちゅう}の {体積|たいせき}', icon: '🥫', gen: function (r) {
      var k = r.int(0, 2), h = r.int(2, 12);
      if (k === 0) { var a = r.int(2, 9), b = r.int(2, 9);
        return num(r, { q: '{底面|ていめん}が たて ' + b + 'cm、よこ ' + a + 'cm の {長方形|ちょうほうけい}で、{高|たか}さ ' + h + 'cm の {四角柱|しかくちゅう}の {体積|たいせき}は？', fig: cuboidFig(a + 'cm', b + 'cm', h + 'cm'), ans: a * b * h, unit: 'cm³', min: 1, wrong: [a * b + h, (a + b) * h, a * b * h / 2],
          ef: DG.flow(['そこの ひろさ ' + a + ' × ' + b + ' ＝ ' + a * b + 'cm²', 'たかさ ' + h + 'cm ぶん つみあげる', a * b + ' × ' + h + ' ＝ ' + a * b * h + 'cm³'], { lastOk: true }), explain: '{角柱|かくちゅう} = {底面積|ていめんせき} × {高|たか}さ。' + (a * b) + ' × ' + h + ' = ' + (a * b * h) + '。', key: 'q' + a + b + h, expr: a + '*' + b + '*' + h }); }
      if (k === 1) { var tb = r.int(2, 10), th = r.int(2, 10); if (tb * th % 2) th++; var base = tb * th / 2;
        return num(r, { q: '{底面|ていめん}が {底辺|ていへん} ' + tb + 'cm、{高|たか}さ ' + th + 'cm の {三角形|さんかくけい}で、{高|たか}さ ' + h + 'cm の {三角柱|さんかくちゅう}の {体積|たいせき}は？', ans: base * h, unit: 'cm³', min: 1, wrong: [tb * th * h, base + h, base * h * 3],
          ef: DG.flow(['そこの さんかく ' + tb + ' × ' + th + ' ÷ 2 ＝ ' + base + 'cm²', '× たかさ ' + h + 'cm', base + ' × ' + h + ' ＝ ' + base * h + 'cm³'], { lastOk: true }), explain: '{底面積|ていめんせき} = ' + tb + ' × ' + th + ' ÷ 2 = ' + base + '。' + base + ' × ' + h + ' = ' + (base * h) + '。', key: 't' + tb + th + h, expr: tb + '*' + th + '/2*' + h }); }
      var rad = r.int(1, 6), V = rad * rad * 314 * h;
      return num(r, { q: '{底面|ていめん}の {半径|はんけい}が ' + rad + 'cm、{高|たか}さ ' + h + 'cm の {円柱|えんちゅう}の {体積|たいせき}は？（{円周率|えんしゅうりつ}は 3.14）', fig: cylFig(rad + 'cm', h + 'cm'),
        ans: dec(V, 100), unit: 'cm³', wrong: [dec(rad * 2 * 314 * h, 100), dec(rad * rad * 314, 100), dec(rad * 314 * h, 100)], min: 0, steps: [3.14, -3.14],
        ef: DG.flow(['そこの えん ' + rad + ' × ' + rad + ' × 3.14 ＝ ' + D(rad * rad * 3.14) + 'cm²', '× たかさ ' + h + 'cm', '＝ ' + D(V / 100) + 'cm³'], { lastOk: true }), explain: '{底面積|ていめんせき} = ' + rad + ' × ' + rad + ' × 3.14 = ' + D(rad * rad * 3.14) + '。× ' + h + ' = ' + D(V / 100) + '。', key: 'c' + rad + 'h' + h, expr: rad + '*' + rad + '*3.14*' + h });
    } },
    { id: 'hi', title: '{比|ひ}', icon: '⚖️', gen: function (r) {
      var k = r.int(0, 3);
      if (k === 0) { var g = r.int(2, 9), x = r.int(1, 9), y = r.int(1, 9); while (M.gcd(x, y) !== 1 || x === y) { x = r.int(1, 9); y = r.int(1, 9); }
        var A = x * g, B = y * g;
        return pick(r, { q: A + ' : ' + B + ' を {簡単|かんたん}な {比|ひ}に すると？', fig: big(A + ' : ' + B), ans: x + ' : ' + y, wrong: [y + ' : ' + x, (x + 1) + ' : ' + y, x + ' : ' + (y + 1), (A - B > 0 ? A - B : B - A) + ' : ' + g],
          ef: ratioBars(A, B, x, y, g), explain: '{両方|りょうほう}を ' + g + 'で わる。', key: 's' + A + ':' + B, check: { t: 'ratio', a: A, b: B } }); }
      if (k === 1) { var a = r.int(1, 9), b = r.int(1, 9), m = r.int(2, 9); if (a === b) b++;
        return num(r, { q: a + ' : ' + b + ' = ' + (a * m) + ' : □ の □は？', fig: big(a + ' : ' + b + ' = ' + (a * m) + ' : □'), ans: b * m, min: 1, wrong: [b + (a * m - a), a * m * b, b * m + m],
          ef: DG.doubleLine({ label: 'まえの かず', vals: [String(a), String(a * m)] }, { label: 'うしろの かず', vals: [String(b), '？'] }, { pos: [0, 1], times: '×' + m }), explain: a + 'を ' + m + '{倍|ばい}して ' + (a * m) + '。' + b + 'も ' + m + '{倍|ばい}して ' + (b * m) + '。', key: 'e' + a + b + m, check: { t: 'solve', eq: a + '/' + b + ' = ' + (a * m) + '/□' } }); }
      if (k === 2) { var p = r.int(1, 9), q = r.int(1, 9); if (p === q) q++;
        return pick(r, { q: p + ' : ' + q + ' の {比|ひ}の{値|あたい}は？', ans: fhtml(p, q), wrong: [fhtml(q, p), fhtml(p, p + q), fhtml(p + 1, q), String(p * q)],
          ef: DG.flow([p + ' : ' + q, 'まえ ÷ うしろ ＝ ' + p + ' ÷ ' + q, '＝ ' + M.plain(fhtml(p, q))], { lastOk: true }), explain: '{比|ひ}の{値|あたい} = ' + p + ' ÷ ' + q + ' = ' + M.plain(fhtml(p, q)) + '。', key: 'v' + p + ':' + q, check: { t: 'num', expr: p + '/' + q } }); }
      var s = r.int(1, 5), t = r.int(1, 5); if (s === t) t++; var unit = r.int(2, 12), T = (s + t) * unit;
      return num(r, { q: T + 'まいの カードを ' + s + ' : ' + t + ' に {分|わ}けます。' + (t > s ? 'あとの' : 'はじめの') + ' {方|ほう}は {何|なん}まい？', ans: (t > s ? t : s) * unit, min: 1, wrong: [(t > s ? s : t) * unit, T / 2 % 1 ? T - 1 : T / 2, T - unit],
        ef: splitTape(s, t, unit, T), explain: '{全体|ぜんたい}は ' + s + ' + ' + t + ' = ' + (s + t) + '。' + T + ' ÷ ' + (s + t) + ' × ' + (t > s ? t : s) + ' = ' + ((t > s ? t : s) * unit) + '。', key: 'b' + T + s + t, expr: T + '/' + (s + t) + '*' + (t > s ? t : s) });
    } },
    { id: 'hirei', title: '{比例|ひれい}と {反比例|はんぴれい}', icon: '📈', gen: function (r) {
      if (r.chance(0.5)) { var k = r.int(2, 9), x = r.int(5, 12);
        return num(r, { q: 'y は x に {比例|ひれい}します。x が ' + x + ' の とき、y は？', fig: table([['x', 1, 2, 3, 4, x], ['y', k, 2 * k, 3 * k, 4 * k, '□']]), ans: k * x, min: 1, wrong: [k + x, k * x + k, (x - 4) * k + 4],
          ef: DG.xyChart([[0, 0], [12, 12 * k]], 12, 12 * k, { ystep: k * 3, xstep: 2, hl: [x, k * x], hlLabel: 'x=' + x + ' → y=' + k * x, title: 'まっすぐな せん（ひれい）' }), explain: 'y は いつも x の ' + k + '{倍|ばい}（y = ' + k + ' × x）。' + k + ' × ' + x + ' = ' + (k * x) + '。', key: 'p' + k + 'x' + x, expr: k + '*' + x }); }
      var c = r.pick([12, 24, 36, 48, 60]), xs = [1, 2, 3, 4].filter(function (v) { return c % v === 0; }), divs = [];
      for (var i = 5; i <= c; i++) if (c % i === 0) divs.push(i);
      var x2 = r.pick(divs);
      return num(r, { q: 'y は x に {反比例|はんぴれい}します。x が ' + x2 + ' の とき、y は？', fig: table([['x'].concat(xs, [x2]), ['y'].concat(xs.map(function (v) { return c / v; }), ['□'])]), ans: c / x2, min: 1, wrong: [c * x2 > 999 ? c - x2 : c * x2, c / x2 + 1, c - x2],
        ef: invChart(c, x2), explain: 'x × y が いつも ' + c + '（y = ' + c + ' ÷ x）。' + c + ' ÷ ' + x2 + ' = ' + (c / x2) + '。', key: 'i' + c + 'x' + x2, expr: c + '/' + x2 });
    } },
    { id: 'baai', title: '{場合|ばあい}の{数|かず}', icon: '🎲', gen: function (r) {
      var k = r.int(0, 3), n, ans, q, e, ex;
      if (k === 0) { n = r.int(3, 5); ans = fact(n); q = n + '{人|にん}が 1{列|れつ}に ならぶ ならび{方|かた}は {何通|なんとお}り？'; e = Array.from({ length: n }, function (_, i) { return n - i; }).join('*'); ex = n + ' × ' + Array.from({ length: n - 1 }, function (_, i) { return n - 1 - i; }).join(' × ') + ' = ' + ans + '。'; }
      else if (k === 1) { n = r.int(3, 7); ans = n * (n - 1) / 2; q = n + 'チームが どの チームとも 1{回|かい}ずつ {試合|しあい}を します。{全部|ぜんぶ}で {何試合|なんしあい}？'; e = n + '*' + (n - 1) + '/2'; ex = n + ' × ' + (n - 1) + ' ÷ 2 = ' + ans + '（{同|おな}じ くみあわせを 2{回|かい} {数|かぞ}えないように 2で わる）。'; }
      else if (k === 2) { n = r.int(2, 4); ans = Math.pow(2, n); q = 'コインを ' + n + '{回|かい} なげます。{表|おもて}と {裏|うら}の {出方|でかた}は {何通|なんとお}り？'; e = Array(n).fill(2).join('*'); ex = '1{回|かい}ごとに 2{通|とお}り。' + Array(n).fill(2).join(' × ') + ' = ' + ans + '。'; }
      else { n = r.int(3, 6); ans = n * (n - 1); q = n + '{人|にん}の {中|なか}から {班長|はんちょう}と {副班長|ふくはんちょう}を 1{人|ひとり}ずつ {選|えら}びます。{選|えら}び{方|かた}は {何通|なんとお}り？'; e = n + '*' + (n - 1); ex = '{班長|はんちょう}が ' + n + '{通|とお}り、{副班長|ふくはんちょう}が ' + (n - 1) + '{通|とお}り。' + n + ' × ' + (n - 1) + ' = ' + ans + '。'; }
      return num(r, { q: q, ans: ans, unit: '通り', min: 1, wrong: [ans * 2, ans / 2 % 1 ? ans + 2 : ans / 2, n * n, n + n], ef: baaiFig(k, n, ans), explain: ex, key: q, check: { t: 'num', expr: e, unit: '通り' } });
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
        ef: DG.dotPlot(data, Math.min.apply(null, data.concat([1])) , Math.max.apply(null, data.concat([10])), { mark: ans, markLabel: { mean: 'へいきんち', median: 'ちゅうおうち', mode: 'さいひんち' }[kind] + ' ' + ans, hl: kind === 'mode' ? ans : undefined }), explain: kind === 'mean' ? '{合計|ごうけい} ' + sum + ' ÷ ' + n + ' = ' + mean + '。' : kind === 'median' ? '{小|ちい}さい じゅんに ならべると ' + sorted.join('、') + '。まん{中|なか}は ' + median + '。' : 'いちばん {多|おお}く {出|で}てくる {数|かず}は ' + mode + '。',
        key: kind + data.join(','), check: { t: 'stat', kind: kind, data: data, unit: 'さつ' } });
    } },
    { id: 'kakudai', title: '{拡大図|かくだいず}と {縮図|しゅくず}', icon: '🗺️', gen: function (r) {
      var k = r.int(0, 2);
      if (k === 0) { var t = r.int(2, 4), a = r.int(2, 9);
        return num(r, { q: t + '{倍|ばい}の {拡大図|かくだいず}を かきます。もとの {辺|へん}が ' + a + 'cm の とき、{拡大図|かくだいず}の {辺|へん}は？', ans: a * t, unit: 'cm', min: 1, wrong: [a + t, a * t * t, a],
          ef: scaleFig(a, t), explain: '{辺|へん}の {長|なが}さを ' + t + '{倍|ばい}する。' + a + ' × ' + t + ' = ' + (a * t) + '。', key: 'x' + t + a, expr: a + '*' + t }); }
      if (k === 1) { var b = r.int(2, 12) * 2;
        return num(r, { q: F(1, 2) + 'の {縮図|しゅくず}を かきます。もとの {辺|へん}が ' + b + 'cm の とき、{縮図|しゅくず}の {辺|へん}は？', ans: b / 2, unit: 'cm', min: 1, wrong: [b * 2, b - 2, b / 2 + 1],
          ef: scaleFig(b, 0.5), explain: '{辺|へん}の {長|なが}さを ' + F(1, 2) + 'に する。' + b + ' ÷ 2 = ' + (b / 2) + '。', key: 'h' + b, expr: b + '/2' }); }
      var S = r.pick([1000, 2000, 5000, 10000, 25000, 50000]), c = r.int(1, 8), real = c * S / 100;
      return num(r, { q: '{縮尺|しゅくしゃく} 1 : ' + S + ' の {地図|ちず}で ' + c + 'cm の {長|なが}さは、{実際|じっさい}には {何|なん}m？', ans: real, unit: 'm', min: 1, wrong: [real * 10, real / 10, c * S, real * 100],
        ef: DG.doubleLine({ label: 'ちず', vals: ['0', '1cm', c + 'cm'] }, { label: 'ほんとう', vals: ['0', S + 'cm', '？'] }, { pos: [0, 1, c] }), explain: c + 'cm × ' + S + ' = ' + (c * S) + 'cm = ' + real + 'm。', key: 's' + S + 'c' + c, check: { t: 'num', expr: c + '*' + S + '/100', unit: 'm' } });
    } }
  ]);

  /* ================= グラフを よむ（3年 ぼうグラフ・4年 折れ線グラフ・5年 円グラフ／帯グラフ） ================= */
  var BG_SETS = [
    ['すきな くだもの', ['りんご', 'みかん', 'いちご', 'バナナ', 'ぶどう'], '人'],
    ['すきな スポーツ', ['サッカー', 'やきゅう', 'すいえい', 'なわとび', 'ドッジ'], '人'],
    ['すきな きせつ', ['はる', 'なつ', 'あき', 'ふゆ'], '人'],
    ['かって いる ペット', ['いぬ', 'ねこ', 'うさぎ', 'さかな', 'とり'], 'ひき']
  ];
  M.addUnits('math', 3, [{ id: 'bougraph', title: 'ぼうグラフ', icon: '📊', gen: function (r) {
    var set = r.pick(BG_SETS), labels = set[1], unit = set[2], step = r.pick([1, 2]), max = step === 1 ? 10 : 20, vals;
    do { vals = labels.map(function () { return r.int(1, max / step) * step; }); } while (vals.filter(function (v) { return v === Math.max.apply(null, vals); }).length !== 1);
    var data = labels.map(function (l, i) { return { label: l, v: vals[i] }; });
    var fig = DG.barChart(data, { max: max, step: step, unit: unit, title: set[0] });
    var k = r.int(0, 3), i = r.int(0, labels.length - 1), j;
    if (k === 0) {
      var mi = vals.indexOf(Math.max.apply(null, vals));
      return pick(r, { q: '「' + set[0] + '」で いちばん {多|おお}いのは どれ？', fig: fig, ans: labels[mi], wrong: labels.filter(function (_, x) { return x !== mi; }),
        ef: DG.barChart(data, { max: max, step: step, unit: unit, showVals: true, hl: mi }), explain: 'いちばん {高|たか}い ぼうが いちばん {多|おお}い。' + labels[mi] + 'の ' + vals[mi] + unit + '。', key: 'm' + vals.join(','), check: { t: 'shape', name: labels[mi] } });
    }
    if (k === 1) return num(r, { q: '「' + labels[i] + '」は {何|なん}' + unit + '？', fig: fig, ans: vals[i], unit: unit, min: 1, wrong: [vals[i] + step, vals[i] - step, vals[i] + 2 * step, vals[i] - 2 * step],
      ef: DG.barChart(data, { max: max, step: step, unit: unit, showVals: true, hl: i }), explain: 'ぼうの いちばん {上|うえ}から {横|よこ}に {見|み}て、めもりを よむ。1めもりは ' + step + unit + '。', key: 'v' + i + vals.join(','), check: { t: 'num', expr: String(vals[i]), unit: unit } });
    if (k === 2) return num(r, { q: 'この グラフの 1めもりは {何|なん}' + unit + '？', fig: fig, ans: step, unit: unit, min: 1, wrong: [1, 2, 5, 10].filter(function (x) { return x !== step; }),
      ef: DG.barChart(data, { max: max, step: step, unit: unit }), explain: '0から ' + max + 'までを ' + (max / step) + 'つに {分|わ}けて いるので、1めもりは ' + step + unit + '。', key: 's' + step + vals.join(','), check: { t: 'num', expr: String(step), unit: unit } });
    do { j = r.int(0, labels.length - 1); } while (j === i || vals[j] === vals[i]);
    var df = Math.abs(vals[i] - vals[j]);
    return num(r, { q: '「' + labels[i] + '」と「' + labels[j] + '」の ちがいは {何|なん}' + unit + '？', fig: fig, ans: df, unit: unit, min: 1, wrong: [vals[i] + vals[j], df + step, df - step, df + 2 * step],
      ef: DG.barChart(data, { max: max, step: step, unit: unit, showVals: true, hl: i, hl2: j }), explain: Math.max(vals[i], vals[j]) + ' − ' + Math.min(vals[i], vals[j]) + ' = ' + df + '。ぼうの {高|たか}さの ちがいを {見|み}る。', key: 'd' + i + j + vals.join(','), check: { t: 'num', expr: Math.max(vals[i], vals[j]) + '-' + Math.min(vals[i], vals[j]), unit: unit } });
  } }]);

  var MONTHS = ['4月', '5月', '6月', '7月', '8月', '9月'];
  M.addUnits('math', 4, [{ id: 'oresen', title: '{折|お}れ{線|せん}グラフ', icon: '📈', gen: function (r) {
    var inc = r.shuffle([2, 3, 4, 5, 6, 7]).slice(0, 4), v = [r.int(8, 14)];
    inc.forEach(function (d) { v.push(v[v.length - 1] + d); });
    v.push(v[4] - r.int(1, 4));
    var data = MONTHS.map(function (m, i) { return { label: m, v: v[i] }; });
    var opt = { min: 0, max: 40, step: 5, minor: 1, unit: '{度|ど}'.replace(/\{([^|]+)\|[^}]+\}/, '$1'), title: '{気温|きおん}の うつりかわり'.replace(/\{([^|]+)\|[^}]+\}/g, '$1') };
    var fig = DG.lineChart(data, opt), k = r.int(0, 3), seg = function (i) { return MONTHS[i] + '→' + MONTHS[i + 1]; };
    var withOpt = function (o2) { var o = {}; for (var x in opt) o[x] = opt[x]; for (x in o2) o[x] = o2[x]; return o; };
    if (k === 0) { var i = r.int(0, 5);
      return num(r, { q: MONTHS[i] + 'の {気温|きおん}は {何度|なんど}？', fig: fig, ans: v[i], unit: '{度|ど}', min: 0, wrong: [v[i] + 1, v[i] - 1, v[i] + 2, v[i] - 2],
        ef: DG.lineChart(data, withOpt({ hl: i })), explain: MONTHS[i] + 'の {点|てん}から {横|よこ}に {見|み}て めもりを よむ。1めもりは 1{度|ど}。', key: 'v' + i + v.join(','), check: { t: 'num', expr: String(v[i]), unit: '{度|ど}' } }); }
    if (k === 1) return pick(r, { q: '{気温|きおん}が いちばん {高|たか}いのは {何月|なんがつ}？', fig: fig, ans: MONTHS[4], wrong: MONTHS.filter(function (_, x) { return x !== 4; }),
      ef: DG.lineChart(data, withOpt({ hl: 4 })), explain: 'いちばん {上|うえ}に ある {点|てん}を さがす。' + MONTHS[4] + 'の ' + v[4] + '{度|ど}。', key: 'm' + v.join(','), check: { t: 'shape', name: MONTHS[4] } });
    if (k === 2) { var bi = inc.indexOf(Math.max.apply(null, inc));
      return pick(r, { q: '{気温|きおん}の {上|あ}がり{方|かた}が いちばん {大|おお}きいのは？', fig: fig, ans: seg(bi), wrong: [0, 1, 2, 3].filter(function (x) { return x !== bi; }).map(seg), wide: true,
        ef: DG.lineChart(data, withOpt({ hlSeg: bi })), explain: '{線|せん}の かたむきが いちばん {急|きゅう}な ところ。' + seg(bi) + 'で ' + inc[bi] + '{度|ど} {上|あ}がった。', key: 'g' + v.join(','), check: { t: 'shape', name: seg(bi) } }); }
    return pick(r, { q: '{気温|きおん}が {下|さ}がって いるのは どこ？', fig: fig, ans: seg(4), wrong: [0, 1, 2, 3].map(seg), wide: true,
      ef: DG.lineChart(data, withOpt({ hlSeg: 4 })), explain: '{線|せん}が {右下|みぎした}に さがって いる ところ。' + seg(4) + 'で ' + (v[4] - v[5]) + '{度|ど} {下|さ}がった。', key: 'd' + v.join(','), check: { t: 'shape', name: seg(4) } });
  } }]);

  var EG_SETS = [
    ['すきな きゅうしょく', ['カレー', 'あげパン', 'ラーメン', 'やきそば']],
    ['すきな あそび', ['おにごっこ', 'ボール', 'なわとび', 'ゲーム']],
    ['つうがくの しかた', ['あるき', 'じてんしゃ', 'バス', 'でんしゃ']]
  ];
  M.addUnits('math', 5, [{ id: 'enguraph', title: '{円|えん}グラフ・{帯|おび}グラフ', icon: '🥧', gen: function (r) {
    var set = r.pick(EG_SETS), ps;
    do { ps = [r.int(6, 9), r.int(3, 6), r.int(2, 4), r.int(1, 3)].map(function (x) { return x * 5; }); } while (!(ps[0] > ps[1] && ps[1] > ps[2] && ps[2] > ps[3]) || ps.reduce(function (a, b) { return a + b; }, 0) > 95);
    var other = 100 - ps.reduce(function (a, b) { return a + b; }, 0);
    var data = set[1].map(function (l, i) { return { label: l, p: ps[i] }; }).concat([{ label: 'その{他|た}'.replace(/\{([^|]+)\|[^}]+\}/, '$1'), p: other }]);
    var pie = r.chance(0.5), chart = function (o) { return pie ? DG.pieChart(data, o) : DG.bandChart(data, o); };
    var fig = chart({ title: set[0] }), k = r.int(0, 2), i = r.int(0, 3);
    if (k === 0) return pick(r, { q: '「' + set[0] + '」で いちばん {多|おお}いのは？', fig: fig, ans: set[1][0], wrong: set[1].slice(1),
      ef: chart({ hl: 0, title: set[0] }), explain: (pie ? 'いちばん {大|おお}きい おうぎ' : 'いちばん {長|なが}い {部分|ぶぶん}') + 'が いちばん {多|おお}い。' + set[1][0] + 'の ' + ps[0] + '%。', key: 'm' + ps.join(','), check: { t: 'shape', name: set[1][0] } });
    if (k === 1) return num(r, { q: '「' + set[1][i] + '」は {全体|ぜんたい}の {何|なん}%？', fig: fig, ans: ps[i], unit: '%', min: 1, wrong: [ps[i] + 5, ps[i] - 5, ps[i] + 10, 100 - ps[i]],
      ef: chart({ hl: i, title: set[0] }), explain: (pie ? '{円|えん}' : '{帯|おび}') + 'の {全体|ぜんたい}が 100%。めもりを よむと ' + ps[i] + '%。', key: 'p' + i + ps.join(','), check: { t: 'num', expr: String(ps[i]), unit: '%' } });
    var N = r.pick([20, 40, 60, 80, 100, 200]), cnt = N * ps[i] / 100;
    return num(r, { q: '{全体|ぜんたい}が ' + N + '{人|にん}の とき、「' + set[1][i] + '」は {何人|なんにん}？', fig: fig, ans: cnt, unit: '{人|にん}', min: 1, wrong: [ps[i], cnt + N / 20, cnt * 2, N - cnt].filter(function (x) { return x % 1 === 0; }),
      ef: DG.doubleLine({ label: 'にんずう', vals: ['0', '？人', N + '人'] }, { label: 'わりあい', vals: ['0%', ps[i] + '%', '100%'] }, { pos: [0, ps[i], 100] }),
      explain: N + ' × ' + D(ps[i] / 100) + ' = ' + cnt + '。（' + ps[i] + '% は ' + D(ps[i] / 100) + '）', key: 'n' + N + i + ps.join(','), check: { t: 'num', expr: N + '*' + ps[i] + '/100', unit: '{人|にん}' } });
  } }]);

})();
