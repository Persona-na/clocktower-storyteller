const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const elements=new Map(),ctx={console,structuredClone,setTimeout,URL,Blob,confirm:()=>true,prompt:()=>'',fetch:()=>new Promise(()=>{}),document:{getElementById:id=>{if(!elements.has(id))elements.set(id,{});return elements.get(id)}}};
vm.createContext(ctx);
for(const f of ['catalog','rules','sv-rules','sv-ui','extra-rules','extra-ui','app'])vm.runInContext(fs.readFileSync(__dirname+'/public/'+f+'.js','utf8'),ctx);
const run=s=>vm.runInContext(s,ctx),json=s=>JSON.parse(run(`JSON.stringify(${s})`));
function fixture(script,roles,round=1,phase='night'){
 ctx.input={script,roles,round,phase};
 run(`S={script:input.script,revision:0,seq:0,startedSeq:1,round:input.round,phase:input.phase,players:input.roles.map((r,i)=>({id:'p'+(i+1),seat:i+1,role:r,shown:r,alignment:/[md]/.test(R[r][1])?'evil':'good',alive:true,vote:true,used:false})),effects:[],events:[],done:[],pending:[],nominations:[],currentVote:null,red:'p2',bluffs:input.roles.length>=7?['mayor','recluse','butler']:[]};event('game_started',{script:S.script,players:structuredClone(S.players),rules:'extra-synthetic-v1'})`);
}
function resolve(r,ids=[],value){ctx.ids=ids;ctx.value=value;run(`{const t=taskList()[0];if(t?.r!==${JSON.stringify(r)})throw Error('Expected ${r}, got '+t?.r);const opts=informationOptions(t,ids);resolveNight(t,ids,value===undefined?opts[0]:opts.find(c=>c.value===value));}`);}
function notices(){run(`while(taskList()[0]?.r==='notice'){const t=taskList()[0];event('information_delivered',{recipient:t.p.id,content:playerNoticeText(t.pending)});S.pending=S.pending.filter(q=>q.id!==t.key);}`);}
for(const script of ['ngj','strings','pies']){
 const [min,max]=json(`[SCRIPTS.${script}.min,SCRIPTS.${script}.max]`);
 for(let n=min;n<=max;n++)for(let k=0;k<300;k++){
  ctx.input={script,n};run(`{const g=randomSetup(input.n,Math.random,input.script);if(setupError(g.players,g.script))throw Error(setupError(g.players,g.script));if(g.players.length!==input.n)throw Error('count');if(g.bluffs.length!==(input.n<7?0:3))throw Error('bluffs');if(g.bluffs.some(r=>g.players.some(p=>p.role===r||p.shown===r)))throw Error('bluff collision');if(input.script==='ngj'&&g.players.filter(p=>R[p.role][1]==='o').length!==(g.players.some(p=>p.role==='baron')?2:1))throw Error('Baron cap');}`);
 }
}
run(`for(let k=0;k<300;k++){const g=randomSetup(6);if(setupError(g.players))throw Error(setupError(g.players));if(g.bluffs.length)throw Error('6-player bluffs')}`);
assert.throws(()=>run("randomSetup(7,Math.random,'ngj')"));assert.throws(()=>run("randomSetup(6,Math.random,'strings')"));assert.throws(()=>run("randomSetup(11,Math.random,'pies')"));
console.log('PASS curated setup: 2700 new-script boards + 300 six-player TB; legal counts, capped Baron, distinct shown tokens, Marionette adjacency, bluffs, and range rejection');

