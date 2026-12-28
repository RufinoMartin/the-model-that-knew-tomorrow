const assert=require('node:assert/strict'),lab=require('../src/engine')(require('../data/panel.json'));
const sci=require('../src/science')(lab,require('../data/context.json')),events=require('../data/actions.json');
const near=(x,y)=>assert(Math.abs(x-y)<1e-8,`${x} vs ${y}`);
for(const e of events){
 const {row,base}=sci.snapshot(e);assert(row.date<=e.cut);assert.equal(row.fy,e.fy-(e.cut==='2018-04-12'?1:0));
 assert.equal(base.length,8);assert(base.every(Number.isFinite));
 const a=sci.ordinal(base,1.5);near(a.p.reduce((x,y)=>x+y),1);near(a.terms.reduce((x,y)=>x+y),a.z);
 assert(sci.ordinal(base,2).p[1]>a.p[1]);
 for(const [i,f] of sci.factors.entries()){
  const b=base.slice(); b[i]+=1;const c=sci.ordinal(b,1.5);near(c.z-a.z,f.weight);
  assert(Math.sign(c.p[2]-a.p[2])===Math.sign(f.weight));assert(Math.sign(c.p[0]-a.p[0])===-Math.sign(f.weight));
 }
}
for(const split of [2012,2018,2025])for(const rich of [true,false])for(const rate of [true,false]){
 const a=sci.compare(split,rich,rate,1,7,3),b=lab.run(split,'first','first',rate);
 assert.equal(a.models.length,5);assert.equal(a.test.length,b.test.length);near(a.models[0].mae,b.naive);
 if(!rich)near(a.models[2].mae,b.mae);
 for(const m of a.models){assert(m.mae>0&&m.rmse>=m.mae);assert(a.test.every(r=>Number.isFinite(m.predict(r.x))))}
 assert(a.train.every(r=>r.label.date<=a.test[0].cut));assert(a.test.every(r=>r.feature.date<=r.cut&&r.cut<r.label.date));
}
const a=sci.compare(2018,true,true,0,1,1);
near(a.models[1].mae,a.models[2].mae);near(a.models[3].predict(a.train[0].x),a.train[0].label.balance);
assert.equal(new Set(a.train.map(r=>a.models[4].predict(r.x))).size,2);
console.table(a.models.map(({name,mae,rmse})=>({name,mae,rmse})));console.log('PASS fit, vintage, ordinal signs and probability mass');
