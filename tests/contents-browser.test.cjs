'use strict';
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),os=require('node:os'),{spawn}=require('node:child_process'),assert=require('node:assert/strict');
const ROOT=process.cwd(),temp=fs.mkdtempSync(path.join(os.tmpdir(),'wird-contents-qa-'));
const chrome=process.env.WIRD_CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe';
const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png','.woff2':'font/woff2','.svg':'image/svg+xml','.pdf':'application/pdf'};
const server=http.createServer((req,res)=>{
 try{let pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);pathname=pathname.replace(/^\/wird-library\//,'/');let f=path.resolve(ROOT,'.'+pathname);if(!f.startsWith(ROOT+path.sep)&&f!==ROOT){res.writeHead(403).end();return}if(fs.statSync(f).isDirectory())f=path.join(f,'index.html');res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(res);}
 catch{res.writeHead(404).end()}
});
const sleep=(ms)=>new Promise(r=>setTimeout(r,ms));
async function wait(fn,timeout=20000,label='condition'){const end=Date.now()+timeout;let last;while(Date.now()<end){try{last=await fn();if(last)return last}catch(e){last=e}await sleep(120)}throw Error('Timed out '+label+': '+last)}
function cdp(url){return new Promise((res,rej)=>{let s=new WebSocket(url),i=0,pending=new Map();s.onopen=()=>res({send(method,params={}){return new Promise((resolve,reject)=>{let id=++i;pending.set(id,{resolve,reject});s.send(JSON.stringify({id,method,params}))})},close(){s.close()}});s.onerror=rej;s.onmessage=e=>{let m=JSON.parse(e.data);if(m.id&&pending.has(m.id)){const p=pending.get(m.id);pending.delete(m.id);m.error?p.reject(Error(JSON.stringify(m.error))):p.resolve(m.result)}}})}
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 let base=process.env.WIRD_TEST_BASE||'http://127.0.0.1:'+server.address().port+'/wird-library/';
 const child=spawn(chrome,['--headless=new','--disable-gpu','--no-first-run','--no-default-browser-check','--remote-debugging-port=0','--user-data-dir='+temp,'about:blank'],{windowsHide:true,stdio:'ignore'});
 let client;try {
  const port=await wait(()=>{const f=path.join(temp,'DevToolsActivePort');return fs.existsSync(f)&&fs.readFileSync(f,'utf8').split(/\r?\n/)[0]},15000,'DevTools port');
  const pages=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();client=await cdp(pages.find(p=>p.type==='page').webSocketDebuggerUrl);
  const send=(m,p)=>client.send(m,p),ev=async(expression)=>{let r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value};
  await send('Page.enable');await send('Runtime.enable');
  await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
  const titles=[['rawdat-al-uns',57,5],['al-iman-wal-yaqin',27,4]];
  const exact=Object.fromEntries(titles.map(([id])=>[id,{}]));
  const source=fs.readFileSync(path.join(ROOT,'library.js'),'utf8');
  const match=source.match(/const readerContents = (\{[^\n]+\})/);
  const contents=JSON.parse(match[1]);
  const nav=async(id,p)=>{await send('Page.navigate',{url:base+'book/'+id+'/?read=1&page='+p});await wait(()=>ev('document.getElementById("reader")?.open && !document.getElementById("reader").classList.contains("reader-busy") && Number(document.getElementById("page-number")?.value)==='+p+' && !!document.querySelector(".reader-page[data-page=\\"'+p+'\\"] img")'),25000,'reader page '+p)};
  for(const view of [{width:1366,height:900,mobile:false},{width:390,height:844,mobile:true}]){
   await send('Emulation.setDeviceMetricsOverride',{width:view.width,height:view.height,deviceScaleFactor:view.mobile?2:1,mobile:view.mobile});
   await send('Emulation.setTouchEmulationEnabled',{enabled:view.mobile});
   for(const [id,count,first] of titles){
    const toc=contents[id];assert.equal(Object.values(toc).flat().length,count);
    const entries=Object.entries(toc).flatMap(([p,items])=>items.map((e,i)=>({p:Number(p),i,e})));
    const sample=[entries[0],entries[Math.floor(count/2)],entries[count-1]];
    for(const {p,i,e} of sample){
     await nav(id,p);
     const sel='.reader-page[data-page="'+p+'"] .toc-page-link';
     const observed=await ev('(()=>{const a=[...document.querySelectorAll('+JSON.stringify(sel)+')];const b=a['+i+'];const r=b.getBoundingClientRect();const x=r.x+r.width/2,y=r.y+r.height/2;return {count:a.length,hit:document.elementFromPoint(x,y)===b,x,y,visible:r.width>0&&r.height>0,aria:b.getAttribute("aria-label")}})()');
     assert.equal(observed.count,toc[p].length);assert(observed.hit&&observed.visible,JSON.stringify(observed));assert(observed.aria.includes(e.title));
     if(view.mobile){await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:observed.x,y:observed.y}]});await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})}
     else{await send('Input.dispatchMouseEvent',{type:'mousePressed',x:observed.x,y:observed.y,button:'left',clickCount:1});await send('Input.dispatchMouseEvent',{type:'mouseReleased',x:observed.x,y:observed.y,button:'left',clickCount:1})}
     await wait(()=>ev('Number(document.getElementById("page-number").value)==='+e.page),25000,'destination '+e.page);
     const state=await ev('({pages:[...document.querySelectorAll("#reader-spread .reader-page[data-page]")].map(x=>Number(x.dataset.page)),saved:localStorage.getItem("wird-bookmark:'+id+'"),large:document.getElementById("paper").classList.contains("large")})');
     assert(state.pages.includes(e.page));assert.equal(state.saved,null);assert.equal(state.large,false);
    }
    await nav(id,2);await ev('document.querySelector("#zoom").click()');
    await wait(()=>ev('document.querySelector(".reader-page[data-page=\\"2\\"] img").src.includes("/pages/")'),25000,'HD zoom');
    assert.equal(await ev('document.querySelectorAll(".reader-page[data-page=\\"2\\"] .toc-page-link").length'),toc['2'].length);
    await ev('document.querySelector("#zoom").click()');
    await nav(id,2);await ev('document.querySelector(".reader-page[data-page=\\"2\\"] .toc-page-link").focus()');await send('Input.dispatchKeyEvent',{type:'keyDown',key:' ',code:'Space',windowsVirtualKeyCode:32});await send('Input.dispatchKeyEvent',{type:'keyUp',key:' ',code:'Space',windowsVirtualKeyCode:32});
    await wait(()=>ev('Number(document.getElementById("page-number").value)==='+first),25000,'keyboard destination');
    assert.equal(await ev('localStorage.getItem("wird-bookmark:'+id+'")'),null);
    await ev('document.getElementById("reader-save").click()');
    assert.equal(await ev('localStorage.getItem("wird-bookmark:'+id+'")'),String(first));
    await ev('localStorage.removeItem("wird-bookmark:'+id+'")');
    console.log('PASS',view.width,id,'first/middle/last click, HD zoom, keyboard, manual save');
   }
  }
  await nav('daa',2);assert.equal(await ev('document.querySelectorAll(".toc-page-link").length'),0);console.log('PASS unrelated book unchanged');
 }finally{if(client)client.close();child.kill();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
