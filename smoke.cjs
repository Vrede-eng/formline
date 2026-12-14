// Optional end-to-end smoke test. Set CHROME_BIN to a Chromium executable.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const http = require('node:http');
const {spawn} = require('node:child_process');
const chrome = process.env.CHROME_BIN;
if (!chrome) throw new Error('Set CHROME_BIN first.');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'formline-smoke-'));
const files = new Set(['index.html','app.js','movement.js','inter.woff2','training.js','style.css','manifest.webmanifest','icon.svg','icon-192.png','icon-512.png','sw.js']);
const types = {'woff2':'font/woff2','html':'text/html','js':'text/javascript','css':'text/css','svg':'image/svg+xml','png':'image/png','webmanifest':'application/manifest+json'};
const server = http.createServer((req,res)=>{
  const name = new URL(req.url, 'http://localhost').pathname.slice(1) || 'index.html';
  if (!files.has(name)) return res.writeHead(404).end();
  res.writeHead(200, {'Content-Type':types[name.split('.').pop()]});
  res.end(fs.readFileSync(path.join(__dirname,name)));
});
const delay = ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function until(fn){
 for(let i=0;i<80;i++){try{const v=await fn();if(v)return v;}catch{} await delay(100);}
 throw new Error('Timed out waiting for browser condition');
}
(async()=>{
 let child, socket;
 try{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const url='http://127.0.0.1:'+server.address().port;
  child=spawn(chrome,['--headless=new','--disable-gpu','--no-first-run','--remote-debugging-port=0','--user-data-dir='+tmp,url],{stdio:'ignore',windowsHide:true});
  const port=await until(()=>fs.readFileSync(path.join(tmp,'DevToolsActivePort'),'utf8').split('\n')[0]);
  const page=await until(async()=> (await (await fetch('http://127.0.0.1:'+port+'/json/list')).json()).find(x=>x.type==='page'));
  socket=new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((resolve,reject)=>{socket.addEventListener('open',resolve,{once:true});socket.addEventListener('error',reject,{once:true});});
  let id=0;
  async function call(method,params){
   const ticket=++id;
   return new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>{socket.removeEventListener('message',handler);reject(new Error('DevTools timeout'));},5000);
    function handler({data}){ const msg=JSON.parse(data); if(msg.id!==ticket)return;clearTimeout(timer);socket.removeEventListener('message',handler);msg.error?reject(new Error(msg.error.message)):resolve(msg.result);}
    socket.addEventListener('message',handler);
    socket.send(JSON.stringify({id:ticket,method,params}));
   });
  }
  const evaluate=async expression=>{
   const result=await call('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});
   if(result.exceptionDetails)throw new Error(result.exceptionDetails.exception?.description||'Browser evaluation failed');
   return result.result.value;
  };
  const oldJournal={
    height:183,goal:'Build strength',days:[1,3,5],time:'18:00',
    sessions:[{type:'B',date:'2026-01-01',sets:[{id:'step',amount:9,kg:8}]}],
    measurements:[]
  };
  await until(()=>evaluate("document.querySelectorAll('#exercises article').length===5"));
  await evaluate("localStorage.setItem('formline-v1',"+JSON.stringify(JSON.stringify(oldJournal))+");");
  await call('Page.reload',{});
  await until(()=>evaluate("state.sessions[0]?.sets[0]?.id==='step' && document.querySelectorAll('#exercises article').length===5"));
  await call('Emulation.setDeviceMetricsOverride',{width:375,height:812,deviceScaleFactor:2,mobile:true});
  assert.equal(await evaluate("document.documentElement.scrollWidth<=innerWidth"),true);
  assert.match(await evaluate("document.querySelector('#start-session').textContent"),/Workout C/);
  await evaluate("document.querySelector('#select-a').click()");
  assert.equal(await evaluate("document.querySelector('#session-panel').hidden"),true);
  await evaluate("document.querySelector('#start-session').click()");
  assert.equal(await evaluate("document.querySelector('#session-panel').hidden"),false);
  assert.equal(await evaluate("document.querySelectorAll('#workout input[name$=kg]').length"),0);
  assert.equal(await evaluate("document.querySelector('#rest').click(); document.querySelector('#remaining').textContent"),'Rest 1:30');
  assert.equal(await evaluate("document.querySelector('#extend').click(); document.querySelector('#remaining').textContent"),'Rest 1:45');
  await evaluate("document.querySelector('#stop-rest').click()");
  assert.equal(await evaluate("document.querySelector('[data-ex=air-squat]').click(); document.querySelector('#demo').open"),true);
  await evaluate("document.querySelector('#demo').close(); document.querySelector('[name=air-squat0n]').value=10; document.querySelector('.check').click()");
  assert.equal(await evaluate("document.querySelector('#count').textContent"),'1');
  await evaluate("document.querySelector('#workout').requestSubmit()");
  await until(()=>evaluate("document.querySelector('#workout-title').textContent==='Workout logged'"));
  assert.match(await evaluate("document.querySelector('#start-session').textContent"),/Workout B/);
  await evaluate("document.querySelector('#select-a').click(); document.querySelector('#start-session').click(); document.querySelector('.previous').click()");
  assert.deepEqual(await evaluate("[document.querySelector('[name=air-squat0n]').value,document.querySelector('#count').textContent]"),['10','0']);
  assert.equal(await evaluate("document.querySelector('.check').click(); document.querySelector('#count').textContent"),'1');
  assert.equal(await evaluate("document.querySelector('.check').click(); document.querySelector('#count').textContent"),'0');
  await evaluate("document.querySelector('[data-ex=air-squat]').click(); document.querySelector('#view-trend').click()");
  await until(()=>evaluate("document.querySelector('#trend-summary').textContent.includes('10 reps')"));
  await evaluate("location.hash='settings'");
  await until(()=>evaluate("!document.querySelector('#settings').hidden"));
  assert.equal(await evaluate("document.documentElement.scrollWidth<=innerWidth"),true);
  await evaluate("location.hash='progress'");
  await until(()=>evaluate("!document.querySelector('#progress').hidden"));
  assert.equal(await evaluate("document.querySelector('#add-measure').click(); document.querySelector('#measurement').open"),true);
  await evaluate("document.querySelector('[name=weight]').value=79.2; document.querySelector('[name=waist]').value=86.4; document.querySelector('#measure').requestSubmit()");
  assert.match(await evaluate("document.querySelector('#trend-summary').textContent"),/79\.2/);
  assert.match(await evaluate("document.querySelector('#history').textContent"),/10 reps/);
  assert.match(await evaluate("document.querySelector('#history').textContent"),/Low step-up.*9 reps at 8 kg/s);
  await call('Page.reload',{});
  await until(()=>evaluate("document.querySelectorAll('#exercises article').length===5"));
  for(const [variant,id] of [['c','pack-row'],['d','pack-hinge']]){
   await evaluate("location.hash='today'; document.querySelector('#select-"+variant+"').click(); document.querySelector('#start-session').click()");
   assert.equal(await evaluate("!!document.querySelector('[data-ex="+id+"]')"),true);
   await evaluate("document.querySelector('[name="+id+"0n]').value=10; document.querySelector('[name="+id+"0kg]').value=3; document.querySelector('[name="+id+"0n]').closest('.set').querySelector('.check').click(); document.querySelector('#workout').requestSubmit()");
   assert.equal(await evaluate("state.sessions.at(-1).sets[0].id"),id);
  }
  await until(()=>evaluate("!!navigator.serviceWorker.controller"));
  await call('Network.enable',{});
  await call('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0});
  await call('Page.reload',{});
  await until(()=>evaluate("document.querySelectorAll('#exercises canvas').length===5"));
  assert.equal(await evaluate("state.sessions.some(s=>s.type==='C') && state.sessions.some(s=>s.type==='D')"),true);
  await evaluate("document.querySelector('#select-c').click()");
  assert.equal(await evaluate("!!document.querySelector('[data-ex=pack-row]')"),true);
  assert.equal(await evaluate("document.querySelectorAll('#exercises canvas').length"),5);
  assert.equal(await evaluate("document.querySelectorAll('#cycle-grid button').length"),14);
  assert.equal(await evaluate("document.querySelectorAll('#cycle-grid .current').length"),1);
  assert.ok(await evaluate("document.querySelector('#cycle-grid [data-schedule=stretch]').click();!document.getElementById('recovery-view').hidden"));
  console.log('Chromium smoke passed: daily start, equipment-free sets, completion, A-D rotation, exercise guides, progress and offline reload.');
 } finally {
  socket?.close();
  if(child && child.exitCode===null){child.kill();await Promise.race([new Promise(resolve=>child.once('exit',resolve)),delay(2500)]);}
  server.close();
  const rel=path.relative(fs.realpathSync(os.tmpdir()),fs.realpathSync(tmp));
  if(rel.startsWith('formline-smoke-') && !rel.includes(path.sep)) fs.rmSync(tmp,{recursive:true,force:true,maxRetries:4,retryDelay:100});
 }
})().catch(error=>{console.error(error);process.exitCode=1;});
