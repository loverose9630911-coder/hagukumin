// すべての 解説図を ブラウザで かいて、図の 部品が 枠（viewBox）の 外に はみ出して いないか・文字どうしが かさなって いないかを 調べる
// 使い方: node tools/check_figs.mjs [1単元あたりの図の数]   （manabi フォルダで実行。既定 25。Playwright を 使う）
import fs from 'node:fs'; import vm from 'node:vm'; import path from 'node:path'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), N = +(process.argv[2] || 25);
const ctx = { window: {} }; vm.createContext(ctx);
for (const f of ['data/common.js','data/diagrams.js','data/photos.js','data/math.js','data/english.js','data/kanji.js','data/kokugo.js']) vm.runInContext(fs.readFileSync(path.join(APP,f),'utf8'), ctx, {filename:f});
const M = ctx.window.MANABI; const items = [];
for (const subj of ['math','english','kokugo']) for (let g=1; g<=6; g++) for (const u of (M.units[subj][g]||[])) {
  const r = M.rng(77+g); const seen = new Set();
  for (let i = 0; i < N * 4 && seen.size < N; i++) { const q = u.gen(r); if (!q.explainFig || q.explainFig.indexOf('<svg') < 0) continue; const k = q.explainFig.replace(/mk\d+/g,''); if (seen.has(k)) continue; seen.add(k); items.push({ id: `${subj} ${g}年 ${u.id}`, fig: q.explainFig }); }
}
const { chromium } = createRequire(import.meta.url)('playwright'); const b = await chromium.launch(); const p = await b.newPage();
const css = fs.readFileSync(path.join(APP,'app.css'),'utf8');
const bad = {}; let total = 0;
for (let i = 0; i < items.length; i += 60) {
  const chunk = items.slice(i, i + 60);
  await p.setContent(`<!doctype html><meta charset="utf-8"><style>${css}</style><body>` + chunk.map((it, k) => `<div class="pn-fig" data-k="${k}">${it.fig}</div>`).join('') + '</body>');
  const res = await p.evaluate(() => {
    const out = [];
    document.querySelectorAll('.pn-fig').forEach(div => {
      const k = +div.dataset.k;
      div.querySelectorAll(':scope > svg').forEach(svg => {
        const vb = svg.viewBox.baseVal; const W = vb.width, H = vb.height;
        svg.querySelectorAll('text, circle, rect, line, path, polygon, polyline, ellipse').forEach(el => {
          if (el.closest('defs') || el.closest('marker')) return;
          if (el.parentElement.closest('svg') !== svg) return; // 中に 入れた 時計などは その svg の 中で 切りとられるので 見ない
          let bb; try { bb = el.getBBox(); } catch (e) { return; }
          if (!bb.width && !bb.height) return;
          // ネストした svg の 中は その svg の 位置を 足す
          let ox = 0, oy = 0, pp = el.parentElement;
          while (pp && pp !== svg) { if (pp.tagName === 'svg') { ox += +pp.getAttribute('x') || 0; oy += +pp.getAttribute('y') || 0; } pp = pp.parentElement; }
          const sw = el.tagName === 'text' ? 0 : (parseFloat(el.getAttribute('stroke-width')) || 0) / 2;
          const x1 = bb.x + ox - sw, y1 = bb.y + oy - sw, x2 = bb.x + ox + bb.width + sw, y2 = bb.y + oy + bb.height + sw;
          const tol = el.tagName === 'text' ? 1 : 1.5;
          if (x1 < -tol || y1 < -tol || x2 > W + tol || y2 > H + tol) out.push([k, el.tagName + (el.tagName === 'text' ? '「' + el.textContent.slice(0, 24) + '」' : ''), [x1, y1, x2, y2].map(v => Math.round(v)).join(','), W + 'x' + H]);
        });
        // 文字どうしの かさなり（小さい ほうの 25% 以上 かさなる もの）
        const ts = [...svg.querySelectorAll('text')].filter(t => t.parentElement.closest('svg') === svg && t.textContent.trim()).map(t => { const bb = t.getBBox(); return { t: t.textContent.slice(0, 16), x1: bb.x, y1: bb.y + bb.height * 0.2, x2: bb.x + bb.width, y2: bb.y + bb.height * 0.85 }; });
        for (let i = 0; i < ts.length; i++) for (let j = i + 1; j < ts.length; j++) {
          const A = ts[i], B = ts[j]; const ix = Math.min(A.x2, B.x2) - Math.max(A.x1, B.x1), iy = Math.min(A.y2, B.y2) - Math.max(A.y1, B.y1);
          if (ix <= 0 || iy <= 0) continue;
          const sm = Math.min((A.x2 - A.x1) * (A.y2 - A.y1), (B.x2 - B.x1) * (B.y2 - B.y1));
          if (ix * iy > 0.25 * sm) out.push([k, 'かさなり「' + A.t + '」と「' + B.t + '」', [Math.round(A.x1), Math.round(A.y1)].join(','), W + 'x' + H]);
        }
      });
    });
    return out;
  });
  total += chunk.length;
  res.forEach(([k, what, box, size]) => { const id = chunk[k].id; (bad[id] = bad[id] || new Set()).add(what + ' [' + box + '] in ' + size); });
}
await b.close();
const ids = Object.keys(bad);
ids.forEach(id => { const a = [...bad[id]]; console.log('✗ ' + id + ' (' + a.length + ')'); a.slice(0, 4).forEach(x => console.log('    ' + x)); });
console.log(`図 ${total} 枚を 調べた。${ids.length ? 'はみ出し・かさなりの ある 単元: ' + ids.length : 'すべて 枠の 中に おさまって いる'}`);
process.exit(ids.length ? 1 : 0);
