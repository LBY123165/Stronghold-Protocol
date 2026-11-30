// Walk the real UI and screenshot each pregame screen, for comparison with the official reference shots.
import puppeteer from 'puppeteer-core';
import { mkdirSync } from 'node:fs';

const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const BASE = process.env.BASE || 'http://127.0.0.1:8123/';
mkdirSync('.workbuddy/tmp/shots', { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await puppeteer.launch({
  executablePath: EDGE, headless: true, protocolTimeout: 90000,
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
const clickText = async (sel, text) => {
  const ok = await page.evaluate((sel, text) => {
    const el = [...document.querySelectorAll(sel)].find((e) => (e.textContent || '').trim().includes(text) && e.offsetParent);
    if (!el) return false;
    el.click();
    return true;
  }, sel, text);
  console.log('click', sel, text, ok);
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

await sleep(1200);
await dismissModals();
await shot('01-title');

// callsign login (register the account the first time)
await page.waitForSelector('.title-login input', { timeout: 20000 });
const toggle = await page.evaluate(() => {
  const el = document.querySelector('.title-auth-toggle');
  if (!el) return null;
  const txt = (el.textContent || '').trim();
  if (txt.includes('注册')) { el.click(); return 'registered-form'; }
  return 'login-form';
});
console.log('auth form', toggle);
await sleep(600);
const inputs = await page.$$('.title-login input');
await inputs[0].click();
await page.keyboard.type('LBY123165');
await inputs[1].click();
await page.keyboard.type('testpass123');
await clickText('.title-login button', toggle === 'registered-form' ? '注册并登录' : '登录');
await page.waitForSelector('.lobby-screen', { timeout: 25000 });
await sleep(1500);
await dismissModals();
await shot('02-lobby');

// co-op mode → create room
await clickText('.mode-card', '同盟模拟');
await sleep(1200);
await shot('03-lobby-coop');
const created = await page.evaluate(() => {
  const el = document.querySelector('[data-testid="alliance-create"]');
  if (!el) return false;
  el.click();
  return true;
});
console.log('create', created);
await page.waitForFunction(() => !!globalThis.__SP__.store.get().room?.code, { timeout: 20000 });
await sleep(2500);
await shot('04-room-empty');

// fill seats with AI teammates
for (let i = 0; i < 3; i++) {
  const ok = await page.evaluate(() => {
    const btn = [...document.querySelectorAll('button')].find((b) => /AI/.test(b.textContent || '') && /添加|招募/.test(b.textContent || '') && b.offsetParent);
    if (!btn) return false;
    btn.click();
    return true;
  });
  console.log('ai', i, ok);
  await sleep(900);
}
await sleep(1500);
await shot('05-room-full');
console.log(JSON.stringify(problems.slice(0, 8), null, 1));
await browser.close();
