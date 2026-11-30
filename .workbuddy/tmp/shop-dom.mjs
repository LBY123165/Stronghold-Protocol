import puppeteer from 'puppeteer-core';
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const b = await puppeteer.launch({ executablePath: EDGE, headless: true, args: ['--no-sandbox', '--mute-audio'] });
const p = (await b.pages())[0];
await p.setViewport({ width: 1920, height: 1080 });
await p.goto(process.env.URL, { waitUntil: 'domcontentloaded' });
await p.waitForSelector('.scard__namebar', { timeout: 30000 });
await new Promise((r) => setTimeout(r, 2000));
console.log(await p.evaluate(() => {
  const nb = document.querySelector('.scard--reg .scard__namebar') || document.querySelector('.scard__namebar');
  return nb.outerHTML.slice(0, 1400);
}));
await b.close();
