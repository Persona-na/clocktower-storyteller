const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const d=require('./cloud-delivery'),automatic=require('./auto-actions');
const ctx=vm.createContext({assert,structuredClone,automatic,confirm:()=>false,prompt:s=>s.match(/（(\d+)/)?.[1],document:{getElementById:()=>({})},fetch:()=>new Promise(()=>{})});
const run=s=>vm.runInContext(s,ctx);
for(const f of ['catalog','rules','sv-rules','sv-ui','extra-rules','extra-ui','asylum-rules','asylum-ui','v5-rules','v5-ui','sword-rules','oasis','edo','app'])run(fs.readFileSync(__dirname+'/public/'+f+'.js','utf8'));
assert.equal(d.publicBoard('edo').length,29);
assert.equal(d.openingCard({script:'edo',players:[{seat:1,role:'kagutsu',shown:'kaji'}]},1).name,'冶刀匠');
assert(!d.eligibleScripts(8).includes('edo'));
assert(d.eligibleScripts(9).includes('edo'));
run(`
let seed=72; const rng=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
const seen=new Set();
for(let n=9;n<=15;n++)for(let i=0;i<400;i++){
 const s=randomSetup(n,rng,'edo');
 assert.equal(setupError(s.players,'edo'),'');
 assert.equal(s.players.length,n);
 assert.equal(s.bluffs.length,3);
 for(const p of s.players){seen.add(p.role);assert(!s.bluffs.includes(p.shown));assert(!s.bluffs.includes(p.role))}
}
assert.equal(seen.size,25);
function start(roles,round=2){
 S={script:'edo',round,phase:'night',seq:1,startedSeq:1,events:[],effects:[],done:['evilinfo'],pending:[],nominations:[],bluffs:[],
 players:roles.split(' ').map((r,i)=>({seat:i+1,id:'p'+(i+1),role:r,shown:r,version:0,alive:true,vote:true,alignment:'md'.includes(R[r][1])?'evil':'good'}))};
 return S.players;
}
function step(r,ids=[],choice='',decision=''){
 const t=taskList()[0];assert.equal(t?.r,r);
 edoStep(t,ids.map(n=>'p'+n),choice,false,decision);
}
{
 const [a,b,c]=start('yuki ninjaJP tengu kaji yomiuri');
 const state=automatic(S,{kind:'night',id:'night',seat:1,binding:{ability:'yuki'}},{pass:false,targets:[2],roles:[]},22);
 assert(state.state.players[1].frozen);assert(!b.frozen);
 step('yuki',[2]);assert.equal(taskList()[0].r,'tengu');
 assert(!orderedVoters(S.players,{target:c.id,votes:[]}).includes(b));
 assert.throws(()=>nominate(b.id,c.id));assert.throws(()=>nominate(c.id,b.id));
}
{
 const [a,b,c]=start('orochi kaji yuki yomiuri',1);
 step('orochi',[2]);assert(b.alive);S.phase='day';edoExecute(b);assert(a.insured);
 edoKill(a,'execution');assert.equal(c.role,'orochi');
}
{
 const [a,b,c]=start('tengu kaji yomiuri shuten');S.players[3].wine=0;
 step('tengu',[1]);assert.equal(S.phase,'night');step('tengu',[2]);assert.equal(b.role,'tengu');assert(S.players[3].sealed);
}
{
 const [a,b,c]=start('hanabi kaji tengu yomiuri');step('hanabi',[2]);step('tengu',[2]);assert(!a.alive&&b.alive);
}
{
 const [a,b,c]=start('hanabi tsuki tengu yomiuri');step('hanabi',[2]);assert.equal(b.role,'amatera');step('tengu',[2]);assert.equal(b.role,'tsuki');assert(b.alive);
}
{
 const [a,b,c]=start('izanagi izanami tengu yomiuri',1);step('izanagi',[3]);assert.equal(a.alignment,'evil');assert(b.sealed);assert(!taskList().length);
}
{
 const [a,b,c]=start('hyaku kaji tengu yomiuri miko ninjaJP',1);
 assert(!evilMessages().some(m=>m.recipient===a.id));
 step('hyaku',[2,4]);S.done=[];S.round++;a.historyJP.hyaku.push('p6');S.players[5].sealed=true;
 step('hyaku',[4,5],'','hannya');assert.equal(a.role,'hannya');
}
for(let i=0;i<150;i++){
 start('ronin');Object.assign(S,randomSetup(9+i%7,rng,'edo'));S.round=1;
 for(let night=1;night<=4&&S.phase!=='ended';night++){
  let steps=0;
  while(S.phase==='night'&&taskList().length){
   const t=taskList()[0],f=edoForm(t);
   assert(++steps<60,'night loop '+t.r);
   const ids=f?shuffle(f.targets,rng).slice(0,f.min).map(n=>'p'+n):[];
   const choices=edoOptions(t,ids);
   edoStep(t,ids,f?.roles[0]?.id||'',false,choices[0]?.v||'');
  }
  if(S.phase==='ended')break;
  edoDawn();S.phase='day';toNight();
 }
}
`);
console.log('PASS Edo: 2800 setups, 150 multi-night simulations, hidden cards, transfers, ice, chat recognition, inheritance');
for(const id of run('SCRIPTS.edo.roles')){
 const art=run("portraitForRole('"+id+"','edo')");
 assert.equal(art,'edo-art/'+id+'.webp');
 assert.equal(fs.readFileSync(__dirname+'/public/'+art).toString('ascii',8,12),'WEBP');
}
const mask=d.openingCard({script:'edo',players:[{seat:1,role:'kagutsu',shown:'kaji'}]},1);
assert.equal(mask.portrait,'edo-art/kaji.webp');
assert.equal(mask.type,'t');
