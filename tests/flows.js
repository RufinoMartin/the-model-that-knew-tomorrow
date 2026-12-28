// Executed in the test shell by browser.cjs, not shipped in index.html.
(() => {
 const errors=[],ok=(pass,txt)=>{if(!pass)errors.push(txt)};
 const click=s=>{const el=document.querySelector(s);if(!el)throw Error('missing '+s);el.click()};
 const set=(id,v)=>{const e=document.getElementById(id);e.value=v;e.dispatchEvent(new Event(e.type==='range'?'input':'change',{bubbles:true}))};
 const view=()=>document.querySelector('main').innerText;
 const choose=(i)=>click(`[data-case="${i}"]`);
 const calls=['Downgrade','Hold','Upgrade','skip'];
 const expect=[['A3 → Baa3','−8.5%','Routine','Review'],['Aaa → Aa1','−5.2%','Routine','Routine'],['Baa2 → Baa1','No FY release','No evidence','Routine'],['Baa1 → A3','−3.2%','Routine','Routine'],['Ba1 → Ba1','−1.6%','Routine','Routine','positive']];
 let choices=0,caseViews=0,models=0;
 const widthCheck=k=>ok(document.documentElement.scrollWidth<=document.documentElement.clientWidth+1,`${k} width ${document.documentElement.scrollWidth}/${document.documentElement.clientWidth}`);
 for(let i=0;i<5;i++){
  for(const call of calls){
   choose(i);ok(!view().includes(expect[i][0])&&!view().includes('RTVE'),`early answer ${i}`);
   ok(!document.querySelector('[data-vote].primary'),'leading choice');
   click(`[data-vote="${call}"]`);const info=view();
   ok(expect[i].every(t=>info.includes(t)),`verdict ${i}`);
   ok(call==='skip'?!info.includes('Your call:'):info.includes('Your call: '+call),`choice ${i} ${call}`);
   ok(document.querySelector('#mandate')!==null,'rating simulation missing');
   if(document.querySelector('#mandate')){
    set('floor','low');ok(document.querySelectorAll('#mandate .pass').length===2,`floor ${i}`);
    set('floor','high');set('notice',0);ok(document.querySelector('#mandate').innerText.includes('match'),`immediate ${i}`);
   }
   choices++;widthCheck('reveal');click('[data-back]');
  }
  for(const key of ['start','reveal','clock','test','guide','model','forecast','ratings','sources']){
   if(key!=='start'){click('#menu');click(`#toc [href="#${key}"]`)}
   ok(chapter===key,`chapter ${key}`);widthCheck(key);caseViews++;
   if(key==='sources')click('.brand');
  }
 }
 click('[data-reset]');ok(!Object.keys(answers).length,'reset');
 click('[href="#clock"]');click('[data-shock="last"]');ok(document.querySelector('.outcome').innerText.includes('Review'),'clock late');
 click('#menu');click('#toc [href="#model"]');ok(view().includes('ES·2011·2')&&view().includes('Future release'),'carry selected edition');click('#main [href="#clock"]');
 click('[data-shock="delay"]');ok(document.querySelector('.outcome').innerText.includes('No evidence'),'delay');
 set('policy','public');ok(document.querySelector('.outcome').innerText.includes('not on the desk'),'public lag');
 set('policy','desk');set('lag',8);ok(document.querySelector('.outcome').innerText.includes('Routine'),'boundary');
 set('limit',8.5);ok(document.querySelector('.outcome').innerText.includes('Review'),'threshold');
 set('cut',0);ok(view().includes('No evidence'),'early');set('cut',365);ok(view().includes('Autumn was the latest'),'late');
 click('[data-preset="1"]');set('lag',60);set('cut',364);ok(view().includes('31 Jan 2011'),'late next year');
 click('[data-preset="2"]');ok(view().includes('No evidence'),'too early');
 set('fy',2025);set('cut',365);ok(st.cut==='2026-12-26','respect archive cutoff');
 set('fy',2008);set('cut',0);click('[data-trace="ES:2008:1:clock"]');set('node','bank');ok(view().includes('2008-12-10'),'carry in');click('#main [href="#clock"]');
 click('[data-preset="0"]');click('[data-peer="FR"]');ok(view().includes('−5.2%'),'country');
 click('[data-trace="FR:2011:2:clock"]');ok(view().includes('86.0%'),'trace second');
 for(const [id,pair] of Object.entries({countryKey:['country.iso','fiscal.iso'],releaseKey:['source.releaseId','fiscal.releaseId'],inputKey:['fiscal.rowKey','snap.rowKey'],rateKey:['bank.effective','snap.rateDate']})){
  set('node',id);const active=[...document.querySelectorAll('.lit')].map(x=>x.dataset.col);ok(active.length===2&&pair.every(x=>active.includes(x)),id);
 }
 click('[data-sibling]');ok(view().includes('85.8%'),'sibling');click('#main a[href="#clock"]');ok(st.iso==='FR','return proof');
 click('#menu');click('#toc [href="#test"]');
 for(const split of [2012,2016,2018,2020,2022])for(const train of ['first','second','future'])for(const test of ['first','second','future'])for(const ecb of [1,0]){
  if(+document.querySelector('#split').value!==split)set('split',split);if(st.train!==train)set('train',train);if(st.test!==test)set('test',test);set('ecb',ecb);
  ok(document.querySelector('.score').innerText.toLowerCase().includes(train==='first'&&test==='first'?'time check passed':'invalid for deployment'),'leak label');models++;
 }
 click('[data-run="reset"]');ok(view().includes('4.740 pp'),'score');click('[data-run="future"]');ok(view().includes('0.006 pp'),'leak score');
 click('[data-run="first"]');set('ecb',0);ok(view().includes('1.986 pp'),'ablation');set('subject','AT');set('year','2019');click('#sample [data-trace]');ok(view().includes('AT·2018·1'),'drill sample');
 click('#main [href="#test"]');ok(st.subject==='AT'&&st.year===2019,'return sample');
 click('#menu');click('#toc [href="#guide"]');for(let i=0;i<5;i++){click(`[data-method="${i}"]`);click('[data-guide="14"]');widthCheck('guide'+i);ok(document.querySelector('.guidegrid h2').textContent.length>8,'guide')}
 document.querySelector('[data-method="2"]').focus();click('[data-method="2"]');ok(document.activeElement.dataset.method==='2','retain method focus');
 click('[data-reset]');
 choose(4);widthCheck('Greece');ok(!view().includes('positive outlook')&&!view().includes('Ba1 → Ba1'),'hidden outcome');
 const initial=document.querySelector('#probabilities').innerText;
 set('scenario',1250);ok(initial!==document.querySelector('#probabilities').innerText,'case slider');
 click('[data-deep]');ok(st.labtab===1&&st.case===4&&st.val0===1250,'deep link');widthCheck('ordinal');
 set('factor',6);set('scenario',200);set('width',21);ok(st.val0===1250&&st.val6===200,'carry shocks');
 ok(document.querySelectorAll('#effects tbody tr').length===8,'eight effects');
 for(let j=0;j<8;j++){set('factor',j);ok(document.querySelectorAll('#ratingPlot path.curve').length===3,'three curves');widthCheck('factor '+j)}
 click('[data-clear-risk]');ok(document.querySelector('#probabilities').innerText===initial,'clear');
 click('[data-labtab="0"]');ok(view().includes('2.033')&&view().includes('4.366'),'forecast metrics');
 const hist=document.querySelector('#ranking').innerText;
 for(let axis=1;axis<=6;axis++){
  set('axis',axis);const m=document.querySelector('#prediction').innerText;
  set('sweep',+document.querySelector('#sweep').max);ok(m!==document.querySelector('#prediction').innerText,'sweep '+axis);
  ok(document.querySelector('#ranking').innerText===hist,'what-if changed backtest');
  ok(document.querySelector('#fitPlot .trainBand'),'training range missing');widthCheck('axis '+axis);
 }
 set('axis',3);set('useRate',0);ok(st.axis===1,'disabled rate on axis');set('useRate',1);
 for(let j=0;j<5;j++){click(`[data-fit="${j}"]`);set('sweep',-80);widthCheck('fit '+j);ok(document.querySelector('#illustration').innerText.length>15,'methods')}
 set('depth',1);set('fit',3);set('nearby',1);set('fit',2);set('penalty',0);set('useRate',0);ok(view().includes('1.28%'),'Greek rate ablation');set('rich',0);set('horizon',2025);
 ok(st.probeYear===2025&&document.querySelectorAll('#ranking tbody tr').length===5,'resplit');
 click('[data-clear-fit]');set('useRate',0);ok(view().includes('1.22%')&&view().includes('2.736'),'rate sensitivity');click('[data-labtab="1"]');set('dossier',2);ok(view().includes('FY 2016')&&view().includes('not yet'),'fallback');
 click('[data-trace]');ok(chapter==='model'&&st.at==='2018-04-12'&&view().includes('ES·2016·2'),'context trace');
 click('#main [href="#forecast"]');ok(st.labtab===1&&chapter==='forecast','return ordinal');
 click('[data-reset]');click('[href="#forecast"]');
 const codes='AR AU AT BE BR CL FI FR DE EL IE IT JP LU NL NZ PT RU ES CH US'.split(' ');
 const get=id=>document.getElementById(id);
 ok([...get('probe').options].map(o=>o.value).join()===codes.join(),'global countries');
 for(const code of codes){
  set('probe',code);if(!st.global)set('global',1);
  ok(view().includes('168 test')&&view().includes('IMF')&&get('ranking').innerText.includes(nameOf(code))&&!get('useRate'),'WEO '+code);
  ok(get('ranking').querySelectorAll('tbody tr').length===5&&!/NaN|undefined/.test(view()),'results '+code);widthCheck('world '+code);
  click('[href="#ratings"]');ok(get('nation').value===code&&get('gradeRead').innerText.includes(nameOf(code)),'history '+code);
  ok(get('timeline').querySelector('path[data-iso="'+code+'"]')&&!/NaN|undefined/.test(view()),'chart '+code);widthCheck('history '+code);
  click('[data-to-lab]');ok(get('probe').value===code,'linked '+code);
 }
 set('probe','AR');set('axis',5);ok(+get('sweep').max>=20348,'inflation domain');
 click('[href="#ratings"]');set('nation','RU');set('peer','US');set('point',days(W.start,'2022-03-30'));ok(get('gradeRead').innerText.includes('Ca'),'Russia grade');
 set('point',days(W.start,'2022-03-31'));ok(get('gradeRead').innerText.includes('Withdrawn'),'withdrawn');
 set('nation','CH');set('peer','US');set('point',days(W.start,'2025-05-15'));ok(get('gradeRead').innerText.includes('Same grade'),'overlap');
 click('[data-move="1"]');ok(get('gradeRead').innerText.includes('Aa1'),'step to US downgrade');
 click('[data-to-lab]');ok(st.probe==='CH'&&st.global===1,'linked CH');set('probe','EL');set('global',0);ok(view().includes('96 test'),'back to euro');
 click('[data-reset]');return {errors:[...new Set(errors)],choices,caseViews,models};
})()