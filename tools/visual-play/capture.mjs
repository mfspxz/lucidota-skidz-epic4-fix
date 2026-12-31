// Visual play service: headless Chrome drives SkidZ, screenshots + screencast video + frame stats.
import puppeteer from 'puppeteer-core';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, '../..');
const out = path.join(repo, 'receipts/visual-play-2026-12-31'); fs.mkdirSync(out, {recursive:true});
const exe = fs.readdirSync(path.join(here,'browsers/chrome-headless-shell')).find(d=>d.startsWith('linux-'));
const chrome = path.join(here,'browsers/chrome-headless-shell',exe,'chrome-headless-shell-linux64/chrome-headless-shell');
const MIME={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml','.webmanifest':'application/manifest+json','.wav':'audio/wav','.mp3':'audio/mpeg'};
const server=http.createServer((req,res)=>{let p=decodeURIComponent(req.url.split('?')[0]); if(p==='/')p='/index.html';
 const f=path.join(repo,'client',p); if(!f.startsWith(path.join(repo,'client'))||!fs.existsSync(f)||fs.statSync(f).isDirectory()){res.writeHead(404);return res.end('nf');}
 res.writeHead(200,{'Content-Type':MIME[path.extname(f)]||'application/octet-stream'}); fs.createReadStream(f).pipe(res);});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const local=`http://127.0.0.1:${server.address().port}/`;
const browser=await puppeteer.launch({executablePath:chrome,args:['--no-sandbox','--disable-gpu','--autoplay-policy=no-user-gesture-required','--mute-audio']});
const report={local,live:'https://play.cutecity.cc/',runs:{}};
async function run(name,url,video){
 const page=await browser.newPage(); await page.setViewport({width:1280,height:720});
 const errors=[],failed=[]; page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,300))});
 page.on('pageerror',e=>errors.push('PAGEERROR '+String(e).slice(0,300)));
 page.on('requestfailed',r=>failed.push(r.url().slice(-90)+' '+(r.failure()?.errorText||'')));
 page.on('response',r=>{if(r.status()>=400)failed.push(r.status()+' '+r.url().slice(-90))});
 let frames=0; const frameDir=path.join(out,name+'-frames');
 if(video){fs.mkdirSync(frameDir,{recursive:true}); const cdp=await page.createCDPSession();
  cdp.on('Page.screencastFrame',async f=>{fs.writeFileSync(path.join(frameDir,String(frames++).padStart(4,'0')+'.jpg'),Buffer.from(f.data,'base64'));
   try{await cdp.send('Page.screencastFrameAck',{sessionId:f.sessionId})}catch{}});
  await cdp.send('Page.startScreencast',{format:'jpeg',quality:70,everyNthFrame:2});}
 const t0=Date.now();
 await page.goto(url,{waitUntil:'load',timeout:60000});
 await new Promise(r=>setTimeout(r,6000));
 await page.screenshot({path:path.join(out,name+'-01-first-screen.png')});
 const state1=await page.evaluate(()=>({title:document.title,canvases:[...document.querySelectorAll('canvas')].map(c=>[c.width,c.height]),
  bodyText:document.body.innerText.slice(0,500)}));
 // start/play: click centre, keys
 await page.mouse.click(640,360); await new Promise(r=>setTimeout(r,1500));
 await page.keyboard.press('Space'); await new Promise(r=>setTimeout(r,1500));
 await page.screenshot({path:path.join(out,name+'-02-started.png')});
 // walk + actions
 for(const k of ['KeyW','KeyD','KeyS','KeyA']){await page.keyboard.down(k);await new Promise(r=>setTimeout(r,1200));await page.keyboard.up(k);}
 await page.keyboard.press('KeyF'); await new Promise(r=>setTimeout(r,800));
 await page.screenshot({path:path.join(out,name+'-03-walked-fight.png')});
 await page.keyboard.press('KeyM'); await new Promise(r=>setTimeout(r,1200));
 await page.screenshot({path:path.join(out,name+'-04-map.png')});
 await page.keyboard.press('Escape'); await new Promise(r=>setTimeout(r,800));
 await page.keyboard.press('Escape'); await new Promise(r=>setTimeout(r,800));
 await page.screenshot({path:path.join(out,name+'-05-pause.png')});
 const fps=await page.evaluate(()=>new Promise(res=>{let n=0;const s=performance.now();
  const loop=()=>{n++; if(performance.now()-s<3000)requestAnimationFrame(loop); else res({frames:n,fps:+(n/((performance.now()-s)/1000)).toFixed(1)})};
  requestAnimationFrame(loop);}));
 // pixel stats of main canvas
 const pixels=await page.evaluate(()=>{const c=document.querySelector('canvas'); if(!c)return null;
  try{const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data; const colors=new Set(); let nonBlack=0,total=0;
  for(let i=0;i<d.length;i+=16){total++; colors.add((d[i]<<16)|(d[i+1]<<8)|d[i+2]); if(d[i]+d[i+1]+d[i+2]>60)nonBlack++;}
  return {canvas:[c.width,c.height],distinctColorsSampled:colors.size,nonBlackPct:+(100*nonBlack/total).toFixed(1)};}catch(e){return {err:String(e)}}});
 // mobile
 await page.setViewport({width:390,height:844,isMobile:true,hasTouch:true});
 await new Promise(r=>setTimeout(r,2000));
 await page.screenshot({path:path.join(out,name+'-06-mobile.png')});
 report.runs[name]={url,wallMs:Date.now()-t0,state1,fps,pixels,errors:errors.slice(0,20),failed:failed.slice(0,20),screencastFrames:frames};
 await page.close();
}
await run('local-head',local,true);
await run('live-v201',report.live,false);
fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2));
console.log(JSON.stringify(report,null,2));
await browser.close(); server.close();
