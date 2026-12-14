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
 await send("Page.navigate",{url:origin+"/angebotslotse/"});
 let ready=false;for(let i=0;i<35;i++){if(await evaluate("Boolean(document.querySelector('[data-social-invite]')) && document.readyState==='complete' && document.querySelectorAll('.community-review-card').length===5")){ready=true;break}await delay(200)}
 if(!ready){console.log("DIAGNOSTIC",await evaluate("({ready:document.readyState,invite:!!document.querySelector('[data-social-invite]'),reviews:document.querySelectorAll('.community-review-card').length,body:document.body?.innerText.slice(0,200)})"),errors.slice(-4));throw Error("Local page/fixture did not load")}
 const result=await evaluate("(()=>{const t=document.querySelector('[data-social-invite]'),d=document.querySelector('[data-social-dialog]');t.click();const opened=d.open;const rect=d.getBoundingClientRect();const fits=rect.left>=0&&rect.right<=innerWidth+1;d.close();const closed=!d.open;document.querySelector('[data-review-next]').click();const page2=document.querySelectorAll('.community-review-card').length;const label=document.querySelector('[data-review-page]').textContent;document.querySelector('[data-review-prev]').click();return {opened,closed,fits,page2,label,page1:document.querySelectorAll('.community-review-card').length,overflow:document.documentElement.scrollWidth-innerWidth}})()");
 console.log(width,JSON.stringify(result));assert.equal(result.opened,true);assert.equal(result.closed,true);assert.equal(result.fits,true);assert.equal(result.page2,2);assert.equal(result.page1,5);assert.equal(result.label,"2 / 2");
 }
 console.log("BROWSER_OK: local-only mock reviews; no production requests. Runtime errors:",JSON.stringify(errors.slice(0,6)));
}finally{socket?.close();chrome.kill();server.close();await delay(400);try{await fs.rm(profile,{recursive:true,force:true})}catch{}}
