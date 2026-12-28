const assert=require('node:assert/strict');
const lab=require('../src/engine.js')(require('../data/panel.json'));
assert.equal(typeof lab.mandate,'function','Missing rating receipt simulation');
const events=require('../data/actions.json');
for (const [i,action] of events.entries()){
 const [high,low]=[['A3','Baa3'],['Aaa','Aa1'],['Baa1','Baa2'],['A3','Baa1'],['Baa3','Ba1']][i];
 for(const lag of [0,1,7,30]) for(const day of [0,1,7,30])for(const floor of ['high','low']){
  const r=lab.mandate(action,floor,lag,day);
  assert.equal(r.floor,floor==='low'?low:high);
  assert.equal(r.grade,lag<=day?action.after:action.before);
  assert.equal(r.allowed,r.grade===high||floor==='low');
  assert.equal(r.publicAllowed,action.after===high||floor==='low');
 }
}
console.log('PASS both simulated investment floors × 5 reports × 16 timing pairs');