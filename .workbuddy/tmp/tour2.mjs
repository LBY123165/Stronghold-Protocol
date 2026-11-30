// Walk from the room into a match and screenshot each step (briefing / draft / squad / boot / prep).
import puppeteer from 'puppeteer-core';
import { mkdirSync } from 'node:fs';

const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const BASE = process.env.BASE || 'http://127.0.0.1:8123/';
mkdirSync('.workbuddy/tmp/shots', { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await puppeteer.launch({
  executablePath: EDGE, headless: true, protocolTimeout: 120000,
  args: ['--no-sandbox', '--no-first-run', '--mute-audio', '--force-device-scale-factor=1', '--disable-background-timer-throttling', '--disable-renderer-backgrounding'],
});
const page = (await browser.pages())[0] || await browser.newPage();
await page.setViewport({ width: 1920, height: 1080 });
const problems = [];
page.on('pageerror', (e) => problems.push('pageerror: ' + e.message));
page.on('dialog', (d) => d.dismiss().catch(() => {}));
await page.evaluateOnNewDocument(() => { globalThis.__SP_ENTRY_FILM__ = 'off'; localStorage.setItem('sp.pref.release-seen.0.4.0', '1'); });
await page.goto(BASE, { waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => !!globalThis.__SP__ && !!document.querySelector('.screen'), { timeout: 45000 });

const shot = async (name) => { await page.screenshot({ path: `.workbuddy/tmp/shots/${name}.png` }); console.log('shot', name); };
const screenOf = () => page.evaluate(() => { const s = document.querySelector('.screen'); return s ? s.className : '(none)'; });
const clickText = async (sel, text) => {
  const ok = await page.evaluate((sel, text) => {
    const el = [...document.querySelectorAll(sel)].find((e) => (e.textContent || '').trim().includes(text) && e.offsetParent && !e.disabled);
    if (!el) return false;
    el.click();
    return true;
  }, sel, text);
  console.log('click', sel, JSON.stringify(text), ok, '| screen:', await screenOf());
  return ok;
};
const dismissModals = async () => {
  for (let i = 0; i < 5; i++) {
    const hit = await page.evaluate(() => {
      const btn = [...document.querySelectorAll('button')].find((b) => /^(关闭|确定|知道了|不再显示|跳过)$/.test((b.textContent || '').trim()) && b.offsetParent);
      if (!btn) return false;
      btn.click();
      return true;
    });
    if (!hit) break;
    await sleep(500);
  }
};
const waitScreen = async (cls, timeout = 60000) => {
  try { await page.waitForFunction((c) => document.querySelector('.screen')?.className.includes(c), { timeout }, cls); return true; }
  catch { console.log('wait failed for', cls, 'now', await screenOf()); return false; }
};

await sleep(1000);
await dismissModals();
await page.waitForSelector('.title-login input', { timeout: 20000 });
const isLobby = () => page.evaluate(() => !!document.querySelector('.lobby-screen'));
const fill = async (pass) => {
  const ins = await page.$$('.title-login input');
  await ins[0].click();
  await page.evaluate(() => { document.querySelectorAll('.title-login input')[0].value = ''; });
  await page.keyboard.type('LBY123165');
  await ins[1].click();
  await page.evaluate(() => { document.querySelectorAll('.title-login input')[1].value = ''; });
  await page.keyboard.type(pass);
};
await fill('testpass123');
await clickText('.title-login button', '登录');
await sleep(3000);
if (!await isLobby()) {
  await page.evaluate(() => document.querySelector('.title-auth-toggle')?.click());
  await sleep(600);
  await fill('testpass123');
  await clickText('.title-login button', '注册并登录');
  await sleep(3000);
}
await page.waitForSelector('.lobby-screen', { timeout: 25000 });
await sleep(1200);
await dismissModals();
await shot('02-lobby');
await clickText('.mode-card', '同盟模拟');
await sleep(1000);
await page.evaluate(() => document.querySelector('[data-testid="alliance-create"]')?.click());
await page.waitForFunction(() => !!globalThis.__SP__.store.get().room?.code, { timeout: 20000 });
await sleep(2000);
for (let i = 0; i < 3; i++) {
  await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => /AI/.test(b.textContent || '') && /添加/.test(b.textContent || '') && b.offsetParent)?.click());
  await sleep(700);
}
await sleep(1200);
await shot('05-room-full');

// start the match
await clickText('button', '开始模拟');
await sleep(3000);
console.log('after start:', await screenOf());
await shot('06-briefing');
await dismissModals();

// briefing: pick a covenant then ready up
const cov = await page.evaluate(() => {
  const el = [...document.querySelectorAll('.cov-cell, .bc-cell, [data-cov], .briefing button')].find((e) => e.offsetParent && /乌萨斯|维多利亚|谢拉格/.test(e.textContent || ''));
  if (!el) return null;
  el.click();
  return el.className;
});
console.log('covenant click', cov);
await sleep(800);
await shot('07-briefing-picked');
await clickText('button', '准备就绪');
await sleep(3000);
console.log('after ready:', await screenOf());
await shot('08-after-ready');

await waitScreen('draft', 90000);
await sleep(2000);
await shot('09-draft');
console.log('screen', await screenOf());
console.log(JSON.stringify(problems.slice(0, 10), null, 1));
await browser.close();
