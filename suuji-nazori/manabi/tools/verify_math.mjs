// 算数の全単元を 何千回も出題して、正解が本当に正しいかを 別の計算で確かめる
// 使い方: node tools/verify_math.mjs [回数]   （manabi フォルダで実行。既定 2000回／単元）
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ctx = { window: {} };
vm.createContext(ctx);
for (const f of ['data/common.js', 'data/diagrams.js', 'data/math.js']) vm.runInContext(fs.readFileSync(path.join(here, f), 'utf8'), ctx, { filename: f });
const M = ctx.window.MANABI;
const N = +(process.argv[2] || 2000);

/* ---------- 分数（厳密な計算） ---------- */
const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a; };
class Fr {
  constructor(n, d = 1) { if (d < 0) { n = -n; d = -d; } const g = gcd(n, d) || 1; this.n = n / g; this.d = d / g; }
  static parseDec(s) { const [i, f = ''] = s.split('.'); return new Fr(Number(i + f), 10 ** f.length); }
  add(o) { return new Fr(this.n * o.d + o.n * this.d, this.d * o.d); }
  sub(o) { return new Fr(this.n * o.d - o.n * this.d, this.d * o.d); }
  mul(o) { return new Fr(this.n * o.n, this.d * o.d); }
  div(o) { return new Fr(this.n * o.d, this.d * o.n); }
  eq(o) { return o && this.n === o.n && this.d === o.d; }
  toString() { return this.d === 1 ? String(this.n) : this.n + '/' + this.d; }
}
function evalExpr(src) { // + - * / ( ) と小数
  const t = src.replace(/\s+/g, '').match(/\d+(?:\.\d+)?|[-+*/()]/g); let i = 0;
  const peek = () => t[i], next = () => t[i++];
  function prim() { const x = next(); if (x === '(') { const v = expr(); next(); return v; } if (x === '-') return new Fr(0).sub(prim()); return Fr.parseDec(x); }
  function term() { let v = prim(); while (peek() === '*' || peek() === '/') { const op = next(); const w = prim(); v = op === '*' ? v.mul(w) : v.div(w); } return v; }
  function expr() { let v = term(); while (peek() === '+' || peek() === '-') { const op = next(); const w = term(); v = op === '+' ? v.add(w) : v.sub(w); } return v; }
  const v = expr(); if (i !== t.length) throw new Error('式が読めない: ' + src); return v;
}

/* ---------- 選択肢の文字を読む ---------- */
function text(html) {
  return String(html)
    .replace(/\{([^|{}]+)\|[^{}]+\}/g, '$1')
    .replace(/<rt>.*?<\/rt>/g, '')
    .replace(/<span class="mixed">(\d+)<span class="frac"><span>(\d+)<\/span><span>(\d+)<\/span><\/span><\/span>/g, '$1 $2/$3')
    .replace(/<span class="frac"><span>(\d+)<\/span><span>(\d+)<\/span><\/span>/g, '$1/$2')
    .replace(/<[^>]*>/g, '').trim();
}
function parseNum(s) {
  s = s.trim(); let m;
  if ((m = s.match(/^(\d+) (\d+)\/(\d+)$/))) return new Fr(+m[1] * +m[3] + +m[2], +m[3]);
  if ((m = s.match(/^(\d+)\/(\d+)$/))) return new Fr(+m[1], +m[2]);
  if ((m = s.match(/^\d+(\.\d+)?$/))) return Fr.parseDec(s);
  return null;
}
const UNITS = { mm: ['L', 1], cm: ['L', 10], m: ['L', 1000], km: ['L', 1e6], mL: ['V', 1], dL: ['V', 100], L: ['V', 1000],
  g: ['W', 1], kg: ['W', 1000], t: ['W', 1e6], 'じかん': ['T', 60], 'ぷん': ['T', 1], 'ふん': ['T', 1], min: ['T', 1] };
