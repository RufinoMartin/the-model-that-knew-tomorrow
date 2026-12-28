const assert=require('node:assert/strict');
const d=require('../data/panel.json'),lab=require('../src/engine.js')(d);
assert.equal(typeof lab.run,'function','missing historical evaluation');
const untouched=JSON.stringify(d), ref=lab.run(2018,'first','first');
for (const split of [2012,2016,2018,2020,2022]) for (const a of ['first','second','future']) for(const b of ['first','second','future']) {
 const z=lab.run(split,a,b);
 assert.equal(z.train.length,12*(split-2009));assert.equal(z.test.length,12*(2026-split));
 assert(z.train.every(r=>r.label.date<=split+'-05-01' && r.year<split));
 assert.equal(z.test.filter(r=>r.feature.date>r.cut).length,b==='first'?0:z.test.length);
 assert.equal(z.train.filter(r=>r.feature.date>r.cut).length,a==='first'?0:z.train.length);
 for(const r of z.test){
  assert(r.year>=split && r.label.fy===r.year && r.label.edition===1 && r.label.iso===r.iso);
  assert.equal(r.feature.fy,r.year-(b==='future'?0:1));
  assert.equal(r.feature.edition,b==='second'?2:1);
  assert(r.rate.date<=r.cut);assert(Number.isFinite(r.pred));
  assert.equal(r.naive,lab.pair(r.iso,r.year-1)[0].balance);
 }
 assert.equal(z.mae,z.test.reduce((t,r)=>t+Math.abs(r.pred-r.label.balance),0)/z.test.length);
 if(a==='future'&&b==='future') assert(z.mae<0.05);
}
assert.deepEqual(lab.run(2018,'first','second').coef,ref.coef);
assert.notDeepEqual(lab.run(2018,'second','first').coef,ref.coef);
assert.equal(JSON.stringify(d),untouched);
assert.throws(()=>lab.run(2026,'first','first'));
console.log('PASS 45 chronological fits, leakage controls and matched targets');
for(const a of ['first','second','future'])for(const b of ['first','second','future']){
 const z=lab.run(2018,a,b);console.log(a,b,z.mae,z.naive,z.test.length);
}
