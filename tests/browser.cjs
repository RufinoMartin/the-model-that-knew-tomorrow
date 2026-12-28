// Node and an isolated Chrome for Testing shell. No system profiles or listening ports.
const fs=require('node:fs'),path=require('node:path'),{spawn}=require('node:child_process'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict');
const dir=path.resolve('.local'),shell=path.join(dir,'chrome-headless-shell-win64','chrome-headless-shell.exe');
const base=pathToFileURL(path.resolve('index.html')).href,profile=fs.mkdtempSync(path.join(dir,'isolated-'));
const proc=spawn(shell,['--remote-debugging-pipe','--user-data-dir='+profile,'--no-first-run','--disable-background-networking','--disable-extensions','--disable-component-update','--disable-default-apps','--disable-sync','--disable-gpu','about:blank'],{stdio:['ignore','ignore','pipe','pipe','pipe']});
const pending=new Map(),errors=[];let id=0,sessionId,buffer='';
proc.stderr.resume();proc.on('error',err=>{console.error(err);process.exit(2)});
proc.stdio[4].setEncoding('utf8').on('data',chunk=>{let a=(buffer+chunk).split('\0');buffer=a.pop();for(const data of a){let r=JSON.parse(data);if(r.id){pending.get(r.id)(r);pending.delete(r.id)}
 if(r.method==='Runtime.exceptionThrown')errors.push(r.params.exceptionDetails.exception?.description||r.params.exceptionDetails.text);
 if(r.method==='Runtime.consoleAPICalled'&&r.params.type==='error')errors.push(r.params.args[0].value);
 if(r.method==='Log.entryAdded'&&/throttl|history|navigation/i.test(r.params.entry.text))console.log('Browser log:',r.params.entry.text);
 if(r.method==='Network.requestWillBeSent'&&/^https?:/.test(r.params.request.url))errors.push(r.params.request.url);
 if(r.method==='Network.loadingFailed')errors.push(r.params.errorText);
}});
function send(method,params={}){return new Promise((res,rej)=>{let k=++id;pending.set(k,r=>r.error?rej(Error(r.error.message)):res(r.result));proc.stdio[3].write(JSON.stringify({id:k,sessionId,method,params})+'\0')})}
const js=async expression=>{const r=await send('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value};
const wait=(ms=95)=>new Promise(res=>setTimeout(res,ms));
async function size(width,height=840){await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});await wait(60);assert.equal(await js('innerWidth'),width)}
async function go(h=''){const ret=await send('Page.navigate',{url:base+h});assert(!ret.errorText);await wait(160);await js('document.fonts.ready.then(()=>true)')}
async function shot(name){const r=await send('Page.captureScreenshot',{format:'png'});fs.writeFileSync(path.join(dir,name+'.png'),Buffer.from(r.data,'base64'))}
const mouse=(x,y,type='mouseMoved',buttons=0)=>send('Input.dispatchMouseEvent',{x,y,type,button:'left',buttons,clickCount:1});
async function box(sel){return js(`(()=>{const a=document.querySelector(${JSON.stringify(sel)});a.scrollIntoView({block:'center'});const r=a.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2,r.width,r.height]})()`)}
async function click(sel){const [x,y]=await box(sel);assert(await js(`document.querySelector(${JSON.stringify(sel)}).contains(document.elementFromPoint(${x},${y}))`),sel+' obstructed');await mouse(x,y);await mouse(x,y,'mousePressed',1);await mouse(x,y,'mouseReleased');await wait()}
async function key(key,code,k,text=''){for(const type of ['keyDown','keyUp'])await send('Input.dispatchKeyEvent',{key,code,type,windowsVirtualKeyCode:k,text:type==='keyDown'?text:''});await wait()}
async function suite(){
 const flow=fs.readFileSync('tests/flows.js','utf8');
 // Render matrices synchronously. Exercise real browser history independently below:
 // hundreds of same-document writes in one task hit Chromium navigation throttling.
 await js('window.realSave=save;save=()=>address(chapter);true');
 for(const width of [1280,390]){
  await size(width,800);await go('#start');const r=await js(flow);console.log(width,r);assert.deepEqual(r,{errors:[],choices:20,caseViews:45,models:90});
 }
 for(const width of [320,375,489,490,600,700,701,820,940,941,1024,1140,1440]){
  await size(width,768);
  const misses=await js(`(()=>{let miss=[]; for(let k of ['start','reveal','test','clock','guide','model','forecast','ratings','sources']){navigate(k);if(document.documentElement.scrollWidth>document.documentElement.clientWidth+1)miss.push([k,document.documentElement.scrollWidth,document.documentElement.clientWidth])}return miss})()`);
  assert.deepEqual(misses,[],width+' layout '+JSON.stringify(misses));
 }
 console.log('PASS width sweeps');
 await js('save=window.realSave;delete window.realSave;true');
 await size(1280,740);await go('#start');
 await js('document.querySelector("#menu").focus()');await key(' ','Space',32,' ');assert(await js('document.querySelector("dialog").open'));
 await key('Escape','Escape',27);assert.equal(await js('document.activeElement.id'),'menu');
 await click('[data-case="1"]');await click('[data-vote="Hold"]');assert(await js('document.querySelector("main").innerText.includes("Aaa → Aa1")'));
 await js('document.querySelector("#notice").focus()');await key('Home','Home',36);await wait();assert(await js('st.notice===0&&location.hash===address(chapter)&&document.querySelector("#mandate").innerText.includes("match")'));
 await send('Page.reload');await wait(300);assert(await js('st.notice===0&&answers[1]==="Hold"&&chapter==="reveal"'));
 await click('[data-openclock]');await click('[data-shock="last"]');
 const saved=await js('location.href');console.log('Before reload',await js('[location.hash,address(chapter),st.iso,st.policy]'));assert.equal(await js('location.hash'),await js('address(chapter)'));await send('Page.reload');await wait(300);assert.equal(await js('location.href'),saved);assert(await js('st.policy==="last"&&st.iso==="FR"'));
 await click('#nav [href="#test"]');await js('history.back()');await wait(200);assert.equal(await js('location.href'),saved);assert(await js('chapter==="clock"&&st.policy==="last"'));
 await click('[data-preset="0"]');let [x,y,w]=await box('#lag');const initialHash=await js('location.hash');await mouse(x-w/2+11,y,'mousePressed',1);
 let lags=[];for(const f of [.25,.5,.85]){await mouse(x-w/2+w*f,y,'mouseMoved',1);await wait(40);lags.push(await js('st.lag'))}
 assert.equal(await js('location.hash'),initialHash,'drag must not send every tick to history');
 await mouse(x+w*.35,y,'mouseReleased');await wait();assert(lags[2]>lags[1]&&lags[1]>lags[0]&&lags[0]>0);assert(await js('location.hash===address(chapter)'));console.log('drag',lags);
 await click('#nav [href="#model"]');await click('[data-zoom="in"]');let before=await js('[pan.x,pan.z]');[x,y]=await box('#viewport');await mouse(x+130,y+10,'mousePressed',1);await mouse(x+80,y+10,'mouseMoved',1);await mouse(x+80,y+10,'mouseReleased');assert.notEqual(await js('pan.x'),before[0]);await click('[data-zoom="fit"]');assert(await js(`pan.z<${before[1]}`));
 const pt=await js(`(()=>{const g=document.querySelector('g[data-node="rateKey"] path');const p=g.getPointAtLength(12).matrixTransform(g.getScreenCTM());return [p.x,p.y]})()`);await mouse(...pt,'mousePressed',1);await mouse(...pt,'mouseReleased');await wait();assert.equal(await js('st.node'),'rateKey');
 await go('#clock?fy=9999&iso=NO&lag=-1&cut=2009-02-30');assert(await js('st.iso==="ES"&&st.lag===0&&st.fy===2011&&st.cut==="2012-05-01"'));
 await go('#start');await click('[data-case="4"]');await click('[data-try]');
 await js('document.querySelector("#scenario").focus()');await key('End','End',35);await wait();
 assert(await js('st.val0===1600&&location.hash===address(chapter)'));
 await click('[data-deep]');await send('Page.reload');await wait(350);
 assert(await js('st.case===4&&st.val0===1600&&st.labtab===1&&chapter==="forecast"&&document.querySelector("#reading").innerText.includes("Downgrade")'));
 await go('#forecast?val0=999999&probe=xx&width=0&factor=13&fit=-1&horizon=2025');
 assert(await js('st.probeYear===2025&&st.factor===0&&st.probe==="EL"&&st.width===15&&st.fit===2&&st.val0===-9999'));
 await go('#ratings');await click('[data-pair="CH:US"]');await click('#timeline');
 assert(await js('st.point>0&&st.point<defaults.point&&document.querySelector("#gradeRead").innerText.includes("Same grade")'));
 await click('[data-move="1"]');await send('Page.reload');await wait(330);
 assert(await js('histDate()==="2025-05-16"&&st.probe==="CH"&&st.peer==="US"&&document.querySelector("#gradeRead").innerText.includes("Aa1")'));
 await click('[data-to-lab]');assert(await js('chapter==="forecast"&&st.global===1&&st.probe==="CH"'));
 await js('history.back()');await wait(270);assert(await js('chapter==="ratings"&&histDate()==="2025-05-16"'));
 await go('#ratings?probe=RU&peer=RU&point=-100');assert(await js('st.peer==="none"&&st.point===defaults.point'));
 console.log('PASS rating chart selection, event jump, reload, transfer, back and invalid fragment');
 await go('#sources');assert.equal(await js('document.querySelectorAll(".refs li").length'),Object.keys(require('../data/sources.json')).length);assert.equal(await js('performance.getEntriesByType("resource").filter(x=>x.name.startsWith("http")).length'),0);
 await send('Emulation.setScriptExecutionDisabled',{value:true});await send('Page.reload');await wait(250);const dom=(await send('DOM.getDocument')).root.nodeId;assert.equal((await send('DOM.querySelectorAll',{nodeId:dom,selector:'noscript a'})).nodeIds.length,Object.keys(require('../data/sources.json')).length);await send('Emulation.setScriptExecutionDisabled',{value:false});console.log('PASS history, keyboard, real pointer, zoom, reset, offline fallback');
}
async function main(){
 const {targetId}=await send('Target.createTarget',{url:'about:blank'});sessionId=(await send('Target.attachToTarget',{targetId,flatten:true})).sessionId;
 for(const n of ['Page','Runtime','Network','Log'])await send(n+'.enable');await send('Page.bringToFront');
 await send('Page.addScriptToEvaluateOnNewDocument',{source:`document.addEventListener('securitypolicyviolation',e=>console.error(e.effectiveDirective))`});
 await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});await size(1440,900);await go();
 console.log(await js('[document.title,document.body.innerText.slice(0,145),Array.from(document.fonts,f=>[f.family,f.status])]'),errors);
 await shot('opening');assert.equal(await js('document.querySelectorAll("[data-vote]").length'),4);
 assert.equal(await js('Array.from(document.fonts).filter(f=>f.status==="loaded").length'),3);
 if(process.argv.includes('--pictures')){
  await size(390,844);await shot('phone');await size(1280,780);await shot('laptop');
  for(const width of [1280,390]){
   await size(width,850);await go('#ratings');await shot('history'+width);
   await go('#ratings?probe=RU&peer=US');await shot('withdrawn'+width);
   await go('#forecast?probe=AR&axis=5');await shot('weo'+width);await box('#fitPanel');await shot('growth'+width);await go('#forecast');await shot('fit'+width);await box('#fitPanel');await shot('math'+width);
   await go('#forecast?case=4&labtab=1');await box('#riskPanel');await shot('risk'+width);
   await go('#start?case=4');await box('#riskPanel');await shot('inCase'+width);
  }
  await size(1280,780);
  for(const k of ['clock','reveal','test','model','guide']){await go('#'+k);await shot(k);if(k==='reveal'){await box('#mandate');await shot('mandate')}}
 }else await suite();
 assert.deepEqual(errors,[]);console.log('PASS no startup, network, runtime or CSP errors')
}
const timer=setTimeout(()=>{proc.kill();process.exit(2)},120000);
proc.on('exit',()=>{try{fs.rmSync(profile,{recursive:true,force:true,maxRetries:3})}catch{}});
main().catch(e=>{console.error(e.stack,errors.slice(0,3));process.exitCode=1}).finally(async()=>{clearTimeout(timer);await send('Browser.close').catch(()=>{})});