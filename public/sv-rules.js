// Sects & Violets: state-dependent effects, typed choices and storyteller decisions.
function nearestTowns(p){const i=S.players.indexOf(p);return [-1,1].map(dir=>{for(let k=1;k<S.players.length;k++){const q=S.players[(i+dir*k+S.players.length*2)%S.players.length];if(R[q.role][1]==='t')return q}}).filter(Boolean)}
function abilityAlive(p,seen=new Set()){if(!p)return false;if(p.alive)return true;const d=S.players.find(q=>q.id===p.keptBy);return R[p.role][1]==='m'&&d?.role==='vigormortis'&&baseActive(d,seen)}
function baseActive(p,seen=new Set(),evenDead=false){return !!p&&(evenDead||abilityAlive(p,seen))&&p.role!=='drunk'&&!impairments(p,seen).length}
function impairments(p,seen=new Set()){
 if(scriptId()==='edo')return edoImpair(p,seen);
 if(scriptId()==="sword")return swordImpair(p,seen);
 if(isAsylum())return asylumImpairments(p,seen);
 if(!p||seen.has(p.id))return [];seen=new Set(seen);seen.add(p.id);const out=[];
 if(p.role==='drunk')out.push({kind:'drunk',reason:'酒鬼'});
 if(p.role==='cannibal'&&p.cannibalPoisoned)out.push({kind:'poison',reason:'食人族吃到被识别为邪恶的玩家'});
 if(p.role==='cannibal'&&p.gained==='drunk')out.push({kind:'drunk',reason:'食人族获得酒鬼能力'});
 for(const e of S.effects){if(e.target!==p.id)continue;const src=S.players.find(q=>q.id===e.source);if(e.kind==='snake_poison')out.push({kind:'poison',reason:'舞蛇人永久中毒'});
 else if(e.kind==='poison'&&src?.role==='poisoner'&&baseActive(src,seen))out.push({kind:'poison',reason:'投毒者'});
 else if(e.kind==='sweetheart_drunk'&&src&&hasAbility(src,'sweetheart')&&baseActive(src,seen,true))out.push({kind:'drunk',reason:'心上人死亡'});
 }
 if(isV5())return out.concat(v5ExtraImpairments(p,seen));
 if(!['sv','oasis'].includes(scriptId()))return out;
 for(const q of S.players){if(q.id===p.id)continue;
 if(q.role==='nodashii'&&nearestTowns(q).some(x=>x.id===p.id)&&baseActive(q,seen))out.push({kind:'poison',reason:'诺达鲺最近镇民'});
 if(q.role==='philosopher'&&q.gained===p.role&&baseActive(q,seen))out.push({kind:'drunk',reason:'哲学家取得同角色能力'});
 if(q.keptBy&&R[q.role][1]==='m'&&q.vigSide!==undefined){const near=nearestTowns(q)[q.vigSide];const d=S.players.find(x=>x.id===q.keptBy);if(!q.alive&&near?.id===p.id&&d?.role==='vigormortis'&&baseActive(d,seen))out.push({kind:'poison',reason:'亡骨魔保留爪牙的邻座'})}
 }
 return out;
}
function activeAbility(p,r){return hasAbility(p,r)&&baseActive(p)&&!(r==='witch'&&S.players.filter(p=>p.alive).length<=3)}
function vortoxActive(){return S.players.some(p=>p.role==='vortox'&&baseActive(p))}
function infoMode(p,r){return vortoxActive()&&R[r]?.[1]==='t'?'false':(impairments(p).length||p.role==='marionette')?'any':'true'}
function taskKey(r,p){return r+':'+p.id+(scriptId()==='sv'?':'+(p.version||0):'')}
function enqueue(kind,p,extra={}){S.pending=S.pending||[];const q={id:'pending_'+S.seq+'_'+S.pending.length,kind,player:p.id,...extra};S.pending.push(q);event('trigger_queued',q);return q}
function pendingTasks(day=false){return(S.pending||[]).filter(q=>day?q.kind==='klutz':q.kind==='klutz'?!!q.knownDead:q.kind!=='barber_swap').map(q=>({key:q.id,r:q.kind,p:S.players.find(p=>p.id===q.player),pending:q}))}
function svTaskList(){
 const urgent=pendingTasks();if(urgent.length)return urgent;
 const order=S.round===1?SCRIPTS.sv.first:SCRIPTS.sv.other,cursor=S.nightCursor||0,out=[];
 // Starting information is gained on acquisition, including a character swap later in the game.
 for(const p of S.players)if(S.round>1&&abilityAlive(p)&&hasAbility(p,'clockmaker')&&!p.startInfoDone&&!S.done.includes(taskKey('clockmaker',p)))out.push({r:'clockmaker',p,key:taskKey('clockmaker',p),start:true});
 for(const p of S.players)if(S.round>1&&twinNeedsPair(p)&&!S.done.includes(taskKey('eviltwin',p)))out.push({r:'eviltwin',p,key:taskKey('eviltwin',p)});
 for(let i=cursor;i<order.length;i++){const r=order[i];if(r==='barber'){for(const t of(S.pending||[]).filter(q=>q.kind==='barber_swap').map(q=>({key:q.id,r:q.kind,p:S.players.find(p=>p.id===q.player),pending:q,index:i})))out.push(t);continue}if(r==='evilinfo'){if(!S.done.includes('evilinfo'))out.push({key:r,r,index:i});continue}
 for(const p of S.players){if(!hasAbility(p,r)||!abilityAlive(p))continue;
 if(isDemon(p)&&r===p.role&&goodDemonCannotAttack(p))continue;
 if(r==='clockmaker'&&p.startInfoDone)continue;
 if(r==='philosopher'&&p.used||r==='seamstress'&&abilityUsed(p,r)||r==='witch'&&S.players.filter(x=>x.alive).length<=3)continue;
 if(r==='eviltwin'&&p.twin&&S.players.some(q=>q.id===p.twin&&q.alignment!==p.alignment))continue;
 if(r==='barber'||r==='sweetheart'||r==='sage')continue;
 if(r==='juggler'&&(!p.juggle||p.juggle.round!==S.round-1||p.juggle.delivered))continue;
 const key=taskKey(r,p);if(!S.done.includes(key))out.push({key,r,p,index:i});
 }}return out;
}
function validateSVTargets(t,ids){const ps=ids.map(id=>S.players.find(p=>p.id===id));if(ps.some(p=>!p))throw Error('目标不存在');if(ids.length!==needTargets(t.r)||new Set(ids).size!==ids.length)throw Error('目标数量错误');if(['dreamer','seamstress'].includes(t.r)&&ids.includes(t.p.id))throw Error('不能选择自己');if(t.r==='snakecharmer'&&!ps[0].alive)throw Error('舞蛇人只能选择存活玩家');return ps}
function svInformationOptions(t,ids=[]){
 const {r,p}=t,ps=ids.map(id=>S.players.find(p=>p.id===id)),out=[],mode=p?infoMode(p,r):'true',reason=mode==='false'?'涡流生效：镇民信息必须为假（醉毒也不例外）':mode==='any'?'醉酒或中毒：此格式的信息可真可假':'按当前场面计算',add=(value,label,truth)=>{if(mode==='any'||(mode==='false'?!truth:truth))out.push({value:String(value),label:String(label),reason,truth})},num=(max,truth)=>{for(let n=0;n<=max;n++)add(n,n,n===truth)},yes=truth=>{add('yes','是',truth);add('no','否',!truth)},pool=scriptRoles();
 if(r==='clockmaker'){const ds=S.players.filter(isDemon),ms=S.players.filter(x=>R[x.role][1]==='m'),n=S.players.length;let d=Infinity;for(const x of ds)for(const y of ms){const gap=Math.abs(S.players.indexOf(x)-S.players.indexOf(y));d=Math.min(d,gap,n-gap)}num(Math.floor(n/2),Number.isFinite(d)?d:0)}
 if(r==='dreamer'&&ps[0])for(const a of pool.filter(x=>['t','o'].includes(R[x][1])))for(const b of pool.filter(x=>['m','d'].includes(R[x][1])))add(a+':'+b,`${R[a][0]} 或 ${R[b][0]}`,ps[0].role===a||ps[0].role===b);
 if(r==='seamstress'&&ps.length===2&&ps.every(Boolean))yes(ps[0].alignment===ps[1].alignment);
 if(r==='flowergirl')yes(currentGameEvents().some(e=>e.round===S.round-1&&e.phase==='day'&&e.type==='vote_recorded'&&e.payload.yes&&e.payload.characterType==='d'));
 if(r==='towncrier')yes(currentGameEvents().some(e=>e.round===S.round-1&&e.phase==='day'&&e.type==='nomination_started'&&e.payload.characterType==='m'));
 if(r==='oracle')num(S.players.length,S.players.filter(q=>!q.alive&&q.alignment==='evil').length);
 if(r==='juggler')num(5,p.juggle?.correct||0);
 if(r==='sage'){const killer=t.pending?.killer;for(let i=0;i<S.players.length;i++)for(let j=i+1;j<S.players.length;j++){const a=S.players[i],b=S.players[j];add(a.id+':'+b.id,`${a.seat}号 或 ${b.seat}号`,a.id===killer||b.id===killer)}}
 if(r==='mathematician'){const count=new Set((S.abnormal||[]).filter(id=>id!==p.id)).size;num(S.players.length,count)}
 if(r==='philosopher'){out.push({value:'pass',label:'今晚暂不使用',reason:'保留每局一次机会'});for(const x of pool.filter(x=>['t','o'].includes(R[x][1])))out.push({value:x,label:'获得 '+R[x][0]+' 的能力',reason:ROLE_INFO[x].hint})}
 if(['cerenovus','pithag'].includes(r))for(const x of pool.filter(x=>r==='pithag'||['t','o'].includes(R[x][1])))out.push({value:x,label:R[x][0]+(r==='pithag'&&S.players.some(q=>q.role===x)?'（已在场，本次无变化）':''),reason:ROLE_INFO[x].hint});
 if(r==='eviltwin'&&ps[0]&&ps[0].alignment!==p.alignment)out.push({value:'pair',label:`双方互认：${p.seat}号 ${R[p.role][0]} ↔ ${ps[0].seat}号 ${R[ps[0].role][0]}`,reason:'两人同时唤醒，让彼此知道对方及其角色'});
 if(r==='sweetheart')for(const q of S.players)out.push({value:q.id,label:`${q.seat}号此后醉酒`,reason:'说书人选择；心上人的死亡能力仍受醉毒影响'});
 if(r==='vig_choice')for(const [side,q]of nearestTowns(p).entries())out.push({value:String(side),label:`${q.seat}号 ${R[q.role][0]} 中毒`,reason:'选择该爪牙最近的顺/逆时针镇民，含死者'});
 if(r==='vig_choice'&&!nearestTowns(p).length)out.push({value:'none',label:'当前没有镇民可中毒',reason:'仅保留该爪牙能力；场上没有合法的镇民目标。'});
 if(r==='barber_swap')out.push({value:'swap',label:'交换这两人的角色',reason:'阵营不变；可选自己，不能选另一名恶魔'});
 if(p&&isDemon(p)&&r===p.role&&S.arbitraryNight===S.round){out.push({value:'prevent_attack',label:'阻止此次恶魔攻击',reason:'麻脸巫婆创造恶魔的当夜，说书人可使该次攻击不生效；不产生死亡、方古转化或亡骨魔保留能力。'},{value:'allow_attack',label:'允许此次恶魔攻击正常结算',reason:'保留恶魔能力的正常结算：包括贤者触发、方古转化及亡骨魔杀爪牙。额外死亡在巫婆裁定步骤记录。'})}
 return out;
}
function changeCharacter(p,r,alignment=p.alignment){const old=p.role,oldAlignment=p.alignment;p.role=r;p.shown=r;p.alignment=alignment;p.used=false;p.gained=null;p.gainedUsed=false;p.startInfoDone=false;p.twin=null;p.juggle=null;p.savantDay=null;p.version=(p.version||0)+1;p.enteredRound=S.round;p.firstDay=S.phase==='night'?S.round:S.round+1;if(R[old][1]!=='m'||R[r][1]!=='m')p.keptBy=null;if(old==='vigormortis'&&r!==old)for(const q of S.players)if(q.keptBy===p.id)q.keptBy=null;S.effects=S.effects.filter(e=>!(e.kind==='snake_poison'&&e.target===p.id)&&(e.source!==p.id||e.kind==='snake_poison'));for(const q of S.players)if(hasAbility(q,'eviltwin')&&q.twin&&!twinPartner(q))S.done=S.done.filter(k=>k!==taskKey('eviltwin',q));event('character_changed',{player:p.id,from:old,to:r,alignment,previousAlignment:oldAlignment});enqueue('notice',p,{text:`你现在的角色是${R[r][0]}，阵营是${alignment==='evil'?'邪恶':'善良'}。`})}
function markAbnormal(p,reason){if(!S.abnormal)S.abnormal=[];if(!S.abnormal.includes(p.id))S.abnormal.push(p.id);event('ability_abnormal',{player:p.id,reason})}
// Compare the actual outcome with normal operation, never count impairment alone.
function trackAbilityOutcome(p,ability,normalResult,reason){
 const interfered=impairments(p).length>0||(R[ability]?.[1]==='t'&&vortoxActive());
 const abnormal=normalResult===false&&interfered;
 if(abnormal)markAbnormal(p,reason);
 return abnormal;
}
function recordInfo(t,choice,note){const abnormal=R[t.r]?.[1]==='t'?trackAbilityOutcome(t.p,t.r,choice.truth,choice.reason):false;event('storyteller_decided',{ability:t.r,choice:choice.value,reason:choice.reason,note});event('information_delivered',{recipient:t.p.id,ability:t.r,content:choice.label,value:choice.value,normalResult:choice.truth,abnormal})}
function svResolveNight(t,ids,choice,note=''){
 if(taskList()[0]?.key!==t.key)throw Error('步骤已变化，请按当前SOP执行');const ps=validateSVTargets(t,ids),r=t.r,p=t.p;
 const choices=svInformationOptions(t,ids);choice=choices.find(c=>c.value===choice?.value);if(choices.length&&!choice)throw Error('请选择当前合法选项');
 if(['dreamer','seamstress','eviltwin'].includes(r)&&!choice)throw Error('请先输入合法目标，再选择信息');
 if(t.pending){resolveSVPending(t,ps,choice,note);return}
 const ok=activeAbility(p,r);event('ability_chosen',{actor:p.id,ability:r,targets:ids,choice:choice?.value});
 if(r==='philosopher'&&choice.value!=='pass'){p.used=true;if(ok){p.gained=choice.value;p.gainedUsed=false;p.firstDay=S.round;p.startInfoDone=false;event('ability_gained',{player:p.id,ability:p.gained})}}
 if(r==='seamstress')spendAbility(p,r);
 if(r==='clockmaker')p.startInfoDone=true;
 if(r==='juggler')p.juggle.delivered=true;
 if(ok){
 if(r==='snakecharmer'&&isDemon(ps[0])){const q=ps[0],oldRole=p.role,oldAlign=p.alignment,demonRole=q.role,demonAlign=q.alignment;changeCharacter(p,demonRole,demonAlign);changeCharacter(q,oldRole,oldAlign);S.effects.push({id:'snake_'+S.seq,kind:'snake_poison',source:q.id,target:q.id});S.done.push(taskKey(q.role,q));event('effect_created',{kind:'snake_poison',source:q.id,target:q.id})}
 if(r==='witch'||r==='cerenovus'){if(r==='witch')S.effects=S.effects.filter(e=>!(e.source===p.id&&e.kind==='curse'));const e={id:'effect_'+S.seq,kind:r==='witch'?'curse':'mad',source:p.id,target:ps[0].id,role:choice?.value,...(r==='cerenovus'?{expiresAtDawn:S.round+1}:{})};S.effects.push(e);event('effect_created',e);if(r==='cerenovus')enqueue('notice',ps[0],{madRole:choice.value,text:`洗脑师选择了你。明天白天及随后的夜晚，你需要努力使他人相信你是${R[choice.value][0]}，否则可能被处决。`})}
 if(r==='eviltwin'){if(ps[0].alignment===p.alignment)throw Error('双子必须是对立阵营');p.twin=ps[0].id;event('twins_paired',{player:p.id,twin:p.twin});recordInfo(t,choice,note);event('information_delivered',{recipient:p.twin,content:name(p.id)+'是你的镜像双子。'})}
 if(r==='pithag'&&!S.players.some(q=>q.role===choice.value)){changeCharacter(ps[0],choice.value);if(R[choice.value][1]==='d'){S.arbitraryNight=S.round;event('arbitrary_deaths_enabled',{source:p.id});enqueue('arbitrary',p,{text:'创造了恶魔：今晚可裁定额外死亡（0人或多人），这些死亡由麻脸巫婆造成。随后逐个收取恶魔选择，并分别决定是否允许该次攻击。获准的恶魔攻击保留其原有死因及能力触发。'})}}
 if(isDemon(p)&&r===p.role){if(S.arbitraryNight===S.round&&choice?.value!=='allow_attack')event('demon_attack_prevented',{actor:p.id,target:ps[0].id,source:'pithag'});else svDemonAttack(p,ps[0])}
 }
 if(choice&&['clockmaker','dreamer','mathematician','flowergirl','towncrier','oracle','seamstress','juggler'].includes(r))recordInfo(t,choice,note);
 if(r==='snakecharmer')trackAbilityOutcome(p,r,ok||!isDemon(ps[0]),'醉毒导致选中恶魔却未交换');
 S.done.push(t.key);if(t.index!==undefined)S.nightCursor=Math.max(S.nightCursor||0,t.index);event('ability_resolved',{actor:p.id,ability:r,effective:ok,targets:ids,note});check();
}
function svDemonAttack(p,q){if(goodDemonCannotAttack(p)){event('demon_attack_prevented',{actor:p.id,target:q.id,source:'house_rule_good_demon'});return}if(!q.alive)return;const r=p.role;
 if(r==='fanggu'&&!S.fangJumped&&R[q.role][1]==='o'){S.fangJumped=true;changeCharacter(q,'fanggu','evil');S.done.push(taskKey('fanggu',q));die(p,'fanggu_jump');return}
 if(r==='vigormortis'&&R[q.role][1]==='m'){q.keptBy=p.id;enqueue('vig_choice',q)}
 q.killedBy=p.id;die(q,'demon');
}
function svOnDeath(p,healthy,cause){
 const can=healthy;
 if(hasAbility(p,'sweetheart')&&can)enqueue('sweetheart',p);
 if(hasAbility(p,'barber')&&can)enqueue('barber_swap',p,{deathRound:S.round,deathPhase:S.phase});
 if(hasAbility(p,'klutz'))enqueue('klutz',p,{healthyAtDeath:can,knownDead:S.phase==='day'});
 if(hasAbility(p,'sage')&&cause==='demon')enqueue('sage',p,{killer:p.killedBy});
}
function resolveSVPending(t,ps,choice,note){const q=t.pending,p=t.p,r=t.r;
 if(r==='sweetheart'){if(baseActive(p,new Set(),true)&&hasAbility(p,'sweetheart')){const e={id:'effect_'+S.seq,kind:'sweetheart_drunk',source:p.id,target:choice.value};S.effects.push(e);event('effect_created',e)}}
 if(r==='vig_choice'){p.vigSide=choice.value==='none'?0:Number(choice.value);event('effect_created',{kind:'vig_poison',source:p.id,anchor:p.keptBy,side:p.vigSide})}
 if(r==='sage'){recordInfo(t,choice,note)}
 if(r==='barber_swap'){const d=S.players.find(x=>x.id===q.demon)||S.players.find(x=>isDemon(x)&&x.alive);if(!d)throw Error('没有可执行交换的存活恶魔');if(ps.some(x=>isDemon(x)&&x.id!==d.id))throw Error('不能选择另一名恶魔');if(baseActive(p,new Set(),true)&&hasAbility(p,'barber')){const [a,b]=ps,ra=a.role,rb=b.role;changeCharacter(a,rb);changeCharacter(b,ra)}}
 event('ability_resolved',{actor:p.id,ability:r,targets:ps.map(p=>p.id),choice:choice?.value,note});S.pending=S.pending.filter(x=>x.id!==q.id);S.done.push(t.key);if(t.index!==undefined)S.nightCursor=Math.max(S.nightCursor||0,t.index);check();
}
function skipSVTask(t){if(taskList()[0]?.key!==t.key)throw Error('步骤已变化');if(t.pending&&['notice','arbitrary'].includes(t.r)){throw Error('此步骤必须完成')}
 if(!['philosopher','seamstress','barber_swap'].includes(t.r))throw Error('此能力不可跳过');if(t.pending)S.pending=S.pending.filter(x=>x.id!==t.key);else{S.done.push(t.key);if(t.index!==undefined)S.nightCursor=Math.max(S.nightCursor||0,t.index)}event('ability_passed',{actor:t.p.id,ability:t.r});check()}
