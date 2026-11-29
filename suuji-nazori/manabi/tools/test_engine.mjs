// 出題エンジンのテスト（Playwright / Chromium・スマホ幅）
// 使い方: node tools/test_engine.mjs   （manabi フォルダで実行。サーバーは自動で起動）
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { startServer } from './server.mjs';

const { url, close } = await startServer();
const browser = await chromium.launch();
let failed = 0;
function ok(cond, msg) { if (cond) console.log('  ✓ ' + msg); else { failed++; console.log('  ✗ ' + msg); } }

// ダミー単元：答えは選択肢の中の "正" 。i 番目の問題は key も i で重複しない
const DUMMY = `
  MANABI.units.math[1] = [];
  MANABI.addUnits('math', 1, [{ id: 't', title: 'テスト', icon: '🧪', gen: function (rng) {
    var n = rng.int(1, 100000);
    var c = MANABI.makeChoices('正' + n, ['誤a' + n, '誤b' + n, '誤c' + n], rng);
    return { q: 'もんだい ' + n, choices: c.choices, answer: c.answer, explain: 'せつめい', key: 'k' + n };
  }}]);
`;

async function newPage(init) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  if (init) await page.addInitScript(init);
  await page.goto(url + '/manabi/?nosw');
  await page.evaluate(DUMMY);
  await page.evaluate(() => window.__manabi.setDelay(1200));
  return { page, errors, ctx };
}
const st = (page) => page.evaluate(() => window.__manabi.state());
async function answerCorrect(page) { const s = await st(page); await page.locator('.choice').nth(s.answer).click(); }
async function answerWrong(page) { const s = await st(page); await page.locator('.choice').nth((s.answer + 1) % 4).click(); }
const wait = (ms) => new Promise(r => setTimeout(r, ms));

