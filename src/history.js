// Reported long-term foreign-currency grades; no interpolation between notches.
const histColors=['var(--green)','var(--ice)'];
const histCountries=()=>st.peer==='none'?[st.probe]:[st.probe,st.peer];
const histDate=()=>lab.shift(W.start,st.point);
const atGrade=(c,date)=>W.history[c].filter(a=>a[0]<=date).at(-1);
function movements(){
 return histCountries().flatMap(c=>W.history[c].slice(1).map(([date,g],i)=>{
  const old=W.history[c][i][1];return {date,c,old,g,delta:g?W.grades.indexOf(old)-W.grades.indexOf(g):null};
 })).sort((a,b)=>a.date.localeCompare(b.date));
}
function ratingPage(){
 const cs=histCountries(),log=movements(),withdrawn=cs.includes('RU');
 const presets=[['EL','ES','Greece / Spain'],['CH','US','Switzerland / USA'],['AR','BR','Argentina / Brazil'],['RU','JP','Russia / Japan']];
 const inc=(date,g)=>g===null?'Withdrawn':g;
 return `<div class="labhead"><div class="eyebrow">Sovereign credit &nbsp; / &nbsp; Moody’s · 2008–2026</div><h1>Rating <em>History</em></h1>
 <div class="tabs histPresets">${presets.map(([a,b,t])=>btn(t,`data-pair="${a}:${b}" aria-pressed="${a===st.probe&&b===st.peer}"`)).join('')}</div></div>
 <section class="panel science historyPanel">
 <div class="historyControls">${select('nation','Country',worldCountries,st.probe)}${select('peer','Compare with',[['none','No comparison'],...worldCountries.filter(([c])=>c!==st.probe)])}
 <div><strong>Long-term foreign currency</strong><div class="small muted">One step per grade change · not outlooks</div></div></div>
 <div id="gradeRead" aria-live="polite"></div>
 <div id="timeline" class="chart"></div>
 <div class="historyNav">${btn('←','data-move="-1" aria-label="Previous grade event"')}
 ${range('point','As of',0,defaults.point,st.point,1,nice(histDate()))}
 ${btn('→','data-move="1" aria-label="Next grade event"')}</div>
 <div class="spread historyFoot"><span class="small muted">Select a date on the chart or use the arrows to jump between events.</span>${btn('Latest in archive','data-latest','text')}</div>
 ${withdrawn?`<p class="small warn">Russia’s rating was withdrawn on 31 March 2022.${cite(204)} The line stops there. A withdrawal is neither a downgrade nor a continuing Ca.</p>`:''}
 <div class="historySummary">${cs.map((c,i)=>{
  const rows=log.filter(e=>e.c===c),up=rows.filter(e=>e.delta>0).length,down=rows.filter(e=>e.delta<0).length;
  return `<span style="color:${histColors[i]}">${nameOf(c)} ${cite(W.src[c])} · ${up} up / ${down} down</span>`
 }).join('')}<span>Full window · ${nice(W.end)}</span></div></section>
 <section class="block science"><div class="spread"><h2>What changed, and when?</h2>${btn('Forecast Lab · '+nameOf(st.probe)+' →','data-to-lab','quiet')}</div>
 <p class="small muted">Count moves, not reviews. A two-notch jump is one event. Select a date to place the cursor on that day. The fiscal models never see these grades.</p>
 ${log.length?table(['Action date','Country','Grade','Move','Source'],log.slice().reverse().map(({date,c,old,g,delta})=>[
 btn(nice(date),`data-day="${date}"`,'text'),nameOf(c),old+' → '+inc(date,g),g?`<span class="${delta>0?'mint':'warn'}">${delta>0?'↑':'↓'} ${Math.abs(delta)} notch${Math.abs(delta)===1?'':'es'}</span>`:'Withdrawal',cite(g?W.src[c]:204)])):'<p>No grade changes found during this window. A flat line does not mean there were no reviews.</p>'}
 <details><summary>Read the scale and check the starting grades</summary>
 <p>Moody’s grades are ordered, not equally spaced measures of default risk. Baa3 is the lowest investment grade; Ba1 is the next notch down.${cite(97)} The scale fits the selected histories. When the grades coincide the dashed cyan line overlays the solid green one.</p>
 <p>${cs.map(c=>{const [d,g]=W.history[c][0];return `${nameOf(c)}: ${g} recorded ${nice(d)} ${cite(W.src[c])}`}).join(' · ')}. These earlier observations establish a starting grade, not a new action on 1 January 2008.</p>
 <p>Reconstructed from Countryeconomy’s long-term foreign-currency tables, not an official Moody’s feed. The chart carries each grade until the next recorded change, withdrawal or the archive cutoff. It omits outlook-only decisions and repeated grades. Gaps in the source are possible. News reports in The case can appear later than the dates here.</p></details>
 </section>${navNext('sources','Explore sources','forecast','Forecast Lab')}`;
}
function drawHistory(){
 const host=$('#timeline'),cs=histCountries(),date=histDate(),events=movements();
 const w=Math.max(236,host.clientWidth),small=w<520,L=small?38:50,R=w-13,T=17;
 const ix=g=>W.grades.indexOf(g),levels=cs.flatMap(c=>W.history[c].filter(([,g])=>g).map(([,g])=>ix(g)));
 const high=Math.max(0,Math.min(16,Math.min(...levels)-1)),low=Math.min(20,Math.max(high+4,Math.max(...levels)+1));
 const step=Math.max(small?15:16,Math.min(57,Math.round(300/(low-high)))),B=T+(low-high)*step,H=B+37;
 const X=d=>L+days(W.start,d)/defaults.point*(R-L),Y=g=>T+(ix(g)-high)*step;
 const text=(x,y,t,anchor='end',color='var(--mut)')=>`<text x="${x}" y="${y}" text-anchor="${anchor}" style="fill:${color}">${t}</text>`;
 const rule=(x,y,u,v,color,dash='none')=>`<line x1="${x}" x2="${u}" y1="${y}" y2="${v}" stroke="${color}" stroke-dasharray="${dash}"/>`;
 const cut=Y('Baa3')+step/2;
 let svg=cut>T&&cut<B?`<rect x="${L}" y="${cut}" width="${R-L}" height="${B-cut}" fill="#ffab6e08"/>`+rule(L,cut,R,cut,'#ffb478bb','5 4'):'';
 for(const g of W.grades.slice(high,low+1))svg+=rule(L,Y(g),R,Y(g),'#243842')+text(L-8,Y(g)+4,g,'end',g==='Baa3'?'var(--amber)':'var(--mut)');
 for(const y of small?[2008,2013,2018,2023,2026]:[2008,2010,2012,2014,2016,2018,2020,2022,2024,2026]){
  const x=X(y+'-01-01');svg+=rule(x,T,x,B,'#30434a','2 5')+text(x,B+25,y,'middle');
 }
 const selected=cs.map(c=>atGrade(c,date)[1]);
 cs.forEach((c,i)=>{
  const a=W.history[c],color=histColors[i],first=a[0][1];let d=`M${L} ${Y(first)}`,dots='';
  for(const [day,g] of a.slice(1)){
   const x=X(day);d+='H'+x;
   if(!g){dots+=rule(x,T,x,B,'var(--amber)','3 3')+text(x-5,B-6,'WR','end','var(--amber)');break}
   d+='V'+Y(g);dots+=`<circle cx="${x}" cy="${Y(g)}" r="${small?2.7:3.7}" stroke="#0c1a22" fill="${color}"><title>${nameOf(c)} · ${nice(day)} · ${g}</title></circle>`;
  }
  if(a.at(-1)[1])d+='H'+R;
  svg+=`<path data-iso="${c}" d="${d}" stroke="${color}" stroke-width="${i?2.7:3.3}" stroke-dasharray="${i?'8 5':'none'}" fill="none" stroke-linejoin="round"/>`+dots;
 });
 const marker=X(date);svg+=rule(marker,T-8,marker,B+7,'#e6f2f3');
 selected.forEach((g,i)=>{if(g)svg+=`<circle cx="${marker}" cy="${Y(g)}" r="${i?4:6.3}" fill="${histColors[i]}" stroke="#091722" stroke-width="1.6"/>`});
 host.innerHTML=`<svg width="100%" height="${H}" viewBox="0 0 ${w} ${H}" role="img" aria-label="${cs.map((c,i)=>nameOf(c)+' '+(selected[i]||'withdrawn')).join(', ')} on ${nice(date)}. Grade changes in the table below.">${svg}</svg>`;
 host.onclick=e=>{const box=host.getBoundingClientRect();setDay(Math.round(defaults.point*((e.clientX-box.left)*w/box.width-L)/(R-L)))};
 const gap=selected.length===2&&selected.every(Boolean)?Math.abs(ix(selected[0])-ix(selected[1])):null;
 $('#gradeRead').innerHTML=cs.map((c,i)=>`<div style="--tone:${histColors[i]}"><span>${i?'┄':'━'} ${nameOf(c)}</span><b>${selected[i]||'Withdrawn'}</b></div>`).join('')+`<div><span>${nice(date)}</span><strong>${gap===null?(selected[0]?(ix(selected[0])<=9?'Investment grade':'Below investment grade'):'No active grade'):gap===0?'Same grade':gap+' notch'+(gap===1?'':'es')+' apart'}</strong></div>`;
 putRange('point',nice(date));$('#point').value=st.point;
 for(const direction of [-1,1])$(`[data-move="${direction}"]`).disabled=!events.some(e=>days(date,e.date)*direction>0);
}
function setDay(n,commit=true){st.point=Math.max(0,Math.min(defaults.point,n));drawHistory();if(commit)save()}
function historyChange(id,value){
 if(id==='point'){setDay(+value,false);return true}
 if(id==='nation'||id==='peer'){
  if(id==='nation'){
   if(st.peer===value)st.peer=st.probe;
   st.probe=value;st.sweep=-9999;normaliseAxis();
  }else st.peer=value;
  update();return true;
 }
 return false;
}
function historyClick(v){
 if(v.pair){[st.probe,st.peer]=v.pair.split(':');st.point=defaults.point;st.sweep=-9999;normaliseAxis();update();return true}
 if('latest'in v){setDay(defaults.point);return true}
 if(v.day){setDay(days(W.start,v.day));jumpTo($('.historyPanel'));return true}
 if(v.move){
  const steps=movements().map(e=>days(W.start,e.date)),step=+v.move===1?steps.find(n=>n>st.point):steps.reverse().find(n=>n<st.point);
  if(step!==undefined)setDay(step);return true;
 }
 if('toLab'in v){st.labtab=0;navigate('forecast');return true}
 return false;
}
