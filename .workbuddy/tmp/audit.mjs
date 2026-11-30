// Full run: login → room (+3 AI) → start → briefing → draft → pick → squad → boot → in-game prep.
import puppeteer from 'puppeteer-core';
import { mkdirSync } from 'node:fs';

const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const BASE = process.env.BASE || 'http://127.0.0.1:8124/?board=3d';
mkdirSync('.workbuddy/tmp/shots', { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await puppeteer.launch({
  executablePath: EDGE, headless: true, protocolTimeout: 180000,
  args: ['--no-sandbox', '--no-first-run', '--mute-audio', '--force-device-scale-factor=1', '--disable-background-timer-throttling', '--disable-renderer-backgrounding'],
});
const page = (await browser.pages())[0] || await browser.newPage();
await page.setViewport({ width: 1920, height: 1080 });
page.on('pageerror', (e) => console.log('pageerror:', e.message));
await page.evaluateOnNewDocument(() => { globalThis.__SP_ENTRY_FILM__ = 'off'; localStorage.setItem('sp.pref.release-seen.0.4.0', '1'); });
await page.goto(BASE, { waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => !!globalThis.__SP__ && !!document.querySelector('.screen'), { timeout: 45000 });
await sleep(2000);

const shot = async (name) => { await page.screenshot({ path: `.workbuddy/tmp/shots/${name}.png` }); console.log('shot', name); };
const cls = () => page.evaluate(() => document.querySelector('.screen')?.className || '(none)');
const setInput = (i, v) => page.evaluate((i, v) => {
  const el = document.querySelectorAll('.title-login input')[i];
  el.focus();
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, v);
  el.dispatchEvent(new Event('input', { bubbles: true }));
}, i, v);
const clickByText = (re) => page.evaluate((src) => {
  const rx = new RegExp(src);
  const b = [...document.querySelectorAll('button')].find((e) => rx.test((e.textContent || '').trim()) && e.offsetParent && !e.disabled);
  if (b) { b.click(); return (b.textContent || '').trim(); }
  return false;
}, re.source);

// --- login (a fresh account every run: no resumable match) -------------------
const CALLSIGN = 'shot' + String(Date.now()).slice(-6);
await page.waitForSelector('.title-login input', { timeout: 20000 });
await page.evaluate(() => document.querySelector('.title-auth-toggle')?.click());
await sleep(600);
await setInput(0, CALLSIGN);
await setInput(1, 'testpass123');
await sleep(300);
await clickByText(/注册并登录/);
await page.waitForFunction(() => !document.querySelector('.title-screen'), { timeout: 30000 });
console.log('logged in as', CALLSIGN);

// --- room --------------------------------------------------------------------
await page.evaluate(() => [...document.querySelectorAll('.mode-card')].find((e) => (e.textContent || '').includes('同盟模拟'))?.click());
await sleep(1000);
await page.evaluate(() => document.querySelector('[data-testid="alliance-create"]')?.click());
await page.waitForFunction(() => !!globalThis.__SP__.store.get().room?.code, { timeout: 20000 });
await sleep(1500);
for (let i = 0; i < 3; i++) {
  await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => /AI/.test(b.textContent || '') && /添加/.test(b.textContent || '') && b.offsetParent)?.click());
  await sleep(700);
}
await sleep(800);
console.log('room ready →', await cls());
console.log('start:', await clickByText(/开始模拟/));

// --- briefing (screenshot before readying up) --------------------------------
await page.waitForFunction(() => !!document.querySelector('.screen.brief'), { timeout: 90000, polling: 100 });
await sleep(5000);
await shot('brief-live');
console.log('brief screen', await cls());
console.log(JSON.stringify(await page.evaluate(() => {
  const cs = getComputedStyle(document.documentElement);
  const split = document.querySelector('.brief__split');
  const sec = document.querySelector('.brief-sec');
  const sheets = [...document.styleSheets].map((s) => ({ href: (s.href || '').split('/').slice(-2).join('/'), rules: (() => { try { return s.cssRules.length; } catch { return -1; } })() }));
  return { htmlFont: cs.fontSize, spUi: cs.getPropertyValue('--sp-ui'), split: split ? getComputedStyle(split).display + ' / ' + split.getBoundingClientRect().width : null,
    sec: sec ? getComputedStyle(sec).display + ' / ' + JSON.stringify(sec.getBoundingClientRect().toJSON()) : null,
    sheets };
}), null, 1));
// open the 本局信息 dialog variant for the same component set
await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => (b.textContent || '').includes('本局信息') && b.offsetParent)?.click());
await sleep(1500);
await shot('brief-info');
await page.keyboard.press('Escape');
await sleep(800);

await clickByText(/准备就绪/);
await page.waitForFunction(() => /draft/.test(document.querySelector('.screen')?.className || ''), { timeout: 90000, polling: 200 });
await sleep(4000);
console.log('draft', await cls());
const audit = await page.evaluate(() => {
  const cards = [...document.querySelectorAll('.dband')];
  const broken = [];
  for (const c of cards) {
    const img = c.querySelector('img');
    const name = (c.querySelector('.dband__name') || {}).textContent || '';
    const id = c.getAttribute('data-band');
    if (!img || !img.naturalWidth) broken.push({ id, name, src: img ? img.getAttribute('src') : null });
  }
  const imgs = [...document.querySelectorAll('img')].filter((i) => !i.naturalWidth).map((i) => i.getAttribute('src'));
  return { cards: cards.length, broken: broken.length, sample: broken.slice(0, 30), allBrokenImgs: imgs.length, allSample: imgs.slice(0, 20) };
});
console.log('AUDIT', JSON.stringify(audit, null, 1));
await shot('draft-after');
await page.evaluate(() => { const g = document.querySelector('.draft-grid'); if (g) g.scrollTop = g.scrollHeight; });
await sleep(2500);
const audit2 = await page.evaluate(() => {
  const cards = [...document.querySelectorAll('.dband')];
  const broken = cards.filter((c) => { const i = c.querySelector('img'); return !i || !i.naturalWidth; }).map((c) => ({ id: c.getAttribute('data-band'), name: (c.querySelector('.dband__name') || {}).textContent }));
  return { cards: cards.length, broken: broken.length, sample: broken.slice(0, 12) };
});
console.log('AUDIT-BOTTOM', JSON.stringify(audit2));
await shot('draft-after-bottom');

// pick a strategy card, then confirm
for (let i = 0; i < 20; i++) {
  const c = await cls();
  if (/diy-check|gm/.test(c)) break;
  await page.evaluate(() => [...document.querySelectorAll('.dband:not(.is-taken)')].find((e) => e.offsetParent)?.click());
  await sleep(700);
  await clickByText(/确认选择|确认编队/);
  await sleep(1500);
}
console.log('after draft', await cls());
for (let i = 0; i < 12; i++) {
  const c = await cls();
  if (/gm/.test(c)) break;
  await clickByText(/^确认编队$|^准备就绪$/);
  await sleep(1500);
}
await page.waitForFunction(() => /gm--prep|gm--combat/.test(document.querySelector('.screen')?.className || ''), { timeout: 120000, polling: 300 });
await sleep(4000);
await shot('prep-game');
console.log('final', await cls());
await browser.close();
