const clocks={desk:'As received',public:'As published',last:'Overwrite with autumn'};
const freeze='2026-12-26',lastCut=y=>y+'-12-31'>freeze?freeze:y+'-12-31';
function clockState(){
 const p=lab.pair(st.iso,st.fy),r=lab.asof(p,st.cut,st.lag),pub=lab.asof(p,st.cut,0);
 return {p,r,pub,use:st.policy==='last'?p[1]:st.policy==='public'?pub:r};
}
function clock(){
 const y=st.fy+1;
 return `${head('Experiment 01 &nbsp; / &nbsp; Break it','Which number <em>gets through?</em>','Keep the fiscal year fixed. Move the decision date, slow the data feed or let a warehouse overwrite history. The review rule is fictional; the releases are real.')}
 <section class="panel"><div class="spread"><div class="row">${select('iso','Country',countries)}${select('fy','Fiscal year',seq(2008,2025))}</div><div class="tabs">${btn('Spain · flip the call','data-preset="0"')}${btn('Greece · revision','data-preset="1"')}${btn('Spain · too early','data-preset="2"')}${btn('Reset','data-preset="3"','quiet')}</div></div>
 <div class="clockbody"><div class="controls">${select('policy','Selection rule',Object.entries(clocks))}
 ${range('cut','Decision date',0,days(y+'-01-01',lastCut(y)),days(y+'-01-01',st.cut),1,nice(st.cut))}
 ${range('lag','Simulated receipt lag',0,60,st.lag,1,st.lag+' days')}
 ${range('limit','Review at a deficit of',0.1,35,st.limit,0.1,pct(st.limit)+' of GDP')}
 <p class="small muted">Delays apply to both releases. A release counts on its receipt date. Missing data suspends the rule.</p></div><div id="window"></div></div>
 <div class="row space">${btn('Delay by 14 days','data-shock="delay"')}${btn('Leak the revision','data-shock="last"')}${btn('Restore as received','data-shock="restore"','primary')}</div></section>
 <section class="block"><h2>Follow the rows</h2><div id="records"></div><div id="recordNote"></div></section>
 <section class="block"><div class="eyebrow">Scale the same test</div><h2>Where else does the rule change?</h2><p>The same cutoff, delay and threshold across all 12 countries. Compare a desk that logged receipts with one that kept only the second release. Pick a country to inspect it above.</p><div id="peers"></div></section>${navNext('test','Run the backtest')}`;
}
function refreshClock(){
 const {p,r,pub,use}=clockState(),year=st.fy+1,origin=year+'-01-01';
 for(const [id,t] of Object.entries({cut:nice(st.cut),lag:st.lag+' days',limit:pct(st.limit)+' of GDP'})){$('#'+id+'Out').textContent=t;$('#'+id).setAttribute('aria-valuetext',t)}
 const end=lab.shift(p[1].date,st.lag)>year+'-12-31'?(year+1)+'-01-31':lastCut(year);
 const pos=d=>100*days(origin,d)/days(origin,end),leak=use&&use!==r;
 const when=use?lab.shift(use.date,st.lag):'',tooLate=use?days(st.cut,when):0;
 const desc=!use?pub?'Published, but not yet received. The archive cannot prove the desk had this release.':'Neither edition had been published by this date. No score is not a zero.':leak?`${use.date>st.cut?'Not public yet.':'Public, but not on the desk yet.'} This row arrives ${tooLate} day${tooLate===1?'':'s'} after the decision.`:`${which(use)} was the latest edition on the desk. ${use===p[1]?'Using autumn is now legitimate.':'A later entry for the same year cannot replace it.'}`;
 const tl=p.map((row,i)=>{const arrival=lab.shift(row.date,st.lag),a=pos(row.date),b=pos(arrival);return `<div class="lane"><div class="spread small"><b>${which(row)} · ${pct(row.balance)}</b><span class="mono">${nice(row.date)} → ${nice(arrival)}</span></div><div class="track"><div class="flight" style="left:${a}%;width:${b-a}%"></div><i style="left:${a}%"></i><b style="left:${b}%" class="${arrival<=st.cut?'arrived':''}"></b><u style="left:${pos(st.cut)}%"></u></div></div>`}).join('');
 $('#window').innerHTML=`<div class="timegrid"><div class="spread"><span class="tag">FY ${st.fy} · ${nameOf(st.iso)}</span><span class="mono">${nice(st.cut)}</span></div>${tl}<div class="spread muted mono"><span>1 Jan ${year}</span><span>${nice(end)}</span></div><div class="legend small">○ Publication &nbsp; ◆ Receipt &nbsp; <em>│ Decision</em></div></div>
 <div aria-live="polite" class="outcome"><span class="kicker ${leak?'warn':'mint'}">${leak?'Future data admitted':use?'Eligible evidence':'Evidence missing'}</span><h2>${lab.rule(use,st.limit)}${use?' · '+pct(use.balance)+' balance':''}</h2><p>${desc}</p>${note(use)}</div>`;
 $('#records').innerHTML=table(['FY '+st.fy,'Published','Receipt¹','Balance','Debt','Status','Evidence'],p.map(o=>[which(o),nice(o.date),nice(lab.shift(o.date,st.lag)),pct(o.balance),pct(o.debt),`${o===use?'<b>In use</b> · ':''}${o.date>st.cut?'Future':lab.shift(o.date,st.lag)>st.cut?'In transit':o===r?'Latest eligible':'Superseded'}`,`${loc(o)} ${inspect(o,'clock','Trace')}`]));
 const event=events.find(e=>e.iso===st.iso&&e.fy===st.fy);
 $('#recordNote').innerHTML=`<p class="small muted">¹ Simulated. Balance and debt as % of GDP. Autumn minus spring: ${delta(p[1].balance-p[0].balance)} balance, ${delta(p[1].debt-p[0].debt)} debt. pp = percentage points.</p>${p.map(note).join('')}${event?`<p>Moody’s ${event.direction.toLowerCase()} · ${event.before} → ${event.after}, reported ${nice(event.reported)}${cite(event.src)}. <b>${event.reported>st.cut?'After this decision.':'On or before this decision.'}</b> The archive does not supply a rating prediction.</p>`:''}`;
 const peers=countries.map(([iso,c])=>{const q=lab.pair(iso,st.fy),a=lab.asof(q,st.cut,st.lag),b=q[1];return {c,iso,a,b,flip:a&&lab.rule(a,st.limit)!==lab.rule(b,st.limit)}});
 $('#peers').innerHTML=`<p class="space"><b>${peers.filter(o=>o.flip).length} changed decisions</b> among ${peers.filter(o=>o.a).length} comparable countries. ${peers.filter(o=>!o.a).length} lack an eligible edition.</p><div class="peergrid">${peers.map(({c,iso,a,b,flip})=>btn(`<span>${c}</span><span class="mono">${a?pct(a.balance):'—'} → ${pct(b.balance)}</span><small>${!a?'Missing → '+lab.rule(b,st.limit):flip?lab.rule(a,st.limit)+' → '+lab.rule(b,st.limit):lab.rule(a,st.limit)+' both'}</small>`,`data-peer="${iso}" aria-pressed="${iso===st.iso}"`,flip?'flip':'')).join('')}</div>`;
}
