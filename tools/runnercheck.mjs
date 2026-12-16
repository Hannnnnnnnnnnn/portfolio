// Plays the runner game end to end and checks its rules. / 러너 게임을 끝까지 플레이하며 규칙을 확인한다.
// usage: node runnercheck.mjs [base url]   (run from tools/, site served so that /portfolio/ is the repo root)
import { chromium } from 'playwright-core';

const URL_ = (process.argv[2] || 'http://localhost:8791/portfolio/') + 'makersights/';
const browser = await chromium.launch({ channel: 'chrome' });
let bad = 0;
const ok = (pass, msg) => { if (!pass) bad++; console.log(`${pass ? '  ok ' : '  !! '} ${msg}`); };
const open = async (opts = {}, query = '?debug') => {
  const page = await (await browser.newContext({ viewport: { width: 1366, height: 768 }, ...opts })).newPage();
  page.errors = [];
  page.on('console', (m) => m.type() === 'error' && page.errors.push(m.text()));
  page.on('pageerror', (e) => page.errors.push(e.message));
  await page.goto(URL_ + query, { waitUntil: 'networkidle' });
  return page;
};
const state = (p) => p.evaluate(() => ({ ...__game.game, y: __game.runner.y, misses: __game.item.misses }));
const near = (p) => p.waitForFunction(() => __game.item.on && __game.item.x < __game.runner.x + 90);
const popup = async (p) => { await p.waitForSelector('#popup[open]'); await p.waitForTimeout(400); };
const phone = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true };

for (const [name, opts] of [['desktop', {}], ['phone', phone]]) { // keyboard only, start to replay / 키보드만으로 끝까지
  const p = await open(opts);
  const started = Date.now();
  await p.keyboard.press('Space');
  ok((await state(p)).y === 0, `${name}: the first input starts without jumping`);
  for (let i = 1; i <= 4; i++) {
    await near(p); await p.keyboard.press('Space'); await popup(p);
    ok(await p.evaluate(() => document.activeElement.id === 'popup-go' && document.activeElement.matches(':focus-visible')), `${name}: popup ${i} focuses Continue, ring visible`);
    await p.keyboard.press('Space'); await p.waitForTimeout(120);
    const s = await state(p), y1 = s.y; await p.waitForTimeout(60);
    ok(s.state === 'running' && (await state(p)).y <= y1, `${name}: closing popup ${i} with Space doesn't jump`);
  }
  await popup(p);
  const s = await state(p);
  ok(s.state === 'finish' && s.opened.join() === '1,2,3,4', `${name}: answers opened once each, in order (${s.opened}), ${((Date.now() - started) / 1000).toFixed(0)}s without reading`);
  await p.keyboard.press('Enter');
  ok(await p.waitForFunction(() => __game.game.state === 'title', null, { timeout: 2000 }).then(() => true, () => false), `${name}: Play again goes back to the title`);
  const size = await p.evaluate(() => { const c = document.getElementById('game'), r = c.getBoundingClientRect(), d = devicePixelRatio; return { overflow: document.documentElement.scrollWidth - innerWidth, exact: Math.abs(r.width * d - c.width) < .05 && Math.abs(r.height * d - c.height) < .05, left: r.left * d }; });
  ok(size.overflow <= 0, `${name}: no horizontal overflow`);
  ok(size.exact && Math.abs(size.left - Math.round(size.left)) < .05, `${name}: canvas maps 1:1 to device pixels`);
  ok(!p.errors.length, `${name}: no console errors ${p.errors}`);
}
{ // Every reasonable jump timing catches the item / 웬만한 타이밍이면 잡힌다
  const p = await open(), caught = [];
  for (let d = -30; d <= 240; d += 10) caught.push([d, await p.evaluate((d) => {
    const g = __game; document.getElementById('popup').close(); g.press();
    Object.assign(g.runner, { y: 0, vy: 0, lock: 0, buffer: 0 }); Object.assign(g.game, { state: 'running', got: 0 });
    Object.assign(g.item, { on: true, x: g.runner.x + 28 + d, misses: 0, timer: Infinity });
    g.press(); for (let i = 0; i < 180 && g.game.state === 'running'; i++) g.advance(1 / 120);
    const hit = g.game.got === 1; g.game.state = 'title'; return hit;
  }, d)]);
  const hits = caught.filter((c) => c[1]).map((c) => c[0]);
  ok(hits.length * 10 >= 140 && hits.at(-1) - hits[0] === (hits.length - 1) * 10, `jump window is one gap-free range: ${hits[0]}..${hits.at(-1)}px before the item (${Math.round(hits.length * 10 / 280 * 1000)} ms)`);
}
{ // Misses / 놓치기
  const p = await open(); await p.keyboard.press('Space');
  await p.waitForFunction(() => __game.item.misses === 2); await near(p);
  const s = await state(p); ok(s.got === 0 && s.misses === 2, 'a missed item comes back, hint after two misses');
  if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + '/hint.png' });
  for (let i = 0; i < 40 && !(await p.$('#popup[open]')); i++) { await p.keyboard.press('Space'); await p.waitForTimeout(30); }
  for (let i = 0; i < 6; i++) { await p.keyboard.press('Space'); await p.waitForTimeout(40); }
  ok(await p.$('#popup[open]'), "mashing Space doesn't close a popup that just opened");
}
{ // Long frame gap / 긴 프레임 공백
  const p = await open(); await p.keyboard.press('Space'); await p.waitForTimeout(200);
  const moved = await p.evaluate(() => new Promise((done) => requestAnimationFrame(() => { const a = __game.game.scroll, t = performance.now(); while (performance.now() - t < 1500); requestAnimationFrame(() => requestAnimationFrame(() => done(__game.game.scroll - a))); })));
  ok(moved < 60, `a 1.5 s gap moves the world ${Math.round(moved)}px, not 420`);
}
{ // Skip, insight card, no JS, reduced motion / 건너뛰기, 카드, JS 없음, 모션 줄이기
  const p = await open({}, ''); await p.click('#skip');
  ok(await p.locator('[data-answer]:visible').count() === 4 && await p.locator('[data-closing]').isVisible(), 'Skip shows four answers and the closing');
  await p.click('.answers [data-correct]'); ok(await p.getByText('Too close to call for runners.').isVisible(), 'insight card can be corrected');
  await p.click('.answers [data-undo]'); ok(await p.getByText('Shoppers prefer the low-top.').isVisible(), 'and undone');
  ok(await p.evaluate(() => !('__game' in window)), '__game is hidden without ?debug');
  const q = await open({ javaScriptEnabled: false }, '');
  ok(await q.locator('[data-answer]:visible').count() === 4 && !(await q.locator('#stage').isVisible()), 'no JS: four answers, no empty game');
  const r = await open({ reducedMotion: 'reduce' }); await r.keyboard.press('Space'); await near(r); await r.keyboard.press('Space'); await r.waitForSelector('#popup[open]');
  ok(await r.evaluate(() => getComputedStyle(document.getElementById('popup')).animationName) === 'none', 'reduced motion: popup appears without animation');
}
await browser.close();
console.log(bad ? `${bad} problem(s)` : 'all good'); process.exit(bad ? 1 : 0);