fixture('ngj',['investigator','empath','chambermaid','klutz','scarlet','imp']);
assert.deepEqual(json('taskList().map(t=>t.r)'),['investigator','empath','chambermaid']);assert.equal(run('evilMessages().length'),0);
resolve('investigator');resolve('empath');
assert.deepEqual(json("informationOptions(taskList()[0],['p1','p6']).map(c=>c.value)"),['1']);
assert.deepEqual(json("informationOptions(taskList()[0],['p4','p6']).map(c=>c.value)"),['0']);
assert.throws(()=>resolve('chambermaid',['p1','p3']));run("S.players[0].alive=false");assert.throws(()=>resolve('chambermaid',['p1','p2']));run("S.players[0].alive=true");resolve('chambermaid',['p1','p2'],'2');assert.equal(run('taskList().length'),0);
fixture('ngj',['drunk','chambermaid','artist','klutz','baron','imp']);run("S.players[0].shown='clockmaker'");resolve('clockmaker');assert.deepEqual(json("informationOptions(taskList()[0],['p1','p6']).map(c=>c.value)"),['1']);
fixture('ngj',['drunk','clockmaker','artist','klutz','scarlet','imp']);run("S.players[0].shown='chambermaid'");resolve('clockmaker');assert.deepEqual(json("informationOptions(taskList()[0],['p2','p6']).map(c=>c.value)"),['0','1','2']);
fixture('ngj',['sage','empath','chambermaid','klutz','baron','imp'],2);resolve('imp',['p1']);resolve('sage');assert.equal(run("S.events.find(e=>e.type==='information_delivered'&&e.payload.ability==='sage').payload.value.includes('p6')"),true);
fixture('ngj',['sage','empath','chambermaid','klutz','baron','imp'],1,'day');run("execute(S.players[0]);toNight()");assert.equal(run("taskList().some(t=>t.r==='sage')"),false);
fixture('ngj',['artist','empath','chambermaid','klutz','baron','imp']);run("extraArtist(S.players[0],'1加1等于2吗','yes','yes')");assert.equal(run('S.players[0].used'),true);assert.equal(run('pendingResult.copyText'),'是');
fixture('ngj',['drunk','empath','chambermaid','klutz','baron','imp']);run("S.players[0].shown='artist';extraArtist(S.players[0],'1加1等于2吗','yes','no')");assert.equal(run('pendingResult.copyText'),'否');
console.log('PASS No Greater Joy: exact night order, no evil info, real wake counting (including Drunk), target rejection, Sage demon death only, Artist real/fake responses');

fixture('strings',['marionette','imp','poisoner','empath','chef','soldier','saint','monk','slayer'],1);run("S.players[0].shown='fortune'");
assert.deepEqual(json('evilMessages().map(m=>m.recipient)'),['p2','p3']);assert.equal(run("evilMessages().find(m=>m.recipient==='p3').text.includes('1号')"),false);
run("deliverEvil('p2');deliverEvil('p3')");assert.equal(run('taskList()[0].r'),'marionette');resolve('marionette');assert.equal(run("S.events.at(-2).payload.recipient"),'p2');
resolve('poisoner',['p4']);resolve('chef');resolve('empath');
assert.deepEqual(json("informationOptions(taskList()[0],['p2','p3']).map(c=>c.value)"),['no','yes']);resolve('fortune',['p2','p3'],'no');
fixture('strings',['marionette','imp','poisoner','empath','chef','soldier','saint','monk','slayer'],1,'day');run("S.players[0].shown='slayer';extraShoot(S.players[0],S.players[1])");assert.equal(run('S.players[1].alive'),true);
run("die(S.players[1],'imp_self')");assert.equal(run('S.players[0].role'),'imp');assert.equal(run('S.players[0].shown'),'imp');notices();assert.equal(run("taskList().some(t=>t.r==='imp')"),false);
console.log('PASS Marionette: no self/other-minion reveal, separate Demon notice, false information, powerless apparent ability, Imp succession and no double attack');