try {
  console.log('1. 表示・採点・10秒（テストでは1.2秒）で次へ');
  {
    const { page, errors, ctx } = await newPage();
    await page.evaluate(() => window.__manabi.start('math', 1, 0));
    ok(await page.locator('.choice').count() === 4, '4択が表示される');
    ok(await page.locator('[data-act=next]').count() === 0, '「次へ」ボタンがない');
    await answerCorrect(page);
    ok(await page.locator('.choice.is-correct').count() === 1, '正解のボタンが緑になる');
    await page.waitForSelector('.panel.show', { timeout: 2000 });
    ok(await page.locator('.ring').count() === 1, 'カウントの輪が出る');
    ok((await st(page)).i === 0, '答えた直後はまだ同じ問題');
    await wait(1500);
    ok((await st(page)).i === 1, '時間がたつと自動で次の問題へ');
    ok(await page.locator('.choice:not([disabled])').count() === 4, '次の問題の選択肢が押せる');
    ok(errors.length === 0, 'エラーなし ' + errors.join(' / '));
    await ctx.close();
  }

  console.log('2. 連打しても1回だけ採点');
  {
    const { page, errors, ctx } = await newPage();
    await page.evaluate(() => window.__manabi.start('math', 1, 0));
    const s = await st(page);
    await page.evaluate((a) => {
      const b = document.querySelectorAll('.choice');
      b[a].click(); b[a].click(); b[(a + 1) % 4].click();
    }, s.answer);
    const s2 = await st(page);
    ok(s2.correct === 1 && s2.retry === 0, '正解1・やり直し0（2回目以降のタップは無視）');
    ok(errors.length === 0, 'エラーなし');
    await ctx.close();
  }

  console.log('3. 裏に回っている間はカウントが止まる');
  {
    const { page, ctx } = await newPage();
    await page.evaluate(() => window.__manabi.start('math', 1, 0));
    await answerCorrect(page);
    await page.evaluate(() => {
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await wait(2000);
    ok((await st(page)).i === 0, '裏にいる間は進まない');
    await page.evaluate(() => {
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => false });
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await wait(1600);
    ok((await st(page)).i === 1, '戻ると続きから数えて進む');
    await ctx.close();
  }

  // 10問を 正解8・不正解2 で解き、やり直し2問を解いて結果まで行く
  async function runSession(page) {
    await page.evaluate(() => window.__manabi.start('math', 1, 0));
    for (let i = 0; i < 10; i++) {
      if (i === 3 || i === 7) await answerWrong(page); else await answerCorrect(page);
      await page.waitForFunction((n) => { const s = window.__manabi.state(); return !s || s.i > n || s.inRetry; }, i, { timeout: 3000 });
    }
    const s = await st(page);
    ok(s && s.inRetry && s.retry === 2, 'まちがえた2問が最後に「もういちど」で出る');
    ok(await page.locator('.again').count() === 1, '「もういちど！」の表示');
    await answerCorrect(page);
    await page.waitForFunction(() => { const s = window.__manabi.state(); return !s || s.ri === 1; }, null, { timeout: 3000 });
    await answerCorrect(page);
    await page.waitForSelector('.result', { timeout: 3000 });
    const r = await page.evaluate(() => window.__manabi.result());
    ok(r.correct === 8 && r.stars === 2, '8問正解で★2（結果 ' + r.correct + ' / ★' + r.stars + '）');
    ok(r.retryOk === 2, 'もういちど 2/2');
  }

  console.log('4. 10問＋やり直し → 結果・★の保存');
  {
    const { page, errors, ctx } = await newPage();
    await runSession(page);
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('manabi.v1')));
    ok(saved && saved.stars['math-1-t'] === 2, '★が保存される');
    ok(await page.locator('[data-act=again]').count() === 1, '「もういちど」ボタン');
    ok(errors.length === 0, 'エラーなし ' + errors.join(' / '));
    await ctx.close();
  }

  console.log('5. 読み上げ機能がない端末でも最後まで動く');
  {
    const { page, errors, ctx } = await newPage(() => { delete window.speechSynthesis; window.speechSynthesis = undefined; window.SpeechSynthesisUtterance = undefined; });
    await runSession(page);
    ok(errors.length === 0, 'エラーなし ' + errors.join(' / '));
    await ctx.close();
  }

  console.log('6. 保存ができない端末でも最後まで動く');
  {
    const { page, errors, ctx } = await newPage(() => {
      Storage.prototype.getItem = function () { throw new Error('blocked'); };
      Storage.prototype.setItem = function () { throw new Error('blocked'); };
    });
    await runSession(page);
    ok(errors.length === 0, 'エラーなし ' + errors.join(' / '));
    await ctx.close();
  }

  console.log('7. ホーム → 教科 → 学年 → 単元 → 出題、✕ 2回でやめる');
  {
    const { page, errors, ctx } = await newPage();
    await page.evaluate(() => { history.replaceState({ s: 'home' }, ''); });
    await page.reload();
    await page.evaluate(DUMMY);
    await page.evaluate(() => window.__manabi.setDelay(1200));
    await page.locator('[data-subj=math]').click();
    await page.locator('[data-act=grade][data-g="1"]').click();
    await page.locator('[data-act=unit]').first().click();
    ok(await page.locator('.choice').count() === 4, 'タップで出題まで行ける');
    await page.locator('[data-act=quit]').click();
    ok(await page.locator('.quit-hint:not([hidden])').count() === 1, '1回目は確認の表示');
    await page.locator('[data-act=quit]').click();
    ok(await page.locator('.units').count() === 1, '2回目で単元一覧に戻る');
    await page.goBack();
    ok(await page.locator('.grades').count() === 1, 'スマホの「戻る」で学年へ');
    ok(errors.length === 0, 'エラーなし ' + errors.join(' / '));
    await ctx.close();
  }
  console.log('8. 名前と音の設定：すうじアプリの設定を読むだけで、書きかえない');
  {
    const { page, errors, ctx } = await newPage(() => {
      try { localStorage.setItem('suuji.name.disp', 'テスト'); localStorage.setItem('suuji.name.yomi', 'てすと'); localStorage.setItem('suuji.sound', '0'); } catch (e) {}
    });
    await page.evaluate(() => { const st = { s: 'settings' }; history.replaceState(st, ''); dispatchEvent(new PopStateEvent('popstate', { state: st })); });
    ok(await page.inputValue('#in-name') === 'テスト', 'すうじアプリの名前を はじめに使う');
    ok(await page.locator('[data-act=sound]').textContent() === 'オフ', 'すうじアプリの音の設定を はじめに使う');
    await page.fill('#in-name', 'まなぶ'); await page.fill('#in-yomi', 'まなぶ');
    await page.locator('[data-act=savename]').click();
    await page.locator('[data-act=sound]').click();
    const ls = await page.evaluate(() => ({ sd: localStorage.getItem('suuji.name.disp'), sy: localStorage.getItem('suuji.name.yomi'), ss: localStorage.getItem('suuji.sound'),
      md: localStorage.getItem('manabi.name.disp'), ms: localStorage.getItem('manabi.sound') }));
    ok(ls.sd === 'テスト' && ls.sy === 'てすと' && ls.ss === '0', 'すうじアプリの設定は かわらない');
    ok(ls.md === 'まなぶ' && ls.ms === '1', 'まなびのもりの設定として 保存される');
    ok(errors.length === 0, 'エラーなし ' + errors.join(' / '));
    await ctx.close();
  }
} finally {
  await browser.close();
  close();
}
console.log(failed ? `\n失敗 ${failed} 件` : '\nすべて合格');
process.exit(failed ? 1 : 0);
