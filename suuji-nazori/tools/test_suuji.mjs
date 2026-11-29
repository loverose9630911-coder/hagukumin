// すうじとなかまたち のテスト（Playwright / Chromium・スマホ幅）
// 使い方: node suuji-nazori/tools/test_suuji.mjs   （サーバーは自動で起動）
import { createRequire } from 'node:module';
import { startServer } from '../manabi/tools/server.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');

const { url, close } = await startServer();
const browser = await chromium.launch();
let failed = 0;
function ok(c, m) { if (c) console.log('  ✓ ' + m); else { failed++; console.log('  ✗ ' + m); } }

async function newPage(w = 390, h = 844, init) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: false });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  if (init) await page.addInitScript(init);
  await page.goto(url + '/index.html');
  return { page, errors, ctx };
}

// いま ひらいている なぞりを 指で なぞる（すべての画を じゅんに）
async function traceAll(page) {
  const strokes = await page.evaluate(() => window.__nz.tr.model.strokes.map(s => s.pts));
  for (const pts of strokes) {
    const pos = await page.evaluate((pts) => pts.map(p => window.__nz.toClient(p[0], p[1])), pts);
    await page.mouse.move(pos[0][0], pos[0][1]);
    await page.mouse.down();
    for (let i = 1; i < pos.length; i += 2) await page.mouse.move(pos[i][0], pos[i][1]);
    await page.mouse.move(pos[pos.length - 1][0], pos[pos.length - 1][1]);
    await page.mouse.up();
  }
}
const OVERFLOW = () => {
  const W = document.documentElement.clientWidth, out = [];
  document.querySelectorAll('.screen:not(.hidden) *').forEach(el => {
    const r = el.getBoundingClientRect();
    if (r.width && (r.right > W + 1 || r.left < -1) && !el.closest('#confetti')) out.push((el.className || el.tagName) + ' ' + Math.round(r.left) + '〜' + Math.round(r.right));
  });
  return out.slice(0, 5);
};

