// Only talks to a synthetic database on :8788 and an isolated Chrome on :9223.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
(async()=>{
 const pages=await(await fetch('http://127.0.0.1:9223/json/list')).json();
 const ws=new WebSocket(pages.find(p=>p.type==='page').webSocketDebuggerUrl);
 await new Promise((ok,no)=>{ws.onopen=ok;ws.onerror=no;});
 let serial=0;const pending=new Map(),errors=[];
 const send=(method,params={})=>new Promise((ok,no)=>{const id=++serial;pending.set(id,{ok,no});ws.send(JSON.stringify({id,method,params}));});
 ws.onmessage=({data})=>{const m=JSON.parse(data);if(m.id){const p=pending.get(m.id);pending.delete(m.id);m.error?p.no(Error(m.error.message)):p.ok(m.result);}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);else if(m.method==='Page.javascriptDialogOpening')send('Page.handleJavaScriptDialog',{accept:true});};
 const ev=async expression=>{const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value;};
 const wait=async expression=>{for(let k=0;k<100;k++){if(await ev(expression))return;await new Promise(r=>setTimeout(r,80));}throw Error('Timeout: '+expression);};
 const click=async id=>{await ev(`document.getElementById(${JSON.stringify(id)}).click()`);await wait('!busy');};
 await send('Runtime.enable');await send('Page.enable');await send('Emulation.setDeviceMetricsOverride',{width:1440,height:1000,deviceScaleFactor:1,mobile:false});
 await send('Page.navigate',{url:'http://127.0.0.1:8788/'});await wait("document.readyState==='complete'&&typeof S!=='undefined'");
 assert.equal(await ev('location.port'),'8788');
 const portraits=await ev(`Promise.all(['chambermaid','noble','cannibal','marionette'].map(r=>new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve({role:r,width:img.naturalWidth,height:img.naturalHeight});img.onerror=()=>reject(Error('Missing portrait: '+r));img.src=portraitForRole(r);})))`);
 assert.equal(portraits.length,4);assert.ok(portraits.every(p=>p.width>=1024&&p.width===p.height));
 for(const sid of ['tb','sv','ngj','strings','pies'])assert.equal(await ev(`fetch('/player-board-${sid}.html').then(r=>r.ok)`),true);
 const start=async(script,n,required=[])=>{
  await click('new');await ev(`$('script').value=${JSON.stringify(script)};$('script').dispatchEvent(new Event('change'));$('count').value=${n};$('count').dispatchEvent(new Event('change'))`);
  await ev(`for(let i=0;i<300&&!${JSON.stringify(required)}.every(r=>draft.some(p=>p.role===r));i++)$('generate').click()`);
  assert.equal(await ev('!!setupDraft&&!$("start").disabled'),true);
  assert.equal(await ev(`${JSON.stringify(required)}.every(r=>draft.some(p=>p.role===r))`),true);
  await click('start');await wait(`S?.script===${JSON.stringify(script)}&&!$('setup').open&&!busy`);
 };
 const night=async()=>{
  for(let i=0;i<100;i++){
   const task=await ev("S.phase==='night'?taskList()[0]?.r:null");if(!task)return;
   if(task==='evilinfo'){await ev("document.querySelector('[data-deliver]:not([disabled])').click()");await wait('!busy');continue;}
   if(task==='notice'){await click('noticeDone');continue;}
   if(task==='klutz'){await click('klutzImmediateDone');continue;}
   await ev(`{const t=taskList()[0],n=needTargets(t.r);if(n){const ps=S.players.filter(p=>p.alive&&p.id!==t.p.id).slice(0,n);$('seatInput').value=ps.map(p=>p.seat).join(',');$('seatInput').dispatchEvent(new Event('input'));}}`);
   assert.equal(await ev("!!$('resolve')"),true);await click('resolve');
  }throw Error('night did not finish');
 };
 await start('ngj',6,['chambermaid']);assert.equal(await ev("taskList().some(t=>t.r==='evilinfo')"),false);
 await night();await click('dawn');if(await ev("$('resultDialog').open"))await click('resultClose');
 assert.equal(await ev("!!$('shoot')"),false);assert.equal(await ev("!!$('artistSend')"),true);
 await ev("document.querySelector('[data-history-player]').click();$('recordRole').value='chambermaid';$('recordRole').dispatchEvent(new Event('change'))");
 assert.equal(await ev("!!$('claimTarget1')&&!!$('claimValue')"),true);await ev("closePlayerHistory()");
 await start('pies',10,['cannibal','noble','marionette']);await night();await click('dawn');if(await ev("$('resultDialog').open"))await click('resultClose');
 await wait("document.querySelectorAll('#board img.avatar').length===S.players.length&&[...document.querySelectorAll('#board img.avatar')].every(i=>i.complete&&i.naturalWidth>0)");
 const desktop=await send('Page.captureScreenshot',{format:'png'});fs.writeFileSync(path.resolve(__dirname,'../../clocktower-extra-portraits-desktop.png'),Buffer.from(desktop.data,'base64'));
 await ev("{const p=S.players.find(p=>p.role==='noble');document.querySelector('[data-history-player=\"'+p.id+'\"]').click();$('recordRole').value='noble';$('recordRole').dispatchEvent(new Event('change'));}");
 assert.equal(await ev("!!$('claimTarget2')"),true);await click('recordInfo');assert.equal(await ev("currentGameEvents().some(e=>e.type==='information_claimed'&&e.payload.ability==='noble')"),true);await ev("closePlayerHistory()");
 await ev("$('nom').value=S.players.find(p=>p.alive&&p.alignment==='good'&&p.role!=='cannibal').id;$('target').value=S.players.find(p=>p.role==='marionette').id");await click('nominate');if(await ev("$('resultDialog').open"))await click('resultClose');
 for(let i=0;i<10;i++)await click('boardVoteYes');if(await ev("$('resultDialog').open"))await click('resultClose');
 await click('endday');if(await ev("$('resultDialog').open"))await click('resultClose');
 assert.equal(await ev('taskList()[0].r'),'cannibal_meal');assert.equal(await ev("!!$('copyPlayerInformation')"),false);
 await ev("$('infoChoice').value='poison:fortune';$('infoChoice').dispatchEvent(new Event('change'))");await click('resolve');
 assert.equal(await ev("S.players.find(p=>p.role==='cannibal').cannibalPoisoned"),true);
 await click('analysisOpen');assert.equal(await ev("$('analysisDialog').open"),true);await click('analysisClose');
 const before=await ev('JSON.stringify(S)');await click('new');await ev("$('script').value='strings';$('script').dispatchEvent(new Event('change'));$('count').value=11;$('count').dispatchEvent(new Event('change'))");
 assert.equal(await ev("setupDraft===null&&$('start').disabled&&!!$('setupError').textContent"),true);await click('cancel');assert.equal(await ev('JSON.stringify(S)'),before);
 await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});await click('new');await ev("$('script').value='ngj';$('script').dispatchEvent(new Event('change'))");
 assert.equal(await ev("$('count').value"),'6');assert.equal(await ev("$('setup').scrollWidth<=$('setup').clientWidth+2"),true);
 const screenshot=await send('Page.captureScreenshot',{format:'png'});fs.writeFileSync(path.resolve(__dirname,'../../clocktower-extra-setup-mobile.png'),Buffer.from(screenshot.data,'base64'));
 await click('cancel');assert.deepEqual(errors,[]);
 console.log('PASS browser: four full-resolution portraits, five role boards, new scripts, six-player SOP, role-dependent records, voting, Cannibal private decision, analysis, invalid-count guard, mobile setup; zero JS exceptions.');ws.close();
})().catch(e=>{console.error(e);process.exit(1);});
