
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const dir=path.join(__dirname,'public'),nodes=new Map();
let seed=345678;
const ctx={PLAYER_REFERENCE:require("./cloud-delivery").playerReference(),assert,structuredClone,confirm:()=>true,prompt:()=> '1',setTimeout,fetch:()=>new Promise(()=>{}),
 rng:()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32),
 document:{getElementById(id){if(!nodes.has(id))nodes.set(id,{});return nodes.get(id)}}};
vm.createContext(ctx);
for(const f of ['catalog','rules','sv-rules','sv-ui','extra-rules','extra-ui','asylum-rules','asylum-ui','v5-rules','v5-ui','sword-rules','voyager-quests','sword-ui','sword-potions','player-cards','oasis','edo','app'])
 vm.runInContext(fs.readFileSync(path.join(dir,f+'.js'),'utf8'),ctx,{filename:f+'.js'});
vm.runInContext(`
function game(roles,round=2){S={script:'sword',round,phase:'night',events:[],done:[],pending:[],effects:[],nominations:[],seq:0,players:roles.split(' ').map((r,i)=>({role:r,id:'p'+(i+1),seat:i+1,alignment:'md'.includes(R[r][1])?'evil':'good',alive:true,shown:r})),bluffs:[]}}
assert.equal(SCRIPTS.sword.roles.length,25);
for(let n=7;n<=15;n++)for(let i=0;i<250;i++){
 const d=randomSetup(n,rng,'sword');assert.equal(d.players.length,n);assert.equal(setupError(d.players,'sword'),'');
 if(!d.players.some(p=>p.role==='unspeakable')){
  const modifiers=d.players.filter(p=>['hostess','shadowblade'].includes(p.role)).length;
  assert.equal(d.players.filter(p=>R[p.role][1]==='o').length,(n===13?1:COUNTS[n][1])+modifiers);
 }
 assert.deepEqual([...COUNTS[13]],[9,0,3,1]);
 assert.equal(d.bluffs.length,3);assert.ok(!d.bluffs.some(r=>d.players.some(p=>p.role===r)));
 S={...d,phase:'night',round:1,seq:0,done:[],events:[],pending:[],effects:[]};swordInitialize();
 if(i>=10)continue;
 // Run the first two nights through the same task selection and resolution as the UI.
 for(let night=1;night<=2;night++){
  let steps=0;
  while(S.phase==='night'&&taskList().length){
   assert.ok(++steps<40);const t=taskList()[0];const [min]=swordTargetRange(t.r,t.p);
   let ids=[];
   if(min){
    const legal=S.players.filter(p=>!(['priest','seamstress'].includes(t.r)&&p===t.p)&&!(t.r==='wiccan'&&!p.alive));
    ids=legal.slice(0,min).map(p=>p.id);
   }
   swordResolve(t,ids,0,'模拟任务或药水',false);
  }
  if(S.phase==='ended')break;
  S.phase='day';S.executed=false;toNight();
 }
}
game('paladin hero fortune wiccan priest hostess arcanist mercenary hydra lady');
swordRefresh();assert.ok(S.players[0].guardIds.includes('p6'));S.players[5].alive=false;swordRefresh();
assert.ok(!S.players[0].guardIds.includes('p6'));assert.ok(S.players[0].guardIds.includes('p5')&&S.players[0].guardIds.includes('p7'));
S.players[4].alignment='evil';swordRefresh();assert.ok(!S.players[0].guardIds.includes('p5'));
game('overlord hero archbishop');swordDie(S.players[0],'execution');swordCheck();
assert.equal(S.phase,'night');assert.ok(taskList().some(t=>t.r==='overlord'));
game('hydra archbishop wiccan hero');S.phase='day';execute(S.players[1]);toNight();
assert.ok(S.players[1].alive);assert.equal(S.lastExec,'p2');assert.ok(taskList().some(t=>t.r==='wiccan'));
S.phase='day';S.executed=false;toNight();assert.ok(!taskList().some(t=>t.r==='wiccan'));
game('unspeakable hero lady fortune priest berserker');S.players[1].mask='mimic';S.players[2].mask='hydra';S.players[1].alive=false;
assert.equal(swordDie(S.players[0],'execution'),false);assert.ok(swordDie(S.players[0],'execution'));
game('mercenary priest hydra hero fortune');S.players[0].contract='p2';S.players[0].contractPoison='p2';swordDie(S.players[1],'hydra');
assert.equal(taskList()[0].r,'mercenary');swordResolve(taskList()[0],['p5'],0,'',false);assert.ok(poison(S.players[4]));
game('lady mimic hexmage fortune hero hydra');swordDie(S.players[0],'attack');assert.ok(S.players[0].alive&&S.players[1].alive);assert.ok(S.players[1].mimicSpent);
game('hydra hero priest fortune');assert.throws(()=>swordTargets({r:'hydra',p:S.players[0]},['p1','p3']));assert.equal(swordTargets({r:'hydra',p:S.players[0]},['p1','p4']).length,2);
game('slime hero paladin fortune hydra');S.phase='day';swordNomination(S.players[2],S.players[0]);toNight();
S.players[0].alive=false;assert.equal(taskList()[0].r,'slime');swordResolve(taskList()[0],[],0,'',false);
assert.ok(S.slimeConverted);assert.equal(S.players[1].role,'hero');
game('sectarian fortune hero hydra');S.players[0].sect='正派';swordDie(S.players[0],'hydra');assert.ok(S.players.some(q=>poison(q)));assert.equal(taskList()[0].r,'sectarian');
game('hydra fortune priest archbishop hero',1);let dragon=S.players[0];
S.done=['demoninfop1'];swordResolve(taskList()[0],['p2'],0,'',false);assert.ok(poison(S.players[1]));
S.round=2;S.done=[];swordResolve(taskList()[0],['p4','p5'],0,'',false);assert.ok(S.players[1].alive&&poison(S.players[1]));
S.round=3;S.done=[];swordResolve(taskList()[0],['p3'],0,'',false);assert.ok(!S.players[1].alive&&!poison(S.players[1])&&poison(S.players[2]));
game('unspeakable hero fortune priest hostess lady berserker',1);
S.players[3].mask='mimic';S.players[5].mask='hydra';assert.equal(taskList()[0].r,'demoninfo');
assert.ok(swordInfo(taskList()[0],[])[0].text.includes('爪牙：4号。'));
S.round=2;swordDie(S.players[6],'hydra');let bt=taskList().find(t=>t.r==='berserker');
const msg=swordInfo(bt,[])[0];assert.ok(msg.text.includes('宝箱怪')&&!msg.text.includes('4号'));
game('hydra elementalist archbishop hero');S.phase='day';execute(S.players[2]);toNight();
assert.ok(S.players[2].alive&&S.phase==='night'&&S.round===3);
game('hero paladin lady hexmage fortune shadowblade');S.players[2].alive=false;swordRefresh();assert.ok(!S.players[1].guardIds.includes('p3'));

for(const legacy of [false,true]){
 game('hexmage seamstress hero overlord');S.phase='day';
 const [caster,target]=S.players;
 swordNomination(caster,target);
 if(legacy){caster.hexTarget=S.pending[0].target;delete S.pending[0].target}
 swordExecute(caster);toNight();S=JSON.parse(JSON.stringify(S));
 const t=taskList()[0];assert.equal(t.r,'hexmage');assert.equal(t.target,target.id);
 S.globalPoisonDawn=S.round+1;
 swordResolve(t,[],0,'',false);
 assert.equal(swordPlayer(target.id).alive,false);
 assert.equal(S.result.result,'邪恶获胜');
 assert.equal(taskList().filter(q=>q.r==='hexmage').length,0);
}
game('hexmage hero overlord fortune');S.phase='day';S.globalPoisonDawn=3;
swordNomination(S.players[0],S.players[1]);delete S.globalPoisonDawn;
swordNomination(S.players[0],S.players[3]);assert.equal(S.pending.length,0);
game('hexmage paladin hero fortune overlord');S.phase='day';
swordNomination(S.players[0],S.players[3]);toNight();
swordResolve(taskList()[0],[],0,'',false);assert.ok(S.players[3].alive);

// Fixed registration affects external abilities, even for dead targets. Owners keep their actual abilities.
game('paladin voyager hero priest lady fortune arcanist unspeakable');
const [paladin,traveler,hero,priest,lady,fortune,arcanist,demon]=S.players;
priest.mask='mimic';lady.mask='hydra';
swordRefresh();assert.deepEqual(paladin.guardIds.sort(),[hero.id,fortune.id].sort());
assert.ok(!swordNearby(arcanist).includes(lady));assert.deepEqual(swordNearby(lady).map(q=>q.id),[hero.id,fortune.id]);
const options=(r,p,ps=[])=>swordInfo({r,p},ps);
assert.deepEqual(options('fortune',fortune,[hero,lady]).map(x=>x.text),['是。']);
assert.deepEqual(options('seamstress',hero,[priest,demon]).map(x=>x.text),['是。']);
assert.deepEqual(options('mercenary',hero,[priest]).map(x=>x.data),['mimic']);
assert.ok(options('arcanist',arcanist).some(x=>x.data.includes('hydra')&&x.data.includes('lady')));
assert.ok(!options('arcanist',arcanist).some(x=>x.data.includes('mimic')&&x.data.includes('hydra')));
assert.equal(initialCard('sword',priest).id,'priest');assert.ok(taskList().some(t=>t.r==='priest'&&t.p===priest));
assert.ok(!taskList().some(t=>t.r==='hydra'));traveler.questId='second-playthrough';swordNomination(traveler,lady);assert.ok(traveler.questNominated);
lady.alive=false;assert.equal(swordApparentRole(lady),'hydra');assert.ok(swordRoleInPlay('hydra'));
lady.alive=true;demon.alive=false;swordCheck();assert.equal(S.result.result,'善良获胜');
 
for(const [sid,real,shown] of [['tb','drunk','empath'],['strings','marionette','fortune'],['hengxing','lunatic','lleech']]){
 const hidden=initialCard(sid,{role:real,shown,seat:3}),normal=initialCard(sid,{role:shown,shown,seat:3});
 assert.deepEqual(hidden,normal);
}
for(const sid of CARD_SCRIPTS)for(const r of SCRIPTS[sid].roles.filter(r=>!['drunk','lunatic','marionette','kagutsu','amatera'].includes(r))){
 const card=initialCard(sid,{role:r,shown:r,seat:1});assert.ok(card.rule);assert.ok(card.portrait.endsWith('.png')||(['edo','oasis'].includes(sid)&&card.portrait.endsWith('.webp')));
}
game('apothecary hero lady fortune hydra');S.phase='day';S.players[0].potionId='repeat';S.players[1].alive=false;S.players[1].vote=true;
nominate('p1','p4');useSwordPotion(S.players[0]);assert.equal(pendingVoters()[0].id,'p1');recordVote(true);
assert.equal(pendingVoters()[0].id,'p2');recordVote(false);assert.equal(S.nominations[0].total,4);assert.equal(S.players[1].vote,true);
game('apothecary hero lady fortune hydra');S.phase='day';S.players[0].potionId='revive';S.players[1].alive=false;S.players[1].used=true;
useSwordPotion(S.players[0]);assert.ok(S.players[1].alive&&S.players[1].used);
game('apothecary hero lady fortune hydra');S.phase='day';S.players[0].potionId='toxic';useSwordPotion(S.players[0]);assert.ok(S.players.every(p=>poison(p)));toNight();assert.ok(S.players.every(p=>poison(p)));
game('apothecary hero lady fortune hydra');S.bluffs=['priest','wiccan','paladin'];S.players[0].potionId='reroll';useSwordPotion(S.players[0]);assert.ok(R[S.players[0].role][1]==='t'&&!['hero','fortune','apothecary',...S.bluffs].includes(S.players[0].role));

// Public nominations retain their ordinary count. Only day-end adjudication uses the extra vote.
const n=(id,total,bonus=false)=>({id,target:'p'+id,total,threshold:3,votes:[{yes:true,player:'p1',questBonus:bonus}]});
assert.equal(questFinalLeader([n(1,2,true)]).total,3);
assert.equal(questFinalLeader([n(1,2,true),n(2,4)]).id,2);
assert.equal(questFinalLeader([n(1,2,true),n(2,2,true)]),null);
assert.equal(questFinalLeader([n(1,3),n(2,2,true)]).id,1);
game('voyager hero priest hydra hexmage',2);S.phase='day';
const traveller=S.players[0];traveller.questId='death-return';
const winner=n(2,3,true);S.nominations=[winner];questVoteExecution(questFinalLeader(S.nominations));
assert.equal(S.round,3);assert.equal(questDue(traveller),true);
traveller.alive=false;questResolve(traveller);assert.ok(traveller.voyagerResolved);
assert.equal(S.events.at(-1).payload.content,'你已完成穿越者任务。');
game('voyager hero priest hydra hexmage',3);S.phase='day';S.players[0].questId='second-playthrough';swordNomination(S.players[0],S.players[3]);S.round=4;questResolve(S.players[0]);assert.ok(S.events.at(-1).payload.success);
game('voyager hero priest hydra hexmage',2);S.phase='day';S.players[0].questId='false-hero';questResolve(S.players[0],true);assert.equal(S.phase,'night');assert.ok(S.players.some(p=>p.questDouble&&p.alignment==='evil'));
`,ctx);
console.log('剑与魔法：2250 个配板、90 场双夜模拟及专项裁定测试通过。');
