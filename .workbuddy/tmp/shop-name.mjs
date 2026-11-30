import puppeteer from 'puppeteer-core';
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const b = await puppeteer.launch({ executablePath: EDGE, headless: true, args: ['--no-sandbox', '--mute-audio'] });
const p = (await b.pages())[0];
await p.setViewport({ width: 1920, height: 1080 });
await p.goto(process.env.URL, { waitUntil: 'domcontentloaded' });
await p.waitForSelector('.scard__name', { timeout: 30000 });
await new Promise((r) => setTimeout(r, 2000));
console.log(JSON.stringify(await p.evaluate(() => {
  const card = document.querySelector('.scard--reg') || document.querySelector('.scard');
  const namebar = card.querySelector('.scard__namebar');
  const name = card.querySelector('.scard__name');
  const pick = (el) => { const s = getComputedStyle(el); const b = el.getBoundingClientRect(); return {
    style: el.getAttribute('style'), top: s.top, left: s.left, height: s.height, bottom: s.bottom,
    rect: { y: +b.y.toFixed(1), h: +b.height.toFixed(1), b: +b.bottom.toFixed(1) },
    font: s.fontSize }; };
  return { cardClass: card.className, cardStyle: card.getAttribute('style'), card: pick(card), namebar: namebar && pick(namebar), name: name && pick(name),
    vars: ['--pf-h', '--pf-w'].map((v) => [v, getComputedStyle(card).getPropertyValue(v)]) };
}), null, 1));
await b.close();
