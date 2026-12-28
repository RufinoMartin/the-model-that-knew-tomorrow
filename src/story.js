function openCase(){
 const e=events[st.case],r=lab.asof(lab.pair(e.iso,e.fy),e.cut,0),bank=lab.rate(e.cut);
 const facts=r?`<div class="facts"><div>Deficit <strong>${pct(-r.balance)}</strong> of GDP</div><div>Debt <strong>${pct(r.debt)}</strong> of GDP</div><div>ECB deposit rate <strong>${fmt(bank.rate,2)}%</strong> per year</div></div>`:`<p class="warn">No FY ${e.fy} release in our archive yet. That is a missing observation, not a balanced budget. The ECB deposit rate is ${fmt(bank.rate,2)}%.</p>`;
 return `<section class="opening"><div class="lead"><div class="eyebrow">Data architecture &nbsp; / &nbsp; Interactive guide</div>
 <h1>The Model That<br>Knew <em>Tomorrow</em></h1><p class="intro">One figure makes a forecast look brilliant. It arrived too late for the analyst to use. Can you spot it?</p>
 <div class="row leadlinks">${jump('clock','Break the timeline','btn primary')}${jump('test','Run the backtest','link')}</div></div>
 <div class="planet"><canvas id="world" width="1200" height="740" role="img" aria-label="Locator globe centred near Europe. ${nameOf(e.iso)} selected."></canvas></div></section>
 <section class="panel casebox"><div class="spread casetop"><span class="tag"><i></i> Sovereign credit desk</span>${caseNav()}</div>
 <div class="casebody"><div class="brief"><div class="kicker">${nice(e.cut)} &nbsp; / &nbsp; Decision file</div><h2>What would you expect<br class="wide"> Moody’s to do?</h2><p>You cover <b>${nameOf(e.iso)}</b>. Your committee wants a call on the sovereign rating. You have a fiscal snapshot, not the whole file.</p>
 <div class="row choices">${['Downgrade','Hold','Upgrade'].map((t,i)=>btn(['↘ ','→ ','↗ '][i]+t,`data-vote="${t}"`,'')).join('')}${btn('Skip & reveal','data-vote="skip"','text')}</div></div>
 <aside class="ticket"><div class="spread"><div class="kicker">${nameOf(e.iso)} &nbsp; / &nbsp; FY ${e.fy}</div><div class="kicker mint">${r?'Available':'Not released'}</div></div>${facts}
 <p class="small muted">${r?'Eurostat · '+nice(r.date)+cite(r.src):'Selected Eurostat series only.'} &nbsp; ECB · effective ${nice(bank.date)}${cite(35)}</p><button class="text" data-try>Try the rating curve ↓</button></aside></div></section>
 <div class="fine spread"><span>Recorded public figures · Simulated desk · Selected rating reports</span><span>12 countries &nbsp; / &nbsp; Fiscal years 2008–2025 &nbsp; / &nbsp; Releases through 2026</span></div>
 ${riskPanel(false)}`;
}
function reveal(){
 const e=events[st.case],p=lab.pair(e.iso,e.fy),r=lab.asof(p,e.cut,0),later=p[1],a=answers[st.case],
 order=[...p.map(x=>[x.date,which(x)+' release',pct(x.balance)+' balance',loc(x)]),[e.cut,'Desk cutoff',r?pct(r.balance)+' balance':'No FY release','Simulated'],[e.reported,'Moody’s · reported',e.before+' → '+e.after,(e.outlet||'RTVE')+' '+cite(e.src)]].sort((a,b)=>a[0].localeCompare(b[0]));
 const verdict=[`The autumn figure would have triggered a review. The May file would not.`,`Neither release crosses 9%. The screen still misses a downgrade.`,`No FY 2017 figure in this archive was public by the cutoff.`,`The two balances match at one decimal. That doesn’t make the later release available any sooner.`,`A positive outlook is not an upgrade.`][st.case];
 const text=[`Eurostat later attributed the larger deficit mainly to reclassified bank capital injections and previously unrecorded bills.${cite(44)} A backtest using that edition gives the May desk credit for an alert it could not have generated from this data.`, `The autumn release preceded the November report, but it still came too late for May. Moving the cutoff to November answers a different question.`, `A database filtered only by fiscal year will happily return a number. The right answer for the day before the report is “not yet available”.`, `The debt ratio moved from ${pct(p[0].debt)} to ${pct(p[1].debt)}. A test that checks only the displayed balance would miss the substitution.`,`The spring table shows debt falling from 172.7% to 161.9% of GDP.${cite(24)} A large debt stock and an improving trajectory can coexist. The September report affirmed Ba1, one notch below Baa3, the investment-grade boundary.${cite(107)}${cite(97)}`][st.case];
 return `${head('Rating file &nbsp; / &nbsp; '+nameOf(e.iso)+' · '+e.reported.slice(0,4),`Moody’s ${e.direction==='Upgrade'?'raised':e.direction==='Hold'?'affirmed':'cut'} the rating. <em>${e.before} → ${e.after}</em>`,`${a?`Your call: <b>${a}</b>. ${a===e.direction?'That matches the report.':'The report went another way.'} `:''}${e.outlet||'RTVE'} reported the ${e.direction==='Hold'?'affirmation':e.direction.toLowerCase()} on ${nice(e.reported)}.${cite(e.src)} ${e.why}`)}
 <section class="panel"><div class="spread"><h2>Could the desk have seen it?</h2>${btn('Change case','data-back','quiet')}</div><p class="intro">Our fictional desk opens a review when the deficit reaches <b>9% of GDP</b>. It never issues a rating. Negative balances mean deficits.</p>
 <ol class="events">${order.map(([date,title,value,source])=>`<li class="${date===e.cut?'now':date===e.reported?'news':''}"><span class="mono">${nice(date)}</span><p>${title}</p><strong>${value}</strong><small>${source}</small></li>`).join('')}</ol>
 <div class="compare"><div><div class="kicker">At the cutoff · ${nice(e.cut)}</div><h3 class="mint">${lab.rule(r,9)}${r?' · '+pct(-r.balance)+' deficit':''}</h3></div><div><div class="kicker">If we silently use autumn</div><h3 class="warn">${lab.rule(later,9)} · ${pct(-later.balance)} deficit</h3></div></div>
 <h3>${verdict}</h3><p>${text}</p><div class="row space">${btn('Open this timeline →','data-openclock','primary')}${inspect(r||p[0],'reveal')}</div></section>
 <div class="fine">Events are ordered, not spaced to scale. Dates for ratings are publication dates of the reports, not timestamps from Moody’s. The desk assumes same-day access.</div>
 ${riskReview(e)}
 ${mandatePanel(e)}
 <section class="block"><div class="eyebrow">Committee note</div><h2>What would you sign?</h2><p>“At ${nice(e.cut)} our FY ${e.fy} evidence supported <b>${r?lab.rule(r,9).toLowerCase()+' handling':'no automated decision'}</b>. The later report is an outcome, not an input. Before deploying a warning system I’d request dated ingestion logs and a full record of reviews, including unchanged ratings.”</p><p class="small muted">These five reports were chosen to illustrate timing traps. There is no denominator for a rating accuracy score.</p></section>${navNext('test','Test the model','start','Try another case')}`;
}
function mandatePanel(e){
 const high=e.direction==='Hold'?'Baa3':e.direction==='Upgrade'?e.after:e.before,low=high===e.before?e.after:e.before;
 return `<section class="block"><div class="eyebrow">Rating simulation &nbsp; / &nbsp; ${nameOf(e.iso)}</div><h2>Can the desk still buy?</h2>
 <p>A fund allows new bond purchases at or above a minimum rating. Of these two grades, <b>${high}</b> is the stronger one. ${e.direction==='Hold'?`Ba1 is just below that boundary.${cite(97)} An outlook change alone cannot clear it.`:`The desk still sees ${e.before} until the update arrives.`} Day zero is the ${e.outlet||'RTVE'} report on ${nice(e.reported)}.${cite(e.src)}</p>
 <div class="panel space"><div class="spread"><span class="tag">Simulated purchase check</span><span class="mono">${e.before} → ${e.after}</span></div><div class="clockbody"><div class="controls">
 ${select('floor','Minimum rating',[['high',high+' or better'],['low',low+' or better']])}
 ${range('notice','Rating feed delay',0,30,st.notice,1,'')}${range('day','Order after report',0,30,st.day,1,'')}</div>
 <div id="mandate" aria-live="polite"></div></div></div>
 <p class="small muted space">Only these two grades are compared. The fund, rule and feed are hypothetical. We assume no intervening change and immediate use on receipt. This is not an investment recommendation.</p></section>`;
}
function refreshMandate(){
 const e=events[st.case],check=lab.mandate(e,st.floor,st.notice,st.day);
 for(const id of ['notice','day']){
  const t=st[id]+' day'+(st[id]===1?'':'s');$('#'+id+'Out').textContent=t;$('#'+id).setAttribute('aria-valuetext',t);
 }
 const verdict=(label,grade,ok)=>`<div><div class="kicker">${label} · ${grade}</div><h3 class="${ok?'pass mint':'warn'}">${ok?'Allowed':'Blocked'}</h3></div>`;
 const outcome=e.direction==='Hold'?'The checks match. The outlook changed, but the grade is still Ba1.':check.allowed!==check.publicAllowed?check.allowed?'The stale feed allows an order the new grade would block.':'The stale feed blocks an order the new grade would allow.':st.day<st.notice?'The checks match despite the stale grade. Both grades clear this minimum.':'The checks match. The new grade reached the desk in time.';
 $('#mandate').innerHTML=`<div class="mono">Order: ${nice(lab.shift(e.reported,st.day))} &nbsp; / &nbsp; Feed arrival: ${nice(lab.shift(e.reported,st.notice))}</div>
 <div class="compare">${verdict('Desk feed',check.grade,check.allowed)}${verdict('Report',e.after,check.publicAllowed)}</div><p>${outcome}</p>`;
}