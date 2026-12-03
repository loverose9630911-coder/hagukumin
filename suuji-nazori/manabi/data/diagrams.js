/* まなびのもり 解説の図（SVG）
 * ことばだけでなく、矢印・線・色で「どこから どこへ」「何と何が つながるか」を見せる部品。
 * はじめて見る子どもにも わかるように、図の中の文字は ひらがな中心・短く。
 * すべて文字列（SVG/HTML）を返す。答えたあとの パネル（explainFig）や 問題の図（fig）に入れる。 */
(function () {
  'use strict';
  var M = window.MANABI = window.MANABI || {};
  var D = M.dg = {};
  var uid = 0;
  var C = { blue: '#2F78C4', light: '#DDEEFF', orange: '#E4572E', green: '#2DB36F', yellow: '#FFB703', pink: '#EE6FA0',
    ink: '#2B3445', sub: '#5E6B80', line: '#B8C4D6', paper: '#FFFFFF', lgreen: '#E5F8EE', lorange: '#FFE8DE', lyellow: '#FFF4D1' };
  D.C = C;

  // viewBox の大きさで描き、画面幅に合わせて ちぢむ。body の中の MK は 矢印の印の id に置きかわる
  D.svg = function (w, h, body, cls) {
    var id = 'mk' + (++uid);
    var defs = '<defs>' +
      ['ink', 'orange', 'blue', 'green', 'pink'].map(function (k) {
        return '<marker id="' + id + k + '" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">' +
          '<path d="M0,0 L10,5 L0,10 z" fill="' + C[k] + '"/></marker>';
      }).join('') + '</defs>';
    return '<svg class="dg ' + (cls || '') + '" viewBox="0 0 ' + w + ' ' + h + '" width="' + w + '" height="' + h + '" role="img">' + defs +
      body.replace(/MK(ink|orange|blue|green|pink)/g, id + '$1') + '</svg>';
  };
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'); }
  D.t = function (x, y, s, o) {
    o = o || {};
    return '<text x="' + x + '" y="' + y + '" text-anchor="' + (o.a || 'middle') + '" font-size="' + (o.fs || 16) + '" font-weight="' + (o.fw || 700) +
      '" fill="' + (o.c || C.ink) + '"' + (o.dy ? ' dominant-baseline="middle"' : '') + (o.halo ? ' stroke="#fff" stroke-width="4" stroke-linejoin="round" paint-order="stroke"' : '') + '>' + esc(s) + '</text>';
  };
  var T = D.t;
  // 矢印（まっすぐ）。color: ink/orange/blue/green/pink
  D.arrow = function (x1, y1, x2, y2, color, w) {
    color = color || 'ink';
    return '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="' + C[color] + '" stroke-width="' + (w || 2.5) +
      '" marker-end="url(#MK' + color + ')"/>';
  };
  // 矢印（山なり）。数直線の「ジャンプ」などに使う
  D.arc = function (x1, x2, y, hgt, color, label, up) {
    color = color || 'orange';
    var mx = (x1 + x2) / 2, cy = up === false ? y + hgt : y - hgt;
    return '<path d="M' + x1 + ' ' + y + ' Q ' + mx + ' ' + cy + ' ' + x2 + ' ' + y + '" fill="none" stroke="' + C[color] + '" stroke-width="2.5" marker-end="url(#MK' + color + ')"/>' +
      (label !== undefined ? T(mx, up === false ? y + hgt / 2 + 18 : y - hgt / 2 - 6, label, { c: C[color], fs: 15 }) : '');
  };
  D.box = function (x, y, w, h, fill, stroke, r) {
    return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + (r === undefined ? 8 : r) + '" fill="' + (fill || C.paper) + '" stroke="' + (stroke || C.blue) + '" stroke-width="2"/>';
  };
  function fmt(v) { return String(+(+v).toFixed(4)); }

  /* ---------- 数直線（たし算・ひき算・小数・がい数・倍数） ----------
   * o = { min, max, step, labelEvery, marks: [{v, c, label}], jumps: [{from, to, label, c}], w } */
  D.numberLine = function (o) {
    var hasJ = o.jumps && o.jumps.length, W = o.w || 330, pad = 22, y = hasJ ? 92 : 50, H = y + (hasJ && (o.marks || []).some(function (m) { return m.label; }) ? 58 : 42);
    var span = o.max - o.min, sx = function (v) { return pad + (v - o.min) / span * (W - pad * 2); };
    var b = '<line x1="' + (pad - 8) + '" y1="' + y + '" x2="' + (W - pad + 10) + '" y2="' + y + '" stroke="' + C.ink + '" stroke-width="2.5" marker-end="url(#MKink)"/>';
    var n = Math.round(span / o.step), every = o.labelEvery || 1;
    var thin = n > 40 && every % 2 === 0 ? every / 2 : 1; // 目もりが こみすぎる ときは 半分の ところだけ
    for (var i = 0; i <= n; i++) {
      if (i % thin) continue;
      var v = o.min + i * o.step, x = sx(v), big = i % every === 0;
      b += '<line x1="' + x + '" y1="' + (y - (big ? 8 : 5)) + '" x2="' + x + '" y2="' + (y + (big ? 8 : 5)) + '" stroke="' + C.ink + '" stroke-width="' + (big ? 2 : 1.2) + '"/>';
      if (big) b += T(x, y + 26, fmt(v), { fs: 13, c: C.sub });
    }
    // しるしの 文字：矢印（ジャンプ）が ある ときは 線の 下に。2つが 近い ときは 左右に ずらす
    var ms = (o.marks || []).map(function (m) { return { m: m, x: sx(m.v) }; }).sort(function (a, c) { return a.x - c.x; });
    var close = ms.length === 2 && ms[1].x - ms[0].x < 56;
    ms.forEach(function (it, k) {
      var m = it.m, x = it.x;
      b += '<circle cx="' + x + '" cy="' + y + '" r="7" fill="' + (m.c || C.orange) + '"/>';
      if (m.label) {
        // 文字が 図の 外に 出ないように 左右を おさえる
        var lw = tw(String(m.label), 14), a = close ? (k ? 'start' : 'end') : 'middle', lx = close ? x + (k ? 3 : -3) : x;
        if (a === 'middle') lx = Math.max(lw / 2 + 3, Math.min(W - lw / 2 - 3, lx));
        else if (a === 'end') lx = Math.max(lw + 3, lx);
        else lx = Math.min(W - lw - 3, lx);
        b += T(lx, hasJ ? y + 48 : y - 14, m.label, { fs: 14, c: m.c || C.orange, a: a, halo: true });
      }
    });
    (o.jumps || []).forEach(function (j, k) {
      var x1 = sx(j.from), x2 = sx(j.to);
      var hj = Math.min(70, 26 + Math.abs(x2 - x1) * 0.35), col = j.c || (k ? 'blue' : 'orange');
      b += D.arc(x1, x2, y - 4, hj, col);
      if (j.label !== undefined) { var jw = tw(String(j.label), 15); b += T(Math.max(jw / 2 + 3, Math.min(W - jw / 2 - 3, (x1 + x2) / 2)), y - 4 - hj / 2 - 6, j.label, { c: C[col], fs: 15, halo: true }); }
    });
    return D.svg(W, H, b);
  };

  /* ---------- さくらんぼ図：上の数を 2つに わける／2つを あわせる ---------- */
  D.cherry = function (top, left, right, o) {
    o = o || {};
    var b = '<circle cx="110" cy="30" r="24" fill="' + C.lyellow + '" stroke="' + C.yellow + '" stroke-width="3"/>' + T(110, 37, top, { fs: 22 }) +
      '<line x1="98" y1="52" x2="62" y2="92" stroke="' + C.green + '" stroke-width="4"/><line x1="122" y1="52" x2="158" y2="92" stroke="' + C.green + '" stroke-width="4"/>' +
      '<circle cx="56" cy="112" r="24" fill="#FFDCDC" stroke="#E25555" stroke-width="3"/>' + T(56, 119, left, { fs: 22 }) +
      '<circle cx="164" cy="112" r="24" fill="#FFDCDC" stroke="#E25555" stroke-width="3"/>' + T(164, 119, right, { fs: 22, c: right === '？' ? C.orange : C.ink });
    if (o.caption) b += T(110, 160, o.caption, { fs: 15, c: C.sub });
    return D.svg(220, o.caption ? 172 : 145, b);
  };

  /* ---------- くりあがり：a + b → b を (10-a) と のこりに わけて 10 を つくる ---------- */
  D.makeTen = function (a, b) {
    var need = 10 - a, rest = b - need;
    var g = T(60, 34, a, { fs: 30 }) + T(100, 34, '+', { fs: 28 }) + T(140, 34, b, { fs: 30 }) + T(180, 34, '=', { fs: 28 }) + T(222, 34, a + b, { fs: 30, c: C.orange }) +
      '<line x1="134" y1="44" x2="112" y2="70" stroke="' + C.green + '" stroke-width="3"/><line x1="146" y1="44" x2="168" y2="70" stroke="' + C.green + '" stroke-width="3"/>' +
      '<circle cx="108" cy="88" r="18" fill="#FFDCDC" stroke="#E25555" stroke-width="2.5"/>' + T(108, 95, need, { fs: 20 }) +
      '<circle cx="172" cy="88" r="18" fill="#FFDCDC" stroke="#E25555" stroke-width="2.5"/>' + T(172, 95, rest, { fs: 20 }) +
      // a と need を あわせて 10
      '<path d="M60 46 Q 70 128 100 104" fill="none" stroke="' + C.orange + '" stroke-width="2.5" marker-end="url(#MKorange)"/>' +
      D.box(40, 124, 120, 34, C.lorange, C.orange) + T(100, 147, a + ' と ' + need + ' で 10', { fs: 16, c: C.orange }) +
      D.arrow(162, 141, 196, 141, 'blue') +
      D.box(198, 124, 120, 34, C.light, C.blue) + T(258, 147, '10 と ' + rest + ' で ' + (a + b), { fs: 16, c: C.blue }) +
      D.arrow(258, 122, 228, 46, 'blue');
    return D.svg(330, 168, g);
  };
  /* ---------- くりさがり：a − b → a を 10 と のこりに わけて 10 から ひく ---------- */
  D.takeFromTen = function (a, b) {
    var o = a - 10, r = 10 - b;
    var g = T(60, 34, a, { fs: 30 }) + T(100, 34, '−', { fs: 28 }) + T(140, 34, b, { fs: 30 }) + T(180, 34, '=', { fs: 28 }) + T(222, 34, a - b, { fs: 30, c: C.orange }) +
      '<line x1="54" y1="44" x2="34" y2="70" stroke="' + C.green + '" stroke-width="3"/><line x1="66" y1="44" x2="86" y2="70" stroke="' + C.green + '" stroke-width="3"/>' +
      '<circle cx="30" cy="88" r="18" fill="#FFDCDC" stroke="#E25555" stroke-width="2.5"/>' + T(30, 95, 10, { fs: 18 }) +
      '<circle cx="90" cy="88" r="18" fill="#FFDCDC" stroke="#E25555" stroke-width="2.5"/>' + T(90, 95, o, { fs: 20 }) +
      D.arrow(30, 108, 70, 126, 'orange') +
      D.box(20, 126, 128, 34, C.lorange, C.orange) + T(84, 149, '10 − ' + b + ' = ' + r, { fs: 16, c: C.orange }) +
      D.arrow(150, 143, 182, 143, 'blue') +
      D.box(184, 126, 136, 34, C.light, C.blue) + T(252, 149, r + ' と ' + o + ' で ' + (a - b), { fs: 16, c: C.blue }) +
      D.arrow(252, 124, 226, 46, 'blue');
    return D.svg(330, 170, g);
  };

  /* ---------- テープ図：parts = [{v, label, c, q}]（q:true は わからない数）、total = {label} ---------- */
  D.tape = function (parts, total, o) {
    o = o || {};
    var W = 320, x0 = 10, w = W - 20, sum = parts.reduce(function (s, p) { return s + (p.size || 1); }, 0), x = x0, b = '';
    var y = total ? 44 : 14;
    if (total) {
      b += '<path d="M' + x0 + ' 34 Q ' + x0 + ' 22 ' + (x0 + 12) + ' 22 L ' + (x0 + w / 2 - 10) + ' 22 Q ' + (x0 + w / 2) + ' 22 ' + (x0 + w / 2) + ' 12 Q ' + (x0 + w / 2) + ' 22 ' + (x0 + w / 2 + 10) + ' 22 L ' + (x0 + w - 12) + ' 22 Q ' + (x0 + w) + ' 22 ' + (x0 + w) + ' 34" fill="none" stroke="' + C.sub + '" stroke-width="2"/>';
      b += T(x0 + w / 2, 10, total.label, { fs: 15, c: total.q ? C.orange : C.ink, dy: true });
    }
    var below = 0;
    parts.forEach(function (p) {
      var pw = w * (p.size || 1) / sum, fs = p.label.length > 6 ? 13 : 16;
      b += '<rect x="' + x + '" y="' + y + '" width="' + pw + '" height="38" fill="' + (p.q ? C.lorange : (p.c || C.light)) + '" stroke="' + (p.q ? C.orange : C.blue) + '" stroke-width="2"' + (p.q ? ' stroke-dasharray="6 4"' : '') + '/>';
      if (tw(p.label, fs) <= pw - 4) b += T(x + pw / 2, y + 25, p.label, { fs: fs, c: p.q ? C.orange : C.ink });
      else { // 部分が せまい ときは 下に 出して 線で つなぐ
        var cx = Math.min(W - 6 - tw(p.label, 14) / 2, Math.max(6 + tw(p.label, 14) / 2, x + pw / 2));
        b += '<line x1="' + (x + pw / 2) + '" y1="' + (y + 38) + '" x2="' + cx + '" y2="' + (y + 46) + '" stroke="' + C.sub + '" stroke-width="1.5"/>' + T(cx, y + 60, p.label, { fs: 14, c: p.q ? C.orange : C.ink });
        below = 22;
      }
      x += pw;
    });
    if (o.note) b += T(W / 2, y + 64 + below, o.note, { fs: 14, c: C.sub });
    return D.svg(W, y + (o.note ? 74 : 48) + below, b);
  };

  /* ---------- 2本の数直線（割合・速さ・比例）：top/bottom = {label, vals:[...]}、q は ？の位置 ---------- */
  D.doubleLine = function (top, bottom, o) {
    o = o || {};
    var W = 330, n = top.vals.length;
    var pos = o.pos || top.vals.map(function (_, i) { return i; });
    var maxv = Math.max.apply(null, pos);
    // 左の 名前（みちのり など）が 線に かからないように、線の はじまりを ずらす
    var x0 = Math.max(70, 14 + Math.max(tw(top.label, 13), tw(bottom.label, 13))), x1 = W - 16;
    var oy = o.times ? 30 : 0, H = 140 + oy * 2;
    var yT = 44 + oy, yB = 100 + oy;
    var sx = function (p) { return x0 + p / (maxv || 1) * (x1 - x0 - 10); };
    var b = T(6, yT + 5, top.label, { a: 'start', fs: 13, c: C.blue }) + T(6, yB + 5, bottom.label, { a: 'start', fs: 13, c: C.green });
    b += '<line x1="' + x0 + '" y1="' + yT + '" x2="' + x1 + '" y2="' + yT + '" stroke="' + C.blue + '" stroke-width="2.5"/><line x1="' + x0 + '" y1="' + yB + '" x2="' + x1 + '" y2="' + yB + '" stroke="' + C.green + '" stroke-width="2.5"/>';
    // ちかい めもりの 数字が かさならないように 左右に よける
    function place(vals) {
      var xs = pos.map(sx), w = vals.map(function (v) { return tw(String(v), 15) * 1.12 + 10; }), lx = xs.slice();
      for (var it = 0; it < 6; it++) {
        for (var i = 1; i < n; i++) {
          var need = (w[i - 1] + w[i]) / 2 - (lx[i] - lx[i - 1]);
          if (need > 0) { lx[i - 1] -= need / 2; lx[i] += need / 2; }
        }
        for (var j = 0; j < n; j++) lx[j] = Math.max(x0 - 18 + w[j] / 2, Math.min(W - 2 - w[j] / 2, lx[j]));
      }
      return lx;
    }
    var lt = place(top.vals), lb = place(bottom.vals);
    for (var i = 0; i < n; i++) {
      var x = sx(pos[i]);
      b += '<line x1="' + x + '" y1="' + (yT - 8) + '" x2="' + x + '" y2="' + (yT + 8) + '" stroke="' + C.blue + '" stroke-width="2"/><line x1="' + x + '" y1="' + (yB - 8) + '" x2="' + x + '" y2="' + (yB + 8) + '" stroke="' + C.green + '" stroke-width="2"/>';
      b += '<line x1="' + x + '" y1="' + (yT + 10) + '" x2="' + x + '" y2="' + (yB - 10) + '" stroke="' + C.line + '" stroke-width="1.5" stroke-dasharray="4 4"/>';
      var tv = top.vals[i], bv = bottom.vals[i];
      if (Math.abs(lt[i] - x) > 6) b += '<line x1="' + x + '" y1="' + (yT - 9) + '" x2="' + lt[i] + '" y2="' + (yT - 13) + '" stroke="' + C.sub + '" stroke-width="1"/>';
      if (Math.abs(lb[i] - x) > 6) b += '<line x1="' + x + '" y1="' + (yB + 9) + '" x2="' + lb[i] + '" y2="' + (yB + 14) + '" stroke="' + C.sub + '" stroke-width="1"/>';
      b += T(lt[i], yT - 16, tv, { fs: 15, c: tv === '？' || /^？/.test(tv) ? C.orange : C.blue }) + T(lb[i], yB + 28, bv, { fs: 15, c: bv === '？' || /^？/.test(bv) ? C.orange : C.green });
    }
    if (o.times) {
      // ×〇・÷〇 の やじるしを 上の線にも 下の線にも かいて「どちらも おなじだけ ふえる（へる）」を 見せる
      var from = o.from !== undefined ? o.from : (n > 2 ? 1 : 0), to = n - 1;
      if (/^÷/.test(o.times)) { var tmp = from; from = to; to = tmp; }
      var xa = sx(pos[from]), xb = sx(pos[to]), d = xb > xa ? 6 : -6;
      b += D.arc(xa + d, xb - d, yT - 34, 14, 'orange', o.times) + D.arc(xa + d, xb - d, yB + 36, 14, 'orange', o.times, false);
    }
    return D.svg(W, H, b);
  };

  /* ---------- 分数のテープ：d こに わけて n こ ぬる ---------- */
  D.fracBar = function (n, d, o) {
    o = o || {};
    var W = 300, x0 = 10, w = W - 20, y = 8, h = 34, b = '';
    for (var i = 0; i < d; i++) {
      b += '<rect x="' + (x0 + w * i / d) + '" y="' + y + '" width="' + (w / d) + '" height="' + h + '" fill="' + (i < n ? (o.c || C.yellow) : '#fff') + '" stroke="' + C.blue + '" stroke-width="2"/>';
    }
    if (o.label) b += T(W / 2, y + h + 22, o.label, { fs: 15, c: C.sub });
    return D.svg(W, y + h + (o.label ? 30 : 10), b);
  };
  /* 分数のテープを 何本か ならべて くらべる（通分・たし算）。rows = [{n, d, label, c}] */
  D.fracBars = function (rows) {
    var W = 330, x0 = 74, w = W - x0 - 8, b = '';
    rows.forEach(function (r, k) {
      var y = 8 + k * 46;
      b += T(4, y + 23, r.label, { a: 'start', fs: 15 });
      for (var i = 0; i < r.d; i++) b += '<rect x="' + (x0 + w * i / r.d) + '" y="' + y + '" width="' + (w / r.d) + '" height="30" fill="' + (i < r.n ? (r.c || C.yellow) : '#fff') + '" stroke="' + C.blue + '" stroke-width="1.6"/>';
    });
    return D.svg(W, rows.length * 46 + 6, b);
  };

  /* ---------- 方眼（面積）：w × h の 1cm² の ます ---------- */
  D.areaGrid = function (w, h, o) {
    o = o || {};
    var cell = Math.min(22, Math.floor(256 / Math.max(w, 1)), Math.floor(150 / Math.max(h, 1))), x0 = 58, y0 = 30, b = '';
    for (var r = 0; r < h; r++) for (var c = 0; c < w; c++) {
      b += '<rect x="' + (x0 + c * cell) + '" y="' + (y0 + r * cell) + '" width="' + cell + '" height="' + cell + '" fill="' + ((r + c) % 2 ? C.light : '#EEF6FF') + '" stroke="' + C.blue + '" stroke-width="1"/>';
    }
    var W = x0 + w * cell, H = y0 + h * cell;
    b += D.arrow(x0, 18, W, 18, 'orange') + D.arrow(W, 18, x0, 18, 'orange') + T((x0 + W) / 2, 13, o.wl || (w + 'cm'), { fs: 14, c: C.orange });
    b += D.arrow(46, y0, 46, H, 'green') + D.arrow(46, H, 46, y0, 'green') + T(22, (y0 + H) / 2 + 5, o.hl || (h + 'cm'), { fs: 13, c: C.green });
    var SW = Math.max(W + 12, 330);
    if (o.note) b += T(SW / 2, H + 22, o.note, { fs: tw(o.note, 14) > SW - 10 ? 12 : 14, c: C.sub });
    return D.svg(SW, H + (o.note ? 32 : 10), b);
  };

  /* ---------- まとまり（かけ算・わり算）：groups こ の まとまりに n こずつ。left は あまり ---------- */
  D.groups = function (groups, n, o) {
    o = o || {};
    var per = Math.min(groups, 5), rows = Math.ceil(groups / per), cols = n <= 4 ? n : (n <= 6 ? 3 : (n <= 9 ? 3 : 5));
    var r = 7, gap = 4, gw = cols * (r * 2 + gap) + 12, gh = Math.ceil(n / cols) * (r * 2 + gap) + 12;
    var W = Math.max(300, per * (gw + 8) + 10), b = '';
    for (var g = 0; g < groups; g++) {
      var gx = 6 + (g % per) * (gw + 8), gy = 6 + Math.floor(g / per) * (gh + 22);
      b += '<rect x="' + gx + '" y="' + gy + '" width="' + gw + '" height="' + gh + '" rx="12" fill="' + C.lyellow + '" stroke="' + C.yellow + '" stroke-width="2"/>';
      for (var i = 0; i < n; i++) {
        b += '<circle cx="' + (gx + 8 + r + (i % cols) * (r * 2 + gap)) + '" cy="' + (gy + 8 + r + Math.floor(i / cols) * (r * 2 + gap)) + '" r="' + r + '" fill="' + (o.c || C.orange) + '"/>';
      }
      if (o.count) b += T(gx + gw / 2, gy + gh + 16, o.count(g), { fs: 13, c: C.blue });
    }
    var y = 6 + rows * (gh + 22);
    if (o.left) {
      for (var j = 0; j < o.left; j++) b += '<circle cx="' + (16 + j * 18) + '" cy="' + (y + 10) + '" r="' + r + '" fill="#BBB"/>';
      b += T(24 + o.left * 18, y + 15, '← あまり ' + o.left, { a: 'start', fs: 14, c: C.sub });
      y += 26;
    }
    return D.svg(W, y + 4, b);
  };

  /* ---------- 位取りの表：cols = ['千','百','十','一']、digits = [..]、arrow:'left'（10倍）など ---------- */
  D.placeValue = function (cols, digits, o) {
    o = o || {};
    var cw = Math.min(56, Math.floor(300 / cols.length)), W = cols.length * cw + 20, b = '';
    cols.forEach(function (c, i) {
      var x = 10 + i * cw;
      b += '<rect x="' + x + '" y="6" width="' + cw + '" height="26" fill="' + C.light + '" stroke="' + C.blue + '" stroke-width="1.5"/>' + T(x + cw / 2, 24, c, { fs: 13 });
      b += '<rect x="' + x + '" y="32" width="' + cw + '" height="40" fill="#fff" stroke="' + C.blue + '" stroke-width="1.5"/>';
      if (digits[i] !== undefined && digits[i] !== '') b += T(x + cw / 2, 61, digits[i], { fs: 24, c: o.hl === i ? C.orange : C.ink });
      if (o.below && o.below[i] !== undefined && o.below[i] !== '') b += T(x + cw / 2, 110, o.below[i], { fs: 22, c: C.orange });
    });
    var H = 80;
    if (o.below) {
      b += '<line x1="10" y1="88" x2="' + (W - 10) + '" y2="88" stroke="' + C.line + '" stroke-dasharray="4 4"/>';
      b += T(W / 2, 134, o.belowLabel || '', { fs: 14, c: C.orange });
      H = 142;
    }
    return D.svg(W, H, b);
  };

  /* ---------- 計算の じゅんばん などの 流れ：steps = ['…', '…']（上から下へ 矢印） ---------- */
  D.flow = function (steps, o) {
    o = o || {};
    var W = 320, bh = 34, gap = 22, b = '';
    steps.forEach(function (s, i) {
      var y = 6 + i * (bh + gap), hl = o.hl === i;
      b += D.box(20, y, W - 40, bh, hl ? C.lorange : (i === steps.length - 1 && o.lastOk ? C.lgreen : C.light), hl ? C.orange : (i === steps.length - 1 && o.lastOk ? C.green : C.blue));
      b += T(W / 2, y + 23, s, { fs: s.length > 18 ? 13 : 15 });
      if (i < steps.length - 1) b += D.arrow(W / 2, y + bh + 2, W / 2, y + bh + gap - 2, 'ink');
      if (o.side && o.side[i]) b += T(W - 14, y + bh + gap / 2 + 5, o.side[i], { a: 'end', fs: 12, c: C.orange });
    });
    return D.svg(W, steps.length * (bh + gap) - gap + 12, b);
  };

  /* ---------- グラフ ---------- */
  // ぼうグラフ：data = [{label, v}]、unit、max、step、hl（ちゅうもくする ぼう）
  D.barChart = function (data, o) {
    o = o || {};
    var hasAvg = o.avg !== undefined;
    // 「ならすと」の 札は グラフの 右の 外に おいて、ぼうの 数字と かさならないように する
    var W = 330, H = 210, x0 = 40, y0 = 20, y1 = 170, PR = hasAvg ? W - 76 : W - 6, max = o.max, step = o.step, b = '', vl = '';
    var slot = (PR - x0 - 8) / data.length, bw = Math.min(42, slot - 10);
    for (var v = 0; v <= max; v += step) {
      var y = y1 - v / max * (y1 - y0);
      b += '<line x1="' + x0 + '" y1="' + y + '" x2="' + PR + '" y2="' + y + '" stroke="' + (v ? '#E3E8F0' : C.ink) + '" stroke-width="' + (v ? 1 : 2) + '"/>' + T(x0 - 6, y + 4, v, { a: 'end', fs: 11, c: C.sub });
    }
    data.forEach(function (d, i) {
      var x = x0 + 4 + i * slot + (slot - bw) / 2, h = d.v / max * (y1 - y0);
      var hl = o.hl === i || o.hl2 === i;
      b += '<rect x="' + x + '" y="' + (y1 - h) + '" width="' + bw + '" height="' + h + '" rx="3" fill="' + (hl ? C.orange : C.blue) + '"/>';
      b += T(x + bw / 2, y1 + 16, d.label, { fs: tw(String(d.label), 12) > slot ? 10 : 12 });
      if (o.showVals) vl += T(x + bw / 2, y1 - h - 5, d.v, { fs: 12, c: hl ? C.orange : C.blue, halo: hasAvg });
    });
    if (hasAvg) {
      var ya = y1 - o.avg / max * (y1 - y0);
      b += '<line x1="' + x0 + '" y1="' + ya + '" x2="' + (PR + 6) + '" y2="' + ya + '" stroke="' + C.orange + '" stroke-width="2.5" stroke-dasharray="8 5"/>' +
        '<rect x="' + (PR + 6) + '" y="' + (ya - 20) + '" width="' + (W - PR - 8) + '" height="40" rx="7" fill="#fff" stroke="' + C.orange + '" stroke-width="2"/>' +
        T((PR + W - 2) / 2, ya - 4, 'ならすと', { fs: 12, c: C.orange }) + T((PR + W - 2) / 2, ya + 14, o.avg, { fs: 16, c: C.orange });
    }
    b += vl;
    if (o.unit) b += T(6, 12, '（' + o.unit + '）', { a: 'start', fs: 11, c: C.sub });
    if (o.title) b += T(W / 2, H - 6, o.title, { fs: 13, c: C.sub });
    return D.svg(W, H, b);
  };
  // 折れ線グラフ：data = [{label, v}]
  D.lineChart = function (data, o) {
    o = o || {};
    var W = 330, H = 210, x0 = 40, y0 = 20, y1 = 170, max = o.max, min = o.min || 0, step = o.step, b = '', pts = [];
    if (o.minor) for (var mv = min; mv <= max; mv += o.minor) {
      var my = y1 - (mv - min) / (max - min) * (y1 - y0);
      b += '<line x1="' + x0 + '" y1="' + my + '" x2="' + (W - 6) + '" y2="' + my + '" stroke="#F0F3F7" stroke-width="1"/>';
    }
    for (var v = min; v <= max; v += step) {
      var y = y1 - (v - min) / (max - min) * (y1 - y0);
      b += '<line x1="' + x0 + '" y1="' + y + '" x2="' + (W - 6) + '" y2="' + y + '" stroke="' + (v === min ? C.ink : '#E3E8F0') + '" stroke-width="' + (v === min ? 2 : 1) + '"/>' + T(x0 - 6, y + 4, v, { a: 'end', fs: 11, c: C.sub });
    }
    var dx = (W - x0 - 24) / (data.length - 1);
    data.forEach(function (d, i) {
      var x = x0 + 10 + i * dx, y = y1 - (d.v - min) / (max - min) * (y1 - y0);
      pts.push([x, y]);
      b += T(x, y1 + 16, d.label, { fs: 11 });
    });
    if (o.hlSeg !== undefined) {
      var a = pts[o.hlSeg], c = pts[o.hlSeg + 1];
      b += '<line x1="' + a[0] + '" y1="' + a[1] + '" x2="' + c[0] + '" y2="' + c[1] + '" stroke="' + C.orange + '" stroke-width="9" stroke-linecap="round" opacity="0.35"/>';
    }
    b += '<polyline points="' + pts.map(function (p) { return p[0] + ',' + p[1]; }).join(' ') + '" fill="none" stroke="' + C.blue + '" stroke-width="3"/>';
    pts.forEach(function (p, i) { b += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="4.5" fill="' + (o.hl === i ? C.orange : C.blue) + '"/>'; });
    if (o.unit) b += T(6, 12, '（' + o.unit + '）', { a: 'start', fs: 11, c: C.sub });
    if (o.title) b += T(W / 2, H - 6, o.title, { fs: 13, c: C.sub });
    return D.svg(W, H, b);
  };
  D.xyChart = function (pts, xmax, ymax, o) {
    o = o || {};
    var W = 330, H = 220, x0 = 40, y0 = 16, x1 = W - 14, y1 = 180, b = '';
    var sx = function (x) { return x0 + x / xmax * (x1 - x0); }, sy = function (y) { return y1 - y / ymax * (y1 - y0); };
    var xs = o.xstep || 1, ys = o.ystep || 1;
    for (var gx = 0; gx <= xmax; gx += xs) b += '<line x1="' + sx(gx) + '" y1="' + y0 + '" x2="' + sx(gx) + '" y2="' + y1 + '" stroke="#EEF1F5"/>' + T(sx(gx), y1 + 16, gx, { fs: 11, c: C.sub });
    for (var gy = 0; gy <= ymax; gy += ys) b += '<line x1="' + x0 + '" y1="' + sy(gy) + '" x2="' + x1 + '" y2="' + sy(gy) + '" stroke="#EEF1F5"/>' + T(x0 - 6, sy(gy) + 4, gy, { a: 'end', fs: 11, c: C.sub });
    b += D.arrow(x0, y1, x1 + 6, y1, 'ink', 2) + D.arrow(x0, y1, x0, y0 - 6, 'ink', 2) + T(x1 + 4, y1 - 6, 'x', { fs: 14 }) + T(x0 + 10, y0 + 2, 'y', { fs: 14 });
    b += '<polyline points="' + pts.map(function (p) { return sx(p[0]).toFixed(1) + ',' + sy(p[1]).toFixed(1); }).join(' ') + '" fill="none" stroke="' + C.blue + '" stroke-width="3"/>';
    (o.dots || []).forEach(function (p) { b += '<circle cx="' + sx(p[0]) + '" cy="' + sy(p[1]) + '" r="4.5" fill="' + C.blue + '"/>'; });
    if (o.hl) {
      var hx = sx(o.hl[0]), hy = sy(o.hl[1]);
      b += '<line x1="' + hx + '" y1="' + y1 + '" x2="' + hx + '" y2="' + hy + '" stroke="' + C.orange + '" stroke-width="2" stroke-dasharray="5 4"/>' +
        '<line x1="' + x0 + '" y1="' + hy + '" x2="' + hx + '" y2="' + hy + '" stroke="' + C.orange + '" stroke-width="2" stroke-dasharray="5 4"/>' +
        '<circle cx="' + hx + '" cy="' + hy + '" r="7" fill="' + C.orange + '"/>' + (function () { var lw = tw(o.hlLabel || '', 13), ly = hy - 12 < 16 ? hy + 26 : hy - 12; return hx + lw / 2 > W - 4 ? T(hx - 10, ly, o.hlLabel || '', { a: 'end', fs: 13, c: C.orange, halo: true }) : T(Math.max(x0 + lw / 2 + 4, hx), ly, o.hlLabel || '', { fs: 13, c: C.orange, halo: true }); })();
    }
    if (o.title) b += T(W / 2, H - 4, o.title, { fs: 13, c: C.sub });
    return D.svg(W, H, b);
  };
  var PIE_COLORS = ['#4C9EEB', '#EE6FA0', '#FFB703', '#2DB36F', '#9B7BD4', '#B8C4D6'];
  // 円グラフ：data = [{label, p}]（p は %。合計100）
  D.pieChart = function (data, o) {
    o = o || {};
    var cx = 110, cy = 105, r = 90, a0 = -Math.PI / 2, b = '';
    data.forEach(function (d, i) {
      var a1 = a0 + d.p / 100 * Math.PI * 2, large = d.p > 50 ? 1 : 0;
      b += '<path d="M' + cx + ' ' + cy + ' L' + (cx + r * Math.cos(a0)).toFixed(1) + ' ' + (cy + r * Math.sin(a0)).toFixed(1) + ' A' + r + ' ' + r + ' 0 ' + large + ' 1 ' + (cx + r * Math.cos(a1)).toFixed(1) + ' ' + (cy + r * Math.sin(a1)).toFixed(1) + ' Z" fill="' + PIE_COLORS[i % 6] + '" stroke="#fff" stroke-width="2"' + (o.hl === i ? ' transform="translate(' + (6 * Math.cos((a0 + a1) / 2)).toFixed(1) + ',' + (6 * Math.sin((a0 + a1) / 2)).toFixed(1) + ')"' : '') + '/>';
      var am = (a0 + a1) / 2;
      if (d.p >= 8) b += T(cx + r * 0.62 * Math.cos(am), cy + r * 0.62 * Math.sin(am) + 5, d.p + '%', { fs: 13, c: '#fff' });
      b += '<rect x="214" y="' + (24 + i * 26) + '" width="16" height="16" rx="3" fill="' + PIE_COLORS[i % 6] + '"/>' + T(236, 37 + i * 26, d.label + ' ' + d.p + '%', { a: 'start', fs: tw(d.label + ' ' + d.p + '%', 13) > 92 ? 11 : 13, c: o.hl === i ? C.orange : C.ink });
      a0 = a1;
    });
    return D.svg(330, 212, b);
  };
  // 帯グラフ：data = [{label, p}]
  D.bandChart = function (data, o) {
    o = o || {};
    // 帯は y=48〜90。名前が 入りきらない ところは、名前と % を 帯の 上に 2だんで 出して、線で つなぐ
    var x0 = 10, w = 310, x = x0, b = '', top = 48, bot = 90, outs = [];
    data.forEach(function (d, i) {
      var pw = w * d.p / 100, cx = x + pw / 2;
      b += '<rect x="' + x + '" y="' + top + '" width="' + pw + '" height="' + (bot - top) + '" fill="' + PIE_COLORS[i % 6] + '" stroke="#fff" stroke-width="2"/>';
      var fs = tw(d.label, 12) <= pw - 4 ? 12 : tw(d.label, 10) <= pw - 4 ? 10 : 0;
      if (fs && d.p >= 10) b += T(cx, top + 19, d.label, { fs: fs, c: '#fff' }) + T(cx, top + 36, d.p + '%', { fs: 12, c: '#fff' });
      else outs.push({ i: i, cx: cx, s: d.label + ' ' + d.p + '%' });
      if (o.hl === i) b += '<rect x="' + x + '" y="' + (top - 3) + '" width="' + pw + '" height="' + (bot - top + 6) + '" fill="none" stroke="' + C.orange + '" stroke-width="3"/>';
      x += pw;
    });
    // 2だんに 交互に ならべ、同じ だんで かさなる ときは 左右に よける
    var out = '';
    [0, 1].forEach(function (row) {
      var L = outs.filter(function (_, k) { return (k % 2 === 0 ? 1 : 0) === row; }); // 1つめは 帯に ちかい だん、2つめは 上の だん…
      var lx = L.map(function (q) { return q.cx; }), ws = L.map(function (q) { return tw(q.s, 12) + 10; });
      for (var it = 0; it < 6; it++) {
        for (var k = 1; k < L.length; k++) { var need = (ws[k - 1] + ws[k]) / 2 - (lx[k] - lx[k - 1]); if (need > 0) { lx[k - 1] -= need / 2; lx[k] += need / 2; } }
        for (var j = 0; j < L.length; j++) lx[j] = Math.max(x0 + ws[j] / 2, Math.min(x0 + w - ws[j] / 2, lx[j]));
      }
      var ly = row ? 38 : 18;
      L.forEach(function (q, k) {
        out += '<line x1="' + q.cx + '" y1="' + (top + 2) + '" x2="' + lx[k] + '" y2="' + (ly + 3) + '" stroke="' + PIE_COLORS[q.i % 6] + '" stroke-width="2"/>' +
          T(lx[k], ly, q.s, { fs: 12, c: o.hl === q.i ? C.orange : C.ink, halo: true });
      });
    });
    for (var k = 0; k <= 20; k++) { var tx = x0 + w * k / 20; b += '<line x1="' + tx + '" y1="' + (bot + 4) + '" x2="' + tx + '" y2="' + (bot + (k % 10 === 0 ? 13 : k % 2 ? 7 : 9)) + '" stroke="' + C.ink + '"/>' + (k % 10 ? '' : T(tx, bot + 27, k * 5, { fs: 11, c: C.sub })); }
    if (o.title) b += T(165, 140, o.title, { fs: 13, c: C.sub });
    return D.svg(330, 148, b + out);
  };
  // ドットプロット（データの ちらばり）：vals = [..]、min〜max
  D.dotPlot = function (vals, min, max, o) {
    o = o || {};
    var W = 330, x0 = 20, x1 = W - 20, base = 150, b = '', cnt = {};
    var sx = function (v) { return x0 + (v - min) / (max - min) * (x1 - x0); };
    b += '<line x1="' + x0 + '" y1="' + base + '" x2="' + x1 + '" y2="' + base + '" stroke="' + C.ink + '" stroke-width="2"/>';
    for (var v = min; v <= max; v++) b += '<line x1="' + sx(v) + '" y1="' + base + '" x2="' + sx(v) + '" y2="' + (base + 6) + '" stroke="' + C.ink + '"/>' + T(sx(v), base + 22, v, { fs: 12, c: C.sub });
    vals.forEach(function (v) { cnt[v] = (cnt[v] || 0) + 1; b += '<circle cx="' + sx(v) + '" cy="' + (base - 10 - (cnt[v] - 1) * 18) + '" r="7.5" fill="' + (o.hl === v ? C.orange : C.blue) + '"/>'; });
    if (o.mark !== undefined) b += D.arrow(sx(o.mark), 18, sx(o.mark), base - 14 - ((cnt[o.mark] || 0)) * 18 + 4, 'orange') + T(sx(o.mark), 14, o.markLabel || '', { fs: 13, c: C.orange });
    return D.svg(W, base + 30, b);
  };

  /* ---------- 樹形図（場合の数）：items の ならべ方を 枝で ---------- */
  D.tree = function (items, depth, o) {
    o = o || {};
    var b = '', W = 330, rows = [], first = items.slice(0, Math.min(items.length, 3));
    // 1つめを えらんだ あとの 枝だけを 見せる（全部は大きすぎるので「…」）
    var y = 14, x0 = 20;
    first.forEach(function (a, i) {
      var rest = items.filter(function (x) { return x !== a; }).slice(0, depth > 1 ? items.length - 1 : 0);
      var top = y;
      b += '<circle cx="' + x0 + '" cy="' + (y + (rest.length - 1) * 11) + '" r="13" fill="' + C.lyellow + '" stroke="' + C.yellow + '" stroke-width="2"/>' + T(x0, y + (rest.length - 1) * 11 + 5, a, { fs: 14 });
      rest.forEach(function (bb, j) {
        var yy = y + j * 22;
        b += D.arrow(x0 + 14, top + (rest.length - 1) * 11, 78, yy, 'blue', 1.6) + T(92, yy + 5, bb, { fs: 14, c: C.blue });
        if (depth > 2) {
          var rest2 = items.filter(function (x) { return x !== a && x !== bb; });
          b += D.arrow(102, yy, 128, yy, 'green', 1.4) + T(132, yy + 5, rest2.join('→'), { a: 'start', fs: 13, c: C.green });
        }
      });
      y += Math.max(1, rest.length) * 22 + 12;
    });
    if (items.length > first.length) { b += T(W / 2, y + 4, '（のこりも おなじように つづく）', { fs: 13, c: C.sub }); y += 12; }
    if (o.note) { b += T(W / 2, y + 18, o.note, { fs: tw(o.note, 14) > W - 10 ? 12 : 14, c: C.orange }); y += 22; }
    return D.svg(W, y + 6, b);
  };

  /* ---------- ことばの関係：文の ことばを 箱にして 矢印で つなぐ ---------- */
  // words = [文節...]、s = 主語の番号、p = 述語の番号
  D.sentence = function (words, s, p) {
    var b = '', x = 6, pos = [], W = 330;
    var fs = 15, widths = words.map(function (w) { return Math.max(44, w.replace(/\{([^|]+)\|[^}]+\}/g, '$1').length * fs + 14); });
    var total = widths.reduce(function (a, c) { return a + c + 8; }, 0);
    var scale = Math.min(1, (W - 12) / total);
    words.forEach(function (w, i) {
      var ww = widths[i] * scale, txt = w.replace(/\{([^|]+)\|[^}]+\}/g, '$1');
      var col = i === s ? C.blue : (i === p ? C.green : C.line), fill = i === s ? C.light : (i === p ? C.lgreen : '#fff');
      b += '<rect x="' + x + '" y="44" width="' + ww + '" height="38" rx="8" fill="' + fill + '" stroke="' + col + '" stroke-width="2.5"/>' + T(x + ww / 2, 69, txt, { fs: Math.round(fs * Math.max(scale, 0.8)) });
      pos.push(x + ww / 2);
      x += ww + 8 * scale;
    });
    b += '<path d="M' + pos[s] + ' 42 Q ' + ((pos[s] + pos[p]) / 2) + ' 0 ' + pos[p] + ' 42" fill="none" stroke="' + C.orange + '" stroke-width="3" marker-end="url(#MKorange)"/>';
    var cl = function (x) { return Math.max(48, Math.min(W - 48, x)); };
    b += T(cl(pos[s]), 104, 'だれが・なにが', { fs: 12, c: C.blue }) + T(cl(pos[s]), 120, '（しゅご）', { fs: 12, c: C.blue });
    b += T(cl(pos[p]), 104, 'どうする', { fs: 12, c: C.green }) + T(cl(pos[p]), 120, '（じゅつご）', { fs: 12, c: C.green });
    return D.svg(W, 128, b);
  };

  /* ---------- こそあど：はなす人・きく人と もの の きょり ---------- */
  D.kosoado = function (pos, kind) {
    var words = [['これ', 'それ', 'あれ', 'どれ'], ['ここ', 'そこ', 'あそこ', 'どこ'], ['この', 'その', 'あの', 'どの']][kind];
    var b = '';
    // 人
    b += '<circle cx="40" cy="70" r="16" fill="#FFE0B8" stroke="' + C.ink + '" stroke-width="2"/><rect x="26" y="88" width="28" height="34" rx="10" fill="' + C.blue + '"/>' + T(40, 140, 'はなす人', { fs: 12 });
    b += '<circle cx="150" cy="70" r="16" fill="#FFE0B8" stroke="' + C.ink + '" stroke-width="2"/><rect x="136" y="88" width="28" height="34" rx="10" fill="' + C.pink + '"/>' + T(150, 140, 'きく人', { fs: 12 });
    // もの の 位置
    var xs = [70, 186, 280], labels = ['こ', 'そ', 'あ'];
    for (var i = 0; i < 3; i++) {
      var on = pos === i;
      b += '<rect x="' + (xs[i] - 14) + '" y="96" width="28" height="26" rx="5" fill="' + (on ? C.yellow : '#EEE') + '" stroke="' + (on ? C.orange : C.line) + '" stroke-width="2"/>';
      var sub = [['じぶんの', 'ちかく'], ['あいての', 'ちかく'], ['どちらからも', 'とおい']][i];
      b += T(xs[i], 170, labels[i] + '：' + words[i], { fs: on ? 16 : 14, c: on ? C.orange : C.sub });
      b += T(xs[i], 188, sub[0], { fs: 11, c: C.sub }) + T(xs[i], 202, sub[1], { fs: 11, c: C.sub });
    }
    if (pos === 3) b += T(250, 60, '？ どれか わからない', { fs: 15, c: C.orange }) + T(250, 80, '→「' + words[3] + '」', { fs: 15, c: C.orange });
    else b += D.arrow(40, 52, xs[pos] - 4, 92, 'orange');
    return D.svg(330, 210, b);
  };

  /* ---------- 熟語の組み立て：2つの漢字の 関係を 矢印や記号で ---------- */
  D.jukugo = function (k1, k2, type) {
    var b = D.box(40, 30, 70, 70, C.light, C.blue, 12) + T(75, 80, k1, { fs: 44 }) + D.box(220, 30, 70, 70, C.light, C.blue, 12) + T(255, 80, k2, { fs: 44 });
    var note = '';
    if (type === 0) { b += T(165, 78, '＝', { fs: 34, c: C.green }); note = 'にた いみ どうし'; }
    else if (type === 1) { b += D.arrow(120, 65, 210, 65, 'orange') + D.arrow(210, 65, 120, 65, 'orange'); note = 'はんたいの いみ'; }
    else if (type === 2) { b += D.arrow(116, 65, 214, 65, 'blue'); note = 'うえが したを くわしく する（どんな？）'; }
    else if (type === 3) { b += '<path d="M255 104 Q 165 150 75 104" fill="none" stroke="' + C.orange + '" stroke-width="3" marker-end="url(#MKorange)"/>'; b += T(165, 140, '「〜を」「〜に」', { fs: 13, c: C.orange }); note = 'したの 字を → うえの 字の ことを する'; }
    else { b += T(165, 78, '✕', { fs: 30, c: C.orange }); note = 'うえの 字が「ない・ちがう」と うちけす'; }
    b += T(165, type === 3 ? 166 : 132, note, { fs: 14, c: C.sub });
    return D.svg(330, type === 3 ? 176 : 144, b);
  };

  /* ---------- 敬語：あいてを 上げる（尊敬）／自分を 下げる（けんじょう）／ていねい ---------- */
  D.keigo = function (kind) {
    var b = '';
    b += '<line x1="20" y1="110" x2="310" y2="110" stroke="' + C.line + '" stroke-width="2" stroke-dasharray="6 5"/>' + T(316, 114, '', {});
    var you = kind === 0 ? 52 : 92, me = kind === 1 ? 128 : 92;
    b += '<circle cx="90" cy="' + (me - 22) + '" r="16" fill="#FFE0B8" stroke="' + C.ink + '" stroke-width="2"/><rect x="76" y="' + (me - 4) + '" width="28" height="30" rx="9" fill="' + C.blue + '"/>' + T(90, me + 46, 'じぶん', { fs: 13 });
    b += '<circle cx="240" cy="' + (you - 22) + '" r="16" fill="#FFE0B8" stroke="' + C.ink + '" stroke-width="2"/><rect x="226" y="' + (you - 4) + '" width="28" height="30" rx="9" fill="' + C.pink + '"/>' + T(240, you + 46, 'あいて（めうえ）', { fs: 13 });
    if (kind === 0) b += D.arrow(282, 100, 282, 40, 'orange') + T(165, 30, 'そんけいご：あいてを 上げる', { fs: 15, c: C.orange });
    else if (kind === 1) b += D.arrow(48, 80, 48, 140, 'blue') + T(165, 30, 'けんじょうご：じぶんを 下げる', { fs: 15, c: C.blue });
    else if (kind === 2) b += T(165, 30, 'ていねいご：「です・ます」で ていねいに', { fs: 15, c: C.green });
    else b += T(165, 30, 'ふつうの いいかた：ともだちや かぞくと', { fs: 15, c: C.sub });
    return D.svg(330, 196, b);
  };

  /* ---------- 和語・漢語・外来語：ことばの ふるさと ---------- */
  D.goshu = function (kind) {
    var b = '', src = [['にほん', 'むかしから にほんに あった'], ['ちゅうごく', 'ちゅうごくから きた（おんよみ）'], ['がいこく', 'ちゅうごく いがいの くにから（カタカナ）']];
    src.forEach(function (s, i) {
      var x = 14 + i * 106, on = kind === i || kind === 3;
      b += D.box(x, 10, 96, 46, on ? C.lyellow : '#F4F6FA', on ? C.orange : C.line) + T(x + 48, 30, s[0], { fs: 15, c: on ? C.orange : C.sub }) + T(x + 48, 48, ['わご', 'かんご', 'がいらいご'][i], { fs: 12, c: on ? C.ink : C.sub });
      if (on) b += D.arrow(x + 48, 58, 165, 110, 'orange');
    });
    b += D.box(105, 112, 120, 40, C.lgreen, C.green) + T(165, 138, kind === 3 ? 'まざった ことば' : 'いまの ことば', { fs: 15 });
    b += T(165, 176, kind === 3 ? 'こんしゅご：2つ いじょうが まざる' : src[kind][1], { fs: 13, c: C.sub });
    return D.svg(330, 186, b);
  };

  /* ---------- つなぎ言葉：前の文 → 後の文 の つながり ---------- */
  D.tsunagi = function (word) {
    var rel = { 'だから': ['りゆう', 'けっか', '→', 'green'], 'しかし': ['よそう', 'はんたいの こと', '⇄', 'orange'], 'それとも': ['Aか', 'Bか えらぶ', 'or', 'blue'],
      'それから': ['まず', 'つぎに', '→', 'blue'], 'しかも': ['ひとつ', 'さらに たす', '＋', 'green'], 'たとえば': ['まとめ', 'れい（たとえ）', '→', 'pink'] }[word];
    var b = D.box(10, 30, 120, 50, C.light, C.blue) + T(70, 52, 'まえの 文', { fs: 13 }) + T(70, 70, rel[0], { fs: 13, c: C.sub });
    b += D.box(200, 30, 120, 50, C.lgreen, C.green) + T(260, 52, 'あとの 文', { fs: 13 }) + T(260, 70, rel[1], { fs: 13, c: C.sub });
    b += D.arrow(132, 55, 198, 55, rel[3]) + T(165, 22, '「' + word + '」', { fs: 16, c: C[rel[3]] }) + T(165, 100, rel[2], { fs: 18, c: C[rel[3]] });
    return D.svg(330, 110, b);
  };

  /* ---------- 時間の ながれ（英語の 過去）：きのう ← きょう → あした ---------- */
  D.timeline = function (hl, pair) {
    var b = '<line x1="14" y1="60" x2="316" y2="60" stroke="' + C.ink + '" stroke-width="2.5" marker-end="url(#MKink)"/>';
    [['きのう', 'まえ（かこ）', 60], ['きょう', 'いま', 165], ['あした', 'これから', 270]].forEach(function (p, i) {
      var on = hl === i;
      b += '<circle cx="' + p[2] + '" cy="60" r="' + (on ? 11 : 7) + '" fill="' + (on ? C.orange : C.line) + '"/>' + T(p[2], 36, p[0], { fs: on ? 17 : 14, c: on ? C.orange : C.sub }) + T(p[2], 90, p[1], { fs: 12, c: C.sub });
    });
    if (hl === 0) b += '<path d="M165 108 Q 112 128 62 108" fill="none" stroke="' + C.orange + '" stroke-width="2.5" marker-end="url(#MKorange)"/>' + T(165, 142, 'すんだ ことは かたちが かわる（' + (pair || 'go → went') + '）', { fs: 12, c: C.orange });
    return D.svg(330, hl === 0 ? 150 : 104, b);
  };

  /* ---------- 道あんない（英語）：まちの 地図と すすむ 矢印 ---------- */
  D.route = function (dir) {
    var b = '<rect x="0" y="0" width="330" height="190" fill="#EAF6E8"/>';
    b += '<rect x="140" y="0" width="50" height="190" fill="#CFD6E0"/><rect x="0" y="70" width="330" height="50" fill="#CFD6E0"/>';
    b += '<line x1="165" y1="0" x2="165" y2="190" stroke="#fff" stroke-width="3" stroke-dasharray="10 8"/><line x1="0" y1="95" x2="330" y2="95" stroke="#fff" stroke-width="3" stroke-dasharray="10 8"/>';
    b += '<circle cx="165" cy="170" r="10" fill="' + C.blue + '"/>' + T(205, 176, 'いま ここ', { fs: 12, a: 'start' });
    if (dir === 'straight') b += D.arrow(165, 156, 165, 18, 'orange') + T(165, 14, '', {});
    if (dir === 'right') b += '<path d="M165 156 L165 95 L300 95" fill="none" stroke="' + C.orange + '" stroke-width="4" marker-end="url(#MKorange)"/>';
    if (dir === 'left') b += '<path d="M165 156 L165 95 L30 95" fill="none" stroke="' + C.orange + '" stroke-width="4" marker-end="url(#MKorange)"/>';
    var lab = { straight: 'Go straight.（まっすぐ）', right: 'Turn right.（みぎに まがる）', left: 'Turn left.（ひだりに まがる）' }[dir];
    b += '<rect x="6" y="6" width="' + (lab.length * 8.5 + 16) + '" height="26" rx="8" fill="#fff" stroke="' + C.orange + '"/>' + T(14, 24, lab, { a: 'start', fs: 13, c: C.orange });
    return D.svg(330, 190, b);
  };

  /* ---------- 部首：漢字の どこが 部首か（へん・つくり・かんむり など） ---------- */
  D.bushuPos = function (kj, radical, name, place) {
    // place: hen(左) / kanmuri(上) / nyou(左下) / ashi(下) / tsukuri(右) / tare
    var hl = { hen: [20, 20, 48, 100], kanmuri: [20, 20, 100, 44], nyou: [20, 64, 100, 56], ashi: [20, 78, 100, 42], tsukuri: [72, 20, 48, 100] }[place];
    var b = '<rect x="20" y="20" width="100" height="100" fill="#fff" stroke="' + C.line + '" stroke-width="2"/>' +
      (hl ? '<rect x="' + hl[0] + '" y="' + hl[1] + '" width="' + hl[2] + '" height="' + hl[3] + '" fill="' + C.lyellow + '" stroke="' + C.orange + '" stroke-width="3" stroke-dasharray="6 4"/>' : '') +
      T(70, 98, kj, { fs: 80 });
    b += D.arrow(126, 70, 176, 70, 'orange') + D.box(180, 34, 140, 72, C.lorange, C.orange) + T(250, 70, radical, { fs: 34, c: C.orange }) + T(250, 96, name, { fs: 13 });
    var where = { hen: 'ひだりがわ', kanmuri: 'うえ', nyou: 'ひだり から した', ashi: 'した', tsukuri: 'みぎがわ' }[place] || '';
    b += T(165, 140, where ? 'ぶしゅは ' + where + ' に ある' : 'みぎの 形が この 字の ぶしゅ', { fs: 14, c: C.sub });
    return D.svg(330, 150, b);
  };

  /* ================= ここから：国語・英語の 図（つづき） ================= */
  function tw(s, fs) { var w = 0; for (var i = 0; i < s.length; i++) w += s.charCodeAt(i) > 0x2E7F ? fs : fs * 0.6; return w; }
  function base(s) { return String(s).replace(/\{([^|{}]+)\|[^{}]+\}/g, '$1'); }
  function yomi(s) { return String(s).replace(/\{([^|{}]+)\|([^{}]+)\}/g, '$2'); }
  // 長い文を n 文字ずつで 折り返す（空白の ところで 切るのを 優先）
  function wrap(s, n) {
    var out = [], line = '';
    s.split(/(\s+)/).forEach(function (w) {
      if (!w) return;
      if ((line + w).length > n && line.trim()) { out.push(line.trim()); line = w.trim(); }
      else line += w;
      while (line.length > n) { out.push(line.slice(0, n)); line = line.slice(n); }
    });
    if (line.trim()) out.push(line.trim());
    return out;
  }
  D._wrap = wrap;

  /* ---------- かな 1文字ずつの 箱：のばす・ちいさく・てんてん／まる を 色で ---------- */
  var SMALL = 'っゃゅょッャュョァィゥェォぁぃぅぇぉ';
  var ROWV = { a: 'あかさたなはまやらわがざだばぱぁゃ', i: 'いきしちにひみりぎじぢびぴぃ', u: 'うくすつぬふむゆるぐずづぶぷぅゅ', e: 'えけせてねへめれげぜでべぺぇ', o: 'おこそとのほもよろをごぞどぼぽぉょ' };
  function vowel(c) { for (var k in ROWV) if (ROWV[k].indexOf(c) >= 0) return k; return ''; }
  function isLong(prev, c) {
    var v = vowel(prev);
    return (c === 'あ' && v === 'a') || (c === 'い' && (v === 'i' || v === 'e')) || (c === 'う' && (v === 'u' || v === 'o')) || (c === 'え' && v === 'e') || (c === 'お' && v === 'o');
  }
  var DAKU = 'がぎぐげござじずぜぞだぢづでどばびぶべぼガギグゲゴザジズゼゾダヂヅデドバビブベボヴ', HANDAKU = 'ぱぴぷぺぽパピプペポ';
  D.kanaKind = function (word, i) {
    var c = word[i];
    if (c === 'ー' || (i > 0 && isLong(word[i - 1], c))) return 'long';
    if (SMALL.indexOf(c) >= 0) return 'small';
    if (DAKU.indexOf(c) >= 0) return 'daku';
    if (HANDAKU.indexOf(c) >= 0) return 'handaku';
    return '';
  };
  D.kanaBoxes = function (word) {
    var chars = word.split(''), n = chars.length, bw = Math.min(48, Math.floor(316 / n)), x0 = (330 - bw * n) / 2, b = '';
    var LAB = { long: ['のばす', 'orange', C.lorange], small: ['ちいさく', 'blue', C.light], daku: ['てんてん', 'green', C.lgreen], handaku: ['まる', 'pink', '#FDE7F0'] };
    chars.forEach(function (c, i) {
      var k = D.kanaKind(word, i), L = LAB[k], x = x0 + i * bw;
      b += '<rect x="' + (x + 2) + '" y="10" width="' + (bw - 4) + '" height="' + (bw - 4) + '" rx="6" fill="' + (L ? L[2] : '#fff') + '" stroke="' + (L ? C[L[1]] : C.line) + '" stroke-width="' + (L ? 3 : 2) + '"/>';
      if (k === 'small') b += T(x + bw / 2 - 4, 10 + bw - 12, c, { fs: Math.round(bw * 0.42), c: C.blue });
      else b += T(x + bw / 2, 10 + bw * 0.68, c, { fs: Math.round(bw * 0.6), c: L ? C[L[1]] : C.ink });
      if (L) b += T(x + bw / 2, 10 + bw + 14, L[0], { fs: 11, c: C[L[1]] });
    });
    return D.svg(330, bw + 32, b);
  };

  /* ---------- 「は・を・へ」：きこえる おと と かく もじ ---------- */
  D.particle = function (sent, letter) {
    var say = { 'は': 'わ', 'を': 'お', 'へ': 'え' }[letter], parts = sent.split('＿'), fs = Math.min(22, Math.floor(300 / sent.length));
    var b = '<text x="165" y="36" text-anchor="middle" font-size="' + fs + '" font-weight="700" fill="' + C.ink + '">' + esc(parts[0]) +
      '<tspan fill="' + C.orange + '" font-size="' + (fs + 6) + '">' + letter + '</tspan>' + esc(parts[1]) + '</text>';
    b += D.box(18, 62, 124, 60, C.lyellow, C.yellow) + T(80, 84, '🔊 きこえる おと', { fs: 12, c: C.sub }) + T(80, 112, '「' + say + '」', { fs: 22 });
    b += D.arrow(146, 92, 184, 92, 'orange');
    b += D.box(188, 62, 124, 60, C.lorange, C.orange) + T(250, 84, '✏️ かく もじ', { fs: 12, c: C.sub }) + T(250, 112, '「' + letter + '」', { fs: 22, c: C.orange });
    b += T(165, 146, 'ことばと ことばを つなぐ「' + say + '」は「' + letter + '」と かく', { fs: 12, c: C.sub });
    return D.svg(330, 156, b);
  };

  /* ---------- はんたいの いみ：2つの ことばを ⇄ で ---------- */
  function wordBox(x, y, w, s, fill, stroke) {
    var bs = base(s), ys = yomi(s), two = bs !== ys;
    return D.box(x, y, w, 58, fill, stroke) + T(x + w / 2, y + (two ? 30 : 37), bs, { fs: 20 }) + (two ? T(x + w / 2, y + 50, '（' + ys + '）', { fs: 11, c: C.sub }) : '');
  }
  D.opposite = function (a, bword) {
    var b = wordBox(14, 26, 116, a, C.light, C.blue) + wordBox(200, 26, 116, bword, C.lorange, C.orange);
    b += D.arrow(134, 55, 196, 55, 'ink') + D.arrow(196, 55, 134, 55, 'ink') + T(165, 46, 'はんたい', { fs: 12, c: C.sub });
    return D.svg(330, 96, b);
  };

  /* ---------- なかまの ことば：まとめる ことば → なかま（なかまでない ものは べつ） ---------- */
  D.groupOf = function (cat, members, odd, oddCat) {
    var b = '', bw = 72, xs = odd ? [14, 94, 174] : [42, 129, 216];
    b += D.box(xs[1] - 14, 8, bw + 28, 36, C.lyellow, C.yellow) + T(xs[1] + bw / 2, 32, cat, { fs: 15 });
    members.forEach(function (m, i) {
      b += D.arrow(xs[1] + bw / 2, 46, xs[i] + bw / 2, 82, 'green') + D.box(xs[i], 86, bw, 36, C.lgreen, C.green) + T(xs[i] + bw / 2, 110, m, { fs: tw(m, 14) > bw - 6 ? 12 : 14 });
    });
    if (odd) {
      b += '<rect x="258" y="86" width="66" height="36" rx="8" fill="#fff" stroke="' + C.orange + '" stroke-width="2.5" stroke-dasharray="6 4"/>' + T(291, 110, odd, { fs: tw(odd, 14) > 60 ? 11 : 14, c: C.orange });
      b += T(291, 140, '✕ ' + oddCat, { fs: 11, c: C.orange }) + T(291, 72, 'なかまじゃない', { fs: 10, c: C.orange });
    }
    b += T(odd ? 128 : 165, 144, '「' + cat + '」の なかま', { fs: 12, c: C.green });
    return D.svg(330, 152, b);
  };

  /* ---------- 国語じてんの ならび方：あいうえお じゅん。くらべる 文字に 色 ---------- */
  D.dictOrder = function (words, pos) {
    var b = T(165, 18, 'あ → か → さ → た → な → は → ま → や → ら → わ', { fs: 12, c: C.sub });
    words.forEach(function (w, i) {
      var y = 30 + i * 38, x0 = 70;
      b += '<circle cx="40" cy="' + (y + 16) + '" r="13" fill="' + (i === 0 ? C.orange : C.line) + '"/>' + T(40, y + 21, String(i + 1), { fs: 14, c: '#fff' });
      w.split('').forEach(function (c, j) {
        var on = j === pos[i];
        b += '<rect x="' + (x0 + j * 30) + '" y="' + y + '" width="28" height="32" rx="5" fill="' + (on ? C.lyellow : '#fff') + '" stroke="' + (on ? C.orange : C.line) + '" stroke-width="' + (on ? 3 : 1.5) + '"/>' +
          T(x0 + j * 30 + 14, y + 23, c, { fs: 18, c: on ? C.orange : C.ink });
      });
    });
    var yb = 30 + words.length * 38;
    b += D.arrow(18, 34, 18, yb - 8, 'orange') + T(165, yb + 14, 'いろの 字を くらべて あいうえお じゅんに ならぶ', { fs: 12, c: C.sub });
    return D.svg(330, yb + 22, b);
  };

  /* ---------- ことわざ・慣用句：たとえ → ほんとうの いみ ---------- */
  D.meaning = function (phrase, mean) {
    var pb = base(phrase), py = yomi(phrase), lines = wrap(yomi(mean), 19), b = '';
    b += D.box(10, 8, 310, py !== pb ? 54 : 40, C.light, C.blue) + T(165, 32, pb, { fs: tw(pb, 18) > 296 ? 14 : 18 }) + (py !== pb ? T(165, 52, '（' + py + '）', { fs: 11, c: C.sub }) : '');
    var y0 = py !== pb ? 70 : 56;
    b += D.arrow(165, y0, 165, y0 + 26, 'orange') + T(176, y0 + 18, 'ほんとうの いみ', { a: 'start', fs: 11, c: C.orange });
    var h = lines.length * 20 + 14;
    b += D.box(10, y0 + 30, 310, h, C.lorange, C.orange);
    lines.forEach(function (l, i) { b += T(165, y0 + 50 + i * 20, l, { fs: 14 }); });
    return D.svg(330, y0 + 36 + h, b);
  };

  /* ---------- ローマ字：かな 1つ → しいん（あお）＋ ぼいん（オレンジ） ---------- */
  D.romaMap = function (kana, roma) {
    var n = kana.length, bw = Math.min(64, Math.floor(316 / n)), x0 = (330 - bw * n) / 2, b = '';
    kana.forEach(function (k, i) {
      var x = x0 + i * bw + bw / 2, r = roma[i], v = r.slice(-1), c = 'aiueo'.indexOf(v) >= 0 ? r.slice(0, -1) : r, vv = c === r ? '' : v;
      b += D.box(x - bw / 2 + 3, 10, bw - 6, 40, '#fff', C.line) + T(x, 38, k, { fs: 20 });
      b += D.arrow(x, 52, x, 76, 'ink');
      b += '<text x="' + x + '" y="102" text-anchor="middle" font-size="20" font-weight="700"><tspan fill="' + C.blue + '">' + c + '</tspan><tspan fill="' + C.orange + '">' + vv + '</tspan></text>';
    });
    b += T(165, 128, 'あお＝しいん（k s t …）　オレンジ＝ぼいん（a i u e o）', { fs: 11, c: C.sub });
    return D.svg(330, 136, b);
  };

  /* ---------- 送りがな：漢字で 書く ぶぶん ＋ ひらがなで 送る ぶぶん ---------- */
  D.okuri = function (k, stem, o) {
    var n = o.length, bw = 52, total = bw * (1 + n) + 6, x0 = (330 - total) / 2, b = '';
    b += T(x0 + bw / 2, 22, stem, { fs: 13, c: C.blue }) + D.arrow(x0 + bw / 2, 28, x0 + bw / 2, 42, 'blue');
    b += D.box(x0, 46, bw, bw, C.light, C.blue) + T(x0 + bw / 2, 46 + bw * 0.72, k, { fs: 34 });
    o.split('').forEach(function (c, i) {
      var x = x0 + bw + 6 + i * bw;
      b += D.box(x, 46, bw, bw, C.lorange, C.orange) + T(x + bw / 2, 46 + bw * 0.72, c, { fs: 30, c: C.orange });
    });
    b += T(x0 + bw / 2, 118, 'かんじ', { fs: 12, c: C.blue }) + T(x0 + bw + 6 + n * bw / 2, 118, 'おくりがな', { fs: 12, c: C.orange });
    b += T(165, 140, '「' + stem + o + '」＝「' + k + '」＋「' + o + '」', { fs: 14, c: C.ink });
    return D.svg(330, 150, b);
  };

  /* ---------- 同訓異字：おなじ よみ → ちがう 漢字（つかいかた） ---------- */
  D.branch = function (reading, items, hl) {
    var b = D.box(8, 10 + (items.length - 1) * 21, 78, 40, C.lyellow, C.yellow) + T(47, 36 + (items.length - 1) * 21, reading, { fs: 15 });
    items.forEach(function (it, i) {
      var y = 10 + i * 42, on = i === hl;
      b += D.arrow(88, 30 + (items.length - 1) * 21, 112, y + 20, on ? 'orange' : 'ink');
      b += D.box(116, y, 60, 36, on ? C.lorange : '#fff', on ? C.orange : C.line) + T(146, y + 25, it[0], { fs: 18, c: on ? C.orange : C.ink });
      b += T(184, y + 24, it[1], { a: 'start', fs: tw(it[1], 13) > 140 ? 11 : 13, c: on ? C.ink : C.sub });
    });
    return D.svg(330, 16 + items.length * 42, b);
  };

  /* ---------- 英語：アルファベットの ならび ---------- */
  var ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  D.abc = function (hl, o) {
    o = o || {};
    var b = '', cw = 25, rh = o.lower ? 50 : 34, gap = o.next ? 26 : 10;
    for (var i = 0; i < 26; i++) {
      var r = Math.floor(i / 13), x = 3 + (i % 13) * cw, y = 6 + r * (rh + gap), on = i === hl || (o.next && i === hl + 1);
      b += '<rect x="' + x + '" y="' + y + '" width="' + (cw - 2) + '" height="' + rh + '" rx="4" fill="' + (i === hl ? C.lyellow : on ? C.lorange : '#fff') + '" stroke="' + (on ? C.orange : C.line) + '" stroke-width="' + (on ? 2.5 : 1) + '"/>';
      b += T(x + cw / 2 - 1, y + 22, ABC[i], { fs: 16, c: on ? C.orange : C.ink });
      if (o.lower) b += T(x + cw / 2 - 1, y + 42, ABC[i].toLowerCase(), { fs: 16, c: on ? C.blue : C.sub });
    }
    var H = 6 + 2 * (rh + gap) - gap + 4;
    if (o.next && hl >= 13 && hl < 25) H += 16;
    if (o.next && hl < 25) {
      var x1 = 3 + (hl % 13) * cw + cw / 2, x2 = 3 + ((hl + 1) % 13) * cw + cw / 2, row = Math.floor(hl / 13), yb = 6 + row * (rh + gap) + rh + 2;
      if (row === Math.floor((hl + 1) / 13)) b += '<path d="M' + x1 + ' ' + yb + ' Q ' + ((x1 + x2) / 2) + ' ' + (yb + 22) + ' ' + x2 + ' ' + yb + '" fill="none" stroke="' + C.orange + '" stroke-width="2.5" marker-end="url(#MKorange)"/>';
      else b += '<path d="M' + x1 + ' ' + yb + ' C ' + x1 + ' ' + (yb + 20) + ' ' + x2 + ' ' + (yb + 4) + ' ' + x2 + ' ' + (yb + gap - 4) + '" fill="none" stroke="' + C.orange + '" stroke-width="2.5" marker-end="url(#MKorange)"/>';
    }
    if (o.note) { b += T(165, H + 14, o.note, { fs: 12, c: C.sub }); H += 22; }
    return D.svg(330, H + 4, b);
  };

  /* ---------- 英語：絵 ⇄ えいご ⇄ にほんご（HTML） ---------- */
  D.link = function (pic, en, ja) {
    return '<div class="lk">' + (pic ? '<div class="lk-c"><div class="lk-pic">' + pic + '</div><div class="lk-l">え</div></div><div class="lk-ar">⇄</div>' : '') +
      '<div class="lk-c' + (en.replace(/<[^>]*>/g, '').length > 8 ? ' wide' : '') + '"><div class="lk-en' + (en.replace(/<[^>]*>/g, '').length > 8 ? ' long' : '') + '">' + en + '</div><div class="lk-l">えいご</div></div><div class="lk-ar">⇄</div>' +
      '<div class="lk-c"><div class="lk-ja">' + M.ruby(ja) + '</div><div class="lk-l">にほんご</div></div></div>';
  };

  /* ---------- 英語：ならび表（ようび・月） ---------- */
  D.table2 = function (rows, hl, cols) {
    cols = cols || 1;
    var per = Math.ceil(rows.length / cols), cw = 330 / cols, b = '';
    rows.forEach(function (r, i) {
      var c = Math.floor(i / per), y = 6 + (i % per) * 24, x = c * cw + 4, on = i === hl;
      b += '<rect x="' + x + '" y="' + y + '" width="' + (cw - 8) + '" height="21" rx="5" fill="' + (on ? C.lyellow : (i % 2 ? '#F6F8FB' : '#fff')) + '" stroke="' + (on ? C.orange : 'none') + '" stroke-width="2"/>';
      b += T(x + 8, y + 16, base(r[0]), { a: 'start', fs: 13, c: on ? C.orange : C.sub }) + T(x + cw - 16, y + 16, r[1], { a: 'end', fs: 14, c: on ? C.orange : C.ink });
    });
    return D.svg(330, 10 + per * 24, b);
  };

  /* ---------- 英語：ことばの じゅんばん（えいご と にほんご を 線で つなぐ） ----------
   * ch = [[英語, 日本語, 色], ...]（英語の順）、jo = 日本語の順に ならべた ch の番号 */
  D.wordOrder = function (ch, jo) {
    var W = 330, gap = 8;
    function row(texts, fs) {
      var ws = texts.map(function (t) { return tw(t, fs) + 16; });
      var tot = ws.reduce(function (a, c) { return a + c; }, 0) + gap * (ws.length - 1);
      var sc = Math.min(1, (W - 8) / tot), x = (W - tot * sc) / 2, out = [];
      ws.forEach(function (w) { out.push({ x: x, w: w * sc, sc: sc }); x += (w + gap) * sc; });
      return out;
    }
    var top = row(ch.map(function (c) { return c[0]; }), 16), bot = row(jo.map(function (k) { return yomi(ch[k][1]); }), 13);
    var b = T(6, 13, 'えいごの じゅんばん', { a: 'start', fs: 11, c: C.sub });
    ch.forEach(function (c, i) {
      var p = top[i], col = c[2] || 'blue';
      b += '<rect x="' + p.x + '" y="18" width="' + p.w + '" height="34" rx="7" fill="#fff" stroke="' + C[col] + '" stroke-width="2.5"/>' + T(p.x + p.w / 2, 41, c[0], { fs: Math.round(16 * Math.max(p.sc, 0.8)), c: C[col] });
    });
    jo.forEach(function (k, j) {
      var p = bot[j], c = ch[k], col = c[2] || 'blue', tp = top[k];
      b += D.arrow(tp.x + tp.w / 2, 54, p.x + p.w / 2, 94, col);
      b += '<rect x="' + p.x + '" y="98" width="' + p.w + '" height="32" rx="7" fill="' + C.lyellow + '" stroke="' + C[col] + '" stroke-width="2"/>' + T(p.x + p.w / 2, 119, yomi(c[1]), { fs: Math.round(13 * Math.max(p.sc, 0.8)) });
    });
    b += T(6, 148, 'にほんごの じゅんばん', { a: 'start', fs: 11, c: C.sub });
    return D.svg(W, 154, b);
  };

  /* ---------- 英語：あさ・ひる・よる の あいさつ ---------- */
  D.dayStrip = function (hl) {
    var P = [['あさ', 'Good morning.'], ['ひる', 'Hello.'], ['よる', 'Good night.']], b = '';
    P.forEach(function (p, i) {
      var x = 6 + i * 108, on = i === hl;
      b += '<rect x="' + x + '" y="6" width="102" height="74" rx="10" fill="' + (i === 2 ? '#2B3A67' : '#DDF1FF') + '" stroke="' + (on ? C.orange : C.line) + '" stroke-width="' + (on ? 4 : 1.5) + '"/>';
      if (i === 0) b += '<circle cx="' + (x + 51) + '" cy="62" r="18" fill="' + C.yellow + '"/><rect x="' + (x + 2) + '" y="62" width="98" height="16" fill="#9ED89A"/>';
      if (i === 1) b += '<circle cx="' + (x + 51) + '" cy="30" r="16" fill="' + C.yellow + '"/><rect x="' + (x + 2) + '" y="62" width="98" height="16" fill="#9ED89A"/>';
      if (i === 2) b += '<circle cx="' + (x + 51) + '" cy="34" r="16" fill="#FFF3B0"/><circle cx="' + (x + 59) + '" cy="28" r="14" fill="#2B3A67"/>';
      b += T(x + 51, 100, p[0], { fs: 14, c: on ? C.orange : C.sub }) + T(x + 51, 120, p[1], { fs: 13, c: on ? C.orange : C.ink });
    });
    return D.svg(330, 128, b);
  };

  /* ---------- 英語：こんな ときに → この ことば ---------- */
  D.scene = function (when, en) {
    var b = D.box(8, 20, 132, 52, C.light, C.blue) + T(74, 40, 'こんな とき', { fs: 11, c: C.sub }) + T(74, 62, when, { fs: tw(when, 14) > 124 ? 12 : 14 });
    b += D.arrow(144, 46, 178, 46, 'orange');
    b += '<path d="M188 20 h126 a10 10 0 0 1 10 10 v32 a10 10 0 0 1 -10 10 h-96 l-14 12 l2 -12 h-18 a10 10 0 0 1 -10 -10 v-32 a10 10 0 0 1 10 -10 z" fill="' + C.lorange + '" stroke="' + C.orange + '" stroke-width="2"/>';
    b += T(251, 52, en, { fs: tw(en, 15) > 124 ? 12 : 15, c: C.orange });
    return D.svg(330, 96, b);
  };

  /* ---------- 英語：とけいの はり → えいごの ことば ---------- */
  D.clockNote = function (h, m, hourEn, minEn) {
    var clock = M.fig.clock(h, m).replace(/<svg[^>]*>/, '<svg x="0" y="8" width="164" height="164" viewBox="0 0 200 200">');
    var s = 0.82, ha = ((h % 12) + m / 60) * Math.PI / 6, ma = m * Math.PI / 30;
    var hx = (100 + 44 * Math.sin(ha)) * s, hy = (100 - 44 * Math.cos(ha)) * s + 8, mx = (100 + 70 * Math.sin(ma)) * s, my = (100 - 70 * Math.cos(ma)) * s + 8;
    var b = clock;
    b += D.box(184, 14, 140, 62, C.lorange, C.orange) + T(254, 34, 'みじかい はり → じ', { fs: 11, c: C.sub }) + T(254, 62, hourEn, { fs: tw(hourEn, 18) > 130 ? (tw(hourEn, 14) > 130 ? 12 : 14) : 18, c: C.orange });
    b += D.box(184, 98, 140, 62, C.light, C.blue) + T(254, 118, 'ながい はり → ふん', { fs: 11, c: C.sub }) + T(254, 146, minEn, { fs: tw(minEn, 18) > 130 ? (tw(minEn, 14) > 130 ? 12 : 14) : 18, c: C.blue });
    b += '<line x1="182" y1="45" x2="' + hx.toFixed(1) + '" y2="' + hy.toFixed(1) + '" stroke="' + C.orange + '" stroke-width="2" stroke-dasharray="5 4"/>';
    b += '<line x1="182" y1="129" x2="' + mx.toFixed(1) + '" y2="' + my.toFixed(1) + '" stroke="' + C.blue + '" stroke-width="2" stroke-dasharray="5 4"/>';
    return D.svg(330, 180, b);
  };

  /* ---------- 英語：たてものは みぎがわ／ひだりがわ ---------- */
  D.side = function (dir) {
    var b = '<rect x="0" y="0" width="330" height="170" fill="#EAF6E8"/><rect x="140" y="0" width="50" height="170" fill="#CFD6E0"/>';
    b += '<line x1="165" y1="0" x2="165" y2="170" stroke="#fff" stroke-width="3" stroke-dasharray="10 8"/>';
    b += '<circle cx="165" cy="150" r="10" fill="' + C.blue + '"/>' + D.arrow(165, 138, 165, 96, 'blue');
    var bx = dir === 'right' ? 206 : 64;
    b += '<rect x="' + bx + '" y="40" width="60" height="50" rx="4" fill="' + C.lyellow + '" stroke="' + C.orange + '" stroke-width="3"/>' + T(bx + 30, 72, '🏢', { fs: 24 });
    b += D.arrow(dir === 'right' ? 178 : 152, 72, dir === 'right' ? 202 : 128, 72, 'orange');
    var lab = dir === 'right' ? "It's on your right.（みぎがわ）" : "It's on your left.（ひだりがわ）";
    b += '<rect x="6" y="6" width="' + (tw(lab, 13) + 16) + '" height="24" rx="8" fill="#fff" stroke="' + C.orange + '"/>' + T(14, 23, lab, { a: 'start', fs: 13, c: C.orange });
    b += T(dir === 'right' ? 90 : 240, 150, 'すすむ むき ↑', { fs: 12, c: C.blue });
    return D.svg(330, 170, b);
  };
})();
