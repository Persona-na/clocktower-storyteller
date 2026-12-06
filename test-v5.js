const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const elements=new Map();
const ctx={structuredClone,setTimeout,confirm:()=>true,fetch:()=>new Promise(()=>{}),document:{getElementById:id=>{
 if(!elements.has(id))elements.set(id,{});
 return elements.get(id);
}}};
vm.createContext(ctx);
for(const f of ['catalog','rules','sv-rules','sv-ui','extra-rules','extra-ui','asylum-rules','asylum-ui','v5-rules','v5-ui','app']){
 vm.runInContext(fs.readFileSync(path.join(__dirname,'public',f+'.js'),'utf8'),ctx,{filename:f+'.js'});
}
const run=s=>vm.runInContext(s,ctx);
assert.equal(run("SCRIPTS.hengxing.roles.includes('heretic')"),false);
const raw=fs.readFileSync(path.join(__dirname,'../../work/rules-audit-2026-11-06/official-script-tool.js'),'utf8');
for(const [field,key] of [['first','firstNight'],['other','otherNight']]){
 const full=raw.match(new RegExp(key+':\\x60([^\\x60]+)'))[1].split('.');
 const roles=Array.from(run('SCRIPTS.hengxing.roles'));
 const expected=full.map(x=>x==='fortuneteller'?'fortune':x).filter(x=>roles.includes(x)||field==='first'&&['minioninfo','demoninfo'].includes(x));
 assert.deepEqual(Array.from(run('SCRIPTS.hengxing.'+field)),expected);
}
assert.deepEqual(Array.from(run("V5_TYPES.map(t=>SCRIPTS.hengxing.roles.filter(r=>R[r][1]===t).length)")),[14,5,5,2]);
let seed=3005;
ctx.rng=()=>((seed=(1664525*seed+1013904223)>>>0)/2**32);
run(`let damselAlone=false;
for(let n=7;n<=15;n++)for(let i=0;i<300;i++){
 const s=randomSetup(n,rng,'hengxing');
 const error=setupError(s.players,s.script);
 const has=role=>s.players.some(p=>p.role===role);
 if(has('huntsman')&&!has('damsel'))throw Error('Huntsman requires the Damsel');
 if(has('damsel')&&!has('huntsman'))damselAlone=true;
 if(error||s.bluffs.includes('heretic')||s.bluffs.includes('lunatic')||s.players.some(p=>p.role==='heretic')||s.bluffs.length!==3||s.players.length!==n)throw Error(error||'bad setup');
}
if(!damselAlone)throw Error('random setup never allowed a Damsel without a Huntsman');`);
function fixture(roles,round=1,phase='night'){
 ctx.input={roles,round,phase};
 run(`S={script:'hengxing',round:input.round,phase:input.phase,seq:0,events:[],done:[],pending:[],effects:[],nominations:[],bluffs:['monk','savant','politician'],red:'p4',players:input.roles.map((r,i)=>({id:'p'+(i+1),seat:i+1,role:r,shown:r,alignment:'md'.includes(R[r][1])?'evil':'good',alive:true,vote:true,firstDay:1}))};event('game_started',{script:S.script,players:S.players});`);
}
function resolve(r,ids=[],choice,pass=false){
 ctx.action={r,ids,choice,pass};
 return run(`{const t=taskList()[0];if(t?.r!==action.r)throw Error('Expected '+action.r+', got '+t?.r);v5Resolve(t,action.ids,action.choice,action.pass);}`);
}
fixture(['sailor','fortune','savant','tealady','poppygrower','poisoner','lleech']);
assert.equal(run("taskList().some(t=>t.r==='minioninfo')"),false);
assert.equal(run("v5NightMessage(taskList()[0]).includes('爪牙：')"),false);
resolve('demoninfo');resolve('sailor',['p2'],'p2');resolve('v5_host_setup',['p3']);
assert.equal(run('poison(v5Player("p2"))&&poison(v5Player("p3"))'),true);
assert.equal(run("v5Die(v5Player('p7'),'execution')"),false);
resolve('poisoner',['p4']);
assert.equal(run("poison(v5Player('p4'))"),true);
assert.equal(run("v5Choices(taskList()[0],['p1','p3']).length"),2);
resolve('fortune',['p1','p3'],'0');
run("S.phase='day';v5Die(v5Player('p3'),'execution');v5Check()");
assert.equal(run("v5Player('p7').alive"),false);
assert.equal(run('S.result.result'),'善良获胜');

