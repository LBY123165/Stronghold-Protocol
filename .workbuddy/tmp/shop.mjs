import puppeteer from 'puppeteer-core';
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const url = process.env.URL || 'http://127.0.0.1:3000/dev/game-mock.html?phase=PREP&shot=1';
const tag = process.env.TAG || 'mock-shop';
const b = await puppeteer.launch({ executablePath: EDGE, headless: true, args: ['--no-sandbox', '--mute-audio'] });
const p = (await b.pages())[0];
await p.setViewport({ width: 1920, height: 1080 });
p.on('pageerror', (e) => console.log('pageerror', e.message));
await p.goto(url, { waitUntil: 'domcontentloaded' });
await p.waitForSelector('.shopbar', { timeout: 30000 }).catch(() => console.log('no shopbar'));
await new Promise((r) => setTimeout(r, 2500));
const info = await p.evaluate(() => {
  const bar = document.querySelector('.shopbar');
  const row = document.querySelector('.shopbar__row');
  const card = document.querySelector('.scard');
  const txt = document.querySelector('.scard__name');
  const r = (el) => (el ? { x: Math.round(el.getBoundingClientRect().x), y: Math.round(el.getBoundingClientRect().y), w: Math.round(el.getBoundingClientRect().width), h: Math.round(el.getBoundingClientRect().height), b: Math.round(el.getBoundingClientRect().bottom) } : null);
  const cs = bar ? getComputedStyle(bar) : null;
  return { vh: innerHeight, vw: innerWidth, bar: r(bar), row: r(row), card: r(card), name: r(txt),
    bottom: cs && cs.bottom, rootFont: getComputedStyle(document.documentElement).fontSize,
    t: getComputedStyle(document.documentElement).getPropertyValue('--sp-ui'),
    bg: !!document.querySelector('.shopbg') };
});
console.log(JSON.stringify(info, null, 1));
await p.screenshot({ path: `.workbuddy/tmp/shots/${tag}.png` });
console.log('shot', tag);
await b.close();
