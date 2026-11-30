// Drive from the room into a live match, screenshotting every screen transition (goal: the in-game PREP view).
import puppeteer from 'puppeteer-core';
import { mkdirSync } from 'node:fs';

const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const BASE = process.env.BASE || 'http://127.0.0.1:8123/';
mkdirSync('.workbuddy/tmp/shots', { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await puppeteer.launch({
  executablePath: EDGE, headless: true, protocolTimeout: 180000,
  args: ['--no-sandbox', '--no-first-run', '--mute-audio', '--force-device-scale-factor=1', '--disable-background-timer-throttling', '--disable-renderer-backgrounding'],
});
const page = (await browser.pages())[0] || await browser.newPage();
await page.setViewport({ width: 1920, height: 1080 });
const problems = [];
page.on('pageerror', (e) => problems.push('pageerror: ' + e.message));
page.on('dialog', (d) => d.dismiss().catch(() => {}));
await page.evaluateOnNewDocument(() => {
  globalThis.__SP_ENTRY_FILM__ = 'off';
  localStorage.setItem('sp.pref.release-seen.0.4.0', '1');
});
await page.goto(BASE, { waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => !!globalThis.__SP__ && !!document.querySelector('.screen'), { timeout: 45000 });

const shot = async (name) => { await page.screenshot({ path: `.workbuddy/tmp/shots/${name}.png` }); console.log('shot', name); };
const screenOf = () => page.evaluate(() => document.querySelector('.screen')?.className || '(none)');
const clickEl = async (js) => page.evaluate(js);

// login
await page.waitForSelector('.title-login input', { timeout: 20000 });
await sleep(800);
const fill = async () => {
  const ins = await page.$$('.title-login input');
  await ins[0].click();
  await page.evaluate(() => { document.querySelectorAll('.title-login input')[0].value = ''; });
  await page.keyboard.type('LBY123165');
  await ins[1].click();
  await page.evaluate(() => { document.querySelectorAll('.title-login input')[1].value = ''; });
  await page.keyboard.type('testpass123');
};
await fill();
await clickEl(() => [...document.querySelectorAll('.title-login button')].find((b) => (b.textContent || '').trim() === '登录')?.click());
await sleep(3000);
const inLobby = await page.evaluate(() => !!document.querySelector('.lobby-screen'));
if (!inLobby) {
  console.log('login failed:', await page.evaluate(() => document.querySelector('.title-auth-error')?.textContent || '(no error)'));
  await clickEl(() => document.querySelector('.title-auth-toggle')?.click());
  await sleep(600);
  await fill();
  await clickEl(() => [...document.querySelectorAll('.title-login button')].find((b) => (b.textContent || '').trim() === '注册并登录')?.click());
  await sleep(3000);
}
await page.waitForSelector('.lobby-screen', { timeout: 25000 });
await sleep(1200);
await clickEl(() => [...document.querySelectorAll('button')].find((b) => /^(关闭|确定|知道了)$/.test((b.textContent || '').trim()) && b.offsetParent)?.click());
await sleep(500);
await clickEl(() => [...document.querySelectorAll('.mode-card')].find((e) => (e.textContent || '').includes('同盟模拟'))?.click());
await sleep(1000);
await clickEl(() => document.querySelector('[data-testid="alliance-create"]')?.click());
await page.waitForFunction(() => !!globalThis.__SP__.store.get().room?.code, { timeout: 20000 });
await sleep(1500);
for (let i = 0; i < 3; i++) {
  await clickEl(() => [...document.querySelectorAll('button')].find((b) => /AI/.test(b.textContent || '') && /添加/.test(b.textContent || '') && b.offsetParent)?.click());
  await sleep(700);
}
await sleep(1000);
await clickEl(() => [...document.querySelectorAll('button')].find((b) => (b.textContent || '').includes('开始模拟'))?.click());
console.log('started →', await screenOf());

// progress through the pregame screens: screenshot each, then push the primary action
let last = '';
const deadline = Date.now() + 150000;
let n = 0;
while (Date.now() < deadline) {
  const cls = await screenOf();
  if (cls !== last) {
    last = cls;
    n += 1;
    await sleep(1400);
    await shot(`p${String(n).padStart(2, '0')}-${cls.split(' ')[1] || cls.split(' ')[0]}`);
    console.log('screen', cls);
  }
  if (/game|gm|board|prep/.test(cls) && !/brief|draft|room|lobby/.test(cls)) {
    await sleep(2500);
    await shot('prep-game');
    break;
  }
  // pick a card in the draft, then confirm
  await clickEl(() => {
    const card = [...document.querySelectorAll('.spcard:not(.is-dead), .dcard, .draft__grid button')].find((e) => e.offsetParent && !e.disabled);
    if (card && !card.classList.contains('is-armed')) card.click();
  });
  await sleep(700);
  await clickEl(() => {
    const b = [...document.querySelectorAll('button')].find((e) => /确认选择|准备就绪|确定|继续|开始/.test((e.textContent || '').trim()) && e.offsetParent && !e.disabled);
    if (b) b.click();
  });
  await sleep(1300);
}
await shot('final');
console.log(JSON.stringify(problems.slice(0, 10), null, 1));
await browser.close();
