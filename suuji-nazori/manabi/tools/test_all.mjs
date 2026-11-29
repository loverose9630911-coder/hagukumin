// 全教科・全学年・全単元を スマホの画面幅で通して、エラーや はみ出しがないかを確かめる
// 使い方: node tools/test_all.mjs   （manabi フォルダで実行。サーバーは自動で起動）
import { createRequire } from 'node:module';
import { startServer } from './server.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');

const { url, close } = await startServer();
const browser = await chromium.launch();
let failed = 0;
const fail = (m) => { failed++; console.log('  ✗ ' + m); };

// はみ出しの確認（ページの横スクロール・ボタンや吹き出しの中身のはみ出し）
const OVERFLOW = () => {
  const out = [];
  const W = document.documentElement.clientWidth;
  if (document.documentElement.scrollWidth > W + 1) out.push('ページが横に はみ出す ' + document.documentElement.scrollWidth + '>' + W);
  document.querySelectorAll('.choice, .bubble, .fig, .panel, .unit, .grade, .subject').forEach(el => {
    if (el.scrollWidth > el.clientWidth + 2) out.push(el.className + ' の中身が はみ出す: ' + el.textContent.trim().slice(0, 30));
    const r = el.getBoundingClientRect();
    if (r.right > W + 1 || r.left < -1) out.push(el.className + ' が画面の外: ' + el.textContent.trim().slice(0, 30));
  });
  return out;
};

for (const width of [390, 320]) {
  console.log(`\n画面幅 ${width}px`);
  const ctx = await browser.newContext({ viewport: { width, height: width === 320 ? 640 : 844 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(url + '/manabi/?nosw');
  await page.evaluate(() => window.__manabi.setDelay(900));

  // ホーム・学年・単元の画面
  for (const st of [{ s: 'home' }, { s: 'settings' }]) {
    await page.evaluate((st) => { history.replaceState(st, ''); dispatchEvent(new PopStateEvent('popstate', { state: st })); }, st);
    for (const o of await page.evaluate(OVERFLOW)) fail(st.s + ': ' + o);
  }
  const units = await page.evaluate(() => {
    const out = [];
    for (const s of ['math', 'english', 'kokugo']) for (let g = 1; g <= 6; g++) (window.MANABI.units[s][g] || []).forEach((u, i) => out.push([s, g, i, u.id]));
    return out;
  });
  const counts = {};
  for (const s of ['math', 'english', 'kokugo']) for (let g = 1; g <= 6; g++) {
    await page.evaluate(([s, g]) => { const st = { s: 'units', subject: s, grade: g }; history.replaceState(st, ''); dispatchEvent(new PopStateEvent('popstate', { state: st })); }, [s, g]);
    const n = await page.locator('.unit').count();
    counts[s] = (counts[s] || 0) + n;
    if (!n) fail(`${s} ${g}年: 単元が ない`);
    for (const o of await page.evaluate(OVERFLOW)) fail(`${s} ${g}年 単元一覧: ${o}`);
  }

  // 各単元：5回 出題画面を ひらいて はみ出しを確認し、1問は まちがえて 解説パネルも確認
  for (const [s, g, i, id] of units) {
    const name = `${s} ${g}年 ${id}`;
    for (let t = 0; t < 5; t++) {
      await page.evaluate(([s, g, i]) => window.__manabi.start(s, g, i), [s, g, i]);
      if (await page.locator('.choice').count() !== 4) fail(name + ': 4択が出ない');
      for (const o of await page.evaluate(OVERFLOW)) fail(name + ': ' + o);
    }
    const st = await page.evaluate(() => window.__manabi.state());
    await page.locator('.choice').nth((st.answer + 1) % 4).click();
    await page.waitForSelector('.panel.show', { timeout: 3000 }).catch(() => fail(name + ': 解説パネルが出ない'));
    for (const o of await page.evaluate(OVERFLOW)) fail(name + '（解説）: ' + o);
    await page.waitForFunction(() => { const s = window.__manabi.state(); return s && s.i === 1; }, null, { timeout: 4000 }).catch(() => fail(name + ': 自動で次の問題に進まない'));
  }
  console.log(`  単元数 算数 ${counts.math}・英語 ${counts.english}・国語 ${counts.kokugo}（合計 ${units.length}）`);
  if (errors.length) fail('コンソールのエラー: ' + errors.slice(0, 5).join(' / '));
  else console.log('  ✓ コンソールのエラーなし');
  await ctx.close();
}
await browser.close();
close();
console.log(failed ? `\n失敗 ${failed} 件` : '\nすべて合格');
process.exit(failed ? 1 : 0);