fixture('pies',['noble','cannibal','empath','chef','fortune','soldier','poisoner','baron','imp']);
run("S.done.push('evilinfo','poisoner:p7:0','chef:p4:0','empath:p3:0','fortune:p5:0')");
for(const c of json('informationOptions(taskList()[0])')){assert.equal(c.value.split(':').filter(id=>['p7','p8','p9'].includes(id)).length,1);}
run("S.effects.push({kind:'poison',source:'p7',target:'p1'})");assert.equal(run('informationOptions(taskList()[0]).length'),84);
fixture('pies',['noble','cannibal','empath','chef','fortune','soldier','poisoner','baron','imp'],1,'day');
run("execute(S.players[0]);toNight()");resolve('cannibal_meal',[],'real');resolve('poisoner',['p6']);
assert.equal(run("S.players[1].gained"),'noble');assert.equal(run("taskList().filter(t=>t.r==='noble').length"),1);
run("S.done.push(...taskList().filter(t=>t.r!=='noble').map(t=>t.key))");resolve('noble');assert.equal(run("taskList().some(t=>t.r==='noble')"),false);
run("S.phase='day';execute(S.players[0])");assert.equal(run('S.pending.length'),0);assert.equal(run('S.players[1].gained'),'noble');
run("execute(S.players[6]);toNight()");resolve('cannibal_meal',[],'poison:empath');assert.equal(run('poison(S.players[1])'),true);assert.deepEqual(json("informationOptions({r:'empath',p:S.players[1]}).map(c=>c.value)"),['0','1','2']);
run("S.phase='day';execute(S.players[3]);toNight()");resolve('cannibal_meal',[],'real');assert.equal(run('S.players[1].gained'),'chef');assert.equal(run('poison(S.players[1])'),false);
fixture('pies',['butler','cannibal','slayer','virgin','raven','monk','poisoner','baron','imp'],1,'day');
run("execute(S.players[0]);toNight()");resolve('cannibal_meal',[],'real');assert.equal(run("taskList()[0].pending.text.includes('管家')"),true);notices();
run("S.phase='day';execute(S.players[2]);toNight()");resolve('cannibal_meal',[],'real');assert.equal(run('S.pending.length'),0);run("extraShoot(S.players[1],S.players[5])");assert.equal(run('S.players[1].gainedUsed'),true);
fixture('pies',['raven','cannibal','empath','chef','fortune','soldier','poisoner','baron','imp'],1,'day');run("execute(S.players[0]);toNight()");resolve('cannibal_meal',[],'real');resolve('poisoner',['p6']);resolve('imp',['p2']);assert.equal(run('taskList()[0].r'),'raven');resolve('raven',['p9'],'imp');
fixture('pies',['drunk','cannibal','empath','chef','fortune','soldier','poisoner','baron','imp'],1,'day');run("S.players[0].shown='noble';execute(S.players[0]);toNight()");resolve('cannibal_meal',[],'real');assert.equal(run('poison(S.players[1])'),true);assert.equal(run("apparentAbility(S.players[1],'noble')"),true);
fixture('pies',['spy','cannibal','empath','chef','fortune','soldier','poisoner','saint','imp'],1,'day');run("execute(S.players[0]);toNight()");resolve('cannibal_meal',[],'register:soldier');assert.equal(run('poison(S.players[1])'),false);assert.equal(run('tbDemonProtected(S.players[1])'),true);
fixture('pies',['virgin','cannibal','empath','chef','fortune','soldier','poisoner','baron','imp'],1,'day');run("execute(S.players[0]);toNight()");resolve('cannibal_meal',[],'real');run("S.phase='day';S.nominations=[];extraNominate('p3','p2')");assert.equal(run('S.players[2].alive'),false);assert.equal(run('S.phase'),'night');
console.log('PASS Noble/Cannibal: exactly-one triples, poison freedom, one-time inherited info, corpse exclusion, evil poisoning/recovery, Butler jinx notice, fresh Slayer/Virgin, dead Raven, Drunk and Spy inheritance');

