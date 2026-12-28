// Both panels share the saved URL state. Never feed a scenario into the historical evaluation.
const outcomes=['Downgrade','Hold','Upgrade'],paints=['var(--amber)','var(--ice)','var(--green)'];
const signed=(n,d=2)=>(n>=.5*10**-d?'+':'')+fmt(n,d);
const probs=p=>p.map(n=>100*n),winner=p=>outcomes[p.indexOf(Math.max(...p))];
const keyFor=i=>'val'+i,lambdaGrid=[0,.01,.1,1,10,100,1000];
const statusName=e=>`${nameOf(e.iso)} ${e.reported.slice(0,4)}`;
function riskData(e){
 const file=sci.snapshot(e),values=file.base.map((v,i)=>st[keyFor(i)]===-9999?v:st[keyFor(i)]/100);
 const result=sci.ordinal(values,st.width/10),original=sci.ordinal(file.base,1.5);
 return {...file,values,result,original,changed:values.filter((v,i)=>Math.abs(v-file.base[i])>1e-8).length};
}
function featureView(r){
 const c=sci.enrich(r),eu=x=>x.toLocaleString('en-GB');
 return `<section class="block"><div class="eyebrow">Feature engineering &nbsp; / &nbsp; 1 : 1</div><h2>From one release to three more inputs</h2>
 <p><b>${ledgerRow(r)}</b> ${loc(r)} · Join the context table on <code>${r.iso}:${r.fy}:${r.edition}</code> and check release ID ${r.src}. Both years come from this one bulletin, so later revisions cannot slip into the comparison.</p>
 <div class="featureMath">${[
 ['Debt change',signed(c.change,1)+' pp',`${pct(r.debt)} − ${pct(c.priorDebt)} of GDP`],
 ['Nominal GDP growth',signed(c.growth)+'%',`100 × (${eu(c.gdp)} / ${eu(c.priorGDP)} − 1) · €m`],
 ['Revenue / GDP',pct(c.revenue),'Government revenue · published ratio']
 ].map(([label,value,calc])=>`<div><div class="kicker">${label}</div><h3>${value}</h3><small>${calc}</small></div>`).join('')}</div>
 <p class="small muted">All 432 editions have a matching context row. The Eurostat panel uses the spring edition for its May forecasts. The global panel is a separate retrospective exercise. For the rating exercise, banking stress and institutional capacity are scenario settings, never columns in the historical panel.</p></section>`;
}
// Fluid SVG plot with a common scale for the actual record and the what-if cursor.
function plot(id,min,max,lo,hi,xLabel,yLabel,digits=0){
 const w=Math.max(255,Math.floor($('#'+id).clientWidth)),h=w<460?222:264,L=44,R=w-18,T=32,B=h-48;
 const X=x=>L+(x-min)/(max-min)*(R-L),Y=y=>B-(y-lo)/(hi-lo)*(B-T);
 const line=(x,y,u,v,color='var(--line)',dash='',size=1)=>`<line x1="${x}" y1="${y}" x2="${u}" y2="${v}" stroke="${color}" stroke-width="${size}" stroke-dasharray="${dash||'none'}"/>`;
 const text=(x,y,s,anchor='middle')=>`<text x="${x}" y="${y}" text-anchor="${anchor}">${s}</text>`;
 const circle=(x,y,color,r=5,extra='')=>`<circle cx="${X(x)}" cy="${Y(y)}" r="${r}" fill="${color}" ${extra}/>`;
 const marker=(x,y,color)=>circle(x,y,color,5,'stroke="#081316" stroke-width="2"');
 const cursor=(x,base)=>line(X(base),T,X(base),B,'#a4b7c0','4 4')+line(X(x),T,X(x),B,'#fafdf5','',1.35);
 const path=(pairs,color,steps=false)=>`<path class="curve" stroke="${color}" d="${pairs.map(([x,y],i)=>`${!i?'M':steps?'H':'L'}${X(x).toFixed(2)}${i&&steps?'V':' '}${Y(y).toFixed(2)}`).join('')}"/>`;
 const grid=seq(0,4).map(i=>{const y=lo+(hi-lo)*i/4;return line(L,Y(y),R,Y(y))+text(L-7,Y(y)+4,fmt(y,digits),'end')}).join('');
 const n=w<480?4:8;
 const step=[1,2,3,4,5,10,15,20,25,50,100].find(t=>t>=(max-min)/n);
 const ticks=seq(Math.ceil(min/step),Math.floor(max/step)).map(i=>{const x=i*step;return line(X(x),T,X(x),B,'#26383e','2 5')+text(X(x),B+17,fmt(x,Number.isInteger(x)?0:1))}).join('');
 const render=body=>{$('#'+id).innerHTML=`<svg width="100%" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${yLabel} versus ${xLabel}. Read values below.">${grid}${ticks}${text(3,15,yLabel,'start')}${text((L+R)/2,h-5,xLabel)}${body}</svg>`};
 return {render,path,cursor,marker,circle,X,Y,line};
}
function riskPanel(deep){
 const e=events[st.case],{row,bank,values}=riskData(e),f=sci.factors[st.factor];
 return `<section class="panel science" id="riskPanel">
 <div class="spread"><div><div class="eyebrow">${statusName(e)} &nbsp; / &nbsp; Ordered logit</div><h2>What would change your call?</h2></div>${btn('Reset scenario','data-clear-risk','quiet')}</div>
 <p class="small"><b>Illustration, not Moody’s probabilities.</b> Move one input and watch the three curves. Changes stack when you switch inputs. The report and your vote stay untouched.</p>
 <div class="bench"><div class="controls">
 ${deep?select('dossier','Case file',events.map((x,i)=>[i,statusName(x)]),st.case):''}
 ${select('factor','Explore a driver',sci.factors.map((x,i)=>[i,x.name+(i>5?' · scenario':'')]))}
 ${range('scenario',f.name,f.min*100,f.max*100,Math.round(values[st.factor]*100),f.unit==='steps'?100:1,'')}
 <p class="small muted" id="baseline"></p>
 ${deep?range('width','Hold threshold · w',3,35,st.width,1,''):''}
 <p class="small">${f.hint}</p>
 ${deep?'<p class="small muted">A wider middle band makes a hold more likely at the same score.</p>':btn('Inspect all eight drivers →','data-deep','quiet')}
 </div><div><div id="probabilities" class="probs" aria-live="polite"></div><div id="ratingPlot" class="chart"></div><div class="small muted" id="reading"></div></div></div>
 <div class="fine"><span>${row.fy!==e.fy?`<b class="warn">FY ${e.fy} not yet released. Using the older FY ${row.fy} file here only.</b> `:''}FY ${row.fy} · ${nice(row.date)} ${loc(row)} · ECB ${nice(bank.date)} ${cite(35)} · Cut ${nice(e.cut)}</span>${deep?inspect(row,'forecast','Trace inputs'):btn('Back to your call ↑','data-voting','text')}</div></section>
 ${deep?`<section class="block science"><div class="eyebrow">Local sensitivity &nbsp; / &nbsp; all else fixed</div><h2>Where does the probability go?</h2>
 <p>Each row adds <b>one unit</b> to that input alone at your current settings. Orange bars pull the score down; green bars pull it up. The last three columns show the change in percentage points, not the new probabilities. A higher score can raise or lower Hold depending on where you start.</p>
 <div id="effects"></div><div class="small muted">Click an input to move its slider. The +1 probe can go beyond the slider end. Contributions sum to the score before rounding. These are mathematical sensitivities, not causal effects. Debt and its change are linked in the real world.</div>
 <div class="equations" id="logitMath"></div>
 <details><summary>Why two logistic curves, not three independent guesses?</summary><p>Order the possible moves from downgrade to upgrade. One hidden strength score z crosses two boundaries, −w and +w. The logistic function σ(t) = 1 / (1 + exp(−t)) smooths the transitions. The space between the two cumulative probabilities is Hold. With w positive the three shares cannot be negative and always sum to 100% before rounding.${cite(79)}</p><p>Both boundaries use the same slopes. That is the proportional-odds assumption. Here the centres, slopes and symmetric thresholds are chosen for teaching, not estimated. The score describes a direction, not the number of notches or the starting grade.</p></details>
 <details><summary>What is missing from a real sovereign assessment?</summary><p>Research on rating <b>levels</b> also considers income per person, government effectiveness, external debt, reserves and default history.${cite(97)} That study is not a model of these decisions. This exercise omits the prior grade, outlook, qualitative judgements, refinancing schedules and many other constraints. Banking stress and institutional capacity are invented switches at zero by default, not observations.</p><p>To estimate moves, define a horizon and collect every eligible starting grade with dated reviews, outlooks and holds. A missing report is not a hold. ESMA’s European Rating Platform is a starting point from July 2015, not a source for the 2012 cases.${cite(83)} Check use rights, lock a later validation period and compare each probability against observed frequencies. Five selected reports cannot calibrate this model.</p></details></section>`:''}`;
}
function putRange(id,label){$('#'+id+'Out').textContent=label;$('#'+id).setAttribute('aria-valuetext',label)}
function refreshRisk(){
 const {base,values,result,original,changed}=riskData(events[st.case]),j=st.factor,f=sci.factors[j],x=values[j],w=st.width/10;
 const value=(i,v)=>fmt(v,i>=6?0:2)+' '+sci.factors[i].unit;
 putRange('scenario',value(j,x));if($('#width'))putRange('width','±'+fmt(w));
 $('#baseline').textContent=`${j>=6?'Neutral':'Recorded'}: ${value(j,base[j])} · ${changed} of 8 changed${st.width!==15?' · threshold edited':''}`;
 const p=probs(result.p),p0=probs(original.p);
 $('#probabilities').innerHTML=outcomes.map((t,i)=>`<div style="--tone:${paints[i]}"><span>${t}</span><strong>${pct(p[i])}</strong><small>${signed(p[i]-p0[i],1)} pp</small></div>`).join('');
 const chart=plot('ratingPlot',f.min,f.max,0,100,f.name+' · '+f.unit,'Probability · %');
 const points=seq(0,160).map(i=>{const v=f.min+(f.max-f.min)*i/160,b=values.slice();b[j]=v;return [v,probs(sci.ordinal(b,w).p)]});
 chart.render(chart.cursor(x,base[j])+paints.map((c,i)=>chart.path(points.map(([v,y])=>[v,y[i]]),c)).join('')+paints.map((c,i)=>chart.marker(x,p[i],c)).join(''));
 $('#reading').innerHTML=`<b>${winner(original.p)} → ${winner(result.p)}</b> · Largest share, original → scenario. Dashed: original input. Solid: your setting. Changes above compare with the untouched file.`;
 if(!$('#effects'))return;
 const amplitude=Math.max(.1,...result.terms.map(Math.abs));
 const contribution=t=>`<span class="contribution"><i style="--a:${50*Math.abs(t)/amplitude}%;--tone:${t>=0?paints[2]:paints[0]};${t>=0?'left':'right'}:50%"></i></span> ${signed(t,3)}`;
 const rows=sci.factors.map((d,i)=>{
  const b=values.slice();b[i]+=1;const next=probs(sci.ordinal(b,w).p);
  return [btn(d.name,`data-pick="${i}" aria-pressed="${j===i}"`,'text'),value(i,values[i]),fmt(d.center,0),signed(d.weight,3),contribution(result.terms[i]),...next.map((q,k)=>`<span style="color:${paints[k]}">${signed(q-p[k])}</span>`)];
 });
 $('#effects').innerHTML=table(['Input','Value','Centre','Slope','To score','Δ Down','Δ Hold','Δ Up'],rows);
 const z=result.z;
 $('#logitMath').innerHTML=`<div class="kicker">Inside the calculation</div><p>z = Σ (input − centre) × slope = <b>${fmt(z,3)}</b></p>
 <p>${f.name}: (${fmt(x,2)} − ${f.center}) × ${fmt(f.weight,3)} = ${signed(result.terms[j],3)}</p>
 <p style="color:${paints[0]}">Down = σ(−${fmt(w)} − z) = ${pct(p[0])}</p><p style="color:${paints[1]}">Hold = 1 − Down − Up = ${pct(p[1])}</p><p style="color:${paints[2]}">Up = σ(z − ${fmt(w)}) = ${pct(p[2])}</p>`;
}
function riskReview(e){
 const {result,original}=riskData(e);
 return `<section class="block"><div class="eyebrow">Compare with the exercise</div><h2>The curve and the report</h2><p>The illustration’s largest share was <b>${winner(original.p)}</b> with the original inputs and is <b>${winner(result.p)}</b> with your current settings. The reported move was <b>${e.direction}</b>. Even a match cannot validate hand-set weights. The model has no way to distinguish a shift in outlook from an unchanged outlook.</p><div class="row space">${btn('Inspect the curves','data-deep')}${btn('Compare fiscal forecasts','data-forcase')}</div></section>`;
}
function forecast(){
 return `<div class="labhead"><div class="eyebrow">Under the hood &nbsp; / &nbsp; Data science</div><h1>Forecast <em>Lab</em></h1>
 <div class="tabs">${['Fiscal forecasts','Rating simulator'].map((label,i)=>btn(label,`data-labtab="${i}" aria-pressed="${st.labtab===i}"`)).join('')}</div></div>
 ${st.labtab?riskPanel(true):fitPanel()}${navNext('ratings','Compare rating history','model','Data model')}`;
}
const fitNames=['Carry forward','Least squares','Ridge','Neighbours','Decision tree'];
const axes=[null,['Prior balance','% GDP',-35,10],['Debt','% GDP',0,250],['ECB rate','%',-1,6],['Debt change','pp',-30,40],['Nominal growth','%',-15,20],['Revenue','% GDP',15,65]];
function axisDomain(i){
 if(st.global&&i===4)return ['Debt change','pp',-80,80];
 if(st.global&&i===5)return ['Nominal growth','%',-20,220];
 return axes[i];
}
function normaliseAxis(){
 if(!D.countries[st.probe])st.global=1;
 if(st.peer===st.probe)st.peer='none';
 if((st.axis===3&&(!st.useRate||st.global))||(st.axis>3&&!st.rich))Object.assign(st,{axis:1,sweep:-9999});
 const [,,min,max]=axisDomain(st.axis);if(st.sweep<min*100||st.sweep>max*100)st.sweep=-9999;
}
function fitPanel(){
 const [label,unit,min,max]=axisDomain(st.axis);
 return `<section class="panel science" id="scoreboard"><div class="spread"><h2>Five calls on the same year</h2>${btn('Reset forecasts','data-clear-fit','quiet')}</div>
 ${st.global?`<p><b class="mint">Global · 21 countries</b> · Predict the next annual government balance in % of GDP. Compare with the IMF April 2026 edition, which includes estimates.${cite(170)}${cite(173)}</p><p class="small warn">Retrospective only. One revised edition supplies both inputs and targets. This does not recreate what an analyst knew then. The ECB rate is excluded.</p>`:`<p>On 1 May, forecast this year’s government balance as a share of GDP. Compare it with the <b>first release next spring</b>. Negative means deficit. This is a fiscal forecast, not a rating.</p>`}
 <div class="fitOptions ${st.global?'worldFit':'euroFit'}">
 ${select('probe','Country',worldCountries)}${select('global','Data panel',D.countries[st.probe]?[[0,'Eurostat · 12'],[1,'IMF · 21']]:[[1,'IMF · 21']])}${select('probeYear','Forecast year',seq(st.horizon,2025))}${select('horizon','First test year',options.horizon)}${select('rich','Fiscal inputs',[[0,'Balance + debt'],[1,'Expanded · five']])}${st.global?'':select('useRate','ECB rate',[[1,'Include'],[0,'Exclude']])}</div>
 <div class="spread datasetNote"><span class="small muted">${st.global?'IMF · all 21 countries. Select a Eurostat country to switch back.':'Eurostat · 12 countries. Choosing another country switches the full comparison to IMF.'}</span>${jump('ratings',nameOf(st.probe)+' · rating history','text')}</div>
 <div id="ranking"></div></section>
 <section class="panel science" id="fitPanel"><div class="spread"><div class="eyebrow">Inside a prediction &nbsp; / &nbsp; ${nameOf(st.probe)} ${st.probeYear}</div>${btn('Restore input','data-original','text')}</div>
 <div class="bench"><div class="controls">${select('fit','Inspect a method',fitNames.map((t,i)=>[i,t]))}
 ${st.fit===2?range('penalty','Ridge penalty · λ',0,6,st.penalty,1,''):st.fit===3?range('nearby','Neighbours · k',1,25,st.nearby,1,''):st.fit===4?range('depth','Maximum depth',1,6,st.depth,1,''):''}
 ${select('axis','Move one input',axes.flatMap((a,i)=>i===0||(i===3&&(!st.useRate||st.global))||(i>3&&!st.rich)?[]:[[i,a[0]]]))}
 ${range('sweep',label,min*100,max*100,st.sweep,1,'')}
 <p id="intuition" class="small"></p><div id="localStats" class="small"></div></div>
 <div><div id="prediction" aria-live="polite"></div><div id="fitPlot" class="chart"></div>
 <p class="small muted">Dots: training examples. Shading: their input range. The green curve varies just this input. Dashed line and orange ring: original input and reference balance. Moving the input leaves all test scores untouched.</p></div></div>
 <div id="illustration"></div></section>
 <section class="block"><h2>How fair is this contest?</h2><p>All five methods face the same later years. ${st.global?'The split separates years, not data releases. The same 2026 vintage revises both sides. Never compare these errors directly to the real-time exercise.':'Each fit uses earlier examples just once, with spring inputs and labels public by the first test decision.'} The carry-forward rule needs no training. Changing a model setting recalculates its entire test score. Within one panel, selecting a country or forecast year changes only the example. Switching panels refits every method.</p>
 <details><summary>Units, scoring and what tuning costs</summary><p>MAE averages absolute misses; RMSE squares misses before averaging and taking the square root. Lower is better. Bias averages forecast minus observed. Positive bias means the forecast is too optimistic on average. Each country-year counts once, not once per euro of GDP.</p><p>The compact model uses the previous year’s balance and debt. Expanded adds the change in the debt ratio, nominal GDP growth and revenue share, all from the same bulletin. The ECB rate is optional on the Eurostat panel only. Only neighbours standardise by training spread. The regression divides debt by 100; changing units changes how ridge shrinks the slopes.</p><p>Choosing a winner after repeatedly looking at the same future years turns the test into a development sample. Reserve another untouched period before claiming a forecasting edge. A shared policy rate and common shocks also mean these country-years are not independent trials.</p></details>
 <p class="small muted">${st.global?`Source: International Monetary Fund, World Economic Outlook, April 2026.${cite(170)} Fiscal years and reporting coverage may differ. Nominal growth is calculated in domestic currency: high inflation can dominate it. The models are the lab’s own, not IMF projections. ${cite(157)}`:'The Eurostat panel uses on-time inputs independently of the leakage switches in Backtest. Spain’s April 2018 rating file is earlier than that year’s May forecast.'}</p></section>`;
}
function refreshFit(){
 const {horizon,rich,probe,probeYear,fit,nearby,depth}=st,useRate=!st.global&&st.useRate,lambda=lambdaGrid[st.penalty];
 const {test,train,models,names}=sci.compare(horizon,rich,useRate,lambda,nearby,depth,st.global);
 const r=test.find(a=>a.iso===probe&&a.year===probeYear),actual=r.label.balance,m=models[fit],x=r.x.slice();
 const j=st.axis,[xlabel,unit,min,max]=axisDomain(j),scale=j===2?100:1;
 const val=t=>t.x[j]*scale,show=v=>fmt(v,2)+' '+unit;
 if(st.sweep!==-9999)x[j]=st.sweep/100/scale;
 const current=x[j]*scale,obs=val(r),seen=train.map(val),low=Math.min(...seen),high=Math.max(...seen);
 const predicted=m.predict(x),ranked=models.slice().sort((a,b)=>a.mae-b.mae),highest=ranked.at(-1).mae;
 const row=model=>{
  const y=model.predict(r.x),i=models.indexOf(model);
  return [btn(model.name,`data-fit="${i}" aria-pressed="${fit===i}"`,'text'),fmt(y,2)+'%',signed(y-actual),`<span class="errorBar" style="--size:${100*model.mae/highest}%">${fmt(model.mae,3)}</span>`,fmt(model.rmse,3),signed(model.bias,3)];
 };
 const rateBounds=!useRate?[]:[Math.min(...train.map(t=>t.rate.rate)),Math.max(...train.map(t=>t.rate.rate))];
 const beyond=useRate&&(r.rate.rate<rateBounds[0]||r.rate.rate>rateBounds[1]);
 $('#ranking').innerHTML=`<div class="spread strip"><span><b>${nameOf(probe)} ${probeYear}</b> · Input ${pct(r.feature.balance)} ${st.global?'':loc(r.feature)} → ${st.global?'IMF reference':'Actual'} <b class="mint">${pct(actual)}</b> ${st.global?cite(170):loc(r.label)}</span><span class="mono">${train.length} train · ${test.length} test / ${horizon}–2025</span></div>
 <div class="small muted">Forecast and error: selected year. MAE, RMSE and bias: all test rows, in percentage points. Select a method below.</div>
 ${table(['By lowest MAE','Forecast','Error','MAE ↓','RMSE','Bias'],ranked.map(row))}
 <div class="small"><b>${ranked.filter(q=>Math.abs(q.mae-ranked[0].mae)<1e-10).map(q=>q.name).join(' / ')}</b> · lowest average miss. <b>${models.slice().sort((a,b)=>Math.abs(a.predict(r.x)-actual)-Math.abs(b.predict(r.x)-actual))[0].name}</b> · closest on this file.</div>
 ${beyond?`<p class="warn small">Outside training range: the ECB rate was ${fmt(r.rate.rate,2)}% ${cite(35)}. Training saw ${fmt(rateBounds[0],2)}% to ${fmt(rateBounds[1],2)}%. Try excluding the rate and check both the selected miss and the average. ${btn('See the rate curve →','data-rate-curve','text')}</p>`:''}`;
 if(fit===2)putRange('penalty',String(lambda));if(fit===3)putRange('nearby',String(nearby));if(fit===4)putRange('depth',String(depth));
 $('#sweep').value=Math.round(current*100);putRange('sweep',show(current));
 $('#intuition').innerHTML=[
 'Copy the previous balance. A one-point move in balance moves the forecast by one point. Every other slider gives a flat line. No parameters to fit.',
 `Fit one plane by minimising squared errors. A large miss pulls harder than a small one. This line is one slice through that plane.${cite(82)}`,
 `Fit the same plane but charge a penalty for large slopes. Set λ to zero to recover least squares. The intercept stays free.${cite(74)}`,
 `Find the k most similar training rows and average their outcomes. Small k makes the curve jump when a single neighbour changes.${cite(80)}`,
 `Ask a sequence of yes/no questions. A deeper tree can split the sample into smaller groups. Every prediction is a group average.${cite(81)}`][fit];
 $('#localStats').innerHTML=`Observed: ${show(obs)}<br>Training: ${fmt(low,2)} to ${show(high)}<br>Original forecast: ${fmt(m.predict(r.x),2)}%<br>Test MAE: <b>${fmt(m.mae,3)} pp</b>`;
 $('#prediction').innerHTML=`<div class="spread"><b>${m.name}</b><span class="mono">${current===obs?'Forecast':'What if'} <strong class="mint">${fmt(predicted,2)}%</strong> · ${st.global?'IMF reference':'Actual'} ${pct(actual)}</span></div>`;
 const path=seq(0,240).map(i=>{const b=x.slice(),v=min+(max-min)*i/240;b[j]=v/scale;return [v,m.predict(b)]});
 const all=[actual,predicted,...train.map(t=>t.label.balance),...path.map(p=>p[1])];
 const lo=4*Math.floor((Math.min(...all)-1)/4),hi=4*Math.ceil((Math.max(...all)+1)/4);
 const chart=plot('fitPlot',min,max,lo,hi,xlabel+' · '+unit,'Forecast / reference · % GDP');
 const near=m.nearest?.(x),leaf=m.route?.(x),highlight=new Set(near?.map(a=>a.r)||leaf?.rows||[]);
 const dots=train.map(t=>chart.circle(val(t),t.label.balance,highlight.has(t)?'var(--ice)':'#9fc5da61',highlight.has(t)?4:2.45)).join('');
 const band=`<rect class="trainBand" x="${chart.X(low)}" width="${chart.X(high)-chart.X(low)}" y="${chart.Y(hi)}" height="${chart.Y(lo)-chart.Y(hi)}" fill="#7ee3eb10"/>`;
 chart.render(band+chart.line(chart.X(min),chart.Y(0),chart.X(max),chart.Y(0),'#53757d')+dots+chart.cursor(current,obs)+chart.path(path,paints[2],fit>=3)+chart.marker(current,predicted,paints[2])+chart.circle(obs,actual,'none',7,'stroke="var(--amber)" stroke-width="2"'));
 let detail='';
 if(m.beta){
  const slope=m.beta[j]/scale;
  detail=`<h3>Read the fitted slopes</h3><p>One extra point of ${xlabel.toLowerCase()} moves this forecast by <b>${signed(slope,3)} pp</b>, holding the other inputs fixed. Each row contributes input × coefficient. The sum gives ${fmt(predicted,2)}% before display rounding.</p>
  <div class="equations">Minimise Σ (actual − forecast)² ${fit===2?`+ ${lambda} × Σ slope²`:''}</div>
  ${table(['Input','Value','Coefficient','To forecast · pp'],names.flatMap((t,i)=>i===3&&!useRate?[]:[[t,fmt(x[i],4),signed(m.beta[i],4),signed(m.beta[i]*x[i],3)]]))}`;
 }else if(near){
  detail=`<h3>The closest ${near.length===1?'example':near.length+' examples'}</h3><p>Cyan dots vote equally. Divide each input difference by its training standard deviation, square, sum and take the square root. Break equal distances in year then country-code order.</p>${table(['Training file','Distance',xlabel,'Next balance'],near.map(({r:t,d})=>[nameOf(t.iso)+' '+t.year,fmt(d,3),show(val(t)),pct(t.label.balance)]))}`;
 }else if(leaf){
  detail=`<h3>Follow this branch</h3><p>At each node choose the split that reduces total squared error most. Keep at least four examples in each child. Cyan dots are the ${leaf.rows.length} examples that reach this leaf.</p><div class="branch">${[...leaf.path.map(s=>names[s.j]+' '+fmt(x[s.j],4)+(s.low?' ≤ ':' > ')+fmt(s.at,4)),'Mean '+fmt(predicted,2)+'%'].map(t=>`<span>${t}</span>`).join(' → ')}</div>`;
 }else detail=`<h3>A deliberately hard benchmark</h3><p>Forecast = prior balance = ${pct(x[1])}. More information only helps if the relationships it teaches survive the move into later years.</p>`;
 $('#illustration').innerHTML=detail+`<p class="small muted">${fit>=3?'Stepped curves sampled at 241 settings; the marker uses the exact setting. ':''}${st.global?`IMF WEO · April 2026 · FY ${r.feature.fy} → FY ${r.year} · ${W.codes[probe]} ${cite(170)} · Same vintage on both sides.`:`Input ${nice(r.feature.date)} ${loc(r.feature)} · Forecast ${nice(r.cut)} · Outcome ${nice(r.label.date)} ${loc(r.label)}.`}</p>`;
}
function scienceChange(id,value){
 const n=+value;
 if(id==='scenario'||id==='width'){
  if(id==='scenario')st[keyFor(st.factor)]=n;else st.width=n;
  refreshRisk();return true;
 }
 if(id==='dossier'){selectCase(n);clearPin();update();return true}
 if(id==='factor'){st.factor=n;update();return true}
 if(!Object.hasOwn(fitDefaults,id))return false;
 st[id]=id==='probe'?value:n;
 if(['sweep','penalty','nearby','depth'].includes(id)){refreshFit();return true}
 if(st.horizon>st.probeYear)st.probeYear=st.horizon;
 if(['global','probe','probeYear','horizon','axis'].includes(id))st.sweep=-9999;
 normaliseAxis();
 update();return true;
}
function scienceClick(v){
 if('try'in v){jumpTo($('#riskPanel'));return true}
 if('voting'in v){jumpTo($('.casebox'));return true}
 if('deep'in v){st.labtab=1;navigate('forecast');return true}
 if('forcase'in v||'transfer'in v){
  const e=events[st.case],year=+e.cut.slice(0,4);
  Object.assign(st,fitDefaults,{labtab:0},'transfer'in v?{rich:0,probe:st.subject,probeYear:st.year,horizon:st.split,useRate:st.ecb}:{probe:e.iso,probeYear:year,horizon:Math.min(year,2018)});
  normaliseAxis();navigate('forecast');return true;
 }
 if('labtab'in v){st.labtab=+v.labtab;update();return true}
 if('clearRisk'in v){Object.assign(st,riskDefaults);update();return true}
 if('pick'in v){st.factor=+v.pick;update();jumpTo($('#riskPanel'));return true}
 if('rateCurve'in v){Object.assign(st,{axis:3,sweep:-9999});update();jumpTo($('#fitPanel'));return true}
 if('fit'in v){st.fit=+v.fit;update();jumpTo($('#fitPanel'));return true}
 if('original'in v){st.sweep=-9999;update();return true}
 if('clearFit'in v){Object.assign(st,fitDefaults);normaliseAxis();update();return true}
 return false;
}