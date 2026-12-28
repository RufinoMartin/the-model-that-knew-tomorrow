// Logical model. A snapshot is a materialised teaching view over the selected evidence row.
const schema={
 country:['Country',20,50,'One sovereign',['iso','name']],
 fiscal:['Fiscal release',310,30,'One country × fiscal year × edition',['rowKey','iso','releaseId','fy','balance','debt']],
 source:['Publication',600,50,'One Eurostat bulletin',['releaseId','published','url']],
 bank:['Policy rate',20,304,'One ECB effective date',['effective','rate']],
 snap:['Feature sample',310,304,'One selected row paired with a decision date',['rowKey','cut','rateDate','eligible']]
};
const edges={
 countryKey:['country','iso','fiscal','iso','Each country can have many fiscal records. Never join by name alone.','M220 109H265V113H310'],
 releaseKey:['source','releaseId','fiscal','releaseId','One bulletin covers many countries. It dates the publication, not local receipt.','M600 109H555V137H510'],
 inputKey:['fiscal','rowKey','snap','rowKey','An edition can appear in multiple samples. The full key includes country, fiscal year and edition. A valid key does not prevent time leakage.','M310 89H274V363H310'],
 rateKey:['bank','effective','snap','rateDate','Resolve the last effective date on or before the cut first. One rate can then serve many country samples.','M220 363H246V411H310']
};
const nodeNames={...Object.fromEntries(Object.entries(schema).map(([k,v])=>[k,v[0]])),...Object.fromEntries(Object.entries(edges).map(([k,[a,b,c,d]])=>[k,`${schema[a][0]} → ${schema[c][0]}`]))};
function sampleContext(){
 const [iso,fy,edition]=st.trace?st.trace.split(':'):[st.iso,st.fy,st.pin];
 const r=lab.pair(iso,+fy)[+edition-1],cut=st.trace?st.at:st.cut,lag=st.trace?st.delay:st.lag;
 const rate=lab.rate(cut),key=`${r.iso}·${r.fy}·${r.edition}`,eligible=lab.asof(lab.pair(iso,+fy),cut,lag)===r;
 return {r,cut,lag,values:{country:[iso,nameOf(iso)],fiscal:[key,iso,r.src,r.fy,pct(r.balance),pct(r.debt)],source:[r.src,r.date,'Open bulletin '+cite(r.src)],bank:[rate.date,fmt(rate.rate,2)+'%'],snap:[key,cut,rate.date,eligible?'Latest eligible':r.date>cut?'Future release':lab.shift(r.date,lag)>cut?'Not received':'Superseded']}};
}
function model(){
 const {r,cut,lag,values}=sampleContext();
 const nodes=Object.entries(schema).map(([id,[title,x,y,grain,fields]])=>`<button title="${grain}" class="entity" data-node="${id}" style="left:${x}px;top:${y}px"><strong>${title}</strong>${fields.map((f,i)=>`<span data-col="${id}.${f}">${i===0&&id!=='snap'?'◆ ':'· '}${f}</span>`).join('')}</button>`).join('');
 const connectors=Object.entries(edges).map(([id,[a,b,c,d,,path]])=>{let x=+(path.match(/M(\d+)/)[1]),y=+path.split(' ')[1].split('H')[0],X=+path.split('H').at(-1),Y=+path.split('V')[1].split('H')[0];return `<g data-node="${id}" role="button" tabindex="0" aria-label="${nodeNames[id]}"><title>${nodeNames[id]}</title><path d="${path}"/><path d="${path}" class="hit"/><text x="${x+(x===220?8:-15)}" y="${y-6}">1</text><text x="${X+(X===310?-15:9)}" y="${Y-6}">*</text></g>`}).join('');
 return `${head('Under the hood &nbsp; / &nbsp; Logical model','Follow the <em>keys.</em>',`Inspect a table or a relationship. The diagram and the sample stay together as you pan or zoom. The feature sample checks eligibility, even for a deliberately leaked row.`)}
 <section class="panel"><div class="spread"><b>${ledgerRow(r)} ${loc(r)}</b><div class="row">${btn('−','data-zoom="out" aria-label="Zoom out"')}<output id="zoom"></output>${btn('+','data-zoom="in" aria-label="Zoom in"')}${btn('Fit','data-zoom="fit"')}</div></div>
 <div class="modelgrid"><div id="viewport" aria-label="Drag to pan"><div id="plane"><svg viewBox="0 0 820 475" width="820" height="475">${connectors}</svg>${nodes}</div></div>
 <aside>${select('node','Tables & relationships',Object.entries(nodeNames))}<div id="detail"></div></aside></div>
 <p class="small muted">Decision: ${nice(cut)} · Simulated lag: ${lag} days · ${values.snap[3]}. ${st.trace&&st.origin==='test'?'This checks the selected fiscal row against the model cutoff, even for an outcome. The rate lookup is shown whether or not the rate enters the fit.':''} A rate lookup uses its effective date, not this simulated lag.</p>${note(r)}
 <div class="row space">${jump(st.origin,'Return to '+labels[st.origin].toLowerCase())}${btn('Inspect the other edition','data-sibling')}</div></section>
 ${featureView(r)}
 <section class="block"><h2>What the lines leave out</h2><p>Each relationship goes from one parent to zero or many children. Each child references one parent on that edge. This is a logical view, not a Power BI filter policy. The input key is derived from the source fields. The rate key is resolved by time. Eligibility is computed separately; the diagram grants no access and the sample is not an archived bank record.</p></section>${navNext('forecast','Enter Forecast Lab','guide','How it works')}`;
}
function detail(){
 const k=st.node,edge=edges[k],{values}=sampleContext();
 const fields=edge?[edge[0]+'.'+edge[1],edge[2]+'.'+edge[3]]:[];
 $$('[data-node]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.node===k)));
 $$('[data-col]').forEach(el=>el.classList.toggle('lit',fields.includes(el.dataset.col)));
 $('#node').value=k;
 if(edge){const [a,b,c,d,info]=edge;$('#detail').innerHTML=`<div class="eyebrow">1 to many</div><h3>${nodeNames[k]}</h3><p class="mono mint">${fields.join(' → ')}</p><p>${info}</p><p>Matched key: <b>${values[a][schema[a][4].indexOf(b)]}</b></p>`;}
 else{const [title,,,grain,fields]=schema[k];$('#detail').innerHTML=`<h3>${title}</h3><p class="small">${grain}</p>${table(['Field','Sample'],fields.map((f,i)=>[f,values[k][i]]))}`;}
}
let pan={x:0,y:0,z:1};
function zoom(command){
 const v=$('#viewport');if(!v)return;
 const w=v.clientWidth,h=v.clientHeight,old=pan.z;
 if(command==='fit'){pan.z=Math.min(w/820,h/475,1.12);pan.x=(w-820*pan.z)/2;pan.y=(h-475*pan.z)/2}
 else if(command){pan.z=Math.min(2.2,Math.max(.2,old*(command==='in'?1.22:1/1.22)));pan.x=w/2+(pan.x-w/2)*pan.z/old;pan.y=h/2+(pan.y-h/2)*pan.z/old}
 $('#plane').style.transform=`translate(${pan.x}px,${pan.y}px) scale(${pan.z})`;$('#zoom').textContent=Math.round(100*pan.z)+'%';
}
function attachModel(){
 detail();zoom('fit');const v=$('#viewport');let start=null,drag=false;
 v.onpointerdown=e=>{start=[e.clientX-pan.x,e.clientY-pan.y,e.clientX,e.clientY];drag=false};
 v.onpointermove=e=>{if(!start||!e.buttons)return;if(!drag&&Math.hypot(e.clientX-start[2],e.clientY-start[3])>5){drag=true;v.setPointerCapture(e.pointerId)}if(drag){pan.x=e.clientX-start[0];pan.y=e.clientY-start[1];zoom()}};
 v.onpointerup=v.onpointercancel=v.onpointerleave=()=>start=null;
 v.addEventListener('click',e=>{if(drag&&e.detail){e.stopPropagation();drag=false}},true);
 v.onkeydown=e=>{if(['Enter',' '].includes(e.key)&&e.target.matches('g[data-node]')){e.preventDefault();e.target.dispatchEvent(new MouseEvent('click',{bubbles:true}))}};
}