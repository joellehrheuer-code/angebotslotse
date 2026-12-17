import fs from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import http from "node:http";
import {spawn} from "node:child_process";
import assert from "node:assert/strict";
const delay=ms=>new Promise(r=>setTimeout(r,ms));
const dir=path.resolve("dist");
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
 await send("Page.addScriptToEvaluateOnNewDocument",{source:"const realFetch=window.fetch.bind(window);window.fetch=(input,init)=>String(input).includes('public-intake')?Promise.resolve(new Response(JSON.stringify({ok:true,visits:0,reviewCount:7,pendingReviewCount:0,ratingAverage:4,reviews:Array.from({length:7},(_,i)=>({name:'LOCAL TEST '+(i+1),comment:'Synthetic local-only test fixture '+(i+1),rating:4}))}),{status:200,headers:{'Content-Type':'application/json'}})):realFetch(input,init);"});

 for(const width of [390,768,1440]){
 await send("Emulation.setDeviceMetricsOverride",{width,height:900,deviceScaleFactor:1,mobile:false});
 const target=origin+"/angebotslotse/vergleichen.html";
 await send("Page.navigate",{url:target});
 let ready=false;for(let i=0;i<35;i++){if(await evaluate("location.href==="+JSON.stringify(target)+" && document.readyState==='complete' && Boolean(document.querySelector('.comparison-service-grid>article.is-active'))")){ready=true;break}await delay(100)}
 if(!ready)throw Error("comparison page not ready");
 const checks=await evaluate("("+"async function(){\nconst checks=[];const add=(name,ok)=>checks.push({name,ok:!!ok});\nconst root=document.querySelector(\".comparison-carousel\"),input=document.querySelector(\"#strom-verbrauch\"),card=document.querySelector(\"#tariff-strom\");\nfor(const [n,v] of [[1,1500],[2,2500],[3,3500],[4,4250]]){\nconst b=document.querySelector('[data-strom-personen=\"'+n+'\"]');b.click();add(\"Household \"+n,Number(input.value)===v&&Number(card.value)===v&&input.checkValidity()&&b.getAttribute(\"aria-pressed\")===\"true\");\n}\ninput.value=\"6100\";input.dispatchEvent(new Event(\"input\",{bubbles:true}));add(\"Manual consumption sync\",card.value===\"6100\"&&document.querySelector('[data-strom-personen][aria-pressed=\"true\"]')===null);\ncard.value=\"3150\";card.dispatchEvent(new Event(\"input\",{bubbles:true}));add(\"Reverse sync\",input.value===\"3150\");\nconst active=()=>root.querySelector(\"article.is-active\")?.id;\nfor(const chip of root.querySelectorAll(\"[data-compare-select]\")){chip.click();add(\"Category \"+chip.dataset.compareSelect,active()===chip.dataset.compareSelect&&chip.getAttribute(\"aria-pressed\")===\"true\");}\nroot.querySelector('[data-compare-select=\"strom\"]').click();\ncard.dispatchEvent(new KeyboardEvent(\"keydown\",{key:\"ArrowRight\",bubbles:true,cancelable:true}));add(\"Input arrow does not change category\",active()===\"strom\");\nroot.querySelector(\".comparison-carousel-window\").dispatchEvent(new KeyboardEvent(\"keydown\",{key:\"ArrowRight\",bubbles:true,cancelable:true}));add(\"Carousel keyboard navigation\",active()===\"gas\");\nroot.querySelector(\"[data-compare-prev]\").click();add(\"Previous\",active()===\"strom\");\nroot.querySelector(\"[data-compare-next]\").click();add(\"Next\",active()===\"gas\");\nreturn checks;\n}"+")()");
 checks.push(...await evaluate("("+ "async function(){\nconst checks=[];const add=(name,ok)=>checks.push({name,ok:!!ok});\nconst root=document.querySelector(\".comparison-carousel\"),viewport=root.querySelector(\".comparison-carousel-window\"),chips=root.querySelector(\".comparison-carousel-chips\");\nadd(\"Category selector above cards\",chips.getBoundingClientRect().bottom<=viewport.getBoundingClientRect().top+1);\nconst track=root.querySelector(\".comparison-service-grid\");track.style.transition=\"none\";\nfor(const theme of [\"light\",\"auto\",\"black\"]){\n document.querySelector('[data-theme-choice=\"'+theme+'\"]').click();\n for(const chip of chips.querySelectorAll(\"button\")){\n  chip.click();await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));\n  const c=root.querySelector(\"article.is-active\").getBoundingClientRect(),v=viewport.getBoundingClientRect();\n  add(theme+\" \"+chip.dataset.compareSelect+\" full card fits\",Math.abs(c.left-v.left)<3&&Math.abs(c.right-v.right)<3);\n }\n}\nfor(const img of document.querySelectorAll(\".verivox-partner-creative img\")){\n img.dispatchEvent(new Event(\"error\"));const a=img.closest(\"a\");add(\"Broken creative fallback\",img.hidden&&a.querySelector(\".verivox-creative-fallback\").getBoundingClientRect().width>0);\n}\nadd(\"No page overflow\",document.documentElement.scrollWidth<=document.documentElement.clientWidth+2);\nreturn checks;\n}" +")()"));
 console.log(width,JSON.stringify({tests:checks.length,passed:checks.filter(x=>x.ok).length,failed:checks.filter(x=>!x.ok)}));assert.ok(checks.every(x=>x.ok));
 }
 assert.deepEqual(errors,[]);
 console.log("COMPARISON_BROWSER_OK");

}finally{socket?.close();chrome.kill();server.close();await delay(400);try{await fs.rm(profile,{recursive:true,force:true})}catch{}}
