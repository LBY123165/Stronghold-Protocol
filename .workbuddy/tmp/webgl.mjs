import puppeteer from 'puppeteer-core';
const EDGE='C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
for (const args of [['--no-sandbox','--mute-audio'],['--no-sandbox','--mute-audio','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']]) {
  const b=await puppeteer.launch({executablePath:EDGE,headless:true,args});
  const p=(await b.pages())[0];
  await p.goto('about:blank');
  const r=await p.evaluate(()=>{const c=document.createElement('canvas');const g2=c.getContext('webgl2');const g=c.getContext('webgl');return {webgl2:!!g2,webgl:!!g,renderer:(g2||g)?.getParameter((g2||g).RENDERER)};});
  console.log(args.slice(2).join(' ')||'default', r);
  await b.close();
}
