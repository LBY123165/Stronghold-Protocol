import puppeteer from 'puppeteer-core';
const EDGE='C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const b=await puppeteer.launch({executablePath:EDGE,headless:true,args:['--no-sandbox','--mute-audio']});
const p=(await b.pages())[0]||await b.newPage();
await p.setViewport({width:1920,height:1080});
await p.evaluateOnNewDocument(()=>{globalThis.__SP_ENTRY_FILM__='off';localStorage.setItem('sp.pref.release-seen.0.4.0','1');});
await p.goto('http://127.0.0.1:8123/',{waitUntil:'domcontentloaded'});
await p.waitForFunction(()=>!!globalThis.__SP__&&!!document.querySelector('.screen'),{timeout:40000});
await new Promise(r=>setTimeout(r,3000));
console.log('screen', await p.evaluate(()=>document.querySelector('.screen')?.className));
console.log(await p.evaluate(()=>{
  const out=[];
  document.querySelectorAll('.screen *').forEach(e=>{ /* noop */ });
  const cards=[...document.querySelectorAll('[class*="card"],[class*="scard"],[class*="pick"]')].slice(0,30).map(e=>({c:e.className,t:(e.textContent||'').trim().slice(0,20)}));
  const btns=[...document.querySelectorAll('button')].map(e=>({c:e.className,t:(e.textContent||'').trim(),d:e.disabled}));
  return {cards, btns};
}));
await b.close();
