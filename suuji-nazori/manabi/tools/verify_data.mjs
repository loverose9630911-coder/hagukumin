// 英語・国語の全単元を くり返し出題して、データの まちがいを さがす
// 使い方: node tools/verify_data.mjs [回数]   （manabi フォルダで実行。既定 1500回／単元）
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ctx = { window: {} };
vm.createContext(ctx);
for (const f of ['data/common.js', 'data/diagrams.js', 'data/photos.js', 'data/english.js', 'data/kanji.js', 'data/kokugo.js']) vm.runInContext(fs.readFileSync(path.join(here, f), 'utf8'), ctx, { filename: f });
const M = ctx.window.MANABI;
const N = +(process.argv[2] || 1500);

const text = (h) => String(h).replace(/\{([^|{}]+)\|[^{}]+\}/g, '$1').replace(/<rt>.*?<\/rt>/g, '').replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
const HOUR = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
const MIN = { "o'clock": 0, fifteen: 15, thirty: 30, 'forty-five': 45 };
const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

// 1つの単元の中で「英語 ↔ 絵・意味」が1対1になっているか（同じ絵に2つの単語、などを見つける）
function pairCheck(maps, a, b, kind) {
  const k1 = kind + 'f:' + a, k2 = kind + 'r:' + b;
  if (maps.has(k1) && maps.get(k1) !== b) return `「${a}」が「${maps.get(k1)}」と「${b}」の2つに対応`;
  if (maps.has(k2) && maps.get(k2) !== a) return `「${b}」が「${maps.get(k2)}」と「${a}」の2つに対応`;
  maps.set(k1, b); maps.set(k2, a); return null;
}

function check(q, maps) {
  const c = q.check || {}, T = q.choices.map(text), A = T[q.answer];
  switch (c.t) {
    case 'vocab': {
      if (c.mode === 'pic2en') { if (A !== c.en) return '正解が単語と合わない'; return pairCheck(maps, c.en, M.choiceKey(M.unphoto(q.fig)), 'pic'); }
      if (c.mode === 'ja2en') { if (A !== c.en) return '正解が単語と合わない'; return pairCheck(maps, c.en, 'ja:' + text(q.q).replace(/^「|」は えいごで なんと いう？$/g, ''), 'ja'); }
      if (c.mode === 'hear2pic') { if (q.say[1][0] !== c.en) return '読み上げが単語と合わない'; return pairCheck(maps, c.en, M.choiceKey(M.unphoto(q.choices[q.answer])), 'pic'); }
      if (c.mode === 'en2ja') { if (text(q.fig) !== c.en) return '表示が単語と合わない'; return pairCheck(maps, c.en, 'ja:' + A, 'ja'); }
      return '未対応 mode';
    }
    case 'phrase':
      if (c.mode === 'en2ja') { if (text(q.fig) !== c.en) return '表示が英文と合わない'; return pairCheck(maps, c.en, A, 'pja'); }
      if (A !== c.en) return '正解が英文と合わない'; return null;
    case 'fill': if (A !== c.a) return '正解が穴うめの答えと合わない'; if (T.some((t, i) => i !== q.answer && c.w.indexOf(t) < 0)) return '誤答が w にない'; return null;
    case 'letter': return A === c.ch ? null : '文字が合わない';
    case 'next': return A === ABC[ABC.indexOf(c.from) + 1] ? null : 'つぎの文字が合わない';
    case 'time': {
      const ok = T.map(t => { const m = t.match(/^It's (\w+) (o'clock|fifteen|thirty|forty-five)\.$/); return !!m && HOUR.indexOf(m[1]) === c.h && MIN[m[2]] === c.m; });
      return ok.filter(Boolean).length === 1 && ok[q.answer] ? null : '時刻の正解が1つでない';
    }
    case 'kanji-read': case 'kanji-write': case 'kokugo': case 'roma': case 'okuri': case 'dict': case 'bushu': case 'keigo':
      return M.__kokugoCheck(q);
    default: return '未対応の check: ' + JSON.stringify(c);
  }
}

let fails = 0, total = 0; const problems = [];
for (const subj of ['english', 'kokugo']) {
  for (let g = 1; g <= 6; g++) {
    for (const u of (M.units[subj][g] || [])) {
      const rng = M.rng(99 + g * 7 + u.id.length);
      const maps = new Map(); let bad = 0;
      for (let i = 0; i < N; i++) {
        total++; let q;
        try { q = u.gen(rng); } catch (e) { bad++; if (bad <= 3) problems.push(`${subj} ${g}年 ${u.id}: 生成エラー ${e.message}`); continue; }
        const errs = [];
        if (!Array.isArray(q.choices) || q.choices.length !== 4) errs.push('4択でない');
        if (new Set(q.choices.map(M.choiceKey)).size !== 4) errs.push('選択肢が重複');
        if (!(q.answer >= 0 && q.answer < 4)) errs.push('answer が範囲外');
        const blob = [q.q, q.explain, q.fig || '', ...q.choices, JSON.stringify(q.say || ''), JSON.stringify(q.okSay || '')].join(' ');
        if (/undefined|NaN|null/.test(blob)) errs.push('undefined/NaN を含む');
        if (!q.key) errs.push('key なし');
        if (!q.explain) errs.push('解説なし');
        { const ph = q.choices.filter(c => /<img class="photo"/.test(c)).length; if (ph && ph < 4) errs.push('写真と 絵文字が まざった 4択'); }
        const e = check(q, maps); if (e) errs.push(e);
        if (errs.length) { bad++; if (bad <= 3) problems.push(`${subj} ${g}年 ${u.id}: ${errs.join('・')}\n   問題: ${text(q.q)} ${q.fig ? '[図] ' + text(q.fig).slice(0, 40) : ''}\n   選択肢: ${T(q)}  answer=${q.answer}`); }
      }
      fails += bad;
      console.log(`${bad ? '✗' : '✓'} ${subj} ${g}年 ${u.id.padEnd(12)} ${M.plain(u.title)} ${bad ? bad + '/' + N : ''}`);
    }
  }
}
function T(q) { return q.choices.map(text).join(' / '); }
problems.forEach(p => console.log(p));
console.log(`\n${total} 問を確認。${fails ? '問題 ' + fails + ' 件' : 'すべて正しい'}`);
process.exit(fails ? 1 : 0);
