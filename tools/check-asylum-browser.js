// Uses only :8791 temporary database and :9235 isolated headless Chrome.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
(async()=>{
 const pages=await(await fetch('http://127.0.0.1:9235/json/list')).json();const page=pages.find(p=>p.type==='page'&&p.url.startsWith('http://127.0.0.1:8791/'));assert.ok(page,'isolated test page required');
 const ws=new WebSocket(page.webSocketDebuggerUrl);await new Promise((ok,no)=>{ws.onopen=ok;ws.onerror=no;});
 let serial=0;const pending=new Map(),errors=[];const send=(method,params={})=>new Promise((ok,no)=>{const id=++serial;pending.set(id,{ok,no});ws.send(JSON.stringify({id,method,params}))});
 ws.onmessage=({data})=>{const m=JSON.parse(data);if(m.id){const p=pending.get(m.id);pending.delete(m.id);m.error?p.no(Error(m.error.message)):p.ok(m.result)}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);else if(m.method==='Page.javascriptDialogOpening')send('Page.handleJavaScriptDialog',{accept:true});};
 const ev=async expression=>{const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value;};
 const wait=async expression=>{for(let i=0;i<100;i++){if(await ev(expression))return;await new Promise(r=>setTimeout(r,60));}throw Error('Timeout '+expression);};
 const close=()=>ev("if($('resultDialog').open)$('resultDialog').close()");
 const click=async id=>{assert.equal(await ev(`!!$('${id}')`),true,'button '+id);await ev(`$('${id}').click()`);await wait('!busy');await close();};
 const set=async(id,value)=>ev(`$('${id}').value=${JSON.stringify(value)};$('${id}').dispatchEvent(new Event('input'));$('${id}').dispatchEvent(new Event('change'))`);
 await send('Runtime.enable');await send('Page.enable');await send('Page.reload',{ignoreCache:true});await wait("typeof asylumNightPanel==='function'&&typeof S!=='undefined'&&!!$('new').onclick");
 await click('new');await set('script','asylum');await set('count','8');assert.equal(await ev('draft.length'),8);await click('start');assert.equal(await ev('S.script'),'asylum');assert.equal(await ev("$('analysisOpen').hidden"),true);
 const fixture=async(roles,round=1,phase='day')=>{await ev(`(async()=>{const old=S;S={script:'asylum',revision:old.revision,seq:old.seq,events:old.events,startedSeq:old.seq+1,round:${round},phase:${JSON.stringify(phase)},players:${JSON.stringify(roles)}.map((r,i)=>({id:'p'+(i+1),seat:i+1,role:r,shown:r==='doll'?'noble':['lunatic','hermit'].includes(r)?'pukka':r,alignment:/[md]/.test(R[r][1])?'evil':'good',alive:true,vote:true,version:0,firstDay:1})),effects:[],done:[],pending:[],nominations:[],currentVote:null,bluffs:['noble','raven','pixie']};await act(()=>{asylumInitialize();event('game_started',{script:'asylum',players:structuredClone(S.players)})})})()`);await close();};
 await fixture(['juggler','bard','paperboy','snowman','hermit','innkeeper','exorcist','mastermind','imp']);
 await set('bardActor','p2');await set('bardTargets','1,4');await click('bardSave');assert.equal(await ev('poison(S.players[0])'),true);
 await set('juggleActor','p1');await set('juggleSeat0','p9');await set('juggleRole0','imp');await click('juggleSave');assert.equal(await ev('S.players[0].juggle.guesses.length'),1);assert.equal(await ev("pendingResult.copyText.includes('正确')"),false);
 await set('newsText','当前有九名存活玩家。');await click('newsSave');assert.equal(await ev('pendingResult.copyText'),'当前有九名存活玩家。');await click('newsPublish');assert.equal(await ev('S.players[2].news.public'),true);
 await set('newsActor','p9');await set('newsText','有人目击到雪人。');await click('newsSave');await click('newsPublish');assert.equal(await ev('S.players[8].news.public'),true);
 await set('snowActor','p9');await set('snowTarget','p4');await click('snowSave');assert.equal(await ev('S.asylum.snowRedirect.target'),'p4');assert.equal(await ev("pendingResult.copyText.includes('猜中')"),false);
 await set('wardRecipient','p9');await set('wardText','5号认为自己是普卡。');await click('wardSend');assert.equal(await ev('S.events.at(-1).payload.content'),'5号认为自己是普卡。');
 // Nomination and sequential voting, including state persistence, then an undo round trip.
 await set('nom','p2');await set('target','p9');await click('nominate');for(let i=0;i<9;i++)await click('boardVoteYes');await click('endday');assert.equal(await ev('S.players[3].alive'),false);assert.equal(await ev('S.players[8].alive'),true);assert.equal(await ev('S.phase'),'night');
 const state=await ev('JSON.stringify(S)');await send('Page.reload',{ignoreCache:true});await wait("typeof S!=='undefined'&&S?.phase==='night'&&!busy");assert.equal(await ev('JSON.stringify(S)'),state);await click('undo');assert.equal(await ev('S.players[3].alive'),true);assert.equal(await ev('S.phase'),'day');
 // Complete a whole rendered night: Lunatic setup/report, recipient cards, Pukka poison, fake Noble.
 await fixture(['magician','lunatic','pixie','paperboy','balloonist','raven','doll','pukka'],1,'night');
 for(let n=0;n<50&&await ev("S.phase==='night'&&taskList().length>0");n++){
  const r=await ev('taskList()[0].r');
  if(r==='lunatic_setup'){await set('lunaticMinions','1');await click('lunaticPreview');assert.match(await ev("$('lunaticMessage').textContent"),/你的角色是普卡/);}
  else if(await ev("!!$('seatInput')")){const seats=await ev("S.players.filter(p=>p.id!==taskList()[0].p.id).slice(0,needTargets(taskList()[0].r)).map(p=>p.seat).join(',')");await set('seatInput',seats);}
  if(['demoninfo','as_lunatic_report','noble','pixie','balloonist'].includes(r)){assert.equal(await ev("!!$('copyPlayerInformation')"),true);assert.ok(await ev("$('playerInformationMessage').textContent.length>0"));assert.equal(await ev("$('playerInformationMessage').textContent.includes('仅说书人')"),false);}
  const before=await ev('S.seq');await click('resolve');assert.ok(await ev('S.seq')>before,'resolution stalled '+r);
 }
 assert.equal(await ev('taskList().length'),0);await click('dawn');assert.equal(await ev('S.phase'),'day');assert.equal(await ev("!!$('copyDawn')"),true);
 await wait("[...document.querySelectorAll('#board img')].every(i=>i.complete&&i.naturalWidth>0)");assert.equal(await ev("$('analysisOpen').hidden"),true);
 await ev("document.querySelector('[data-history-player]').click()");assert.equal(await ev("$('playerHistory').hidden"),false);await ev('closePlayerHistory()');
 const desktop=await send('Page.captureScreenshot',{format:'png'});fs.writeFileSync('/private/tmp/clocktower-asylum-desktop.png',Buffer.from(desktop.data,'base64'));
 await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});await click('new');await set('script','asylum');await set('count','10');assert.equal(await ev("$('start').disabled"),true);await set('count','9');assert.equal(await ev('draft.length'),9);assert.equal(await ev("$('setup').scrollWidth<=$('setup').clientWidth+2"),true);await click('cancel');
 await send('Emulation.clearDeviceMetricsOverride');assert.deepEqual(errors,[]);console.log('PASS isolated browser: setup, every daytime action, private messages, sequential votes, Snowman execution, undo/reload, full night, history, token images, mobile and disabled control analysis; zero JS exceptions.');ws.close();
})().catch(e=>{console.error(e);process.exit(1)});
