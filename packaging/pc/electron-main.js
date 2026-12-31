const {app,BrowserWindow}=require('electron');const http=require('http'),fs=require('fs'),path=require('path');
const root=path.join(__dirname,'client');const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.svg':'image/svg+xml','.wav':'audio/wav'};
const srv=http.createServer((req,res)=>{let p=decodeURIComponent(req.url.split('?')[0]);if(p==='/')p='/index.html';const f=path.join(root,p);if(!f.startsWith(root)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){res.writeHead(404);return res.end('404')}res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(res)});
app.whenReady().then(()=>srv.listen(0,'127.0.0.1',()=>{const w=new BrowserWindow({width:1280,height:720,backgroundColor:'#0f0f1d',autoHideMenuBar:true});w.loadURL(`http://127.0.0.1:${srv.address().port}/`)}));
app.on('window-all-closed',()=>app.quit());