function parseQty(s) {
  const re = /(\d+(?:\.\d+)?)(km|cm|mm|mL|dL|kg|じかん|ぷん|ふん|m|L|g|t)/g; let m, tot = new Fr(0), dim = null, used = '';
  while ((m = re.exec(s))) { const u = UNITS[m[2]]; if (dim && dim !== u[0]) return null; dim = u[0]; tot = tot.add(Fr.parseDec(m[1]).mul(new Fr(u[1]))); used += m[0]; }
  return used === s.replace(/\s/g, '') ? { dim, v: tot } : null;
}
function parseJ(s) { // 3億5000万
  const m = s.match(/^(?:(\d+)兆)?(?:(\d+)億)?(?:(\d+)万)?(\d+)?$/); if (!m || !s) return null;
  return (+(m[1] || 0)) * 1e12 + (+(m[2] || 0)) * 1e8 + (+(m[3] || 0)) * 1e4 + (+(m[4] || 0));
}
function parseClock(s) {
  const m = s.match(/^(\d+)じ(?:(はん)|(\d+)(ふん|ぷん))?$/); if (!m) return null;
  return { h: +m[1], m: m[2] ? 30 : m[3] ? +m[3] : 0 };
}
function stripUnit(s, unit) { const u = text(unit || ''); return u && s.endsWith(u) ? s.slice(0, -u.length).trim() : s; }