try {
  console.log('1. メニュー：1〜100 すべて・51〜100 は 10ずつ・かけざん わりざん 5だん');
  {
    const { page, errors, ctx } = await newPage();
    const nums = await page.$$eval('.numbtn', bs => bs.map(b => +b.dataset.n));
    ok(nums.length === 100 && nums.every((n, i) => n === i + 1), 'すうじボタンが 1〜100 の 100こ');
    const labels = await page.$$eval('#grid-big .sub-label', ls => ls.map(l => l.textContent));
    ok(labels.join('|') === '５１〜６０|６１〜７０|７１〜８０|８１〜９０|９１〜１００', '51〜100 の 見出し：' + labels.join(' '));
    const per = await page.$$eval('#grid-big .num-grid', gs => gs.map(g => g.children.length));
    ok(per.every(n => n === 10), '各だんに 10こずつ');
    const st = await page.$$eval('.stagebtn', bs => bs.map(b => b.classList.contains('locked')));
    ok(st.length === 5 && !st[0] && st.slice(1).every(Boolean), 'かけざん・わりざん 5だん（はじめは 1だんめ だけ ひらいている）');
    ok(errors.length === 0, 'エラーなし ' + errors.join(' / '));
    await ctx.close();
  }

  console.log('2. 73 を なぞると どうぶつが 73ひき（10の まとまり 8こ）');
  {
    const { page, errors, ctx } = await newPage();
    await page.locator('.numbtn[data-n="73"]').click();
    ok(await page.locator('#tr-number').textContent() === '73', 'なぞり画面に 73');
    await traceAll(page);
    await page.waitForSelector('#praise:not(.hidden)', { timeout: 60000 });
    ok(await page.locator('#cele-stage .tf').count() === 8, '10の まとまりが 8こ');
    ok(await page.locator('#cele-stage .slot .ch').count() === 73, 'どうぶつが 73ひき');
    ok((await page.locator('#praise-msg').textContent()).includes('73'), 'ほめことばに 73');
    ok(await page.locator('#btn-next').isVisible() && !(await page.locator('#btn-qnext').isVisible()), 'すうじの ときの ボタン（つぎの すうじ）');
    await page.locator('#btn-next').click();
    ok(await page.locator('#tr-number').textContent() === '74', '「つぎの すうじ」で 74 へ');
    ok(errors.length === 0, 'エラーなし ' + errors.join(' / '));
    await ctx.close();
  }

  console.log('3. 問題の中身（各だん 300回）：こたえが 正しく、3つの こたえは ちがう かず');
  {
    const { page, errors, ctx } = await newPage();
    const res = await page.evaluate(() => {
      const nz = window.__nz, bad = [], seen = {};
      for (let s = 0; s < 5; s++) {
        for (let t = 0; t < 60; t++) {
          nz.startStage(s);
          const qz = nz.quiz();
          if (qz.qs.length !== 5) bad.push('5もん でない');
          if (new Set(qz.qs.map(q => q.key)).size !== 5) bad.push('同じ問題が 2回');
          qz.qs.forEach(q => {
            const want = q.kind === 'mul' ? q.n * q.k : q.total / q.d;
            if (q.ans !== want || (q.kind === 'div' && q.total !== q.d * q.q)) bad.push('こたえ ' + JSON.stringify(q));
            const r = { s1: [2, 5, 2, 4], s2: [2, 5, 1, 9], s3: [6, 9, 1, 9], s4: [2, 4, 1, 5], s5: [2, 9, 1, 9] }[nz.stages[s].id];
            const a = q.kind === 'mul' ? q.n : q.d, b = q.kind === 'mul' ? q.k : q.q;
            if (a < r[0] || a > r[1] || b < r[2] || b > r[3]) bad.push('はんい ' + nz.stages[s].id + JSON.stringify(q));
            if (nz.stages[s].id === 's2' && [2, 3, 4, 5].indexOf(q.n) < 0) bad.push('2・5・3・4の だんでない');
            seen[nz.stages[s].id + q.key] = 1;
          });
        }
        // 画面の 3つの こたえ
        for (let t = 0; t < 60; t++) {
          nz.startStage(s);
          const q = nz.quiz().qs[0];
          const vs = [...document.querySelectorAll('#q-choices .ansbtn')].map(b => +b.dataset.v);
          if (vs.length !== 3 || new Set(vs).size !== 3 || vs.filter(v => v === q.ans).length !== 1 || vs.some(v => !(v > 0))) bad.push('こたえの ボタン ' + vs.join(',') + ' / ' + q.ans);
          const txt = document.getElementById('q-text').textContent + document.getElementById('q-expr').textContent;
          if (/undefined|NaN/.test(txt)) bad.push('文に undefined');
        }
      }
      return { bad: bad.slice(0, 8), n: bad.length, kinds: Object.keys(seen).length };
    });
    ok(res.n === 0, 'まちがい 0 件 ' + res.bad.join(' / '));
    ok(res.kinds > 150, '問題の しゅるい ' + res.kinds + '（かたよって いない）');
    ok(errors.length === 0, 'エラーなし ' + errors.join(' / '));
    await ctx.close();
  }

  console.log('4. かぞえかたの よみ（こえ）');
  {
    const { page, ctx } = await newPage();
    const r = await page.evaluate(() => {
      const nz = window.__nz;
      return { hiki: [1, 2, 3, 4, 5, 6, 7, 8, 9].map(nz.hikiYomi).join(','), ko: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 16, 18, 20].map(nz.koYomi).join(','),
        disp: [1, 2, 3, 4, 6, 8, 9].map(nz.hikiDisp).join(',') };
    });
    ok(r.hiki === 'いっぴき,にひき,さんびき,よんひき,ごひき,ろっぴき,ななひき,はっぴき,きゅうひき', '〜ひき：' + r.hiki);
    ok(r.ko === 'いっこ,にこ,さんこ,よんこ,ごこ,ろっこ,ななこ,はっこ,きゅうこ,じゅっこ,じゅういっこ,じゅうろっこ,じゅうはっこ,にじゅっこ', '〜こ：' + r.ko);
    ok(r.disp === '1ぴき,2ひき,3びき,4ひき,6ぴき,8ぴき,9ひき', '画面の 〜ひき：' + r.disp);
    await ctx.close();
  }

  console.log('5. 1だんめを とおしで：まちがい→かぞえて みせる→せいかい→なぞる→おいわい→5もん→けっか→2だんめが ひらく');
  {
    const { page, errors, ctx } = await newPage();
    await page.locator('.stagebtn[data-stage="0"]').click();
    ok(await page.locator('#scr-quiz:not(.hidden)').count() === 1, 'もんだい画面');
    for (let i = 0; i < 5; i++) {
      const q = await page.evaluate(() => { const z = window.__nz.quiz(); return z.qs[z.idx]; });
      if (i === 0) {
        const wrong = page.locator('#q-choices .ansbtn:not([data-v="' + q.ans + '"])').first();
        await wrong.click();
        await page.waitForFunction(() => document.querySelectorAll('#q-pic .tot').length > 0, null, { timeout: 8000 });
        await page.waitForFunction(() => !window.__nz.quiz().busy, null, { timeout: 15000 });
        const tots = await page.$$eval('#q-pic .tot', ts => ts.map(t => +t.textContent));
        ok(tots.length === q.k && tots[tots.length - 1] === q.ans && tots.every((t, j) => t === q.n * (j + 1)), 'まちがえると おさらごとに かぞえて みせる（' + tots.join(',') + '）');
      }
      await page.locator('#q-choices .ansbtn[data-v="' + q.ans + '"]').click();
      await page.waitForSelector('#scr-trace:not(.hidden)', { timeout: 5000 });
      ok(await page.locator('#tr-number').textContent() === String(q.ans), (i + 1) + 'もんめ：こたえ ' + q.ans + ' を なぞる画面');
      await traceAll(page);
      await page.waitForSelector('#praise:not(.hidden)', { timeout: 30000 });
      const shown = await page.locator('#cele-stage .plate .fr span:not(.hide)').count();
      ok(shown === q.ans, 'おいわいで くだものが ' + shown + 'こ（' + q.n + '×' + q.k + '）');
      ok(await page.locator('#btn-qnext').isVisible() && !(await page.locator('#btn-next').isVisible()), 'もんだいの ときの ボタン');
      await page.locator('#btn-qnext').click();
    }
    await page.waitForSelector('#btn-qagain:not(.hidden)', { timeout: 5000 });
    const msg = await page.locator('#praise-msg').textContent();
    ok(msg.includes('4もん') && msg.includes('ひらいたよ'), 'けっか：' + msg);
    ok(await page.locator('.res-stars').textContent() === '★★★', '★2（4/5）');
    const rec = await page.evaluate(() => JSON.parse(localStorage.getItem('suuji.mul')));
    ok(rec.stars.s1 === 2, '★が 保存される');
    await page.locator('#btn-qhome').click();
    const locked = await page.$$eval('.stagebtn', bs => bs.map(b => b.classList.contains('locked')));
    ok(!locked[1] && locked[2], '2だんめが ひらき、3だんめは まだ');
    ok(errors.length === 0, 'エラーなし ' + errors.join(' / '));
    await ctx.close();
  }

  console.log('6. わりざん（4だんめ）：まちがい→くばって みせる→せいかい→なぞる→くばる おいわい');
  {
    const { page, errors, ctx } = await newPage(390, 844, () => { try { localStorage.setItem('suuji.mul.all', '1'); } catch (e) {} });
    ok(await page.locator('.stagebtn.locked').count() === 0, '（おうちの ひと）ぜんぶ ひらく 設定で 5だん すべて ひらく');
    await page.locator('.stagebtn[data-stage="3"]').click();
    const q = await page.evaluate(() => { const z = window.__nz.quiz(); return z.qs[z.idx]; });
    await page.locator('#q-choices .ansbtn:not([data-v="' + q.ans + '"])').first().click();
    await page.waitForFunction(() => !window.__nz.quiz().busy, null, { timeout: 20000 });
    const per = await page.$$eval('#q-pic .plate .fr', fs => fs.map(f => f.children.length));
    ok(per.length === q.d && per.every(n => n === q.q), '1ぴき ' + q.q + 'こずつ くばって みせる（' + per.join(',') + '）');
    await page.locator('#q-choices .ansbtn[data-v="' + q.ans + '"]').click();
    await page.waitForSelector('#scr-trace:not(.hidden)');
    await traceAll(page);
    await page.waitForSelector('#praise:not(.hidden)', { timeout: 30000 });
    const per2 = await page.$$eval('#cele-stage .plate .fr', fs => fs.map(f => f.children.length));
    ok(per2.length === q.d && per2.every(n => n === q.q), 'おいわいで ' + q.total + 'こを ' + q.d + 'ひきに くばる');
    ok((await page.locator('#praise-msg').textContent()).includes(q.total + ' ÷ ' + q.d + ' ＝ ' + q.q), 'しき：' + q.total + '÷' + q.d + '＝' + q.q);
    ok(errors.length === 0, 'エラーなし ' + errors.join(' / '));
    await ctx.close();
  }

  console.log('7. いちばん 大きい もんだい（9×9・81÷9）でも 画面から はみ出さない（390px・320px）');
  for (const [w, h] of [[390, 844], [320, 568]]) {
    const { page, errors, ctx } = await newPage(w, h, () => { try { localStorage.setItem('suuji.mul.all', '1'); } catch (e) {} });
    for (const [s, patch] of [[2, { n: 9, k: 9 }], [4, { d: 9, q: 9, total: 81 }]]) {
      // 1もんめを いちばん 大きい 問題に おきかえて 表示しなおす（idx を -1 に して「つぎの もんだい」）
      await page.evaluate(([s, patch]) => {
        window.__nz.startStage(s);
        const z = window.__nz.quiz();
        Object.assign(z.qs[0], patch);
        z.qs[0].ans = patch.n ? patch.n * patch.k : patch.q;
        z.idx = -1;
        document.getElementById('btn-qnext').click();
      }, [s, patch]);
      const o = await page.evaluate(OVERFLOW);
      ok(o.length === 0, `${w}px ${s === 2 ? '9×9' : '81÷9'} の もんだい画面：はみ出しなし ${o.join(' / ')}`);
      if (s === 2) {
        await page.locator('#q-choices .ansbtn[data-v="81"]').click();
        await page.waitForSelector('#scr-trace:not(.hidden)');
        await traceAll(page);
        await page.waitForSelector('#praise:not(.hidden)', { timeout: 40000 });
        const shown = await page.locator('#cele-stage .plate .fr span:not(.hide)').count();
        const o3 = await page.evaluate(() => {
          const st = document.getElementById('cele-stage').getBoundingClientRect(), out = [];
          document.querySelectorAll('#cele-stage .plate').forEach(p => { const r = p.getBoundingClientRect(); if (r.bottom > st.bottom + 1 || r.top < st.top - 1 || r.right > st.right + 1 || r.left < st.left - 1) out.push('plate'); });
          return out;
        });
        ok(shown === 81 && o3.length === 0, `${w}px 9×9 の おいわい：くだもの ${shown}こ、おさらが 画面に おさまる ${o3.length ? '✗' + o3.length : ''}`);
        await page.locator('#btn-qhome').click();
      }
    }
    await page.locator('#q-back').click().catch(() => {});
    await page.evaluate(() => { document.querySelectorAll('.screen').forEach(s => s.classList.toggle('hidden', s.id !== 'scr-menu')); });
    // 上の どうぶつ 7ひきの ならび（#friends）は 今回の変更の前から 320px で はみ出す（別件として報告）
    const o2 = (await page.evaluate(OVERFLOW)).filter(x => !/^friends|^ch /.test(x));
    ok(o2.length === 0, `${w}px メニュー（今回 追加・変更した ところ）：はみ出しなし ${o2.join(' / ')}`);
    ok(errors.length === 0, 'エラーなし ' + errors.join(' / '));
    await ctx.close();
  }
} finally {
  await browser.close();
  close();
}
console.log(failed ? `\n失敗 ${failed} 件` : '\nすべて合格');
process.exit(failed ? 1 : 0);
