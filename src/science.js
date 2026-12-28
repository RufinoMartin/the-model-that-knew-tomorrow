// The fiscal estimators learn from earlier years. The ordered-logit sandbox does not.
function createScience(lab,context,world){
 'use strict';
 const sum=a=>a.reduce((s,v)=>s+v,0),mean=a=>sum(a)/a.length;
 function enrich(r){
  const c=context[`${r.iso}:${r.fy}:${r.edition}`];
  if(!c||c.src!==r.src)throw Error('Missing or mismatched release context');
  return {...c,change:r.debt-c.priorDebt,growth:100*(c.gdp/c.priorGDP-1)};
 }
 // name, unit, min, max, centre, assumed log-odds slope, interpretation
 const factors=[
  ['Deficit','% GDP',-6,16,3,-.38,'A larger shortfall means more financing to find. Below zero is a surplus.'],
  ['Debt','% GDP',0,250,90,-.018,'A larger debt stock can make refinancing harder. Maturities and creditors matter too.'],
  ['Debt change','pp',-25,25,0,-.11,'A falling ratio can offset a high level. Here the change and level are separate inputs.'],
  ['Nominal GDP growth','%',-15,20,4,.16,'The tax base can grow even when output is flat. This measure includes price changes.'],
  ['Revenue','% GDP',15,70,40,.045,'A broader collection base may help service debt. High revenue alone does not measure fiscal room.'],
  ['ECB deposit rate','%',-2,10,1,-.23,'A common policy rate is a rough proxy for financing conditions, not the sovereign yield.'],
  ['Banking stress','steps',-3,3,0,-.85,'Scenario only. Positive steps add pressure from potential bank support. Negative steps ease it.'],
  ['Institutional capacity','steps',-3,3,0,.75,'Scenario only. Positive steps represent more capacity to carry out reforms. Zero makes no adjustment.']
 ].map(([name,unit,min,max,center,weight,hint])=>({name,unit,min,max,center,weight,hint}));
 function snapshot(e){
  const row=lab.asof([...lab.pair(e.iso,e.fy-1),...lab.pair(e.iso,e.fy)],e.cut,0);
  const c=enrich(row),bank=lab.rate(e.cut);
  return {row,c,bank,base:[-row.balance,row.debt,c.change,c.growth,c.revenue,bank.rate,0,0]};
 }
 function ordinal(values,width){
  const terms=factors.map((f,i)=>(values[i]-f.center)*f.weight),z=sum(terms);
  const sigmoid=x=>1/(1+Math.exp(-x)),down=sigmoid(-width-z),up=sigmoid(z-width);
  return {terms,z,p:[down,1-down-up,up]};
 }
 function linear(train,lambda){
  const beta=lab.fit(train,lambda);
  return {beta,predict:x=>sum(x.map((v,i)=>v*beta[i]))};
 }
 function neighbours(train,k){
  const scales=train[0].x.map((_,j)=>{
   const values=train.map(r=>r.x[j]),avg=mean(values);
   return Math.sqrt(mean(values.map(v=>(v-avg)**2)))||1;
  });
  function nearest(x){
   return train.map(r=>({r,d:Math.sqrt(sum(x.map((v,j)=>((v-r.x[j])/scales[j])**2)))}))
    .sort((a,b)=>a.d-b.d).slice(0,k);
  }
  return {nearest,predict:x=>mean(nearest(x).map(n=>n.r.label.balance))};
 }
 function tree(train,depth){
  // Greedy CART. At least four observations on BOTH sides. Ties: feature then threshold.
  function grow(rows,left){
   const y=rows.map(r=>r.label.balance),average=mean(y),leaf={rows,average};
   if(left===0||rows.length<8)return leaf;
   const total=sum(y);let best=1e-10,split=null;
   for(let j=1;j<rows[0].x.length;j++){
    const sorted=rows.slice().sort((a,b)=>a.x[j]-b.x[j]);let sub=0;
    for(let i=1;i<rows.length;i++){
     sub+=sorted[i-1].label.balance;
     if(i<4||rows.length-i<4||sorted[i-1].x[j]===sorted[i].x[j])continue;
     const gain=sub**2/i+(total-sub)**2/(rows.length-i)-total**2/rows.length;
     if(gain>best+1e-10){best=gain;split={j,at:(sorted[i-1].x[j]+sorted[i].x[j])/2,sorted,i}}
    }
   }
   if(!split)return leaf;
   const {j,at,sorted,i}=split;
   return {j,at,lo:grow(sorted.slice(0,i),left-1),hi:grow(sorted.slice(i),left-1)};
  }
  const root=grow(train,depth);
  function route(x){
   let n=root;const path=[];
   while(n.lo){const low=x[n.j]<=n.at;path.push({j:n.j,at:n.at,low});n=low?n.lo:n.hi}
   return {...n,path};
  }
  return {route,predict:x=>route(x).average};
 }
 // One retrospective IMF vintage. Do not invent publication dates for earlier years.
 function retrospective(split,rate){
  if(rate)throw Error('ECB feature unavailable in global comparison');
  const train=[],test=[];
  for(let year=2009;year<=2025;year++)for(const iso of Object.keys(world.weo).sort()){
   const series=world.weo[iso],index=year-2007;
   const [balance,debt,gdp,revenue]=series[index-1],[,oldDebt,oldGDP]=series[index-2];
   const feature={iso,fy:year-1,balance,debt,change:debt-oldDebt,growth:100*(gdp/oldGDP-1),revenue,src:170};
   const label={iso,fy:year,balance:series[index][0],src:170};
   (year<split?train:test).push({iso,year,feature,label,x:[1,balance,debt/100,0]});
  }
  return {train,test};
 }
 function compare(split,rich,rate,lambda,k,depth,global=false){
  const {train,test}=global?retrospective(split,rate):lab.run(split,'first','first',rate);
  const names=['Intercept','Balance','Debt ÷ 100','ECB rate'];
  if(rich){
   names.push('Debt change','Nominal growth','Revenue');
   for(const r of [...train,...test]){const c=global?r.feature:enrich(r.feature);r.x.push(c.change,c.growth,c.revenue)}
  }
  const models=[{name:'Carry forward',predict:x=>x[1]},{name:'Least squares',...linear(train,0)},
   {name:'Ridge',...linear(train,lambda)},{name:'Neighbours',...neighbours(train,k)},{name:'Decision tree',...tree(train,depth)}];
  for(const m of models){
   const errors=test.map(r=>m.predict(r.x)-r.label.balance);
   m.bias=mean(errors);m.mae=mean(errors.map(Math.abs));m.rmse=Math.sqrt(mean(errors.map(v=>v*v)));
  }
  return {models,train,test,names};
 }
 return {snapshot,enrich,ordinal,compare,factors};
}
if(typeof module!=='undefined')module.exports=createScience;