/* ---------- 正しい選択肢を判定する ---------- */
function correctFlags(q) {
  const c = q.check || {}, T = q.choices.map(text);
  switch (c.t) {
    case 'num': { const v = evalExpr(c.expr); return T.map(s => { const x = parseNum(stripUnit(s, c.unit)); if (!x || !x.eq(v)) return false; if (c.lowest) { const m = s.match(/(\d+)\/(\d+)$/); if (m && gcd(+m[1], +m[2]) !== 1) return false; } return true; }); }
    case 'count': { const n = (q.fig.match(/<span>/g) || []).length; return T.map(s => +s === n); }
    case 'max': { const v = T.map(Number); const mx = Math.max(...v); return v.map(x => x === mx); }
    case 'clock': return T.map(s => { const k = parseClock(s); return !!k && k.h === c.h && k.m === c.m; });
    case 'shape': return T.map(s => s === text(c.name));
    case 'fracfig': { const d = +q.fig.match(/data-d="(\d+)"/)[1], k = +q.fig.match(/data-k="(\d+)"/)[1]; const v = new Fr(k, d); return T.map(s => { const x = parseNum(s); return !!x && x.eq(v); }); }
    case 'qty': {
      const base = UNITS[c.base]; const want = new Fr(c.value).mul(new Fr(base[1]));
      return T.map(s => { const p = parseQty(s); return !!p && p.dim === base[0] && p.v.eq(want) && (!c.unit || s.endsWith(c.unit)); });
    }
    case 'divmod': return T.map(s => { const m = s.match(/^(\d+)(?: あまり (\d+))?$/); if (!m) return false; const qq = +m[1], r = +(m[2] || 0); return qq * c.b + r === c.a && r >= 0 && r < c.b; });
    case 'tri': { const [a, b, d] = c.sides.slice().sort((x, y) => x - y); const name = a * a + b * b === d * d ? '直角三角形' : (a === d ? '正三角形' : (a === b || b === d ? '二等辺三角形' : '?')); return T.map(s => s === name); }
    case 'solve': return T.map(s => { const x = parseNum(s); if (!x) return false; const e = c.eq.replace('□', '(' + x.toString() + ')').replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-'); const [l, r] = e.split('='); return evalExpr(l).eq(evalExpr(r)); });
    case 'jnum': return T.map(s => parseJ(s) === c.value);
    case 'round': { const v = Math.floor(c.n / c.p + 0.5) * c.p; return T.map(s => +s === v); }
    case 'lcm': { let l = c.a; while (l % c.b) l += c.a; return T.map(s => +s === l); }
    case 'gcd': return T.map(s => +s === gcd(c.a, c.b));
    case 'even': return T.map(s => +s % 2 === 0);
    case 'odd': return T.map(s => +s % 2 === 1);
    case 'notdiv': return T.map(s => c.n % +s !== 0);
    case 'mean': { const v = c.data.reduce((a, b) => a + b, 0) / c.data.length; return T.map(s => +s === v); }
    case 'reduce': { const v = new Fr(c.n, c.d); return T.map(s => { const m = s.match(/^(\d+)\/(\d+)$/); return !!m && gcd(+m[1], +m[2]) === 1 && new Fr(+m[1], +m[2]).eq(v); }); }
    case 'ratio': return T.map(s => { const m = s.match(/^(\d+) : (\d+)$/); return !!m && gcd(+m[1], +m[2]) === 1 && +m[1] * c.b === +m[2] * c.a; });
    case 'formula': return T.map(s => [7, 13].every(x => { const e = s.replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-').replace(/x/g, '(' + x + ')'); return evalExpr(e).eq(evalExpr(c.f.replace(/x/g, '(' + x + ')'))); }));
    case 'stat': {
      const d = c.data.slice().sort((a, b) => a - b), n = d.length;
      const cnt = {}; d.forEach(x => cnt[x] = (cnt[x] || 0) + 1); const top = Math.max(...Object.values(cnt));
      const modes = Object.keys(cnt).filter(k => cnt[k] === top).map(Number);
      if (c.kind === 'mode' && modes.length !== 1) throw new Error('最頻値が1つに決まらない');
      const v = c.kind === 'mean' ? d.reduce((a, b) => a + b, 0) / n : c.kind === 'median' ? d[(n - 1) / 2] : modes[0];
      return T.map(s => +stripUnit(s, c.unit) === v);
    }
    default: throw new Error('check がない／未対応: ' + JSON.stringify(c));
  }
}

let fails = 0, total = 0;
const problems = [];
for (let g = 1; g <= 6; g++) {
  for (const u of M.units.math[g] || []) {
    const rng = M.rng(1234 + g * 100 + u.id.length);
    let bad = 0;
    for (let i = 0; i < N; i++) {
      total++;
      let q;
      try { q = u.gen(rng); } catch (e) { bad++; if (bad <= 3) problems.push(`${g}年 ${u.id}: 生成エラー ${e.message}`); continue; }
      const errs = [];
      if (!Array.isArray(q.choices) || q.choices.length !== 4) errs.push('4択でない');
      if (new Set(q.choices.map(M.choiceKey)).size !== 4) errs.push('選択肢が重複');
      const blob = [q.q, q.explain, q.fig || '', ...q.choices].join(' ');
      if (/undefined|NaN|Infinity|null/.test(blob)) errs.push('undefined/NaN を含む');
      if (!q.key) errs.push('key なし');
      if (/[{}<>]/.test(q.say + q.explainSay + q.ansSay)) errs.push('読み上げに記号が残る');
      try {
        const f = correctFlags(q);
        const k = f.filter(Boolean).length;
        if (k !== 1) errs.push('正しい選択肢が ' + k + 'こ');
        else if (!f[q.answer]) errs.push('answer が正解を指していない');
      } catch (e) { errs.push('判定エラー ' + e.message); }
      if (errs.length) { bad++; if (bad <= 3) problems.push(`${g}年 ${u.id}: ${errs.join('・')}\n   問題: ${text(q.q)} ${q.fig ? '[図] ' + text(q.fig).slice(0, 40) : ''}\n   選択肢: ${q.choices.map(text).join(' / ')}  answer=${q.answer} check=${JSON.stringify(q.check)}`); }
    }
    fails += bad;
    console.log(`${bad ? '✗' : '✓'} ${g}年 ${u.id.padEnd(12)} ${M.plain(u.title)}  ${bad ? bad + '/' + N + ' 件の問題' : ''}`);
  }
}
problems.forEach(p => console.log(p));
console.log(`\n${total} 問を確認。${fails ? '問題 ' + fails + ' 件' : 'すべて正しい'}`);
process.exit(fails ? 1 : 0);
