// node render.cjs <planos> <nombre> : pinta cada fotograma y lo pasa a ffmpeg
const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),http=require('http'),{spawn}=require('child_process');
const [,,dir,n]=process.argv,FPS=30;
(async()=>{const srv=http.createServer((q,r)=>{fs.readFile(path.join(dir,'.work',decodeURIComponent(q.url.split('?')[0])),(e,d)=>{if(e){r.writeHead(404);return r.end()}const f=q.url;r.writeHead(200,{'Content-Type':f.endsWith('.js')?'text/javascript':f.endsWith('.html')?'text/html':'font/woff2'});r.end(d)})});
await new Promise(r=>srv.listen(0,r));const s=JSON.parse(fs.readFileSync(path.join(dir,n+'.json'))),N=Math.ceil(s.duracion*FPS);
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:1080,height:1920}});let err=0;p.on('pageerror',e=>{err=1;console.log(n,'ERROR',e.message)});
await p.goto(`http://localhost:${srv.address().port}/${n}/index.html`);await p.evaluate(()=>window.__hf.buildReady.robot);
const tmp=path.join(dir,n+'.parcial.mp4');const ff=spawn('ffmpeg',['-y','-loglevel','error','-f','image2pipe','-framerate',FPS,'-c:v','mjpeg','-i','-','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:v','libx264','-preset','fast','-crf','14','-threads','1',tmp],{stdio:['pipe','inherit','inherit']});
for(let i=0;i<N;i++){await p.evaluate(t=>window.dispatchEvent(new CustomEvent('hf-seek',{detail:{time:t}})),i/FPS);const j=await p.screenshot({type:'jpeg',quality:97});if(!ff.stdin.write(j))await new Promise(r=>ff.stdin.once('drain',r))}
ff.stdin.end();const c=await new Promise(r=>ff.on('close',r));await b.close();srv.close();if(c||err)process.exit(1);fs.renameSync(tmp,path.join(dir,n+'.mp4'));console.log('ok',n,N)})();
