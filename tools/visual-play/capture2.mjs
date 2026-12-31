import puppeteer from 'puppeteer-core'; import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url)), repo=path.resolve(here,'../..');
const out=path.join(repo,'receipts/visual-play-2026-12-31'); fs.mkdirSync(out,{recursive:true});
const exe=fs.readdirSync(path.join(here,'browsers/chrome-headless-shell')).find(d=>d.startsWith('linux-'));
const chrome=path.join(here,'browsers/chrome-headless-shell',exe,'chrome-headless-shell-linux64/chrome-headless-shell');
const MIME={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml','.webmanifest':'application/manifest+json','.wav':'audio/wav'};
const server=http.createServer((req,res)=>{let p=decodeURIComponent(req.url.split('?')[0]); if(p==='/')p='/index.html';
 const f=path.join(repo,'client',p); if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){res.writeHead(404);return res.end();}
 res.writeHead(200,{'Content-Type':MIME[path.extname(f)]||'application/octet-stream'}); fs.createReadStream(f).pipe(res);});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const targets={local:`http://127.0.0.1:${server.address().port}/`,live:'https://play.cutecity.cc/'};
const which=process.argv[2]||'local';
const proxy=process.env.https_proxy?new URL(process.env.https_proxy):null;
const args=['--no-sandbox','--use-gl=swiftshader','--disable-dev-shm-usage','--mute-audio'];
if(proxy&&which==='live')args.push(`--proxy-server=${proxy.hostname}:${proxy.port}`);
const browser=await puppeteer.launch({executablePath:chrome,args});
const page=await browser.newPage();
if(proxy&&which==='live'&&proxy.username)await page.authenticate({username:decodeURIComponent(proxy.username),password:decodeURIComponent(proxy.password)}); await page.setViewport({width:960,height:540});
const errors=[],failed=[]; page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,250))});
page.on('pageerror',e=>errors.push('PAGEERROR '+String(e).slice(0,250)));
page.on('response',r=>{if(r.status()>=400)failed.push(r.status()+' '+r.url().slice(-80))});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
try{await page.goto(targets[which],{waitUntil:'domcontentloaded',timeout:45000});}catch(e){errors.push('GOTO '+e.message)} await sleep(6000);
await page.screenshot({path:path.join(out,which+'-01-first.png')});
await page.mouse.click(480,270); await sleep(1000); await page.keyboard.press('Space'); await sleep(1500);
await page.screenshot({path:path.join(out,which+'-02-started.png')});
// video frames while walking
const fd=path.join(out,which+'-frames'); fs.mkdirSync(fd,{recursive:true});
await page.keyboard.down('KeyD');
for(let i=0;i<24;i++){await page.screenshot({path:path.join(fd,String(i).padStart(3,'0')+'.jpg'),type:'jpeg',quality:65}); await sleep(120);}
await page.keyboard.up('KeyD');
await page.keyboard.press('KeyF'); await sleep(600);
await page.screenshot({path:path.join(out,which+'-03-walked.png')});
await page.keyboard.press('KeyM'); await sleep(1000);
await page.screenshot({path:path.join(out,which+'-04-map.png')});
await page.keyboard.press('Escape'); await sleep(600); await page.keyboard.press('Escape'); await sleep(600);
await page.screenshot({path:path.join(out,which+'-05-pause.png')});
const fps=await page.evaluate(()=>new Promise(res=>{let n=0;const s=performance.now();
 const loop=()=>{n++;performance.now()-s<3000?requestAnimationFrame(loop):res(+(n/((performance.now()-s)/1000)).toFixed(1))};requestAnimationFrame(loop);}));
const pixels=await page.evaluate(()=>{const c=document.querySelector('canvas');try{const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
 const col=new Set();let nb=0,t=0;for(let i=0;i<d.length;i+=16){t++;col.add((d[i]<<16)|(d[i+1]<<8)|d[i+2]);if(d[i]+d[i+1]+d[i+2]>60)nb++;}
 return{canvas:[c.width,c.height],colors:col.size,nonBlackPct:+(100*nb/t).toFixed(1)}}catch(e){return{err:String(e)}}});
try{await page.setViewport({width:390,height:844,isMobile:true,hasTouch:true});}catch(e){errors.push('VIEWPORT '+e.message)} await sleep(1800);
await page.screenshot({path:path.join(out,which+'-06-mobile.png')});
const rep={which,url:targets[which],fps,pixels,errors:errors.slice(0,15),failed:failed.slice(0,15)};
fs.writeFileSync(path.join(out,which+'-report.json'),JSON.stringify(rep,null,2)); console.log(JSON.stringify(rep,null,2));
await browser.close(); server.close();
