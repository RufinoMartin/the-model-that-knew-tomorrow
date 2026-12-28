const assert=require('node:assert/strict'),fs=require('node:fs');
const ids='AR AU AT BE BR CL FI FR DE EL IE IT JP LU NL NZ PT RU ES CH US'.split(' ');
assert(fs.existsSync('data/world.json'),'Missing global data');
const d=require('../data/world.json'),lab=require('../src/engine')(require('../data/panel.json'));
assert.deepEqual(Object.keys(d.countries),ids);assert.deepEqual(Object.keys(d.history),ids);
const historyAt=(iso,cut)=>d.history[iso].filter(([date])=>date<=cut).at(-1)?.[1];
for(const iso of ids){
 const a=d.history[iso];assert(a[0][0]<'2008-01-01');
 a.forEach(([t,g],j)=>{assert(d.grades.includes(g)||iso==='RU'&&g===null);if(j)assert(t>a[j-1][0]&&a[j-1][1]!==g&&t>='2008-01-01')});
 const v=d.weo[iso];assert.equal(v.length,19);assert(v.every(r=>r.length===4&&r.every(Number.isFinite)&&r[2]>0));
}
for(const [iso,date,g] of [['CH','2025-12-31','Aaa'],['ES','2012-06-12','A3'],['ES','2012-06-13','Baa3'],['EL','2012-03-02','C'],['EL','2024-09-13','Ba1'],['EL','2025-03-14','Baa3'],['US','2025-05-15','Aaa'],['US','2025-05-16','Aa1'],['AR','2020-04-03','Ca'],['AT','2008-01-01','Aaa'],['PT','2013-07-26','Ba3'],['RU','2022-03-30','Ca'],['RU','2022-03-31',null],['RU','2026-01-01',null]])assert.equal(historyAt(iso,date),g);
console.log('PASS 21 rating histories, decision boundaries, withdrawn grade and IMF keys');
const sci=require('../src/science')(lab,require('../data/context.json'),d);
for(const split of [2012,2016,2018,2020,2022,2024,2025])for(const rich of [0,1]){
 const {models,train,test}=sci.compare(split,rich,false,1,7,3,true);
 assert.equal(test.length,(2026-split)*21);assert.equal(train.length,(split-2009)*21);
 assert.equal(models.length,5);assert.deepEqual([...new Set(test.map(r=>r.iso))].sort(),ids.slice().sort());
 const seen=new Set();let abs=0;
 for(const r of [...train,...test]){
  const v=d.weo[r.iso],label=v[r.year-2007],f=v[r.year-2008],prior=v[r.year-2009];
  assert.equal(r.feature.fy,r.year-1);assert.equal(r.label.balance,label[0]);
  assert.deepEqual(r.x,[1,f[0],f[1]/100,0,...(rich?[f[1]-prior[1],100*(f[2]/prior[2]-1),f[3]]:[])]);
  assert(!r.rate&&!r.cut&&!r.label.date);seen.add(r.iso+r.year);
  if(r.year>=split){abs+=Math.abs(f[0]-label[0]);assert(models.every(m=>Number.isFinite(m.predict(r.x))))}
 }
 assert.equal(seen.size,357);assert(Math.abs(models[0].mae-abs/test.length)<1e-9);
}
assert.throws(()=>sci.compare(2018,true,true,1,7,3,true),/ECB/);
console.log('PASS matched global forecast inputs, targets and finite results for every split and specification');
