import fs from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import http from "node:http";
import {spawn} from "node:child_process";
import assert from "node:assert/strict";
const delay=ms=>new Promise(r=>setTimeout(r,ms));
const dir=path.resolve("dist");
const walk=async p=>{const rows=await fs.readdir(p,{withFileTypes:true});return (await Promise.all(rows.map(x=>x.isDirectory()?walk(path.join(p,x.name)):path.join(p,x.name)))).flat()};
const files=(await walk(dir)).filter(x=>x.endsWith(".html"));
const report=[];
const profile=await fs.mkdtemp(path.join(os.tmpdir(),"angebotslotse-browser-"));
const server=http.createServer(async(req,res)=>{try{
 const u=new URL(req.url,"http://127.0.0.1"),relative=decodeURIComponent(u.pathname).replace(/^\/angebotslotse(?=\/|$)/,"").replace(/^\/+/,"")||"index.html";
 let f=path.resolve(dir,relative);if(!f.startsWith(dir+path.sep))throw Error("path");
 if((await fs.stat(f)).isDirectory())f=path.join(f,"index.html");
 const mime={".html":"text/html; charset=utf-8",".js":"application/javascript",".css":"text/css",".png":"image/png",".svg":"image/svg+xml",".json":"application/json"}[path.extname(f)]||"application/octet-stream";
 res.writeHead(200,{"Content-Type":mime});res.end(path.extname(f)===".html"?(await fs.readFile(f,"utf8")).replaceAll("https://example.github.io/angebotslotse","http://127.0.0.1:"+server.address().port+"/angebotslotse"):await fs.readFile(f));
 }catch{res.writeHead(404);res.end("Not found");}});
