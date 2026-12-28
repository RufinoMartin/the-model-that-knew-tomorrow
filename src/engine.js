function createLab(data) {
  'use strict';
  const keys = new Map();
  for(const row of data.rows){
    const k=`${row.iso}:${row.fy}:${row.edition}`;
    if(keys.has(k))throw Error('Duplicate '+k);
    keys.set(k,row);
  }
  function pair(iso,fy){
    const p=[1,2].map(i=>keys.get(`${iso}:${fy}:${i}`));
    if(p.some(r=>!r))throw Error(`Incomplete releases: ${iso} ${fy}`);
    return p;
  }
  const shift=(date,n)=>new Date(Date.parse(date)+n*86400000).toISOString().slice(0,10);
  function asof(records,cut,lag){
    if(!Number.isInteger(lag)||lag<0)throw Error('Invalid delay');
    return records.filter(r=>r.date<=cut&&shift(r.date,lag)<=cut)
      .reduce((a,b)=>!a||a.date<b.date?b:a,null);
  }
  const rule=(r,limit)=>!r?'No evidence':-r.balance>=limit?'Review':'Routine';
  const rate=cut=>asof(data.rates,cut,0);
  // Ridge with fixed units. Penalise the slopes, never the intercept.
  function fit(rows,lambda=1){
    const size=rows[0].x.length;
    const matrix=Array.from({length:size},(_,i)=>Array.from({length:size+1},(_,j)=>i===j&&i>0?(rows.every(r=>r.x[i]===0)?1:lambda):0));
    for(const {x,label} of rows){
      const rhs=[...x,label.balance];
      matrix.forEach((row,i)=>rhs.forEach((v,j)=>row[j]+=x[i]*v));
    }
    // Positive definite normal equations; no data-dependent tuning or scaling.
    for(let i=0;i<size;i++){
      const pivot=matrix[i][i];
      if(!(pivot>0))throw Error('No usable training panel');
      const p=matrix[i].map(v=>v/pivot);matrix[i]=p;
      matrix.forEach((r,k)=>{if(k!==i)matrix[k]=r.map((v,j)=>v-r[i]*p[j]);});
    }
    return matrix.map(row=>row[size]);
  }
  function run(split,training,testing,includeRate=true){
    if(!Number.isInteger(split)||split<2012||split>2025||![training,testing].every(m=>['first','second','future'].includes(m)))throw Error('Unsupported comparison');
    const train=[],test=[];
    for(let year=2009;year<=2025;year++)for(const iso of Object.keys(data.countries)){
      const mode=year<split?training:testing,cut=`${year}-05-01`;
      const prior=pair(iso,year-1),original=asof(prior,cut,0),label=pair(iso,year)[0],bank=rate(cut);
      const feature=mode==='first'?original:mode==='second'?prior[1]:label;
      if(!original||!bank||label.date<=cut||(year<split&&label.date>`${split}-05-01`))throw Error('Calendar mismatch');
      const x=[1,feature.balance,feature.debt/100,includeRate?bank.rate:0];
      (year<split?train:test).push({year,iso,cut,feature,label,rate:bank,naive:original.balance,x});
    }
    const coef=fit(train);
    for(const r of test)r.pred=r.x.reduce((t,v,i)=>t+v*coef[i],0);
    const error=key=>test.reduce((t,r)=>t+Math.abs(r[key]-r.label.balance),0)/test.length;
    return {coef,train,test,mae:error('pred'),naive:error('naive')};
  }
  function mandate(e,floor,notice,day){
    const up=e.direction==='Upgrade';
    const high=e.direction==='Hold'?'Baa3':up?e.after:e.before,low=up?e.before:e.after;
    const grade=notice<=day?e.after:e.before;
    return {floor:floor==='high'?high:low,grade,allowed:floor==='low'||grade===high,
            publicAllowed:floor==='low'||e.after===high};
  }
  return {pair,asof,rule,rate,shift,run,fit,mandate};
}
if(typeof module!=='undefined')module.exports=createLab;