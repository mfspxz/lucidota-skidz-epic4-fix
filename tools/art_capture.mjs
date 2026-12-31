import puppeteer from './visual-play/node_modules/puppeteer-core/lib/puppeteer/puppeteer-core.js';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const repo=path.resolve('..'); const client=path.join(repo,'client');
const out=path.join(repo,'receipts/art-visible-2026-12-31'); fs.mkdirSync(out,{recursive:true});
const MIME={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml','.webmanifest':'application/manifest+json','.wav':'audio/wav'};
const server=http.createServer((req,res)=>{let p=decodeURIComponent(req.url.split('?')[0]); if(p==='/')p='/index.html';
 const f=path.join(client,p); if(!f.startsWith(client)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){res.writeHead(404);return res.end('nf');}
 res.writeHead(200,{'Content-Type':MIME[path.extname(f)]||'application/octet-stream','Cache-Control':'no-store'}); fs.createReadStream(f).pipe(res);});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const url=`http://127.0.0.1:${server.address().port}/`;
const exeDir=fs.readdirSync('visual-play/browsers/chrome-headless-shell').find(d=>d.startsWith('linux-'));
const chrome=path.join('visual-play/browsers/chrome-headless-shell',exeDir,'chrome-headless-shell-linux64/chrome-headless-shell');
const browser=await puppeteer.launch({executablePath:chrome,args:['--no-sandbox','--disable-gpu','--mute-audio','--disable-dev-shm-usage','--js-flags=--max-old-space-size=512']});
const page=await browser.newPage(); await page.setViewport({width:1280,height:720});
const errors=[],failed=[]; page.on('console',m=>{if(m.type()==='error'||m.type()==='warning')errors.push(m.type()+': '+m.text().slice(0,800))}); page.on('pageerror',e=>errors.push(String(e).slice(0,300)));
page.on('response',r=>{if(r.status()>=400)failed.push(r.status()+' '+r.url().slice(-100))});
await page.goto(url,{waitUntil:'domcontentloaded',timeout:60000});
await new Promise(r=>setTimeout(r,4000));
await page.screenshot({path:path.join(out,'01-title.png')});
await page.keyboard.press('Space'); await new Promise(r=>setTimeout(r,1200)); await page.keyboard.press('Space');
for(const [name,wait] of [['02-spawn-2s',2000],['03-spawn-8s',6000],['04-spawn-20s',12000]]){
 await new Promise(r=>setTimeout(r,wait));
 await page.screenshot({path:path.join(out,name+'.png')});
 const px=await page.evaluate(()=>{const c=document.querySelector('canvas');if(!c)return null;
  const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;const colors=new Set();let nonBlack=0,total=0;
  for(let i=0;i<d.length;i+=16){total++;colors.add((d[i]<<16)|(d[i+1]<<8)|d[i+2]);if(d[i]+d[i+1]+d[i+2]>60)nonBlack++;}
  return {canvas:[c.width,c.height],colors:colors.size,nonBlackPct:+(100*nonBlack/total).toFixed(1)};});
 console.log(name,JSON.stringify(px)); console.log('res',await page.evaluate(()=>{const r=performance.getEntriesByType('resource');return {total:r.length,buildings:r.filter(x=>x.name.includes('buildings/small')).length,parks:r.filter(x=>x.name.includes('parks/small')).length,names:r.map(x=>x.name.split('/').slice(-2).join('/'))}}));
}
await page.keyboard.down('KeyD'); await new Promise(r=>setTimeout(r,2500)); await page.keyboard.up('KeyD');
await page.screenshot({path:path.join(out,'05-walked-east.png')});
console.log('state',await page.evaluate(()=>window.__eastVanGame?.state)); console.log('sprites',await page.evaluate(async()=>{const m=await import('/js/assets.js');return {status:m.Sprites.status?.(),balmoral:!!m.Sprites.get('building:balmoral'),carnegie:!!m.Sprites.get('building:carnegie-wide')}})); console.log('errors',JSON.stringify(errors.slice(0,10))); console.log('failed',JSON.stringify(failed.slice(0,20)),'failedCount',failed.length);
await browser.close(); server.close();
