const assert=require('node:assert/strict'),lab=require('../src/engine.js')(require('../data/panel.json'));
const e=require('../data/actions.json').find(r=>r.iso==='EL');assert(e,'missing Greek affirmation');
assert.deepEqual([e.fy,e.cut,e.before,e.after,e.direction],[2023,'2024-05-01','Ba1','Ba1','Hold']);
for(const notice of [0,1,25]) for(const day of [0,1,25]) for(const floor of ['high','low']){
 assert.deepEqual(lab.mandate(e,floor,notice,day),{floor:floor==='high'?'Baa3':'Ba1',grade:'Ba1',allowed:floor==='low',publicAllowed:floor==='low'});
}
console.log('PASS outlook is not an upgrade; Ba1 unchanged across receipt and order dates');
