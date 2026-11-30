import puppeteer from 'puppeteer-core';
const EDGE='C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const b=await puppeteer.launch({executablePath:EDGE,headless:true,args:['--no-sandbox','--mute-audio']});
const p=(await b.pages())[0];
await p.goto('http://127.0.0.1:8124/favicon.ico').catch(()=>{});
await p.goto('http://127.0.0.1:8124/index.html',{waitUntil:'domcontentloaded'});
const r=await p.evaluate(async()=>{
  const link=document.createElement('link');link.rel='stylesheet';link.href='/css/screens/briefing.css';
  document.head.appendChild(link);
  await new Promise(r=>{link.onload=r;link.onerror=r;setTimeout(r,3000)});
  try{return {rules:link.sheet?.cssRules.length, err:null};}catch(e){return {rules:null,err:String(e)};}
});
console.log(r);
await b.close();
