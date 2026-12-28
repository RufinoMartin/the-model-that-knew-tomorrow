const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s));
const readData=k=>JSON.parse($('#'+k+'-data').textContent);
const D=readData('panel'),S=readData('sources'),events=readData('actions'),lab=createLab(D);
const W=readData('world'),worldCountries=Object.entries(W.countries);
const sci=createScience(lab,readData('context'),W);
const labels={start:'The case',reveal:'The verdict',clock:'Break it',test:'Backtest',guide:'How it works',model:'Data model',forecast:'Forecast Lab',ratings:'Rating History',sources:'Sources'};
const riskDefaults={factor:0,width:15,...Object.fromEntries(sci.factors.map((_,i)=>['val'+i,-9999]))};
const fitDefaults={global:0,horizon:2018,rich:1,useRate:1,probe:'EL',probeYear:2024,fit:2,penalty:3,nearby:7,depth:3,axis:1,sweep:-9999};
const defaults={...riskDefaults,...fitDefaults,peer:'ES',point:Math.round((Date.parse(W.end)-Date.parse(W.start))/86400000),labtab:0,case:0,iso:'ES',fy:2011,cut:'2012-05-01',lag:0,limit:9,policy:'desk',floor:'high',notice:7,day:1,split:2018,train:'first',test:'first',ecb:1,subject:'ES',year:2025,method:0,node:'fiscal',origin:'clock',pin:1,trace:'',at:'',delay:0};
let st={...defaults},chapter='start',answers={};
const countries=Object.entries(D.countries),nameOf=iso=>W.countries[iso];
const fmt=(n,dec=1)=>(Math.abs(n)<0.5*10**(-dec)?0:n).toFixed(dec).replace('-','−');
const pct=x=>fmt(x)+'%',delta=n=>(n>0?'+':'')+fmt(n)+' pp';
const dateFmt=new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});
const nice=d=>dateFmt.format(new Date(d)),days=(a,b)=>Math.round((Date.parse(b)-Date.parse(a))/86400000);
const seq=(a,b)=>Array.from({length:b-a+1},(_,i)=>a+i);
const ext=(url,t)=>`<a href="${url}" target="_blank" rel="noopener noreferrer">${t} ↗</a>`;
const cite=k=>`<a class="cite" title="${S[k].title}" aria-label="Source ${k}: ${S[k].title}" href="${S[k].url}" target="_blank" rel="noopener noreferrer">[${k}]</a>`;
const loc=r=>`${cite(r.src)}${r.page?' p. '+r.page:' national table'}`;
const btn=(t,attrs='',cl='')=>`<button class="${cl}" ${attrs}>${t}</button>`;
const jump=(key,t,cl='btn primary')=>`<a class="${cl}" href="#${key}">${t} <span aria-hidden="true">→</span></a>`;
const select=(id,label,opts,value=st[id])=>`<label><span>${label}</span><select id="${id}">${opts.map(o=>{const [v,t]=Array.isArray(o)?o:[o,o];return `<option value="${v}" ${v==value?'selected':''}>${t}</option>`}).join('')}</select></label>`;
const head=(ey,h,p)=>`<div class="pagehead"><div class="eyebrow">${ey}</div><h1>${h}</h1><p class="intro">${p}</p></div>`;
const navNext=(link,text,back='start',bl='The case')=>`<div class="spread next"><a href="#${back}">← ${bl}</a>${jump(link,text)}</div>`;
const caseNav=()=>`<div class="tabs" aria-label="Rating dossiers">${events.map((e,i)=>btn(`${nameOf(e.iso)} ${e.reported.slice(0,4)}`,`data-case="${i}" aria-pressed="${st.case===i}"`)).join('')}</div>`;
const note=r=>r?.caution?`<p class="warn small">Eurostat flagged data quality for ${nameOf(r.iso)} in this release. See the reservations, not just the figure.${cite(r.src)}</p>`:'';
const which=r=>r.edition===1?'Spring':'Autumn';
const table=(headers,rows)=>`<div class="scroll"><table><thead><tr>${headers.map(h=>`<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows.map(row=>`<tr>${row.map((c,i)=>i?`<td>${c}</td>`:`<th scope="row">${c}</th>`).join('')}</tr>`).join('')}</tbody></table></div>`;
function selectCase(i){
 const e=events[i];if(i!==st.case)Object.assign(st,riskDefaults);Object.assign(st,{case:i,iso:e.iso,fy:e.fy,cut:e.cut,lag:0,limit:9,policy:'desk',floor:'high',notice:7,day:1,pin:1});
}
function ledgerRow(r){return `${nameOf(r.iso)} · FY ${r.fy} · ${which(r)} ${r.date.slice(0,4)}`}
function inspect(r,origin,label='Trace this row'){
 return btn(label+' ↗',`data-trace="${r.iso}:${r.fy}:${r.edition}:${origin}"`,'text');
}
function range(key,title,low,high,value,step,description){return `<label class="slider"><span class="spread">${title}<output id="${key}Out">${description}</output></span><input type="range" id="${key}" min="${low}" max="${high}" value="${value}" step="${step}"></label>`}