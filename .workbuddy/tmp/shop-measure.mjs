import puppeteer from 'puppeteer-core';
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const url = process.env.URL;
const b = await puppeteer.launch({ executablePath: EDGE, headless: true, args: ['--no-sandbox', '--mute-audio'] });
const p = (await b.pages())[0];
await p.setViewport({ width: 1920, height: 1080 });
await p.goto(url, { waitUntil: 'domcontentloaded' });
await p.waitForSelector('.shopbar', { timeout: 30000 });
await new Promise((r) => setTimeout(r, 2500));
console.log(JSON.stringify(await p.evaluate(() => {
  const r = (sel) => { const el = document.querySelector(sel); if (!el) return null; const b = el.getBoundingClientRect(); return { y: +b.y.toFixed(1), h: +b.height.toFixed(1), b: +b.bottom.toFixed(1) }; };
  const cs = (sel) => { const el = document.querySelector(sel); if (!el) return null; const s = getComputedStyle(el); return { transform: s.transform, bottom: s.bottom, overflow: s.overflow, h: s.height }; };
  return { vh: innerHeight, bar: r('.shopbar'), cluster: r('.shopbar__cluster'), row: r('.shopbar__row'), card: r('.scard'), name: r('.scard__name'),
    clusterCs: cs('.shopbar__cluster'), cardCs: cs('.scard') };
}), null, 1));
await b.close();
