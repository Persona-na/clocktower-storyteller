const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const elements=new Map();const ctx={console,structuredClone,setTimeout,URL,Blob,confirm:()=>true,prompt:()=>'',fetch:()=>new Promise(()=>{}),document:{getElementById:id=>{if(!elements.has(id))elements.set(id,{});return elements.get(id)}}};vm.createContext(ctx);
for(const f of ['catalog','rules','sv-rules','sv-ui','extra-rules','extra-ui','asylum-rules','asylum-ui','app'])vm.runInContext(fs.readFileSync(path.join(__dirname,'public',f+'.js'),'utf8'),ctx,{filename:f+'.js'});
const run=s=>vm.runInContext(s,ctx),json=s=>JSON.parse(run(`JSON.stringify(${s})`));
const author=JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures/asylum-v1.1.1.json'),'utf8'));
const aliases={'隐士':'hermit'};const roleMap=json('Object.fromEntries(Object.entries(R).map(([k,v])=>[v[0],k]))');
assert.equal(run('SCRIPTS.asylum.version'),'1.1.1');
assert.deepEqual(json('SCRIPTS.asylum.roles'),author.filter(r=>r.team&&r.team!=='fabled').map(r=>aliases[r.name]||roleMap[r.name]));
for(const [source,target] of [['firstNight','first'],['otherNight','other']]){
 const order=author.filter(r=>r[source]>0).sort((a,b)=>a[source]-b[source]).map(r=>aliases[r.name]||roleMap[r.name]);
 assert.deepEqual(json(`SCRIPTS.asylum.${target}.filter(r=>!['minioninfo','demoninfo'].includes(r))`),order);
}
console.log('PASS author v1.1.1: 19 roles and both printed night orders');
function fixture(roles,round=1,phase='night'){
 ctx.input={roles,round,phase};run(`S={script:'asylum',round:input.round,phase:input.phase,revision:0,seq:0,startedSeq:1,events:[],effects:[],pending:[],done:[],nominations:[],currentVote:null,bluffs:['paperboy','bard','balloonist'],players:input.roles.map((r,i)=>({id:'p'+(i+1),seat:i+1,role:r,shown:['lunatic','hermit'].includes(r)?'imp':r,alignment:/[md]/.test(R[r][1])?'evil':'good',alive:true,vote:true,used:false,version:0,firstDay:1})),nightCursor:0};asylumInitialize();event('game_started',{players:structuredClone(S.players),script:S.script});pendingResult=null;`);
}
function focus(r,seat){ctx.wantedTask={r,seat};run(`{const wanted=taskList().find(t=>t.r===wantedTask.r&&(!wantedTask.seat||t.p.seat===wantedTask.seat));if(!wanted)throw Error('Missing task '+JSON.stringify(wanted));for(const t of taskList()){if(t.key===wanted.key)break;if(t.pending)throw Error('Pending before focus '+t.r);S.done.push(t.key);}}`);}
function resolve(r,ids=[],value){ctx.action={r,ids,value};return run(`{const t=taskList()[0];if(t?.r!==action.r)throw Error('Expected '+action.r+', got '+t?.r);const opts=informationOptions(t,action.ids);const choice=action.value===undefined?opts[0]:opts.find(c=>c.value===action.value);resolveNight(t,action.ids,choice);}`);}
function clearNotices(){while(run("taskList()[0]?.r==='notice'"))resolve('notice');}
function nextNight(){run("S.phase='day';S.pending=[];S.executed=true;toNight()");}
let seed=1234567;ctx.seeded=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296;};
for(let n=7;n<=9;n++)for(let k=0;k<600;k++){ctx.n=n;run(`{const g=randomSetup(n,seeded,'asylum');if(setupError(g.players,g.script))throw Error(setupError(g.players,g.script));if(g.players.length!==n||g.bluffs.length!==3||g.bluffs.includes('lunatic'))throw Error('count');if(g.bluffs.some(r=>g.players.some(p=>p.role===r||p.shown===r)))throw Error('bluff conflict');}`);}
assert.throws(()=>run("randomSetup(6,Math.random,'asylum')"));assert.throws(()=>run("randomSetup(10,Math.random,'asylum')"));
fixture(['doll','imp','noble','pixie','bard','raven','magician']);run("S.players[0].shown='paperboy'");assert.equal(run('setupError(S.players,S.script)'),'');run("[S.players[0],S.players[3]]=[S.players[3],S.players[0]]");assert.match(run('setupError(S.players,S.script)'),/相邻/);
console.log('PASS 1800 deterministic 7–9 player setups, ranges, counts, bluffs and Doll adjacency');
fixture(['noble','magician','lunatic','paperboy','raven','mastermind','pukka']);
assert.equal(run('taskList()[0].r'),'minioninfo');assert.match(run('informationOptions(taskList()[0])[0].label'),/恶魔：2号、7号/);resolve('minioninfo');
run("asylumLunaticSetup(S.players[2],'pukka',['p1'],['pixie','bard','exorcist'],['p4'])");resolve('lunatic_attack',['p1']);assert.equal(run('S.effects.length'),0);assert.equal(run('taskList()[0].r'),'as_lunatic_report');assert.equal(run('taskList()[0].p.id'),'p7');resolve('as_lunatic_report');assert.equal(run('taskList()[0].r'),'demoninfo');assert.match(run('informationOptions(taskList()[0])[0].label'),/爪牙：2号、6号/);resolve('demoninfo');resolve('pukka',['p1']);assert.equal(run('poison(S.players[0])'),true);
fixture(['doll','imp','noble','magician','paperboy','raven','bard']);run("S.players[0].shown='pixie'");assert.equal(run('taskList()[0].r'),'demoninfo');assert.match(run('informationOptions(taskList()[0])[0].label'),/爪牙：1号、4号/);assert.equal(run("taskList().some(t=>t.r==='minioninfo')"),false);
fixture(['hermit','imp','noble','magician','paperboy','raven','mastermind']);assert.equal(run("hasAbility(S.players[0],'lunatic')&&hasAbility(S.players[0],'snowman')"),true);assert.equal(run('role(S.players[0])'),'imp');
fixture(['noble','pixie','bard','innkeeper','raven','mastermind','imp']);resolve('minioninfo');assert.equal(run('S.events.at(-1).payload.effective'),undefined);
console.log('PASS separate evil/Lunatic messages, Magician, concealed Doll and Hermit abilities');
fixture(['raven','innkeeper','exorcist','noble','bard','doll','pukka']);run("S.players[5].shown='paperboy'");focus('pukka');resolve('pukka',['p1']);nextNight();focus('pukka');resolve('pukka',['p4']);assert.equal(run('S.players[0].alive'),false);assert.equal(run('poison(S.players[0])'),true);assert.equal(run('taskList()[0].r'),'raven');assert.equal(run("informationOptions(taskList()[0],['p7']).length"),19);resolve('raven',['p7'],'noble');assert.equal(run('poison(S.players[0])'),false);
fixture(['raven','innkeeper','exorcist','noble','bard','mastermind','pukka']);focus('pukka');resolve('pukka',['p1']);nextNight();resolve('innkeeper',['p1','p4'],'p4');resolve('exorcist',['p7']);clearNotices();assert.equal(run('taskList()[0].r'),'pukka_delayed');resolve('pukka_delayed');assert.equal(run('S.players[0].alive'),true);assert.equal(run('poison(S.players[0])'),false);assert.equal(run('S.effects.some(e=>e.kind==="as_pukka")'),false);
nextNight();focus('exorcist');assert.throws(()=>resolve('exorcist',['p7']));
fixture(['raven','innkeeper','exorcist','noble','bard','mastermind','pukka']);focus('pukka');resolve('pukka',['p4']);nextNight();resolve('innkeeper',['p7','p2'],'p7');resolve('exorcist',['p1']);resolve('pukka',['p1']);assert.equal(run('S.players[3].alive'),true);assert.equal(run("S.effects.filter(e=>e.kind==='as_pukka').length"),1);assert.equal(run('poison(S.players[3])'),false);nextNight();focus('pukka');assert.equal(run('poison(S.players[3])'),true);resolve('pukka',['p1']);assert.equal(run('S.players[3].alive'),false);
fixture(['raven','innkeeper','exorcist','noble','bard','mastermind','pukka']);focus('pukka');resolve('pukka',['p4']);nextNight();resolve('innkeeper',['p4','p1'],'p1');focus('pukka');resolve('pukka',['p4']);assert.equal(run('S.players[3].alive'),true);assert.equal(run('poison(S.players[3])'),true);
fixture(['raven','innkeeper','exorcist','noble','bard','mastermind','pukka']);focus('pukka');resolve('pukka',['p7']);assert.equal(run('poison(S.players[6])'),true);nextNight();focus('pukka');resolve('pukka',['p1']);assert.equal(run('poison(S.players[0])'),false);assert.equal(run('S.players[6].alive'),true);
console.log('PASS Pukka first night, poison timing, Raven death information, protection, Exorcist, intoxication recovery, repeated target and self-poison');
fixture(['doll','pukka','noble','paperboy','raven','bard','innkeeper']);run("S.players[0].shown='pixie'");focus('pukka');resolve('pukka',['p1']);nextNight();focus('pukka');resolve('pukka',['p4']);assert.equal(run('taskList()[0].r'),'as_doll');resolve('as_doll',['p3'],'noble');assert.equal(run('S.players[2].role'),'doll');assert.equal(run('S.players[2].alignment'),'good');assert.equal(run('S.asylum.dollCreatedNight'),2);assert.equal(run("S.pending.some(q=>q.kind==='notice')"),false);
fixture(['doll','imp','noble','paperboy','raven','bard','innkeeper'],2);run("S.players[0].shown='pixie';S.players[2].asStarts={[asylumKey('noble',S.players[2])]:true}");focus('imp');resolve('imp',['p1']);resolve('as_doll',['p3'],'noble');assert.equal(run("taskList().some(t=>t.r==='noble'&&t.p.id==='p3')"),false);
fixture(['doll','imp','noble','paperboy','raven','bard','innkeeper'],2);run("S.players[0].shown='pixie';S.players[0].alignment='good'");focus('imp');resolve('imp',['p2'],'p1');clearNotices();assert.equal(run('S.players[0].role'),'imp');assert.equal(run('S.players[0].alignment'),'good');assert.equal(run("taskList().some(t=>t.r==='imp')"),false);
console.log('PASS Doll jinx, transfer, alignment preservation, no repeat starting info and good Imp succession');
fixture(['pixie','noble','balloonist','innkeeper','raven','mastermind','imp']);focus('pixie');resolve('pixie',[],'noble');run("S.phase='day';execute(S.players[1])");assert.equal(run('taskList()[0].r'),'as_pixie_gain');resolve('as_pixie_gain',[],'yes');assert.equal(run('S.players[0].gained'),'noble');assert.equal(run('S.players[0].role'),'pixie');assert.equal(run('S.players[0].firstDay'),2);run('toNight()');focus('noble');resolve('noble');assert.equal(run("taskList().some(t=>t.r==='pixie')"),false);assert.equal(run("taskList().some(t=>t.r==='noble')"),false);
fixture(['pixie','noble','balloonist','innkeeper','raven','xaan','pukka']);run("S.effects.push({kind:'as_pukka',source:'p7',target:'p1'})");focus('pixie');resolve('pixie',[],'paperboy');resolve('as_pixie_anchor',['p2']);run("S.phase='day';execute(S.players[1])");resolve('as_pixie_gain',[],'yes');assert.equal(run('S.players[0].gained'),undefined);assert.equal(run('S.players[0].simulatedGained'),'paperboy');run('S.effects=[]');assert.equal(run("asylumApparent(S.players[0],'paperboy')"),false);
console.log('PASS Pixie madness, original character inheritance, gain timing, simulated binding and recovery');
fixture(['noble','pixie','bard','innkeeper','lunatic','hermit','xaan','pukka'],2);resolve('xaan');assert.equal(run('S.asylum.initialOutsiders'),2);assert.equal(run('poison(S.players[0])'),true);assert.equal(run('poison(S.players[4])'),false);run("S.phase='day';clearDawnEffects()");assert.equal(run('poison(S.players[0])'),true);run("S.executed=true;toNight()");assert.equal(run('poison(S.players[0])'),false);
fixture(['noble','pixie','bard','innkeeper','raven','xaan','imp']);assert.equal(run("taskList().some(t=>t.r==='xaan')"),false);
fixture(['bard','noble','balloonist','innkeeper','raven','mastermind','imp'],1,'day');run("asylumBard(S.players[0],['p2','p6']);asylumDie(S.players[1],'execution')");assert.equal(run('poison(S.players[1])'),true);run('S.executed=true;toNight()');focus('bard');assert.deepEqual(json('informationOptions(taskList()[0]).map(c=>c.value)'),['1']);resolve('bard');run("S.phase='day';asylumBard(S.players[0],['p1','p3'])");assert.equal(run('poison(S.players[0])'),true);assert.equal(run('poison(S.players[2])'),false);assert.throws(()=>run('asylumBard(S.players[0],[])'));
fixture(['paperboy','juggler','balloonist','innkeeper','raven','mastermind','imp'],1,'day');run("asylumSaveNews(S.players[0],'当前有七名存活玩家。',true)");assert.equal(run('pendingResult.copyText'),'当前有七名存活玩家。');run("asylumPublishNews(S.players[0]);asylumJuggle(S.players[1],[{player:'p3',role:'balloonist'}]);S.players[2].role='doll';S.players[2].shown='balloonist';S.executed=true;toNight()");focus('juggler');assert.deepEqual(json('informationOptions(taskList()[0]).map(c=>c.value)'),['1']);resolve('juggler');resolve('paperboy',[],'yes');
fixture(['balloonist','noble','bard','innkeeper','raven','mastermind','imp']);focus('balloonist');resolve('balloonist',[],'p2');nextNight();run("S.players[1].role='doll';S.players[1].shown='noble'");focus('balloonist');assert.equal(run("informationOptions(taskList()[0]).some(c=>c.value==='p6')"),false);assert.equal(run("informationOptions(taskList()[0]).some(c=>c.value==='p1')"),true);
console.log('PASS Xaan fixed count/expiry, Bard targets/self-drunk, news publication, Juggler snapshot and Balloonist types');
fixture(['martyra','noble','bard','innkeeper','raven','doll','imp'],1,'day');run("S.players[5].shown='pixie';execute(S.players[5]);toNight()");assert.equal(run('taskList()[0].r'),'martyra');resolve('martyra');assert.equal(run('S.players[0].alive'),false);assert.equal(run('poison(S.players[6])'),true);focus('imp');resolve('imp',['p2']);assert.equal(run('S.players[1].alive'),true);run("S.phase='day';S.executed=true;toNight()");assert.equal(run('poison(S.players[6])'),false);
fixture(['noble','pixie','bard','innkeeper','raven','mastermind','imp'],1,'day');run("S.players.slice(0,4).forEach(p=>p.alive=false);execute(S.players[6]);toNight()");assert.equal(run('S.phase'),'night');assert.equal(run('S.players.filter(p=>p.alive).length'),2);run("S.phase='day';S.executed=false;execute(S.players[4])");assert.equal(run('S.result.result'),'邪恶获胜');
fixture(['noble','pixie','bard','innkeeper','raven','mastermind','imp'],1,'day');run("execute(S.players[6]);toNight();S.phase='day';S.executed=false;execute(S.players[6])");assert.equal(run('S.result.result'),'善良获胜');
fixture(['snowman','noble','bard','innkeeper','raven','mastermind','imp'],1,'day');run("asylumSnowGuess(S.players[6],S.players[0]);execute(S.players[6])");assert.equal(run('S.players[6].alive'),true);assert.equal(run('S.players[0].alive'),false);assert.equal(run('S.asylum.mastermind'),null);
fixture(['snowman','noble','bard','innkeeper','raven','mastermind','imp'],1,'day');run("execute(S.players[6]);toNight();S.phase='day';S.executed=false;asylumEndDay()");assert.equal(run('S.result.result'),'邪恶获胜');assert.match(run('S.result.reason'),/雪人/);
fixture(['noble','pixie','bard','innkeeper','raven','mastermind','imp'],1,'day');run("execute(S.players[6]);toNight();S.phase='day';S.executed=false;asylumEndDay()");assert.equal(run('S.result.result'),'善良获胜');
console.log('PASS Martyra, Mastermind extra night/day at two alive, corpse execution, Snowman redirection and no-execution priority');
// Audit regressions: simultaneous sources, delayed triggers and ability changes.
fixture(['bard','pixie','noble','innkeeper','raven','mastermind','imp'],1,'day');
run("S.players[1].gained='bard';asylumBard(S.players[0],['p3']);asylumBard(S.players[1],['p3']);S.effects.push({kind:'as_pukka',source:'p7',target:'p1'});S.players[6].role='pukka';S.executed=true;toNight()");
// An inactive Bard's targets must not count drunkenness caused by the other Bard.
assert.equal(run("S.players.filter(q=>asylumImpairments(q).some(e=>e.source==='p1'&&e.reason==='游歌者')).length"),0);
assert.equal(run("S.players.filter(q=>asylumImpairments(q).some(e=>e.source==='p2'&&e.reason==='游歌者')).length"),1);
run("S.players[6].role='imp';S.effects=S.effects.filter(e=>e.kind!=='as_pukka');S.players[2].role='doll';S.players[2].shown='noble'");
assert.equal(run('poison(S.players[2])'),false,'a new Doll is a Minion, not a Townsfolk drunk from Bard');
assert.deepEqual(json("asylumInformationOptions({r:'bard',p:S.players[0]}).map(c=>c.value)"),['0']);
// Losing the Bard ability ends its persistent effect; target death alone does not.
fixture(['bard','noble','paperboy','innkeeper','raven','mastermind','imp'],1,'day');
run("asylumBard(S.players[0],['p2']);asylumDie(S.players[0],'execution')");assert.equal(run('poison(S.players[1])'),false);
// Martyra needs sobriety at BOTH the execution and the nighttime death trigger.
fixture(['martyra','noble','paperboy','innkeeper','raven','doll','imp'],2,'day');
run("S.players[5].shown='pixie';S.effects.push({kind:'as_inn_drunk',source:'p4',target:'p1'});execute(S.players[5]);toNight()");
assert.equal(run("taskList().some(t=>t.r==='martyra')"),false);assert.equal(run('S.players[0].alive'),true);
fixture(['martyra','noble','paperboy','innkeeper','raven','mastermind','pukka'],1,'day');
run("execute(S.players[5]);toNight();S.effects.push({kind:'as_pukka',source:'p7',target:'p1'})");
assert.equal(run('taskList()[0].r'),'martyra');resolve('martyra');assert.equal(run('S.players[0].alive'),true);assert.equal(run("S.effects.some(e=>e.kind==='as_martyr')"),false);
// New abilities follow their own night timing. Noble acts tonight; passed Exorcist waits.
fixture(['pixie','exorcist','noble','innkeeper','raven','mastermind','imp'],2);
run("S.players[0].pixie={role:'exorcist',target:'p2'};S.players[0].asStarts={[asylumKey('pixie',S.players[0])]:true}");focus('imp');resolve('imp',['p2']);resolve('as_pixie_gain',[],'yes');assert.equal(run("taskList().some(t=>t.r==='exorcist'&&t.p.id==='p1')"),false);
nextNight();assert.equal(run("taskList().some(t=>t.r==='exorcist'&&t.p.id==='p1')"),true);
fixture(['pixie','noble','paperboy','innkeeper','raven','mastermind','imp'],2);
run("S.players[0].pixie={role:'noble',target:'p2'};S.players[0].asStarts={[asylumKey('pixie',S.players[0])]:true}");focus('imp');resolve('imp',['p2']);resolve('as_pixie_gain',[],'yes');assert.equal(run("taskList().some(t=>t.r==='noble'&&t.p.id==='p1')"),true);
// Public guesses never reveal success, including failed, repeated and poisoned cases.
fixture(['snowman','noble','paperboy','innkeeper','raven','mastermind','pukka'],1,'day');
run("S.effects.push({kind:'as_pukka',source:'p7',target:'p1'});asylumSnowGuess(S.players[6],S.players[0])");assert.equal(run('S.asylum.snowRedirect'),undefined);assert.equal(run('S.players[0].snowGuessUsed'),true);
run("S.effects=[];asylumSnowGuess(S.players[6],S.players[0])");assert.equal(run('S.asylum.snowRedirect'),undefined);assert.equal(run("pendingResult.copyText.includes('猜中')"),false);
fixture(['snowman','noble','paperboy','innkeeper','raven','xaan','imp'],1,'day');run("asylumSnowGuess(S.players[6],S.players[0]);asylumDie(S.players[0],'other');execute(S.players[6])");assert.equal(run('S.phase'),'ended');assert.equal(run('S.result.result'),'善良获胜');
fixture(['snowman','noble','paperboy','innkeeper','raven','mastermind','pukka'],1,'day');run("S.effects.push({kind:'as_pukka',source:'p7',target:'p1'});asylumEndDay()");assert.equal(run('S.phase'),'night','poisoned Snowman does not cause a loss');
// Full transfer: a selected Noble becomes a Doll and immediately stops being Bard-drunk.
fixture(['bard','doll','imp','noble','raven','innkeeper','paperboy'],1,'day');
run("S.players[1].shown='pixie';asylumBard(S.players[0],['p4']);S.executed=true;toNight()");focus('imp');resolve('imp',['p2']);resolve('as_doll',['p4'],'noble');assert.equal(run('poison(S.players[3])'),false);focus('bard');assert.deepEqual(json('informationOptions(taskList()[0]).map(c=>c.value)'),['0']);
// Pukka/Doll jinx does not bypass Innkeeper protection.
fixture(['doll','pukka','noble','paperboy','raven','bard','innkeeper']);run("S.players[0].shown='pixie'");focus('pukka');resolve('pukka',['p1']);nextNight();resolve('innkeeper',['p1','p3'],'p1');focus('pukka');resolve('pukka',['p4']);assert.equal(run('S.players[0].alive'),true);assert.equal(run("S.pending.some(q=>q.kind==='as_doll')"),false);
// Poisoned Bard still places inactive markers, which activate immediately on recovery.
fixture(['bard','noble','snowman','innkeeper','raven','mastermind','pukka'],1,'day');
run("S.effects.push({kind:'as_pukka',source:'p7',target:'p1'});asylumBard(S.players[0],['p2','p3'])");assert.equal(run('poison(S.players[1])'),false);assert.equal(run("S.effects.filter(e=>e.kind==='as_bard').length"),1);
run("S.effects=S.effects.filter(e=>e.kind!=='as_pukka')");assert.equal(run('poison(S.players[1])'),true);assert.equal(run('poison(S.players[2])'),false);
// A bluffing Paperboy can receive and publish news, but gains no actual night ability.
fixture(['noble','pixie','paperboy','innkeeper','raven','mastermind','imp'],1,'day');
run("asylumSaveNews(S.players[5],'今天无人死亡。',true);asylumPublishNews(S.players[5]);S.executed=true;toNight()");assert.equal(run("taskList().some(t=>t.r==='paperboy'&&t.p.id==='p6')"),false);
// A Pixie bluffing Bard before acquiring Bard has no retrospective selection.
fixture(['pixie','bard','paperboy','innkeeper','raven','mastermind','imp'],1,'day');
run("S.players[0].pixie={role:'bard',target:'p2'};S.players[0].asStarts={[asylumKey('pixie',S.players[0])]:true};asylumBard(S.players[0],['p3']);execute(S.players[1])");resolve('as_pixie_gain',[],'yes');run('toNight()');assert.equal(run("taskList().some(t=>t.r==='bard'&&t.p.id==='p1')"),false);assert.equal(run('poison(S.players[2])'),false);
// Mastermind cannot sustain the game once their ability stops functioning.
fixture(['noble','pixie','paperboy','innkeeper','raven','mastermind','imp'],1,'day');run("execute(S.players[6]);asylumDie(S.players[5],'other');check()");assert.equal(run('S.result.result'),'善良获胜');
console.log('PASS audit: independent Bard sources/type changes, Martyra dual sobriety checks, Pixie night slots, Snowman intoxication/death/once and Mastermind loss');
// A snapshot and its persisted JSON must have identical task/effect projections, and undo restores exactly the previous state.
fixture(['paperboy','noble','bard','innkeeper','raven','mastermind','imp'],1,'day');run("{const old=structuredClone(S);asylumSaveNews(S.players[0],'新闻',false);S.undo={state:undoSnapshot(old),from:old.seq+1,to:S.seq};undoLastAction();}");assert.equal(run('S.players[0].news'),undefined);assert.equal(run("currentGameEvents().some(e=>e.type==='news_prepared')"),false);
fixture(['paperboy','noble','bard','innkeeper','raven','mastermind','pukka']);focus('pukka');resolve('pukka',['p2']);const projection=json('({tasks:taskList(),effects:S.players.map(p=>impairments(p))})');run('S=JSON.parse(JSON.stringify(S))');assert.deepEqual(json('({tasks:taskList(),effects:S.players.map(p=>impairments(p))})'),projection);
console.log('PASS JSON restore and event-aware undo');
function autoNight(){for(let i=0;i<100&&run("S.phase==='night'&&taskList().length>0");i++){
 const t=json('taskList()[0]');if(t.r==='lunatic_setup'){run(`{const p=taskList()[0].p;asylumLunaticSetup(p,p.shown,['p'+(p.seat===1?2:1)],['pixie','paperboy','bard'])}`);continue;}
 let ids=[];ctx.task=t;
 if(run('asylumTargets(task.r)'))ids=json(`S.players.filter(p=>p.id!==task.p.id&&!(task.r==='exorcist'&&p.id===task.p.exorcistLast?.target)).slice(0,asylumTargets(task.r)).map(p=>p.id)`);
 resolve(t.r,ids);
 }if(run("S.phase!=='ended'"))assert.equal(run('taskList().length'),0,'night stalled');}