fixture(['juggler','cannibal','savant','monk','tealady','goblin','imp'],1,'day');
run("saveJuggle(v5Player('p1'),[{player:'p7',role:'imp'}]);v5Die(v5Player('p1'),'execution');toNight()");
assert.equal(run("v5Player('p2').juggle.correct"),1);
assert.equal(run("taskList().find(t=>t.r==='juggler').p.id"),'p2');

fixture(['sailor','savant','fortune','monk','politician','goblin','imp'],2,'day');
run("v5Player('p4').gained='devilsadvocate';v5Player('p6').v5Goblin=2;v5Effect('v5_da',v5Player('p4'),v5Player('p6'));v5Execute(v5Player('p6'))");
assert.equal(run("v5Player('p6').alive&&S.v5Outcome.team==='evil'"),true);
fixture(['sailor','savant','fortune','monk','heretic','fearmonger','imp'],2,'day');
run("v5Die(v5Player('p7'),'execution');v5Check()");
assert.equal(run('S.result.result'),'邪恶获胜');

fixture(['savant','devilsadvocate','monk','fortune','chambermaid','fearmonger','imp'],3);
run("v5Player('p2').v5LastDA='p1';v5Player('p2').v5LastDANight=2");
resolve('monk',['p1']);
assert.throws(()=>resolve('devilsadvocate',['p1']),/连续/);
resolve('devilsadvocate',['p3']);
resolve('fearmonger',['p4']);
assert.equal(run('pendingResult.copyText.includes("4号")'),false);
assert.match(run("v5FearTargetTag(v5Player('p4'))"),/恐惧之灵目标/);
run("v5Player('p6').v5Fear='p3'");
assert.equal(run("v5FearTargetTag(v5Player('p4'))"),'');
assert.match(run("v5FearTargetTag(v5Player('p3'))"),/6号已选定/);
resolve('imp',['p1']);
assert.equal(run("v5Player('p1').alive"),true);
fixture(['juggler','cannibal','savant','monk','tealady','goblin','imp'],1,'day');
run("v5Die(v5Player('p6'),'execution');toNight()");
resolve('v5_cannibal',[],'fortune');
assert.equal(run("hasAbility(v5Player('p2'),'fortune')&&poison(v5Player('p2'))"),true);
assert.equal(run("v5Choices(taskList().find(t=>t.r==='fortune'),['p3','p7']).length"),2);
fixture(['philosopher','fortune','savant','monk','tealady','poisoner','imp'],2);
resolve('philosopher',[],'alchemist');
assert.equal(run("v5Choices(taskList()[0],[]).some(c=>c.value==='poisoner')"),true);
resolve('alchemist',[],'poisoner');
assert.equal(run("hasAbility(v5Player('p1'),'alchemist')&&hasAbility(v5Player('p1'),'poisoner')"),true);

fixture(['philosopher','fortune','savant','monk','tealady','poisoner','imp'],1);
resolve('philosopher',[],undefined,true);
assert.equal(run("S.events.some(e=>e.type==='night_woke'&&e.payload.actor==='p1')"),true);

