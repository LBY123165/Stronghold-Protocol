// Screenshot helper for visual comparison with the official reference shots.
// Usage: node .workbuddy/tmp/shot.mjs <name> [url] [--w=1920] [--h=1080] [--click=sel ...]
import puppeteer from 'puppeteer-core';
import { mkdirSync } from 'node:fs';

const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const args = process.argv.slice(2);
const name = args[0] || 'shot';
const url = args[1] || 'http://127.0.0.1:8123/';
const w = 1920, h = 1080;
mkdirSync('.workbuddy/tmp/shots', { recursive: true });

const browser = await puppeteer.launch({
  executablePath: EDGE, headless: true, protocolTimeout: 90000,
  args: ['--no-sandbox', '--no-first-run', '--mute-audio', '--force-device-scale-factor=1', '--disable-background-timer-throttling', '--disable-renderer-backgrounding'],
});
const page = (await browser.pages())[0] || await browser.newPage();
await page.setViewport({ width: w, height: h });
const logs = [];
page.on('pageerror', (e) => logs.push('pageerror: ' + e.message));
page.on('console', (m) => { if (m.type() === 'error') logs.push('console: ' + m.text()); });
await page.evaluateOnNewDocument(() => { globalThis.__SP_ENTRY_FILM__ = 'off'; });
await page.evaluateOnNewDocument((v) => {
  if (!/^https?:$/.test(location.protocol)) return;
  localStorage.setItem(`sp.pref.release-seen.${v}`, '1');
}, process.env.SP_APP_VERSION || '0.4.0');
await page.goto(url, { waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => !!globalThis.__SP__ && !!document.querySelector('.screen'), { timeout: 45000 });
await page.evaluate(() => Promise.race([globalThis.__SP__?.entryFilm, new Promise((r) => setTimeout(r, 12000))]));
for (const step of ['gate', 'film']) {
  const has = await page.evaluate(() => !!document.querySelector('.spa-entry'));
  if (!has) break;
  await page.mouse.click(w / 2, h / 2);
  await page.evaluate(() => new Promise((r) => setTimeout(r, 1200)));
}
await page.evaluate(() => new Promise((r) => setTimeout(r, 1500)));
// dismiss first-run modals (release notes / announcements) by their close buttons
for (let i = 0; i < 4; i++) {
  const clicked = await page.evaluate(() => {
    const btn = [...document.querySelectorAll('.modal button, .rdialog button, .ann-modal button, button')]
      .find((b) => /^(关闭|确定|知道了|不再显示)$/.test((b.textContent || '').trim()) && b.offsetParent);
    if (btn) { btn.click(); return true; }
    return false;
  });
  if (!clicked) break;
  await page.evaluate(() => new Promise((r) => setTimeout(r, 600)));
}
const out = `.workbuddy/tmp/shots/${name}.png`;
await page.screenshot({ path: out });
console.log(out, logs.slice(0, 10));
await browser.close();