// End-to-end synthetic games exercise both the ordinary and inherited night queues.
let completed=0;
for(const script of ['ngj','strings','pies'])for(let k=0;k<60;k++){
 ctx.input={script,n:script==='ngj'?6:7+k%4};run(`{const g=randomSetup(input.n,Math.random,input.script);S={...g,revision:0,startedSeq:1,seq:0,round:1,phase:'night',events:[],done:[],pending:[],effects:[],nominations:[],currentVote:null};event('game_started',{script:S.script,players:structuredClone(S.players),rules:'extra-synthetic-v1'})}`);
 for(let round=0;round<18&&run("S.phase!=='ended'");round++){
  for(let count=0;count<120&&run("S.phase==='night'&&taskList().length>0");count++){
   const t=json('taskList()[0]');
   if(t.r==='notice'){notices();continue;}
   if(t.r==='evilinfo'){run('for(const m of evilMessages())deliverEvil(m.recipient)');continue;}
   if(t.r==='klutz'){run(`resolveKlutz(taskList()[0].pending,S.players.find(p=>p.alive&&p.alignment==='good')||S.players.find(p=>p.alive))`);continue;}
   const ids=json(`S.players.filter(p=>p.id!==${JSON.stringify(t.p?.id)}&&p.alive).slice(0,extraTargets(${JSON.stringify(t.r)})).map(p=>p.id)`);
   resolve(t.r,ids);
  }
  if(run("S.phase==='ended'"))break;
  assert.equal(run('taskList().length'),0,'night queue stalled');
  run("S.phase='day';S.nominations=[];S.executed=false;for(const q of S.pending)if(q.kind==='klutz')q.knownDead=true;clearDawnEffects();event('phase_changed',{to:'day'})");
  run(`for(const q of [...S.pending].filter(q=>q.kind==='klutz')){if(S.phase==='ended')break;resolveKlutz(q,S.players.find(p=>p.alive&&p.alignment==='good')||S.players.find(p=>p.alive))}`);
  if(run("S.phase==='ended'"))break;
  run("execute(S.players.find(p=>p.alive&&isDemon(p)));toNight()");
 }
 assert.equal(run('S.phase'),'ended');completed++;
}
console.log(`PASS ${completed} complete synthetic games across 6–10 players: no stuck night, role-change notices, triggered deaths, succession, and wins`);

const discussion=require('./public/analysis-engine.js').create(json('({roles:R,scripts:SCRIPTS})'));
const publicLogic=require('./public/conflict-engine.js').create({...json('({roles:R,scripts:SCRIPTS,counts:COUNTS})'),setupCounts:(n,d,b,script)=>run(`setupCounts(${n},${JSON.stringify(d)},${b},${JSON.stringify(script)})`),discussion});
fixture('ngj',['investigator','empath','chambermaid','klutz','scarlet','imp']);
let claim=discussion.validateClaim(json('S'),{speaker:'p3',ability:'chambermaid',targets:['p1','p6'],value:'1'});assert.match(discussion.format(claim,json('S.players')),/1人/);
fixture('strings',['marionette','imp','empath','chef','soldier','slayer','saint']);run("S.players[0].shown='fortune';S.events[0].payload.players[0].shown='fortune'");assert.equal(discussion.project(json('S'),{viewer:'p1'}).roleClaims.p1.role,'fortune');
run("event('player_claimed',{speaker:'p1',claimedRole:'fortune'});event('information_claimed',{speaker:'p1',ability:'fortune',targets:['p2','p3'],value:'no',aboutRound:1,aboutPhase:'night'})");
assert.notEqual(publicLogic.analyse(json('S')).search.status,'unknown');
fixture('pies',['noble','cannibal','empath','chef','fortune','soldier','poisoner','baron','imp']);claim=discussion.validateClaim(json('S'),{speaker:'p1',ability:'noble',targets:['p2','p3','p9']});assert.match(discussion.format(claim,json('S.players')),/恰好一人/);
console.log('PASS public records: structured Chambermaid/Noble, Marionette private view uses shown identity, expanded setup constraints compile');
