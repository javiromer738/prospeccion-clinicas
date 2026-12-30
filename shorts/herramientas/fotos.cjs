// node fotos.cjs <planos> <salida> f1,f2,f3 [filtro]
const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),http=require('http');
const [,,dir,out,fr,fil]=process.argv;
(async()=>{fs.mkdirSync(out,{recursive:true});
const srv=http.createServer((q,r)=>{const f=path.join(dir,'.work',decodeURIComponent(q.url.split('?')[0]));fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':f.endsWith('.js')?'text/javascript':f.endsWith('.html')?'text/html':'font/woff2'});r.end(d)})}).listen(0);await new Promise(r=>srv.once("listening",r));
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
for(const n of fs.readdirSync(path.join(dir,'.work')).sort()){if(fil&&!new RegExp(fil).test(n))continue;
const p=await b.newPage({viewport:{width:1080,height:1920}});p.on('pageerror',e=>console.log(n,'ERROR',e.message));p.on('console',m=>{if(m.type()==='error')console.log(n,m.text().slice(0,300))});
await p.goto(`http://localhost:${srv.address().port}/${n}/index.html`);await p.evaluate(()=>Promise.race([window.__hf.buildReady.robot,new Promise(r=>setTimeout(r,40000))]));
const s=JSON.parse(fs.readFileSync(path.join(dir,n+'.json')));let i=0;const t0=Date.now();
for(const k of fr.split(',')){const t=s.plano*parseFloat(k);await p.evaluate(t=>window.dispatchEvent(new CustomEvent('hf-seek',{detail:{time:t}})),t);await p.screenshot({path:path.join(out,`${n}-${i++}.jpg`),type:'jpeg',quality:90})}
console.log(n,Date.now()-t0,'ms');await p.close()}
await b.close();srv.close()})();
