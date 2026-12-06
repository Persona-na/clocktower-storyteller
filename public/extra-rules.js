// Curated, fixed-role scripts. No mutations of saved games occur on load.
const EXTRA_START_INFO = ['washerwoman','librarian','investigator','chef','clockmaker','noble'];
function extraRandomSetup(n,rng,script){
 const pool=t=>SCRIPTS[script].roles.filter(r=>R[r][1]===t);
 const mins=shuffle(pool('m'),rng).slice(0,COUNTS[n][2]), demon='imp';
 const [nt,no]=setupCounts(n,demon,mins.includes('baron'),script);
 let towns,accepted=false;
 for(let k=0;k<500;k++){
  towns=shuffle(pool('t'),rng).slice(0,nt);
  if(script==='ngj'){
   if(towns.some(r=>['empath','chambermaid'].includes(r))){accepted=true;break;}
  }else{
   const equivalent=towns.map(r=>r==='noble'?'investigator':r==='cannibal'?'undertaker':r);
   if(tbSetupPruningReasons(equivalent).length)continue;
   if(mins.includes('marionette')&&n<10&&towns.includes('investigator'))continue;
   if(script==='pies'&&!towns.some(r=>['noble','cannibal'].includes(r)))continue;
   accepted=true;break;
  }
 }
 if(!accepted)throw Error('未找到合适的配板，请重试');
 const roles=shuffle([...towns,...shuffle(pool('o'),rng).slice(0,no),...mins,demon],rng);
 const mi=roles.indexOf('marionette'),di=roles.indexOf(demon);
 if(mi>=0){const neighbour=(di+(rng()<.5?1:n-1))%n;[roles[mi],roles[neighbour]]=[roles[neighbour],roles[mi]];}
 const players=roles.map((r,i)=>({id:'p'+(i+1),seat:i+1,role:r,shown:r,alignment:/[md]/.test(R[r][1])?'evil':'good',alive:true,vote:true,used:false,version:0,enteredRound:1,firstDay:1}));
 for(const p of players.filter(p=>['drunk','marionette'].includes(p.role))){
  const available=shuffle(SCRIPTS[script].roles.filter(r=>(p.role==='drunk'?R[r][1]==='t':['t','o'].includes(R[r][1]))&&r!=='drunk'&&!players.some(q=>q.role===r||q.shown===r)),rng);
  if(!available.length)throw Error('没有可分配的所见身份');p.shown=available[0];
 }
 const result={script,players,red:shuffle(players.filter(p=>p.alignment==='good'),rng)[0].id,bluffs:n<7?[]:shuffle([...pool('t'),...pool('o')].filter(r=>!players.some(p=>p.role===r||p.shown===r)),rng).slice(0,3)};
 const error=setupError(players,script);if(error)throw Error(error);return result;
}
function extraSetupError(players,script){
 const p=players.find(p=>p.role==='marionette');if(!p)return '';
 const i=players.indexOf(p),n=players.length;
 if(![-1,1].some(dir=>isDemon(players[(i+dir+n)%n])))return '提线木偶开局必须与恶魔相邻（包含首尾座位）';
 if(!SCRIPTS[script].roles.includes(p.shown)||!['t','o'].includes(R[p.shown]?.[1])||p.shown==='drunk'||players.some(q=>q.id!==p.id&&(q.role===p.shown||q.shown===p.shown)))return '提线木偶须看到一个未分配的善良身份，与酒鬼所见身份也不能重复';
 return '';
}
function extraEpoch(p,r){return p.role==='cannibal'&&r!==p.role?p.mealVersion||0:0}
function extraTaskKey(r,p){return r+':'+p.id+':'+extraEpoch(p,r)}
function extraStartKey(p,r){return r+':'+extraEpoch(p,r)}
function extraNightOrder(){
 const s=SCRIPTS[scriptId()],order=[...(S.round===1?s.first:s.other)];
 // Newly inherited starting abilities wake once, adjacent to their ordinary information slot.
 if(S.round>1)for(const r of s.first.filter(r=>EXTRA_START_INFO.includes(r))){
  if(!S.players.some(p=>p.alive&&apparentAbility(p,r)&&!p.extraStartDone?.[extraStartKey(p,r)]))continue;
  const next=s.first.slice(s.first.indexOf(r)+1).find(x=>order.includes(x));
  order.splice(next?order.indexOf(next):order.length,0,r);
 }
 return order;
}
function extraTaskList(){
 const urgent=(S.pending||[]).filter(q=>q.kind==='notice'||q.kind==='cannibal_meal'||(q.kind==='klutz'&&q.knownDead));
 if(urgent.length)return urgent.map(q=>({r:q.kind,p:S.players.find(p=>p.id===q.player),key:q.id,pending:q}));
 const out=[];
 for(const r of extraNightOrder()){
  if(r==='evilinfo'){if(S.players.length>=7&&!S.done.includes(r))out.push({r,key:r});continue;}
  if(r==='marionette'){
   const m=S.players.find(p=>p.role==='marionette'),p=S.players.find(isDemon);
   if(m&&p&&!S.done.includes('marionette'))out.push({r,p,key:'marionette',marionette:m});continue;
  }
  if(r==='sage'){
   for(const q of (S.pending||[]).filter(q=>q.kind==='sage'))out.push({r,p:S.players.find(p=>p.id===q.player),pending:q,key:q.id});
   continue;
  }
  for(const p of S.players){
   if(!apparentAbility(p,r))continue;
   if(r==='raven'?!(!p.alive&&p.diedNight===S.round):!p.alive)continue;
   if(r==='imp'&&goodDemonCannotAttack(p))continue;
   if(r==='undertaker'&&!S.executedDead)continue;
   if(r==='chambermaid'&&S.players.filter(q=>q.alive&&q.id!==p.id).length<2)continue;
   if(EXTRA_START_INFO.includes(r)&&p.extraStartDone?.[extraStartKey(p,r)])continue;
   const key=extraTaskKey(r,p);if(!S.done.includes(key))out.push({r,p,key});
  }
 }
 return out;
}
function extraTargets(r){return ['poisoner','monk','imp','butler','raven'].includes(r)?1:['fortune','chambermaid'].includes(r)?2:0}
function validateExtraTargets(t,ids){
 if(ids.length!==extraTargets(t.r)||new Set(ids).size!==ids.length)throw Error('目标数量错误');
 const ps=ids.map(id=>S.players.find(p=>p.id===id));if(ps.some(p=>!p))throw Error('目标不存在');
 if(['monk','butler','chambermaid'].includes(t.r)&&ids.includes(t.p.id))throw Error('不能选择自己');
 if(t.r==='chambermaid'&&ps.some(p=>!p.alive))throw Error('侍女必须选择两名存活玩家，请让玩家重新选择');
 return ps;
}
function extraEffective(p,r,evenDead=false){return hasAbility(p,r)&&baseActive(p,new Set(),evenDead)}
function extraUnreliable(p){return p.role==='drunk'||p.role==='marionette'||poison(p)}
function extraInformationOptions(t,ids=[]){
 const {r,p}=t,any=p&&extraUnreliable(p),reason=any?'没有有效的该能力或处于醉毒：可给此格式的真或假信息':'按当前场面及合法错误识别计算';
 if(r==='cannibal_meal')return cannibalMealOptions(t.pending);
 if(r==='marionette')return [{value:t.marionette.id,label:`${name(t.marionette.id)}是你的提线木偶。`,reason:'只告知恶魔；不唤醒提线木偶，不告知其他爪牙。'}];
 if(r==='chambermaid'){
  if(ids.length!==2)return [];const ps=validateExtraTargets(t,ids);
  const woke=new Set(currentGameEvents().filter(e=>e.round===S.round&&e.phase==='night'&&e.type==='night_woke'&&e.payload.ownAbility).map(e=>e.payload.player));
  const count=ps.filter(q=>woke.has(q.id)).length;
  return [0,1,2].filter(n=>any||n===count).map(n=>({value:String(n),label:String(n),truth:n===count,reason:reason+'；仅统计当晚已确认的自身能力唤醒'}));
 }
 if(r==='noble'){
  const out=[];for(let i=0;i<S.players.length;i++)for(let j=i+1;j<S.players.length;j++)for(let k=j+1;k<S.players.length;k++){
   const ps=[S.players[i],S.players[j],S.players[k]],truth=alignChoices(ps[0]).some(a=>alignChoices(ps[1]).some(b=>alignChoices(ps[2]).some(c=>a+b+c===1)));
   if(any||truth)out.push({value:ps.map(p=>p.id).join(':'),label:`${ps.map(p=>p.seat+'号').join('、')}中恰好一人是邪恶阵营`,truth,reason});
  }return out;
 }
 if(['clockmaker','sage'].includes(r))return svInformationOptions(t,ids);
 return tbInformationOptions(t,ids);
}
function extraResolveNight(t,ids,choice,note=''){
 if(taskList()[0]?.key!==t.key)throw Error('步骤已变化，请按当前SOP执行');
 const ps=validateExtraTargets(t,ids),r=t.r,p=t.p,options=extraInformationOptions(t,ids);
 choice=options.find(o=>o.value===choice?.value);
 if(options.length&&!choice)throw Error('请选择当前合法的信息');
 if(r==='cannibal_meal'){applyCannibalMeal(t.pending,choice,note);return;}
 if(r==='marionette'){
  event('information_delivered',{recipient:p.id,ability:r,content:choice.label,value:choice.value});
  event('ability_resolved',{actor:p.id,ability:r});S.done.push(t.key);return;
 }
 event('night_woke',{player:p.id,ability:r,ownAbility:true});
 event('ability_chosen',{actor:p.id,ability:r,targets:[...ids]});
 const ok=extraEffective(p,r,['raven','sage'].includes(r));
 if(ok&&['poisoner','monk'].includes(r)){
  const effect={id:'effect_'+S.seq,kind:r==='poisoner'?'poison':'protect',source:p.id,target:ps[0].id};S.effects.push(effect);event('effect_created',effect);
 }
 if(ok&&r==='butler'){p.master=ps[0].id;event('ability_state_changed',{player:p.id,master:p.master});}
 if(ok&&r==='imp')extraDemonAttack(p,ps[0]);
 if(choice){event('storyteller_decided',{ability:r,choice:choice.value,reason:choice.reason,note});event('information_delivered',{recipient:p.id,ability:r,content:r==='spy'?spyGrimoireText():choice.label,value:choice.value,targets:[...ids]});}
 if(EXTRA_START_INFO.includes(r)){p.extraStartDone=p.extraStartDone||{};p.extraStartDone[extraStartKey(p,r)]=true;}
 if(t.pending)S.pending=S.pending.filter(q=>q.id!==t.pending.id);
 S.done.push(t.key);event('ability_resolved',{actor:p.id,ability:r,effective:ok,targets:[...ids],note});check();
}
function extraDemonAttack(p,q){
 if(goodDemonCannotAttack(p)||!q.alive||tbDemonProtected(q))return;
 if(extraEffective(q,'mayor')){
  const seat=prompt('镇长可转移死亡。输入替代目标座位；留空不转移');
  if(seat){const next=S.players.find(v=>v.seat===Number(seat));if(!next||next.id===q.id)throw Error('无效转移目标');event('storyteller_decided',{mayorBounce:next.id});q=next;}
 }
 if(!q.alive||tbDemonProtected(q))return;
 q.killedBy=p.id;die(q,q.id===p.id?'imp_self':'demon');
}
function extraDie(p,cause){
 if(!p.alive)return;
 const n=S.players.filter(q=>q.alive).length,healthy=valid(p),food=structuredClone(p),misregister=canMisregister(p);
 p.alive=false;if(S.phase==='night')p.diedNight=S.round;
 event('player_died',{player:p.id,cause});
 S.effects=S.effects.filter(e=>e.source!==p.id);
 if(healthy&&hasAbility(p,'saint')&&cause==='execution'){finish(p.alignment==='evil'?'善良获胜':'邪恶获胜','圣徒能力持有者因处决死亡');return;}
 if(p.role==='imp'){
  let next=S.players.find(q=>q.alive&&hasAbility(q,'scarlet')&&valid(q)&&n>=5);
  if(!next&&cause==='imp_self')next=S.players.find(q=>q.alive&&R[q.role][1]==='m');
  if(next){changeCharacter(next,'imp');S.done.push(extraTaskKey('imp',next));}
 }
 if(apparentAbility(p,'sage')&&['demon','imp_self'].includes(cause))enqueue('sage',p,{killer:p.killedBy});
 if(apparentAbility(p,'klutz'))enqueue('klutz',p,{healthyAtDeath:healthy,knownDead:S.phase==='day'});
 if(cause==='execution')for(const c of S.players.filter(q=>q.alive&&q.role==='cannibal')){
  // Keep the latest executee even through temporary poison: their ability works when sobriety returns.
  c.gained=null;c.gainedUsed=false;c.cannibalPoisoned=false;c.cannibalShown=null;
  S.effects=S.effects.filter(e=>e.source!==c.id);
  enqueue('cannibal_meal',c,{food,misregister});
 }
 check();
}
function cannibalMealOptions(q){
 const food=q.food,good=scriptRoles().filter(r=>['t','o'].includes(R[r][1])),out=[];
 const add=(value,label,role,poisoned=false,shown=null)=>out.push({value,label,role,poisoned,shown,reason:'仅供说书人裁定，不向食人族透露死者真实角色或所获能力。'});
 if(food.alignment==='good')add('real',`获得${R[food.role][0]}能力`,food.role,false,food.role==='drunk'?food.shown:null);
 if(q.misregister&&food.role==='spy')for(const r of good.filter(r=>r!=='drunk'))add('register:'+r,`间谍识别为善良${R[r][0]}，获得该能力`,r);
 if(food.alignment==='evil'||(q.misregister&&hasAbility(food,'recluse'))){
  add('poison:none','识别为邪恶：中毒，暂不模拟能力',null,true);
  for(const r of good.filter(r=>!['drunk','cannibal'].includes(r)))add('poison:'+r,`识别为邪恶：中毒，模拟${R[r][0]}`,r,true);
 }
 return out;
}
function applyCannibalMeal(q,choice,note=''){
 if(!(S.pending||[]).some(p=>p.id===q.id))throw Error('这次继承已处理');
 const p=S.players.find(p=>p.id===q.player),option=cannibalMealOptions(q).find(o=>o.value===choice?.value);
 if(!option)throw Error('请选择合法的继承或中毒模拟');
 p.gained=option.role;p.gainedUsed=false;p.cannibalPoisoned=option.poisoned;p.cannibalShown=option.shown;
 p.mealVersion=(p.mealVersion||0)+1;p.master=null;p.meal=q.food.id;
 event('cannibal_meal_resolved',{player:p.id,executee:q.food.id,ability:p.gained,poisoned:p.cannibalPoisoned,choice:option.value,note});
 event('ability_gained',{player:p.id,ability:p.gained,source:'cannibal'});
 S.pending=S.pending.filter(x=>x.id!==q.id);
 if(p.gained==='butler')enqueue('notice',p,{text:'你获得了管家的能力。每晚选择自己以外的一名玩家；明天只有他也投票时，你才能投票。'});
 event('ability_resolved',{actor:p.id,ability:'cannibal_meal'});check();
}
function extraShoot(p,q,recluse=false){
 if(!p?.alive||!q)throw Error('请选择存活的宣称者和有效目标');
 const ok=extraEffective(p,'slayer')&&!abilityUsed(p,'slayer');
 event('ability_chosen',{actor:p.id,ability:'slayer',target:q.id});
 if(apparentAbility(p,'slayer'))spendAbility(p,'slayer');
 if(ok&&(isDemon(q)||(hasAbility(q,'recluse')&&canMisregister(q)&&recluse)))die(q,'slayer');
 event('ability_resolved',{actor:p.id,ability:'slayer',target:q.id,effective:ok});
}
function extraArtist(p,question,truth,answer){
 if(!p?.alive||!apparentAbility(p,'artist')||abilityUsed(p,'artist'))throw Error('该玩家没有待使用的艺术家问答');
 if(!question.trim())throw Error('请填写玩家的问题');
 if(!artistChoices(p,truth).includes(answer))throw Error('答案不符合当前规则');
 spendAbility(p,'artist');event('information_delivered',{recipient:p.id,ability:'artist',question,truth,answer,truthConfirmedByStoryteller:true});
 pendingResult={title:'艺术家 · 私下回复',body:{yes:'是',no:'否',unknown:'不知道'}[answer]};pendingResult.copyText=pendingResult.body;
}
function extraEndDay(){
 if((S.pending||[]).some(q=>q.kind==='klutz'&&q.knownDead))throw Error('请先记录呆瓜的公开选择');
 const lead=dayLeader();if(!confirm(lead?'确认处决 '+name(lead.target)+'？':'确认今天无人被处决？'))return;
 if(lead)execute(S.players.find(p=>p.id===lead.target));
 else if(S.players.filter(p=>p.alive).length===3){const mayor=S.players.find(p=>extraEffective(p,'mayor'));if(mayor)finish(mayor.alignment==='evil'?'邪恶获胜':'善良获胜','镇长能力：三人存活且今天无人被处决');}
 toNight();
}
function extraNominate(a,b){
 const actor=S.players.find(p=>p.id===a),target=S.players.find(p=>p.id===b);
 if(!actor?.alive||!target||S.currentVote)throw Error('当前不能发起该提名');
 if(S.nominations.some(n=>n.actor===a)||S.nominations.some(n=>n.target===b))throw Error('该玩家今天已经提名或被提名');
 event('nomination_started',{actor:a,target:b,character:actor.role,characterType:R[actor.role][1]});
 if(apparentAbility(target,'virgin')&&!abilityUsed(target,'virgin')){
  spendAbility(target,'virgin');event('ability_state_changed',{player:b,used:true});
  const town=R[actor.role][1]==='t'||(hasAbility(actor,'spy')&&canMisregister(actor)&&confirm('间谍此次识别为镇民并触发纯洁者？'));
  if(extraEffective(target,'virgin')&&town){event('ability_triggered',{actor:b,ability:'virgin',target:a});execute(actor);toNight();pendingResult={title:'纯洁者能力触发',body:`${name(a)}立即被处决，今天结束。`};return;}
  pendingResult={title:'纯洁者首次提名已结算',body:'本次没有立即处决，继续正常投票；首次提名机会已消耗。'};
 }
 S.currentVote={id:S.seq,actor:a,target:b,votes:[],threshold:Math.ceil(S.players.filter(p=>p.alive).length/2)};event('vote_started',{nomination:S.currentVote.id});
}
