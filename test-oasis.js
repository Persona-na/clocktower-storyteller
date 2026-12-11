const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const delivery=require('./cloud-delivery');
const ctx=vm.createContext({structuredClone,confirm:()=>true,document:{getElementById:()=>({})},fetch:()=>new Promise(()=>{})});
for(const f of ['catalog','rules','sv-rules','sv-ui','extra-rules','extra-ui','asylum-rules','asylum-ui','v5-rules','v5-ui','oasis','app'])vm.runInContext(fs.readFileSync(__dirname+'/public/'+f+'.js','utf8'),ctx,{filename:f});
const run=s=>vm.runInContext(s,ctx);
assert.equal(delivery.publicBoard('oasis').length,23);
for(const id of run('SCRIPTS.oasis.roles')){
 const shown=id==='drunk'?'engineer':id;
 const art=delivery.openingCard({script:'oasis',players:[{seat:1,role:id,shown}]},1).portrait;
 assert(art.startsWith('seat-art/')&&fs.existsSync(__dirname+'/public/'+art),id);
 assert(fs.existsSync(__dirname+'/public/'+run("portraitForRole('"+shown+"','oasis')")),id);
 if(id==='drunk')assert.equal(art,'seat-art/oasis/engineer.webp');
}
assert.equal(run("portraitForRole('balloonist','oasis')"),run("portraitForRole('balloonist','asylum')"));
assert.equal(delivery.eligibleScripts(6).includes('oasis'),false);
assert.equal(delivery.eligibleScripts(15).includes('oasis'),true);
run(`let seed=194, rng=()=>((seed=(1664525*seed+1013904223)>>>0)/2**32);
for(let n=7;n<=15;n++)for(let i=0;i<400;i++){
 const s=randomSetup(n,rng,'oasis'),err=setupError(s.players,'oasis');
 if(err||s.players.length!==n)throw Error(n+' '+err);
 if(!s.players.some(p=>p.role==='atheist')&&s.bluffs.length!==3)throw Error('bluffs');
}
function fixture(roles,round=2){
 S={script:'oasis',seq:0,round,phase:'night',events:[],effects:[],pending:[],done:[],bluffs:['farmer','noble','huntsman'],players:roles.map((role,i)=>({id:'p'+i,seat:i+1,role,shown:role,alive:true,vote:true,alignment:'md'.includes(R[role][1])?'evil':'good'}))};
}
function step(r,ids=[],choice='',pass=false,decision=''){const t=taskList()[0];if(t?.r!==r)throw Error('expected '+r+' got '+t?.r);oasisFinishStep(t,ids,choice,'',pass,decision);}
fixture(['alhadikhia','psychopath','savant','golem','atheist','fisherman','drunk']);
S.players[6].alive=false;
step('alhadikhia',['p2','p3','p6']);step('al_choice',[],'live');step('al_choice',[],'live');step('al_choice',[],'live');`);
assert.equal(run("['p2','p3','p6'].every(id=>!oasisPlayer(id).alive)"),true);
run(`fixture(['vigormortis','psychopath','savant','fisherman','golem']);step('vigormortis',['p1'],'',false,'right');`);
assert.equal(run('abilityAlive(S.players[1])&&poison(S.players[2])'),true);
run(`fixture(['alhadikhia','psychopath','poppygrower','savant','fisherman'],1);step('demoninfo');`);
assert.equal(run("S.events.find(e=>e.type==='information_delivered').payload.content.includes('爪牙：')"),false);
console.log('PASS 夜半狂欢角色板、3600 次配板、哈迪寂亚、亡骨魔和罂粟种植者');
