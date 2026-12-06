// Storyteller support for the supplied V5 table variant.
const V5_TYPES=['t','o','m','d'];
function v5SetupError(players){
 const counts=V5_TYPES.map(type=>players.filter(p=>R[p.role][1]===type).length);
 const [,outs,minions,demons]=COUNTS[players.length];
 if(counts[2]!==minions||counts[3]!==demons||Math.abs(counts[1]-outs)>1)return '角色人数须符合标准配置及哨兵的 ±1 外来者范围';
 const has=r=>players.some(p=>p.role===r);
 if(has('huntsman')&&!has('damsel'))return '巡山人在场时须有落难少女';
 return '';
}
function v5RandomSetup(n,rng){
 const [,base,m]=COUNTS[n],pool=t=>SCRIPTS.hengxing.roles.filter(r=>R[r][1]===t);
 const demon=shuffle(pool('d'),rng)[0];
 const outs=shuffle(pool('o'),rng).slice(0,shuffle([base-1,base,base+1].filter(x=>x>=0),rng)[0]);
 const towns=shuffle(pool('t').filter(r=>r!=='huntsman'||outs.includes('damsel')),rng).slice(0,n-m-1-outs.length);
 const roles=shuffle([...towns,...outs,...shuffle(pool('m'),rng).slice(0,m),demon],rng);
 const players=roles.map((r,i)=>({id:'p'+(i+1),seat:i+1,role:r,shown:r==='lunatic'?shuffle(pool('d'),rng)[0]:r,alignment:'md'.includes(R[r][1])?'evil':'good',alive:true,vote:true,used:false,firstDay:1}));
 return {script:'hengxing',players,red:shuffle(players.filter(p=>p.alignment==='good'),rng)[0].id,bluffs:demonBluffs('hengxing',players,rng)};
}
function v5Player(id){return S.players.find(p=>p.id===id)}
function v5Effect(kind,actor,target,extra={}){
 const e={kind,source:actor.id,target:target.id,...extra};
 S.effects.push(e);event('effect_created',e);
}
function v5ExtraImpairments(p,seen){
 const out=[];
 for(const e of S.effects.filter(x=>x.target===p.id)){
  const source=v5Player(e.source);
  if(e.kind==='v5_goon'&&source?.alive&&hasAbility(source,'goon')&&baseActive(source,seen))out.push({kind:'drunk',reason:'莽夫'});
  if(e.kind==='v5_host'&&!e.unpoisoned&&source?.role==='lleech'&&baseActive(source,seen))out.push({kind:'poison',reason:'痢蛭宿主'});
  if(e.kind==='v5_host'&&source===p&&source.role==='lleech'&&p.alive)out.push({kind:'poison',reason:'痢蛭自选为宿主'});
  if(e.kind==='v5_sailor'&&source&&hasAbility(source,'sailor')&&(source===p?source.alive:baseActive(source,seen)))out.push({kind:'drunk',reason:'水手'});
  if(e.kind==='v5_poison'&&source&&hasAbility(source,'poisoner')&&(source===p?source.alive:baseActive(source,seen)))out.push({kind:'poison',reason:'投毒者'});
 }
 for(const q of S.players)if(q!==p&&q.v5Philosophy===p.role&&hasAbility(q,'philosopher')&&baseActive(q,seen))out.push({kind:'drunk',reason:'哲学家取得同角色能力'});
 return out;
}
function v5Opposite(a){return a==='good'?'evil':'good'}
function v5Win(team,reason){
 if(S.phase==='ended'||S.v5Outcome)return;
 // Retain endgame handling for games saved before the roster change.
 const flipped=S.players.filter(p=>hasAbility(p,'heretic')&&baseActive(p,new Set(),true)).length%2;
 if(flipped)team=v5Opposite(team);
 const politicians=S.players.filter(p=>hasAbility(p,'politician')&&p.alignment!==team&&baseActive(p,new Set(),true));
 if(politicians.length){S.v5Outcome={team,reason,politicians:politicians.map(p=>p.id)};event('victory_pending',{team,reason});return}
 finish(team==='good'?'善良获胜':'邪恶获胜',reason);
}
function v5DamselGuess(actor,target){
 if(R[actor.role][1]!=='m')return;
 if(S.v5DamselSpent)throw Error('爪牙阵营已经使用过本局的猜测机会');
 S.v5DamselSpent=true;
 if(activeAbility(target,'damsel'))v5Win(v5Opposite(target.alignment),'爪牙正确猜中落难少女');
}
function v5Check(){
 if(S.phase==='ended'||S.batchDeaths||S.v5Outcome)return;
 for(const e of S.effects.filter(e=>e.kind==='v5_host'&&e.unpoisoned)){
  const d=v5Player(e.source);if(activeAbility(d,'lleech')&&!v5Player(e.target)?.alive)v5Die(d,'lleech_host',null,true);
 }
 if(!S.players.some(p=>p.alive&&isDemon(p)))v5Win('good','没有存活恶魔');
 else if(S.players.filter(p=>p.alive).length<=2)v5Win('evil','只剩两人存活');
}
function v5Protection(p,cause,ignoreLleech=false){
 if(!ignoreLleech&&activeAbility(p,'lleech')&&S.effects.some(e=>e.kind==='v5_host'&&e.source===p.id&&v5Player(e.target)?.alive))return '宿主存活';
 if(activeAbility(p,'sailor'))return '水手';
 if(S.players.some(q=>{
  if(!activeAbility(q,'tealady'))return false;
  const near=neighbours(q);
  return near.length===2&&near[0]!==near[1]&&near.includes(p)&&near.every(x=>x.alignment==='good');
 }))return '茶艺师';
 if(cause==='execution'&&S.effects.some(e=>e.kind==='v5_da'&&e.target===p.id&&activeAbility(v5Player(e.source),'devilsadvocate')))return '魔鬼代言人';
 if(cause==='demon'&&S.effects.some(e=>e.kind==='protect'&&e.target===p.id&&activeAbility(v5Player(e.source),'monk')))return '僧侣';
 return '';
}
function v5Die(p,cause,successor=null,forced=false){
 if(!p?.alive)return false;
 const protectedBy=forced?'':v5Protection(p,cause);
 if(protectedBy){event('death_prevented',{player:p.id,cause,source:protectedBy});return false}
 const healthy=valid(p),hosted=S.effects.filter(e=>e.kind==='v5_host'&&e.target===p.id).map(e=>v5Player(e.source)).filter(d=>activeAbility(d,'lleech'));
 p.alive=false;if(S.phase==='night')p.diedNight=S.round;
 event('player_died',{player:p.id,cause});
 if(healthy&&hasAbility(p,'barber'))enqueue('v5_barber',p);
 if(healthy&&hasAbility(p,'poppygrower'))S.v5TeamRelease=S.phase==='night'?S.round:S.round+1;
 if(cause==='execution')for(const q of S.players.filter(q=>q.alive&&q.role==='cannibal')){
  for(const key of Object.keys(q))if(key.startsWith('v5'))delete q[key];
  S.pending=S.pending.filter(x=>x.player!==q.id||x.kind!=='v5_cannibal');
  q.savantDay=null;q.firstDay=S.phase==='night'?S.round:S.round+1;
  q.gained=p.alignment==='good'?p.role:null;q.cannibalPoisoned=p.alignment==='evil';q.gainedUsed=false;q.mealVersion=(q.mealVersion||0)+1;
  if(hasAbility(p,'juggler')&&p.juggle?.round===S.round)q.juggle={...p.juggle,delivered:false,tableJinx:true};
  else q.juggle=null;
  if(q.cannibalPoisoned)enqueue('v5_cannibal',q);
  event('cannibal_meal_resolved',{player:q.id,executee:p.id,ability:q.gained,poisoned:q.cannibalPoisoned});
 }
 if(successor){v5ChangeCharacter(successor,'imp');S.done.push(v5Key('imp',successor))}
 for(const d of hosted)if(d?.alive&&d.role==='lleech')v5Die(d,'lleech_host',null,true);
 return true;
}
function v5ChangeCharacter(p,r,alignment=p.alignment){
 if(p.role===r&&p.alignment===alignment)return;
 for(const key of Object.keys(p))if(key.startsWith('v5'))delete p[key];
 p.cannibalPoisoned=false;
 changeCharacter(p,r,alignment);
 if(r==='lunatic'){
  p.shown=shuffle(['imp','lleech'])[0];
  S.pending.at(-1).text='你的角色是'+R[p.shown][0]+'。';
 }
}
function v5Key(r,p){return [r,p.id,p.version||0,p.mealVersion||0].join(':')}
function v5TaskList(){
 if(S.phase!=='night'||S.v5Outcome)return [];
 const order=S.round===1?SCRIPTS.hengxing.first:['philosopher','alchemist',...SCRIPTS.hengxing.other.slice(1)];
 const tasks=[];
 const add=(r,p,key=v5Key(r,p))=>{if(!S.done.includes(key))tasks.push({r,p,key})};
 const pending=(S.pending||[]).filter(q=>q.kind==='notice'||q.kind==='v5_cannibal'&&v5Player(q.player)?.alive);
 if(pending.length)return pending.map(q=>({r:q.kind,p:v5Player(q.player),key:q.id,pending:q}));
 const gate=S.players.some(p=>activeAbility(p,'poppygrower'));
 for(const r of order){
  if(['minioninfo','demoninfo'].includes(r)){
   if(r==='demoninfo'||!(S.v5StartConcealed??gate))for(const p of S.players.filter(p=>p.alive&&R[p.role][1]===(r==='minioninfo'?'m':'d')))add(r,p);
   continue;
  }
  if(r==='poppygrower'){
   if(S.round>1&&S.v5TeamRelease===S.round&&!gate){
    for(const p of S.players.filter(p=>p.alive&&'md'.includes(R[p.role][1])))add('v5_team',p);
   }
   continue;
  }
  if(r==='barber'){
   const d=S.players.find(p=>p.alive&&isDemon(p));
   if(d)for(const q of S.pending.filter(q=>q.kind==='v5_barber'))tasks.push({key:q.id,r:'v5_barber',p:d,pending:q});
   continue;
  }
  if(r==='damsel'){
   const damsels=S.players.filter(p=>activeAbility(p,'damsel'));
   if(damsels.length)for(const p of S.players.filter(p=>p.alive&&R[p.role][1]==='m'&&!p.v5DamselTold))add('damsel',p);
   continue;
  }
  for(const p of S.players){
   if(!p.alive||!(hasAbility(p,r)||r==='juggler'&&p.role==='cannibal'&&p.juggle?.tableJinx))continue;
   if(['philosopher','huntsman'].includes(r)&&abilityUsed(p,r))continue;
   if(r==='alchemist'&&p.v5Alchemy)continue;
   if(r==='juggler'&&(!p.juggle||p.juggle.delivered||p.juggle.round!==S.round-1))continue;
   if(r==='chambermaid'&&S.players.filter(q=>q.alive).length<3)continue;
   if(['imp','lleech'].includes(r)&&goodDemonCannotAttack(p)&&S.round>1)continue;
   if(r==='lunatic'){
    if(!p.v5LunaticTold)add('v5_lunatic_start',p);
    if(S.round>1||p.shown==='lleech')add('v5_lunatic_pick',p);
    continue;
   }
   if(r==='lleech'&&!p.v5HostSet)add('v5_host_setup',p);
   else if(r!=='lleech'||S.round>1)add(r,p);
  }
 }
 return tasks;
}
function v5Heading(t){return name(t.p.id)+' · '+({notice:'私下通知',minioninfo:'爪牙初始信息',demoninfo:'恶魔初始信息',v5_team:'邪恶互认',v5_lunatic_start:'疯子 · 模拟初始信息',v5_lunatic_pick:'疯子 · 模拟选择',v5_host_setup:'痢蛭 · 选择宿主',v5_cannibal:'食人族 · 模拟能力',v5_barber:'理发师 · 恶魔换角',damsel:'告知爪牙落难少女在场'}[t.r]||R[t.r][0])}
function v5Targets(r){return ['fortune','chambermaid','v5_barber'].includes(r)?2:['sailor','lleech','v5_host_setup','poisoner','snakecharmer','monk','devilsadvocate','fearmonger','huntsman','imp','v5_lunatic_pick'].includes(r)?1:0}
// A preview must never consume a Goon trigger or disclose the selector to the Goon.
function v5ChosenGoons(t,players){
 if(t.r==='v5_barber')return []; // The Demon chooses with the Barber's ability.
 return players.filter(p=>activeAbility(p,'goon')&&p.v5GoonNight!==S.round);
}
function v5TriggerGoons(actor,goons){
 for(const goon of goons){
  goon.v5GoonNight=S.round;
  v5Effect('v5_goon',goon,actor);
  if(goon.alignment===actor.alignment)continue;
  goon.alignment=actor.alignment;
  event('ability_state_changed',{player:goon.id,alignment:goon.alignment,ability:'goon'});
  enqueue('notice',goon,{text:'你现在的阵营是'+(goon.alignment==='good'?'善良':'邪恶')+'。'});
 }
}
function v5Choices(t,ids){
 const {r,p}=t,ps=ids.map(v5Player),ok=activeAbility(p,r)&&!v5ChosenGoons(t,ps).length;
 const list=(xs,f=x=>String(x))=>xs.map(x=>({value:String(x),label:f(x)}));
 if(r==='general')return list(['even','good','evil'],k=>({even:'均势',good:'善良占优',evil:'邪恶占优'})[k]);
 if(r==='fortune'&&ps.length===2)return list(ok?[Number(ps.some(q=>isDemon(q)||q.id===S.red))]:[0,1],x=>x?'是':'否');
 if(r==='chambermaid'&&ps.length===2){
  if(new Set(ids).size!==2||ps.some(q=>!q?.alive||q.id===p.id))throw Error('请重新选两名玩家。');
  const woke=currentGameEvents().filter(e=>e.round===S.round&&e.phase==='night'&&e.type==='night_woke').map(e=>e.payload.actor);
  return list(ok?[ps.filter(q=>woke.includes(q.id)).length]:[0,1,2]);
 }
 if(r==='juggler')return list((ok||p.juggle.tableJinx&&baseActive(p))?[p.juggle.correct]:[0,1,2,3,4,5]);
 if(r==='sailor'&&ps.length===1&&!v5ChosenGoons(t,ps).length)return list([...new Set([p.id,ps[0].id])],id=>name(id)+'醉酒');
 if(r==='v5_cannibal')return list(['none',...scriptRoles().filter(k=>R[k][1]==='t'&&!['cannibal','alchemist'].includes(k))],k=>k==='none'?'不安排额外行动':R[k][0]);
 if(r==='alchemist')return list(scriptRoles().filter(k=>R[k][1]==='m'),k=>R[k][0]);
 if(r==='philosopher')return list(scriptRoles().filter(k=>['t','o'].includes(R[k][1])&&k!==r),k=>R[k][0]);
 if(r==='huntsman'&&ps.length===1&&ok&&hasAbility(ps[0],'damsel'))return list(scriptRoles().filter(k=>R[k][1]==='t'&&!S.players.some(q=>q.role===k)),k=>R[k][0]);
 if(r==='imp'&&ps[0]===p&&ok&&!v5Protection(p,'demon'))return list(S.players.filter(q=>q.alive&&R[q.role][1]==='m').map(q=>q.id),name);
 return [];
}
function v5NightMessage(t,choice, bluffs=S.bluffs||[]){
 const {r,p}=t;
 if(r==='notice')return t.pending.text;
 if(r==='damsel')return '落难少女在场。';
 if(['minioninfo','demoninfo','v5_team'].includes(r)){
  const demon=R[p.role][1]==='d';
  const seats=S.players.filter(q=>q.alive&&q.id!==p.id&&R[q.role][1]==='m').map(q=>name(q.id));
  const ds=S.players.filter(q=>q.alive&&isDemon(q)).map(q=>name(q.id));
  const lunatics=S.players.filter(q=>activeAbility(q,'lunatic')).map(q=>name(q.id));
  if(!demon)return '恶魔：'+(ds.join('、')||'无')+'。其他爪牙：'+(seats.join('、')||'无')+'。';
  const hidden=r==='demoninfo'&&(S.v5StartConcealed??S.players.some(q=>activeAbility(q,'poppygrower')));
  return (hidden?'':'爪牙：'+(seats.join('、')||'无')+'。')+(S.round===1?' 可用伪装：'+bluffs.map(k=>R[k][0]).join('、')+'。':'')+(lunatics.length?' 疯子：'+lunatics.join('、')+'。':'');
 }
 if(choice&&r==='general')return '目前局势：'+choice.label+'。';
 if(choice&&r==='juggler')return jugglerNightMessage(choice.label);
 if(choice&&['fortune','chambermaid'].includes(r))return choice.label+'。';
 if(choice&&r==='alchemist')return '你拥有'+choice.label+'的能力。';
 return '';
}
function v5Resolve(t,ids,value,pass=false,text=''){
 if(v5TaskList()[0]?.key!==t.key)throw Error('请按当前夜序操作');
 const {r,p}=t,qs=ids.map(v5Player),q=qs[0];
 if(S.round===1&&S.v5StartConcealed===undefined&&!['alchemist','philosopher'].includes(r))S.v5StartConcealed=S.players.some(p=>activeAbility(p,'poppygrower'));
 if(pass&&!['philosopher','huntsman','v5_barber'].includes(r))throw Error('此行动不可跳过');
 if(!pass&&(ids.length!==v5Targets(r)||qs.some(x=>!x)||new Set(ids).size!==ids.length))throw Error('请选择正确数量的不同目标');
 if(!pass){
  if((['chambermaid','monk'].includes(r)&&qs.includes(p))||((['chambermaid','snakecharmer','sailor','devilsadvocate','huntsman'].includes(r)||r==='v5_host_setup')&&qs.some(x=>!x.alive)))throw Error('目标不符合存活或不能选自己的限制');
  if(r==='devilsadvocate'&&q.id===p.v5LastDA&&p.v5LastDANight===S.round-1)throw Error('不能连续两夜选同一人');
  if(r==='v5_lunatic_pick'&&p.shown==='lleech'&&!p.v5LunaticPickedHost&&!q.alive)throw Error('模拟痢蛭的宿主必须存活');
  if(r==='v5_barber'&&qs.some(x=>isDemon(x)&&x!==p))throw Error('不可选其他恶魔');
 }
 const choices=pass?[]:v5Choices(t,ids),choice=choices.find(x=>x.value===value);
 if(choices.length&&!choice)throw Error('请选择一个当前可用的选项');
 const message=v5NightMessage(t,choice)||(r==='v5_lunatic_start'?text.trim():'');
 if(r==='v5_lunatic_start'&&!message)throw Error('请填写实际告知的模拟初始信息');
 if(pass){
  if(r!=='v5_barber')event('night_woke',{actor:p.id,ability:r});
  event('ability_passed',{actor:p.id,ability:r});
 }
 else{
  const goons=v5ChosenGoons(t,qs);
  event('ability_chosen',{actor:p.id,ability:r,targets:ids,choice:value});
  v5TriggerGoons(p,goons);
  if(r==='general'&&text.trim())event('storyteller_decided',{actor:p.id,ability:r,note:text.trim()});
  if(!['notice','minioninfo','demoninfo','v5_team','damsel','v5_barber','v5_cannibal'].includes(r))event('night_woke',{actor:p.id,ability:r});
  if(message){event('information_delivered',{actor:p.id,recipient:p.id,ability:r,content:message,value});pendingResult={title:'发给'+name(p.id),body:message,copyText:message}}
  if(r==='damsel')p.v5DamselTold=true;
  if(r==='v5_lunatic_start'){
   p.v5LunaticTold=true;
   const demon=S.players.find(x=>x.alive&&isDemon(x));
   if(demon&&p.shown==='imp'&&activeAbility(p,'lunatic')&&S.round>1)enqueue('notice',demon,{text:'疯子是'+name(p.id)+'。'});
  }
  if(r==='v5_lunatic_pick'&&p.shown==='lleech')p.v5LunaticPickedHost=true;
  if(r==='v5_lunatic_pick'&&activeAbility(p,'lunatic')){
   const demon=S.players.find(x=>x.alive&&isDemon(x));
   if(demon)enqueue('notice',demon,{text:'疯子是'+name(p.id)+'，本夜选择了'+name(q.id)+'。'});
  }
  if(['philosopher','huntsman'].includes(r))spendAbility(p,r);
  if(r==='juggler')p.juggle.delivered=true;
  if(r==='devilsadvocate'){p.v5LastDA=q.id;p.v5LastDANight=S.round}
  if(r==='v5_cannibal'){
   p.gained=value==='none'?null:value;
   event('cannibal_simulation_set',{player:p.id,ability:p.gained});
  }
  if(r==='v5_host_setup'){
   p.v5HostSet=true;
   if(goons.length)v5Effect('v5_host',p,q,{unpoisoned:true});
   else if(activeAbility(p,'lleech'))v5Effect('v5_host',p,q);
   S.done.push(v5Key('lleech',p));
  }
  if(r==='v5_barber'){
   const source=v5Player(t.pending.player);
   if(source){
    const [a,b]=qs,ar=a.role,br=b.role;
    v5ChangeCharacter(a,br);v5ChangeCharacter(b,ar);
   }
  }
  if(r==='alchemist'||activeAbility(p,r)){
   if(r==='alchemist'){
    p.v5Alchemy=value;p.v5ExtraAbility=value;
    event('ability_gained',{player:p.id,ability:value});
   }
   if(r==='philosopher'){
    p.v5Philosophy=value;p.firstDay=S.round;
    if(p.role==='philosopher')p.gained=value;else p.v5ExtraAbility=value;
    if(value==='lunatic')p.shown=shuffle(['imp','lleech'])[0];
    event('ability_gained',{player:p.id,ability:value});
   }
   if(r==='sailor')v5Effect('v5_sailor',p,v5Player(value));
   if(r==='poisoner')v5Effect('v5_poison',p,q);
   if(r==='monk')v5Effect('protect',p,q);
   if(r==='devilsadvocate')v5Effect('v5_da',p,q);
   if(r==='fearmonger'){
    if(p.v5Fear!==q.id){const announcement='恐惧之灵选择了一个新目标。';event('public_announcement',{ability:r,text:announcement});pendingResult={title:'公开播报',body:announcement,copyText:announcement}}
    p.v5Fear=q.id;
   }
   if(r==='snakecharmer'&&isDemon(q)){
    const oldRole=p.role,oldAlignment=p.alignment;
    v5ChangeCharacter(p,q.role,q.alignment);v5ChangeCharacter(q,oldRole,oldAlignment);
    v5Effect('snake_poison',q,q);S.done.push(v5Key('snakecharmer',q));
   }
   if(r==='huntsman'&&choice)v5ChangeCharacter(q,value);
   if((r==='imp'||(r==='lleech'&&S.round>1))&&!goodDemonCannotAttack(p))v5Die(q,'demon',r==='imp'&&q===p?v5Player(value):null);
  }
  event('ability_resolved',{actor:p.id,ability:r,targets:ids});
 }
 if(t.pending)S.pending=S.pending.filter(q=>q.id!==t.key);
 S.done.push(t.key);v5Check();
}
