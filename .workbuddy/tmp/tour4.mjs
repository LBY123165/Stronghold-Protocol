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

// --- walk the pregame --------------------------------------------------------
let last = '';
let n = 0;
const deadline = Date.now() + 180000;
while (Date.now() < deadline) {
  const c = await cls();
  if (c !== last) {
    last = c; n += 1;
    await sleep(1200);
    await shot(`w${String(n).padStart(2, '0')}-${c.split(' ').filter((x) => x !== 'screen')[0] || 'x'}`);
    console.log('screen', c);
  }
  if (/\bgm\b/.test(c)) { await sleep(4000); await shot('prep-game'); console.log('IN GAME'); break; }
  if (/draft/.test(c)) {
    if (process.env.DUMP) {
      console.log(JSON.stringify(await page.evaluate(() => {
        const grid = document.querySelector('.draft__grid, .draftgrid, .draft .scards, .draft main');
        const cards = [...document.querySelectorAll('.draft button')].slice(0, 8).map((e) => ({ c: e.className, t: (e.textContent || '').trim().slice(0, 12) }));
        return { grid: grid ? grid.className : null, cards, html: (grid ? grid.innerHTML : '').slice(0, 600) };
      }), null, 1));
      await shot('dump-draft');
      await browser.close();
      process.exit(0);
    }
    await page.evaluate(() => {
      const card = [...document.querySelectorAll('.dband:not(.is-taken), .spcard.is-pickable')].find((e) => e.offsetParent);
      if (card) card.click();
    });
    await sleep(600);
  }
  await clickByText(/^(确认选择|准备就绪|确定选择|确定|继续|进入对局|开始模拟|确认编队|跳过)$/);
  await sleep(1400);
}
console.log('end screen', await cls());
await browser.close();