function svEndDayCheck(){if(vortoxActive()&&!S.executed)finish('邪恶获胜','涡流生效且今天没有玩家被处决（死亡不等于处决）')}
function svTwinBlocks(){return S.players.some(p=>hasAbility(p,'eviltwin')&&activeAbility(p,'eviltwin')&&p.alive&&S.players.some(q=>q.id===p.twin&&q.alive&&q.alignment!==p.alignment))}
function svExecutionCheck(p){if(p.alignment==='good'&&S.players.some(q=>activeAbility(q,'eviltwin')&&(q.id===p.id||q.twin===p.id)))finish('邪恶获胜','善良双子被处决')}
function twinPartner(p){return S.players.find(q=>q.id===p.twin&&q.id!==p.id&&q.alignment!==p.alignment)}
function twinNeedsPair(p){return hasAbility(p,'eviltwin')&&abilityAlive(p)&&!twinPartner(p)}
function resolveKlutz(q,target){
 q=(S.pending||[]).find(x=>x.id===q?.id&&x.kind==='klutz');if(!q)throw Error('呆瓜的公开选择已处理或不存在');
 if(S.phase==='night'&&!q.knownDead)throw Error('先在黎明宣布死亡，再记录呆瓜的公开选择');
 const p=S.players.find(x=>x.id===q.player);if(!target?.alive||!S.players.some(x=>x.id===target.id))throw Error('呆瓜必须选择一名存活玩家');
 const effective=baseActive(p,new Set(),true)&&hasAbility(p,'klutz');event('ability_chosen',{actor:p.id,ability:'klutz',target:target.id});
 if(effective&&target.alignment==='evil')finish(p.alignment==='evil'?'善良获胜':'邪恶获胜','呆瓜选择邪恶玩家，其所在阵营落败');
 S.pending=S.pending.filter(x=>x.id!==q.id);event('ability_resolved',{actor:p.id,ability:'klutz',target:target.id,effective});check();
}

function currentGameEvents(){const es=S.events||[],start=S.startedSeq||[...es].reverse().find(e=>e.type==='game_started')?.seq||0;const reverted=es.filter(e=>e.seq>=start&&e.type==='action_undone').map(e=>e.payload);return es.filter(e=>e.seq>=start&&!reverted.some(r=>e.seq>=r.from&&e.seq<=r.to))}

function clearDawnEffects(){if(isAsylum()){S.effects=S.effects.filter(e=>!['as_inn_safe','as_exorcised'].includes(e.kind));return;}S.effects=S.effects.filter(e=>{if(e.kind==='protect')return false;if(e.kind!=='mad')return true;const created=e.expiresAtDawn===undefined?currentGameEvents().find(v=>v.type==='effect_created'&&v.payload.id===e.id):null;const expiry=e.expiresAtDawn??(created?created.round+1:S.round);return expiry>S.round})}
