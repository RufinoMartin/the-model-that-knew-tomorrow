const pages={start:openCase,reveal,clock,test:experiment,model,guide,forecast,ratings:ratingPage,sources};
const options={peer:['none',...Object.keys(W.countries)],probe:Object.keys(W.countries),horizon:[2012,2016,2018,2020,2022,2024,2025],iso:Object.keys(D.countries),subject:Object.keys(D.countries),split:[2012,2016,2018,2020,2022],policy:Object.keys(clocks),train:Object.keys(modes),test:Object.keys(modes),ecb:[0,1],node:Object.keys(nodeNames),origin:['clock','test','reveal','forecast','sources'],pin:[1,2],floor:['high','low']};
const validDate=d=>/^20\d\d-\d\d-\d\d$/.test(d)&&Number.isFinite(Date.parse(d))&&lab.shift(d,0)===d;
function decode(){
 const [k,arg]=location.hash.slice(1).split('?'),q=new URLSearchParams(arg);
 chapter=Object.hasOwn(pages,k)?k:'start';st={...defaults};
 for(const [key,v] of Object.entries(defaults)){
  if(!q.has(key))continue;
  const value=typeof v==='number'?Number(q.get(key)):q.get(key);
  if(options[key]){if(options[key].includes(value))st[key]=value;continue}
  if(key==='cut'||key==='at'){if(validDate(value)&&value>='2009-01-01'&&value<=freeze)st[key]=value;continue}
  if(key==='trace'){if(/^[A-Z]{2}:\d{4}:[12]$/.test(value)&&D.rows.some(r=>`${r.iso}:${r.fy}:${r.edition}`===value))st.trace=value;continue}
  if(key.startsWith('val')){
   const f=sci.factors[+key.slice(3)];if(Number.isInteger(value)&&value>=100*f.min&&value<=100*f.max&&(f.unit!=='steps'||value%100===0))st[key]=value;
   continue;
  }
  const [min,max]={labtab:[0,1],factor:[0,7],width:[3,35],rich:[0,1],useRate:[0,1],probeYear:[2012,2025],fit:[0,4],penalty:[0,6],nearby:[1,25],depth:[1,6],axis:[1,6],global:[0,1],point:[0,defaults.point],sweep:[-8000,25000],case:[0,events.length-1],method:[0,4],fy:[2008,2025],lag:[0,60],delay:[0,60],notice:[0,30],day:[0,30],limit:[.1,35],year:[2012,2025]}[key];
  if(value>=min&&value<=max&&(Number.isInteger(value)||key==='limit'&&Number.isInteger(value*10)))st[key]=value;
 }
 if(!st.at)st.trace='';if(+st.cut.slice(0,4)!==st.fy+1)st.cut=st.fy+1+'-05-01';
 if(st.year<st.split)st.year=st.split;
 normaliseAxis();
 if(st.probeYear<st.horizon)st.probeYear=st.horizon;
 answers={};for(const [i,a] of (q.get('calls')||'').slice(0,events.length).split('').entries())if('dhu'.includes(a))answers[i]={d:'Downgrade',h:'Hold',u:'Upgrade'}[a];
}
function address(page){
 const params=new URLSearchParams();
 for(const k of Object.keys(defaults))if(st[k]!==defaults[k])params.set(k,st[k]);
 const a=events.map((_,i)=>answers[i]?.[0].toLowerCase()||'-').join('');if(/[dhu]/.test(a))params.set('calls',a);
 return '#'+page+(params.size?'?'+params:'');
}
function save(replace=true){const href=address(chapter);if(location.hash!==href)history[replace?'replaceState':'pushState'](null,'',href)}
function navigate(k,top=true,replace=false){
 if($('#drawer').open)$('#drawer').close();
 chapter=k;save(replace);render(top);
}
function render(top=true){
 const old=document.activeElement,focus=old?.id||'',list=['start','clock','test','guide','model','forecast','ratings'];
 const curr=k=>chapter===k?'aria-current="page"':'';
 $('#nav').innerHTML=list.map(k=>`<a href="#${k}" ${curr(k)}>${labels[k]}</a>`).join('');
 $('#toc').innerHTML=Object.entries(labels).map(([k,t],i)=>`<a href="#${k}" ${curr(k)}><span class="mono">0${i+1}</span>${t}</a>`).join('');
 $('#main').innerHTML=pages[chapter]();
 if($('#riskPanel'))refreshRisk();
 if($('#fitPanel'))refreshFit();
 if(chapter==='ratings')drawHistory();
 if(chapter==='clock')refreshClock();
 if(chapter==='reveal')refreshMandate();
 if(chapter==='start'){drawWorld();document.fonts.ready.then(drawWorld)}
 if(chapter==='model')attachModel();
 if(chapter==='sources')$('#engineSource').textContent=createLab.toString()+'\n\n'+createScience.toString();
 if(top){$('#main').focus({preventScroll:true});window.scrollTo(0,0)}
 else if(focus)document.getElementById(focus)?.focus({preventScroll:true});
}
function update(){save();render(false)}
function jumpTo(el){el.setAttribute('tabindex','-1');el.focus({preventScroll:true});window.scrollTo(0,scrollY+el.getBoundingClientRect().top-$('header').offsetHeight-20)}
function clearPin(){Object.assign(st,{trace:'',at:'',delay:0,origin:'clock',pin:1,node:'fiscal'})}
function setupClock(iso,fy,cut,lag=0,limit=9){clearPin();Object.assign(st,{iso,fy,cut,lag,limit,policy:'desk'})}
function change(e){
 const {id,value}=e.target;
 if(historyChange(id,value)||scienceChange(id,value))return;
 if(!Object.hasOwn(defaults,id))return;
 if(id==='cut')st.cut=lab.shift(st.fy+1+'-01-01',+value);
 else st[id]=typeof defaults[id]==='number'?+value:value;
 if(['cut','lag','limit','iso','fy','policy'].includes(id))clearPin();
 if(['floor','notice','day'].includes(id)){refreshMandate();if(id==='floor')save();return}
 if(st.origin==='test'&&['train','test','subject','year','ecb','split'].includes(id))clearPin();
 if(id==='fy')st.cut=st.fy+1+'-05-01';
 if(id==='split'&&st.year<st.split)st.year=st.split;
 if(id==='node'){detail();save();return}
 if(e.target.type==='range'){refreshClock();return}
 update();
}
$('#menu').onclick=()=>$('#drawer').showModal();$('#close').onclick=()=>$('#drawer').close();
$('#drawer').onclick=e=>{if(e.target===$('#drawer')&&e.clientX<$('#drawer').getBoundingClientRect().left)$('#drawer').close()};
document.addEventListener('input',e=>{if(e.target.type==='range')change(e)});
// Redraw continuously, but commit the URL once per slider gesture.
document.addEventListener('change',e=>{if(e.target.matches('select'))change(e);else if(e.target.type==='range')save()});
document.addEventListener('click',e=>{
 const a=e.target.closest('a[href^="#"]');
 if(a){
  e.preventDefault();const key=a.hash.slice(1);
  if(key==='model'&&chapter==='clock'){clearPin();st.pin=clockState().use?.edition||1}
  if(key==='main')$('#main').focus();else if(Object.hasOwn(pages,key))navigate(key);return
 }
 const b=e.target.closest('button,[data-node]');if(!b)return;
 const v=b.dataset;
 if(historyClick(v)||scienceClick(v))return;
 if('reset' in v){answers={};st={...defaults};navigate('start');return}
 if('case'in v){selectCase(+v.case);clearPin();navigate('start',chapter!=='start');return}
 if(v.vote){if(v.vote==='skip')delete answers[st.case];else answers[st.case]=v.vote;navigate('reveal');return}
 if('back'in v){navigate('start');return}
 if('openclock'in v){selectCase(st.case);clearPin();navigate('clock');return}
 if('preset'in v){const p=[['ES',2011,'2012-05-01',0,9],['EL',2009,'2010-05-01',0,14],['ES',2017,'2018-04-12'],[events[st.case].iso,events[st.case].fy,events[st.case].cut]][+v.preset];setupClock(...p);update();return}
 if(v.shock){clearPin();st.policy=v.shock==='last'?'last':'desk';if(v.shock==='delay')st.lag=14;if(v.shock==='restore')st.lag=0;update();return}
 if(v.peer){st.iso=v.peer;clearPin();update();jumpTo($('.panel'));return}
 if((v.run||v.year)&&st.origin==='test')clearPin();
 if(v.run){if(v.run==='reset')for(const key of ['train','test','ecb','split','year','subject'])st[key]=defaults[key];else st.train=st.test=v.run;update();return}
 if(v.year){st.year=+v.year;update();jumpTo($('.bars'));return}
 if(v.trace){const [iso,fy,edition,origin]=v.trace.split(':'),ev=events[st.case];
   const at=origin==='test'?st.year+'-05-01':['forecast','reveal'].includes(origin)?ev.cut:origin==='sources'?lab.pair(iso,+fy)[+edition-1].date:st.cut;
   Object.assign(st,{trace:[iso,fy,edition].join(':'),at,delay:origin==='clock'?st.lag:0,origin,node:'fiscal'});navigate('model');return}
 if('sibling' in v){const {r}=sampleContext();if(st.trace)st.trace=`${r.iso}:${r.fy}:${3-r.edition}`;else st.pin=3-r.edition;st.node='fiscal';detail();update();return}
 if(v.node){st.node=v.node;save();detail();return}
 if(v.zoom){zoom(v.zoom);return}
 if('method'in v){st.method=+v.method;update();return}
 if('guide'in v){st.lag=+v.guide;clearPin();update();return}
});
window.addEventListener('resize',()=>{if(chapter==='model')zoom('fit');if($('#riskPanel'))refreshRisk();if($('#fitPanel'))refreshFit();if(chapter==='ratings')drawHistory()});
window.addEventListener('hashchange',()=>{decode();render()});
if('scrollRestoration'in history)history.scrollRestoration='manual';
decode();render();