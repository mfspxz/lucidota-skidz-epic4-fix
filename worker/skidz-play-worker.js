// skidz-play — pimped edge: static assets + sparkle GPS + complaints.
// Analytics-free: no tracking, no cookies set. Bindings: ASSETS,
// SPARKLE_KV, COMPLAINTS_KV. Secret: SPARKLE_PUBLISH_TOKEN (never repo).
const GRID_M=250,TTL=900,M_PER_DEG=111320;
const coarsen=(lat,lon)=>{const a=GRID_M/M_PER_DEG,b=GRID_M/(M_PER_DEG*Math.cos(lat*Math.PI/180));
  return{lat:(Math.floor(lat/a)+.5)*a,lon:(Math.floor(lon/b)+.5)*b,coarse:true,gridM:GRID_M}};
const json=(o,s=200)=>new Response(JSON.stringify(o),{status:s,headers:{'content-type':'application/json','cache-control':'no-store','x-content-type-options':'nosniff'}});
const authed=(req,env)=>env.SPARKLE_PUBLISH_TOKEN&&(req.headers.get('authorization')||'')===`Bearer ${env.SPARKLE_PUBLISH_TOKEN}`;
async function audit(env,ev){try{const r=await env.SPARKLE_KV.get('audit');const l=r?JSON.parse(r):[];
  l.push({ts:Math.floor(Date.now()/1000),ev});await env.SPARKLE_KV.put('audit',JSON.stringify(l.slice(-100)))}catch{}}
async function api(req,env,url){
  if(url.pathname==='/api/health')return json({ok:true,service:'skidz-play',analytics:false});
  if(url.pathname==='/api/sparkle-location'&&req.method==='GET'){
    const raw=await env.SPARKLE_KV.get('point');return json({point:raw?JSON.parse(raw):null});}
  if(url.pathname==='/api/sparkle-location'&&req.method==='POST'){
    if(!authed(req,env))return json({error:'unauthorized'},401);
    const b=await req.json().catch(()=>null);
    if(!b||!isFinite(b.lat)||!isFinite(b.lon)||Math.abs(b.lat)>90||Math.abs(b.lon)>180)return json({error:'bad point'},400);
    const mode=b.mode==='precise'?'precise':'coarse';
    const point={...(mode==='precise'?{lat:b.lat,lon:b.lon,coarse:false}:coarsen(b.lat,b.lon)),ts:Math.floor(Date.now()/1000),mode};
    await env.SPARKLE_KV.put('point',JSON.stringify(point),{expirationTtl:TTL});
    return json({ok:true,mode,coarse:point.coarse});}
  if(url.pathname==='/api/sparkle-location/off'&&req.method==='POST'){
    if(!authed(req,env))return json({error:'unauthorized'},401);
    await env.SPARKLE_KV.delete('point');await audit(env,'off');return json({ok:true,off:true});}
  if(url.pathname==='/api/sparkle-hail'&&req.method==='POST'){
    const ip=req.headers.get('cf-connecting-ip')||'unknown',key=`hail:${ip}`;
    if(await env.SPARKLE_KV.get(key))return json({error:'rate limited, pony heard you'},429);
    await env.SPARKLE_KV.put(key,'1',{expirationTtl:60});
    const b=await req.json().catch(()=>({}));
    const raw=await env.SPARKLE_KV.get('hails'),hails=raw?JSON.parse(raw):[];
    hails.push({ts:Math.floor(Date.now()/1000),note:String(b.note||'').slice(0,140),
      lat:isFinite(b.lat)?b.lat:null,lon:isFinite(b.lon)?b.lon:null});
    await env.SPARKLE_KV.put('hails',JSON.stringify(hails.slice(-50)),{expirationTtl:86400});
    await audit(env,'hail');return json({ok:true,text:'HAIL RECEIVED. WHINNY INBOUND.'});}
  if(url.pathname==='/api/complaints'&&req.method==='POST'){
    const ip=req.headers.get('cf-connecting-ip')||'unknown',key=`rate:${ip}`;
    if(await env.COMPLAINTS_KV.get(key))return json({error:'Boots is stamping, wait a minute'},429);
    await env.COMPLAINTS_KV.put(key,'1',{expirationTtl:60});
    const b=await req.json().catch(()=>null);
    const text=String(b?.text||'').replace(/[<>]/g,'').trim().slice(0,1000);
    const cat=String(b?.category||b?.cat||'THE GAME ITSELF').slice(0,60);
    if(!text)return json({error:'silent glare needs words here'},400);
    const id='CD-'+Math.floor(1000+Math.random()*9000)+'-'+Date.now().toString(36).toUpperCase();
    const raw=await env.COMPLAINTS_KV.get('queue'),q=raw?JSON.parse(raw):[];
    q.push({id,cat,text,ts:Math.floor(Date.now()/1000),status:'new'});
    await env.COMPLAINTS_KV.put('queue',JSON.stringify(q.slice(-200)));
    return json({ok:true,id,text:'RECEIVED. Boots has stamped it. Email lucidota@muse.ai for the full department.'});}
  if(url.pathname==='/api/complaints'&&req.method==='GET'){
    const raw=await env.COMPLAINTS_KV.get('queue'),q=raw?JSON.parse(raw):[];
    return json({count:q.length,recent:q.slice(-20).map(({id,cat,ts,status})=>({id,cat,ts,status}))});}
  return null;
}
function decorate(res,url){
  const h=new Headers(res.headers),p=url.pathname;
  h.set('x-content-type-options','nosniff');
  h.set('referrer-policy','strict-origin-when-cross-origin');
  h.set('permissions-policy','geolocation=(self), microphone=(), camera=(), payment=()');
  h.set('cross-origin-opener-policy','same-origin');
  h.set('x-frame-options','SAMEORIGIN');
  if(p==='/'||p.endsWith('.html')||p==='/sw.js'||p.endsWith('.webmanifest')||p==='/BUNDLE-MANIFEST.txt')
    h.set('cache-control','no-cache');
  else if(p.startsWith('/assets/'))
    h.set('cache-control','public, max-age=86400, stale-while-revalidate=604800');
  else if(/\.(js|css|json|svg|png|jpg|jpeg|webp|wav|mp3|woff2?)$/.test(p))
    h.set('cache-control','public, max-age=3600, stale-while-revalidate=86400');
  return new Response(res.body,{status:res.status,statusText:res.statusText,headers:h});
}
export default{async fetch(req,env){
  const url=new URL(req.url);
  if(url.pathname.startsWith('/api/')){const r=await api(req,env,url);if(r)return r;}
  return decorate(await env.ASSETS.fetch(req),url);
}};
