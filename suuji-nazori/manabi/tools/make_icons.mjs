// ホーム画面アイコンを作る（すうじアプリのキャラ画像を使う）
// 使い方: node tools/make_icons.mjs   （manabi フォルダで実行）
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const here = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const img = (n) => 'data:image/png;base64,' + fs.readFileSync(path.join(here, '..', 'assets', 'img', 'ch-' + n + '.png')).toString('base64');
const html = (size, small) => `<!doctype html><html><body style="margin:0">
<div style="width:512px;height:512px;transform:scale(${size / 512});transform-origin:0 0;position:relative;overflow:hidden;
 background:radial-gradient(circle at 50% 35%, #FFFBEA 0%, #DDF3E4 55%, #BFE3F7 100%);font-family:'IPAGothic',sans-serif">
 ${small ? `<img src="${img('zou')}" style="position:absolute;left:56px;top:56px;width:400px;height:400px">` : `
 <img src="${img('zou')}" style="position:absolute;left:131px;top:40px;width:250px;height:250px">
 <img src="${img('usagi')}" style="position:absolute;left:34px;top:228px;width:178px;height:178px">
 <img src="${img('panda')}" style="position:absolute;left:300px;top:228px;width:178px;height:178px">
 <div style="position:absolute;left:76px;right:76px;bottom:30px;height:84px;border-radius:42px;background:#fff;
   box-shadow:0 6px 0 rgba(0,0,0,.08);display:flex;justify-content:space-around;align-items:center;font-size:58px;font-weight:700">
   <span style="color:#2F78C4">1</span><span style="color:#C94B7D">A</span><span style="color:#23824F">あ</span></div>`}
</div></body></html>`;
const browser = await chromium.launch();
const page = await browser.newPage({ deviceScaleFactor: 1 });
for (const [name, size] of [['icon-512.png', 512], ['icon-192.png', 192], ['apple-touch-icon.png', 180], ['favicon-32.png', 32]]) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(html(size, size <= 32));
  await page.waitForTimeout(100);
  await page.screenshot({ path: path.join(here, 'img', name), clip: { x: 0, y: 0, width: size, height: size } });
  console.log('作成:', name);
}
await browser.close();