let complete=0;const seen=new Set();
for(let k=0;k<180;k++){
 ctx.n=7+k%3;run(`{const g=randomSetup(n,seeded,'asylum');S={...g,round:1,phase:'night',seq:0,revision:0,startedSeq:1,events:[],done:[],effects:[],pending:[],nominations:[],currentVote:null,nightCursor:0};asylumInitialize();event('game_started',{script:S.script,players:structuredClone(S.players)})}`);
 json('S.players.map(p=>p.role)').forEach(r=>seen.add(r));
 for(let day=1;day<=12&&run("S.phase!=='ended'");day++){
  autoNight();if(run("S.phase==='ended'"))break;
  run("S.phase='day';S.executed=false;S.nominations=[];clearDawnEffects();event('phase_changed',{to:'day'});for(const p of S.players.filter(p=>p.alive&&asylumApparent(p,'paperboy'))){asylumSaveNews(p,'1加1等于2。',true);asylumPublishNews(p)}for(const p of S.players.filter(p=>p.alive&&asylumApparent(p,'bard')))asylumBard(p,[])");
  run(`{const target=S.players.find(p=>p.alive&&(S.round<3?R[p.role][1]==='t':isDemon(p)))||S.players.find(p=>p.alive&&p.alignment==='evil')||S.players.find(p=>p.alive);if(target)execute(target)}`);
  while(run("S.phase==='day'&&taskList()[0]?.pending!=null")){const t=json('taskList()[0]');resolve(t.r,[],t.r==='as_pixie_gain'?'yes':undefined);}
  if(run("S.phase==='ended'"))break;
  run('asylumEndDay()');
 }
 assert.equal(run('S.phase'),'ended','synthetic game stalled');complete++;
}
assert.equal(seen.size,19);console.log(`PASS ${complete} completed synthetic games, all 19 roles covered, no stalled queues`);
