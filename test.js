const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const elements=new Map();const ctx={document:{getElementById:id=>{if(!elements.has(id))elements.set(id,{});return elements.get(id)}},fetch:()=>new Promise(()=>{}),console,structuredClone,setTimeout,confirm:()=>true,prompt:()=>'',URL,Blob};vm.createContext(ctx);vm.runInContext(fs.readFileSync(__dirname+'/public/catalog.js','utf8'),ctx);vm.runInContext(fs.readFileSync(__dirname+'/public/sv-rules.js','utf8'),ctx);vm.runInContext(fs.readFileSync(__dirname+'/public/rules.js','utf8'),ctx);vm.runInContext(fs.readFileSync(__dirname+'/public/sv-ui.js','utf8'),ctx);vm.runInContext(fs.readFileSync(__dirname+'/public/app.js','utf8'),ctx);
const run=s=>vm.runInContext(s,ctx);
run(`S={players:[{id:'a',role:'imp',alive:true},{id:'b',role:'poisoner',alive:true},{id:'c',role:'empath',alive:true},{id:'d',role:'soldier',alive:true},{id:'e',role:'chef',alive:true}],effects:[{kind:'poison',source:'b',target:'c'}],done:[],phase:'night',round:2,seq:0,events:[]}`);
assert.equal(run('poison(S.players[2])'),true);run("die(S.players[0],'imp_self')");assert.equal(run("S.players[1].role"),'imp');assert.equal(run('S.effects.length'),0);assert.equal(run('S.phase'),'night');assert.equal(run("S.done.includes('imp:b')"),true);
run(`S={players:[{id:'a',role:'imp',alive:true},{id:'b',role:'scarlet',alive:true},{id:'c',role:'chef',alive:true},{id:'d',role:'soldier',alive:true},{id:'e',role:'empath',alive:true}],effects:[],done:[],phase:'day',round:1,seq:0,events:[]}; die(S.players[0],'execution')`);assert.equal(run('S.players[1].role'),'imp');assert.equal(run('S.phase'),'day');
run(`S.players[1].role='saint'; die(S.players[1],'execution')`);assert.equal(run('S.result.result'),'邪恶获胜');
run(`S={players:[{id:'a',role:'drunk',shown:'empath',alive:true},{id:'b',role:'raven',alive:false,diedNight:2}],effects:[],done:[],phase:'night',round:2,seq:0,events:[]}`);assert.equal(run('valid(S.players[0])'),false);assert.equal(run('taskList().length'),2);run("S.done.push('raven:b')");assert.equal(run('taskList().length'),1);
console.log('PASS: self-kill succession, poison cleanup, Scarlet Woman threshold, Saint, drunk simulation, Ravenkeeper task and deduplication');
run(`for(let n=7;n<=15;n++)for(let k=0;k<600;k++){const g=randomSetup(n);if(setupError(g.players))throw Error(setupError(g.players));if(g.players.length!==n||g.bluffs.length!==3)throw Error('配置不完整');if(g.bluffs.some(r=>g.players.some(p=>p.role===r||p.shown===r)))throw Error('伪装冲突');if(g.players.find(p=>p.id===g.red).alignment!=='good')throw Error('干扰项不是善良');if(n===10){const count=g.players.filter(p=>R[p.role][1]==='o').length;if(count!==(g.players.some(p=>p.role==='baron')?2:0))throw Error('10人男爵配置错误')}}`);
run(`S={players:[{id:'a',seat:1,role:'empath',shown:'empath',alignment:'good',alive:true},{id:'b',seat:2,role:'imp',shown:'imp',alignment:'evil',alive:true},{id:'c',seat:3,role:'chef',shown:'chef',alignment:'good',alive:true},{id:'d',seat:4,role:'poisoner',shown:'poisoner',alignment:'evil',alive:true}],effects:[],done:[],phase:'night',round:1,seq:0,events:[],red:'c'};`);
assert.equal(run("informationOptions({r:'empath',p:S.players[0]})[0].value"),'2');
run("resolveNight({r:'poisoner',p:S.players[3],key:'poisoner:d'},['a'])");assert.equal(run('poison(S.players[0])'),true);assert.deepEqual(Array.from(run("informationOptions({r:'empath',p:S.players[0]}).map(o=>o.value)")),['0','1','2']);
assert.deepEqual(Array.from(run("informationOptions({r:'fortune',p:S.players[2]},['b','c']).map(o=>o.value)")),['yes']);
assert.deepEqual(Array.from(run("informationOptions({r:'fortune',p:S.players[2]},['a','d']).map(o=>o.value)")),['no']);
run("S.players[0].alive=false;S.players[0].role='recluse';S.effects=[]");assert.deepEqual(Array.from(run("informationOptions({r:'fortune',p:S.players[2]},['a','d']).map(o=>o.value)")),['no','yes']);
assert.throws(()=>run("parseSeats('2,2',S.players,2,S.players[2])"));assert.throws(()=>run("parseSeats('9',S.players,1,S.players[2])"));assert.throws(()=>run("parseSeats('3',S.players,1,S.players[2],true)"));
assert.throws(()=>run("resolveNight({r:'fortune',p:S.players[2],key:'fortune:c'},['b','d'],{value:'no'})"));
run("S.players[0].role='spy';S.executedDead='a'");assert.equal(run("informationOptions({r:'undertaker',p:S.players[2]}).some(o=>o.value==='drunk')"),true);run("S.effects.push({kind:'poison',source:'d',target:'a'})");assert.equal(run("informationOptions({r:'undertaker',p:S.players[2]}).length"),1);
console.log('PASS: 5400 random setups; Baron counts; bluff/drunk consistency; seat validation; poison changes legal information; forced fortune yes/no; Recluse/Spy registration; illegal information rejection');
run(`S={players:[{id:'a',seat:1,name:'A',role:'imp',alive:true},{id:'b',seat:2,name:'B',role:'spy',alive:true},{id:'c',seat:3,name:'C',role:'poisoner',alive:true}],effects:[],bluffs:['chef','saint','monk'],done:[],phase:'night',round:1,seq:0,events:[]}`);
// Ordinary starting information is only provided at seven or more players.
run(`S.players.push(...['chef','empath','monk','soldier'].map((role,i)=>({id:'good'+i,seat:i+4,role,alive:true})))`);
assert.equal(run("evilMessages().length"),3);assert.equal(run("evilMessages().find(m=>m.recipient==='b').text.includes('厨师')"),false);assert.equal(run("evilMessages().find(m=>m.recipient==='a').text.includes('厨师')"),true);
const preview=run("evilMessages(['virgin','slayer','recluse'])");
assert(preview.find(m=>m.recipient==='a').text.includes('隐士'));
assert(!preview.find(m=>m.recipient==='b').text.includes('隐士'));
assert.equal(run("S.bluffs.join(',')"),'chef,saint,monk');
assert.equal(run("demonBluffCandidates('tb',[{role:'drunk',shown:'chef'}]).some(k=>['drunk','chef','imp','baron'].includes(k))"),false);
run("deliverEvil('a');deliverEvil('b')");assert.equal(run("S.done.includes('evilinfo')"),false);run("deliverEvil('c')");assert.equal(run("S.done.includes('evilinfo')"),true);assert.throws(()=>run("deliverEvil('a')"));run("S.round=2;S.done=[]");assert.equal(run("taskList().some(t=>t.r==='spy')"),true);assert.equal(run("taskList().some(t=>t.r==='evilinfo')"),false);
run(`S={players:[{id:'a',seat:1,name:'A',role:'chef',alive:true},{id:'b',seat:2,name:'B',role:'virgin',alive:true},{id:'c',seat:3,name:'C',role:'imp',alive:true},{id:'d',seat:4,name:'D',role:'soldier',alive:true},{id:'e',seat:5,name:'E',role:'monk',alive:true}],effects:[],done:[],phase:'day',round:1,seq:0,events:[],nominations:[]};nominate('a','b')`);assert.equal(run('S.players[0].alive'),false);assert.equal(run('S.phase'),'night');assert.equal(run('pendingResult.title'),'纯洁者能力触发');assert.equal(run("S.events.some(e=>e.type==='ability_triggered')"),true);
console.log('PASS: per-recipient evil information, no bluff leakage to minions, delivery completion/deduplication, Spy every night, Virgin execution/result dialog');
function ravenFixture(phase='night',round=2){run(`S={players:[{id:'r',seat:1,name:'R',role:'raven',shown:'raven',alignment:'good',alive:true},{id:'i',seat:2,name:'I',role:'imp',shown:'imp',alignment:'evil',alive:true},{id:'c',seat:3,name:'C',role:'chef',shown:'chef',alignment:'good',alive:true},{id:'s',seat:4,name:'S',role:'soldier',shown:'soldier',alignment:'good',alive:true}],effects:[],done:[],phase:'${phase}',round:${round},seq:0,events:[]}`)}
ravenFixture();assert.equal(run("taskList().some(t=>t.r==='raven')"),false);
run('S.round=3');assert.equal(run("taskList().some(t=>t.r==='raven')"),false);
ravenFixture();run("die(S.players[0],'imp')");assert.equal(run("taskList().filter(t=>t.r==='raven').length"),1);
run("resolveNight({r:'raven',p:S.players[0],key:'raven:r'},['c'],informationOptions({r:'raven',p:S.players[0]},['c'])[0])");assert.equal(run("S.events.find(e=>e.type==='information_delivered').payload.value"),'chef');assert.equal(run("taskList().some(t=>t.r==='raven')"),false);assert.throws(()=>run("resolveNight({r:'raven',p:S.players[0],key:'raven:r'},['c'])"));
run('S.round=3;S.done=[]');assert.equal(run("taskList().some(t=>t.r==='raven')"),false);
ravenFixture('day',1);run("execute(S.players[0]);toNight()");assert.equal(run("taskList().some(t=>t.r==='raven')"),false);
ravenFixture();run("die(S.players[0],'mayor_redirect')");assert.equal(run("taskList().some(t=>t.r==='raven')"),true);
ravenFixture();assert.throws(()=>run("resolveNight({r:'raven',p:S.players[0],key:'raven:r'},['c'])"));
console.log('PASS: Ravenkeeper skips alive nights/day execution/later nights; triggers on night death and Mayor redirect; resolves once; stale action rejected');
// Mayor redirects retain the Demon's protections and self-kill succession.
function mayorFixture(){run(`S={script:'tb',players:[{id:'i',seat:1,role:'imp',alive:true},{id:'m',seat:2,role:'mayor',alive:true},{id:'s',seat:3,role:'soldier',alive:true},{id:'k',seat:4,role:'monk',alive:true},{id:'p',seat:5,role:'poisoner',alive:true},{id:'c',seat:6,role:'chef',alive:true}],effects:[],done:[],phase:'night',round:2,seq:0,events:[]}`)}
mayorFixture();ctx.prompt=()=> '3';run("resolveNight({r:'imp',p:S.players[0],key:'imp:i'},['m'])");assert.equal(run('S.players[1].alive&&S.players[2].alive'),true);
mayorFixture();run("S.effects.push({kind:'protect',source:'k',target:'c'})");ctx.prompt=()=> '6';run("resolveNight({r:'imp',p:S.players[0],key:'imp:i'},['m'])");assert.equal(run('S.players[5].alive'),true);
mayorFixture();run("S.effects.push({kind:'poison',source:'p',target:'s'})");ctx.prompt=()=> '3';run("resolveNight({r:'imp',p:S.players[0],key:'imp:i'},['m'])");assert.equal(run('S.players[2].alive'),false);
mayorFixture();ctx.prompt=()=> '1';run("resolveNight({r:'imp',p:S.players[0],key:'imp:i'},['m'])");assert.equal(run("S.players[0].alive"),false);assert.equal(run("S.players[4].role"),'imp');ctx.prompt=()=>'';
assert.equal(run("SCRIPTS.tb.first[0]"),'evilinfo');
console.log('PASS player-board audit: Mayor redirects preserve Soldier/Monk immunity, poisoned immunity fails, redirected Imp self-kill passes; official TB opening order');
// Undertaker only learns the current day's execution death, never an earlier day's.
run(`S={script:'tb',players:['imp','spy','undertaker','chef','empath','soldier','saint'].map((r,i)=>({id:'p'+(i+1),seat:i+1,role:r,shown:r,alive:true,vote:true,alignment:/[md]/.test(R[r][1])?'evil':'good'})),effects:[],done:[],phase:'day',round:1,seq:0,events:[],nominations:[],executed:false,executedDead:null};execute(S.players[3]);toNight()`);
assert.equal(run("taskList().some(t=>t.r==='undertaker')"),true);assert.equal(run("informationOptions({r:'undertaker',p:S.players[2]})[0].value"),'chef');
run("S.phase='day';S.executed=false;toNight()");assert.equal(run('S.executedDead'),null);assert.equal(run("taskList().some(t=>t.r==='undertaker')"),false);
run("S.phase='day';S.executed=false;execute(S.players[3]);toNight()");assert.equal(run('S.executed'),true);assert.equal(run("taskList().some(t=>t.r==='undertaker')"),false,'executing a corpse does not give new character information');
console.log('PASS day/night boundary: Undertaker never repeats earlier execution info; no execution and corpse execution both skip');
// Heuristics apply to generation, not legality; Drunk's shown role is not real information.
assert.ok(run("tbSetupPruningReasons(['monk','soldier','mayor','virgin','slayer']).length")>0);
assert.ok(run("tbSetupPruningReasons(['washerwoman','chef','librarian','virgin','slayer']).includes('至少一名持续信息镇民')"));
assert.ok(run("tbSetupPruningReasons(['monk','raven','soldier','mayor','empath']).length")>0);
for(const towns of [['chef','empath','fortune','undertaker','virgin'],['empath','fortune','raven','slayer','mayor'],['washerwoman','fortune','undertaker','slayer','virgin']])assert.equal(run(`tbSetupPruningReasons(${JSON.stringify(towns)}).length`),0);
run(`for(let n=7;n<=15;n++)for(let k=0;k<400;k++){const g=randomSetup(n);const towns=g.players.filter(p=>R[p.role][1]==='t').map(p=>p.role);if(tbSetupPruningReasons(towns).length)throw Error('unpruned');if(setupError(g.players,'tb'))throw Error('illegal');}for(let n=3;n<=9;n++){for(const town of TB_ROLES.filter(r=>R[r][1]==='t')){randomTBTowns(n,()=>0);if(!TB_TOWN_SET_CACHE.get(n).some(set=>set.includes(town)))throw Error('role excluded: '+town)}}`);
console.log('PASS TB pruning: official 8-player examples retained; 3600 generated boards obey heuristics; all Townsfolk remain possible for every supported Townsfolk count');
