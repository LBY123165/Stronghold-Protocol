import puppeteer from 'puppeteer-core';
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const b = await puppeteer.launch({ executablePath: EDGE, headless: true, args: ['--no-sandbox', '--mute-audio'] });
const p = (await b.pages())[0];
await p.setViewport({ width: 1920, height: 1080, deviceScaleFactor: 2 });
await p.goto(process.env.URL, { waitUntil: 'domcontentloaded' });
await p.waitForSelector('.scard', { timeout: 30000 });
await new Promise((r) => setTimeout(r, 2500));
const info = await p.evaluate(() => {
  const cards = [...document.querySelectorAll('.scard')].filter((c) => c.querySelector('.scard__bonds'));
  const c = cards[0];
  const bonds = c.querySelector('.scard__bonds');
  const rb = bonds.getBoundingClientRect();
  const cb = c.getBoundingClientRect();
  const row = [...bonds.querySelectorAll('.scard__bond')].map((e) => {
    const r = e.getBoundingClientRect();
    const s = getComputedStyle(e);
    return { text: e.textContent.trim(), y: +r.y.toFixed(1), h: +r.height.toFixed(1), fs: s.fontSize, color: s.color };
  });
  return { card: { x: +cb.x.toFixed(1), y: +cb.y.toFixed(1), w: +cb.width.toFixed(1), h: +cb.height.toFixed(1) },
    bondsBox: { x: +rb.x.toFixed(1), y: +rb.y.toFixed(1), w: +rb.width.toFixed(1), h: +rb.height.toFixed(1) },
    inlineStyle: bonds.getAttribute('style'), row };
});
console.log(JSON.stringify(info, null, 1));
const cards = await p.$$('.scard');
let target = null;
for (const c of cards) if (await c.$('.scard__bonds')) { target = c; break; }
if (target) await target.screenshot({ path: '.workbuddy/tmp/shots/card-zoom.png' });
console.log('shot card');
await b.close();