fixture(['savant','devilsadvocate','monk','fortune','chambermaid','damsel','imp'],2,'day');
run("v5Effect('v5_poison',v5Player('p2'),v5Player('p2'));v5Player('p2').gained='poisoner';v5DamselGuess(v5Player('p2'),v5Player('p6'))");
assert.equal(run("poison(v5Player('p2'))&&S.result.result==='邪恶获胜'"),true);
fixture(['juggler','cannibal','savant','monk','tealady','goblin','imp'],1,'day');
run("act=fn=>fn();v5DayPanel()");
assert.match(run("$('panel').innerHTML"),/<details open><summary>杂耍艺人 · 公开猜测/);
assert.equal(run("$('juggleActor').value"),'p1');
run("for(let i=0;i<5;i++){$('juggleSeat'+i).value='';$('juggleRole'+i).value='imp'};$('juggleSeat0').value='p7';$('juggleSave').onclick()");
assert.equal(run("v5Player('p1').juggle.correct"),1);
assert.doesNotMatch(run("pendingResult.copyText"),/猜对|正确/);
run("toNight()");
assert.equal(run("v5Choices(taskList().find(t=>t.r==='juggler'),[])[0].value"),'1');
fixture(['chambermaid','sailor','savant','monk','tealady','goblin','imp'],2);
run("v5Player('p2').alive=false;S.done.push(v5Key('monk',v5Player('p4')),v5Key('imp',v5Player('p7')));event('night_woke',{actor:'p2',ability:'sailor'})");
assert.throws(()=>run("v5Choices(taskList()[0],['p2','p3'])"),/重新选/);
assert.throws(()=>run("v5Choices(taskList()[0],['p1','p3'])"),/重新选/);
assert.equal(run("v5Choices(taskList()[0],['p3','p4'])[0].value"),'0');
console.log('PASS 横行霸道 V5.0.0: official order, 2700 legal boards, concealed evil team, impairments, Lleech host, execution jinx, Goblin protection, Heretic inversion, consecutive-target restriction and public message privacy');

// Both information previews and abandoned seat edits must be side-effect free.
function focusV5(role){
 const keys=run('taskList()').map(t=>[t.r,t.key]);
 const i=keys.findIndex(row=>row[0]===role);assert.ok(i>=0,role);
 ctx.skipped=keys.slice(0,i).map(row=>row[1]);run('S.done.push(...skipped)');
}
fixture(['general','goon','fortune','monk','savant','poisoner','imp'],2);
focusV5('poisoner');resolve('poisoner',['p2']);
assert.equal(run("v5Player('p2').alignment"),'evil');
assert.equal(run("poison(v5Player('p6'))&&!poison(v5Player('p2'))"),true);
assert.equal(run('taskList()[0].pending.text'),'你现在的阵营是邪恶。');
resolve('notice');focusV5('fortune');
assert.deepEqual(Array.from(run("v5Choices(taskList()[0],['p2','p3']).map(c=>c.value)")),['0']);
resolve('fortune',['p2','p3'],'0');resolve('general',[],'evil');
assert.equal(run('pendingResult.copyText'),'目前局势：邪恶占优。');
run("S.phase='day';toNight()");assert.equal(run("poison(v5Player('p6'))"),false);
focusV5('fortune');
const snapshot=run('JSON.stringify(S)');
assert.deepEqual(Array.from(run("v5Choices(taskList()[0],['p2','p3']).map(c=>c.value)")),['0','1']);
assert.equal(run('JSON.stringify(S)'),snapshot);resolve('fortune',['p2','p3'],'1');
assert.equal(run("v5Player('p2').alignment"),'good');
fixture(['goon','general','fortune','monk','savant','devilsadvocate','imp'],2);
focusV5('imp');resolve('imp',['p1']);
assert.equal(run("v5Player('p1').alive&&poison(v5Player('p7'))"),true);
fixture(['goon','general','fortune','monk','savant','poisoner','lleech']);
focusV5('v5_host_setup');resolve('v5_host_setup',['p1']);
assert.equal(run("poison(v5Player('p7'))&&!poison(v5Player('p1'))&&S.effects.some(e=>e.kind==='v5_host'&&e.target==='p1')"),true);
fixture(['goon','general','fortune','monk','savant','poisoner','imp'],2);
run("v5Effect('snake_poison',v5Player('p4'),v5Player('p6'))");
focusV5('poisoner');resolve('poisoner',['p1']);assert.equal(run("v5Player('p1').alignment"),'evil');
fixture(['goon','general','fortune','monk','savant','poisoner','imp'],2);
run("v5Effect('snake_poison',v5Player('p4'),v5Player('p1'))");
focusV5('imp');resolve('imp',['p1']);assert.equal(run("v5Player('p1').alive"),false);
console.log('PASS General and Goon: first-choice timing, notifications, private messages, previews, impaired selectors, host binding, expiry and attacks.');