await new Promise(r=>server.listen(0,"127.0.0.1",r));
const origin="http://127.0.0.1:"+server.address().port;
const chrome=spawn("C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",["--headless=new","--remote-debugging-port=0","--user-data-dir="+profile,"--no-first-run","--no-default-browser-check","--disable-background-networking","--disable-sync","--disable-component-update","--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1","about:blank"],{stdio:"ignore"});
let socket;
try{
 let port;
 for(let i=0;i<60;i++){try{port=(await fs.readFile(path.join(profile,"DevToolsActivePort"),"utf8")).split(/\r?\n/)[0];break}catch{await delay(200)}}
 if(!port)throw Error("Chrome debugger did not start");
 const pages=await (await fetch("http://127.0.0.1:"+port+"/json/list")).json();
 socket=new WebSocket(pages.find(x=>x.type==="page").webSocketDebuggerUrl);
 await new Promise((resolve,reject)=>{socket.addEventListener("open",resolve,{once:true});socket.addEventListener("error",reject,{once:true})});
 let id=0;const waiting=new Map();const errors=[];
 socket.addEventListener("message",e=>{const m=JSON.parse(e.data);if(m.id){const p=waiting.get(m.id);if(p){waiting.delete(m.id);m.error?p.reject(Error(m.error.message)):p.resolve(m.result)}}else if(m.method==="Runtime.exceptionThrown")errors.push(m.params.exceptionDetails.text+" "+(m.params.exceptionDetails.exception?.description||""))});
 const send=(method,params={})=>new Promise((resolve,reject)=>{const n=++id;waiting.set(n,{resolve,reject});socket.send(JSON.stringify({id:n,method,params}));setTimeout(()=>{if(waiting.delete(n))reject(Error("CDP timeout: "+method))},6000).unref()});
 const evaluate=async(expression)=>{const r=await send("Runtime.evaluate",{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value};
 await send("Page.enable");await send("Runtime.enable");await send("Network.enable");await send("Network.setBlockedURLs",{urls:["https://*","http://example.github.io/*"]});
 await send("Page.addScriptToEvaluateOnNewDocument",{source:"const realFetch=window.fetch.bind(window);window.fetch=(input,init)=>String(input).includes('public-intake')?Promise.resolve(new Response(JSON.stringify({ok:true,visits:0,reviewCount:0,pendingReviewCount:0,ratingAverage:null,reviews:[]}),{status:200,headers:{'Content-Type':'application/json'}})):realFetch(input,init);"});

 for(const width of [390,768,1440]){
 await send("Emulation.setDeviceMetricsOverride",{width,height:900,deviceScaleFactor:1,mobile:false});
 for(const file of files){
 const rel=path.relative(dir,file).split(path.sep).map(encodeURIComponent).join("/");
 const target=origin+"/angebotslotse/"+rel;
 const before=errors.length;
 try{
 await send("Page.navigate",{url:target});
 let ready=false;for(let i=0;i<30;i++){if(await evaluate("location.href==="+JSON.stringify(target)+" && document.readyState==='complete'")){ready=true;break}await delay(60)}
 if(!ready)throw Error("page not ready");
 await evaluate("document.querySelectorAll('.reveal').forEach(e=>e.classList.add('in-view'));true");
 const row=await evaluate("("+ "async function(){\n const result={url:location.pathname,viewport:document.documentElement.clientWidth,overflow:Math.max(0,document.documentElement.scrollWidth-document.documentElement.clientWidth),links:[],images:[],buttons:[],duplicateIds:[],missingLabels:[],clippedControls:[],outsideControls:[],coveredControls:[]};\n const visible=e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return r.width>0&&r.height>0&&s.visibility!==\"hidden\"&&s.display!==\"none\"&&!e.closest(\"[hidden],[inert],[aria-hidden=true]\")};\n const name=e=>(e.getAttribute(\"aria-label\")||e.getAttribute(\"title\")||e.innerText||e.textContent||e.querySelector(\"img\")?.alt||e.value||\"\").trim().slice(0,100);\n const tag=e=>e.tagName.toLowerCase()+\" \"+(e.id?\"#\"+e.id:(typeof e.className===\"string\"?e.className.slice(0,120):\"\"))+\" \"+name(e);\n const ids=new Map();for(const e of document.querySelectorAll(\"[id]\"))ids.set(e.id,(ids.get(e.id)||0)+1);result.duplicateIds=[...ids].filter(([,n])=>n>1);\n for(const a of document.querySelectorAll(\"a[href]\"))result.links.push({href:a.href,raw:a.getAttribute(\"href\"),name:name(a),visible:visible(a)});\n for(const img of document.images){if(img.loading===\"lazy\"&&new URL(img.src,location.href).origin===location.origin)img.loading=\"eager\";}\n await Promise.all([...document.images].filter(i=>new URL(i.src,location.href).origin===location.origin).map(i=>Promise.race([i.decode().catch(()=>{}),new Promise(r=>setTimeout(r,700))])));\n for(const i of document.images)result.images.push({src:i.currentSrc||i.src,alt:i.getAttribute(\"alt\"),complete:i.complete,loaded:i.naturalWidth>0,visible:visible(i)});\n for(const e of document.querySelectorAll(\"button,input,select,textarea,[role=button],a[href]\")){\n  if(!visible(e))continue;\n  const r=e.getBoundingClientRect();\n  const label=name(e)||e.getAttribute(\"aria-labelledby\")||e.labels?.[0]?.innerText||e.getAttribute(\"placeholder\");\n  const isButton=e.matches(\"button,[role=button],input,select,textarea\");\n  if(isButton)result.buttons.push({label:label||\"\",tag:e.tagName,disabled:!!e.disabled});\n  if(!label)result.missingLabels.push(tag(e));\n  if(e.matches(\"button,a\")&&e.clientWidth>0&&e.scrollWidth-e.clientWidth>5&&getComputedStyle(e).overflowX!==\"visible\")result.clippedControls.push(tag(e));\n  let clipped=false;for(let p=e.parentElement;p&&p!==document.body;p=p.parentElement){if([\"auto\",\"scroll\",\"hidden\",\"clip\"].includes(getComputedStyle(p).overflowX)){clipped=true;break}}\n  if(!clipped&&(r.left<-3||r.right>result.viewport+3))result.outsideControls.push(tag(e));\n  if(r.top>=0&&r.bottom<=innerHeight&&r.left>=0&&r.right<=result.viewport){const hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);if(hit&&!e.contains(hit)&&!hit.contains(e)&&!hit.closest(\"[role=tooltip]\"))result.coveredControls.push({control:tag(e),cover:tag(hit)});}\n }\n return result;\n}" +")()");
 row.interactions=await evaluate("("+ "async function(){\nconst results=[];\nconst add=(name,ok)=>results.push({name,ok:!!ok});\nconst root=document.documentElement;\nconst choices=[...document.querySelectorAll(\"[data-theme-choice]\")];\nif(choices.length){\n const initial=root.dataset.theme;\n for(const b of choices){b.click();add(\"Theme \"+b.dataset.themeChoice,root.dataset.theme===b.dataset.themeChoice&&b.getAttribute(\"aria-pressed\")===\"true\");}\n choices.find(b=>b.dataset.themeChoice===initial)?.click();\n}\nconst menu=document.querySelector(\".menu-toggle\");\nif(menu&&menu.getAttribute(\"aria-expanded\")!==null&&menu.getBoundingClientRect().width>0){\n if(menu.getAttribute(\"aria-expanded\")===\"true\")menu.click();\n menu.click();add(\"Menü öffnen\",menu.getAttribute(\"aria-expanded\")===\"true\");\n menu.click();add(\"Menü schließen\",menu.getAttribute(\"aria-expanded\")===\"false\");\n}\nconst dialog=document.querySelector(\"[data-report-dialog]\"),report=document.querySelector(\"[data-report-open]\");\nif(dialog&&report){\n report.click();add(\"Melde-Dialog öffnen\",dialog.open);\n const close=dialog.querySelector(\"[data-report-close]\");\n if(close)close.click();else dialog.close();\n add(\"Melde-Dialog schließen\",!dialog.open);\n}\nconst compare=document.querySelector(\".comparison-carousel\");\nif(compare){\n const next=compare.querySelector(\"[data-compare-next]\"),prev=compare.querySelector(\"[data-compare-prev]\"),active=()=>compare.querySelector(\".comparison-service-grid>article.is-active\")?.id;\n if(next&&prev){const first=active();next.click();add(\"Vergleich weiter\",!!active()&&active()!==first);prev.click();add(\"Vergleich zurück\",active()===first)}\n}\nconst watch=document.querySelector(\".watchlist-page [data-watch-empty] .button\");\nif(watch&&watch.getBoundingClientRect().height>0){\n watch.scrollIntoView({block:\"center\",behavior:\"instant\"});\n await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));\n const b=watch.getBoundingClientRect(),hit=document.elementFromPoint(b.left+b.width/2,b.top+b.height/2);\n add(\"Merkliste: CTA nach Scrollen erreichbar\",!!hit&&(watch===hit||watch.contains(hit)));\n}\nreturn results;\n}" +")()");
 row.width=width;row.file=rel;row.errors=errors.slice(before);report.push(row);
 }catch(e){report.push({file:rel,width,error:e.message})}
 }
 console.log("WIDTH_DONE",width,"rows",report.length);
 await fs.writeFile(path.resolve("report/local-site-browser-audit.json"),JSON.stringify(report,null,2));
 }
 console.log("AUDIT_DONE",report.length,"rows","errors",report.filter(x=>x.error||x.errors?.length).length);

}finally{socket?.close();chrome.kill();server.close();await delay(400);try{await fs.rm(profile,{recursive:true,force:true})}catch{}}
