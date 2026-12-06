// 飞越疯人院Ⅱ v1.1.1. Rules isolated from the existing scripts.
function asylumHas(p,r){return hasAbility(p,r)}
function asylumApparent(p,r){return !!p&&(asylumHas(p,r)||(p.simulatedGained===r&&(p.role==='doll'||poison(p)))||(p.role==='doll'&&p.shown===r))}
function asylumLunatic(p){return asylumHas(p,'lunatic')||(p.role==='doll'&&['lunatic','hermit'].includes(p.shown))}
function asylumKey(r,p){return r+':'+(p?.id||'all')+':'+(p?.version||0)+':'+(r==='pixie'?0:(p?.gainVersion||0))}
function asylumEffective(p,r,dead=false){return asylumHas(p,r)&&baseActive(p,new Set(),dead)}
function asylumUnreliable(p,r){return !asylumHas(p,r)||poison(p)}
function asylumAllowedOutsiders(players){
 if(players.some(p=>p.role==='xaan'))return [0,1,2,3];
 const base=COUNTS[players.length][1], balloon=players.some(p=>p.role==='balloonist');
 return [...new Set([base,base-1,...(balloon?[base+1]:[])])].filter(n=>n>=0&&n<=3);
}
function asylumSetupError(players){
 if(players.filter(p=>R[p.role][1]==='m').length!==1||players.filter(isDemon).length!==1)return '本剧本须有1名爪牙和1名恶魔';
 if(!asylumAllowedOutsiders(players).includes(players.filter(p=>R[p.role][1]==='o').length))return '外来者人数不符合气球驾驶员、隐士或限的设置';
 const doll=players.find(p=>p.role==='doll');
 if(doll){const i=players.indexOf(doll),n=players.length;if(![-1,1].some(d=>isDemon(players[(i+d+n)%n])))return '初始玩偶必须与恶魔相邻';if(!scriptRoles('asylum').includes(doll.shown)||R[doll.shown][1]!=='t'||players.some(p=>p.id!==doll.id&&(p.role===doll.shown||p.shown===doll.shown)))return '初始玩偶须看到未分配的镇民身份';}
 if(players.some(p=>['lunatic','hermit'].includes(p.role)&&!['imp','pukka'].includes(p.shown)))return '疯子与隐士必须分配所见恶魔身份';
 return '';
}
function asylumRandomSetup(n,rng=Math.random){
 const pool=t=>scriptRoles('asylum').filter(r=>R[r][1]===t);
 for(let attempt=0;attempt<1000;attempt++){
  const minion=shuffle(pool('m'),rng)[0],demon=shuffle(pool('d'),rng)[0],count=Math.floor(rng()*4);
  const outs=shuffle(pool('o'),rng).slice(0,count),towns=shuffle(pool('t'),rng).slice(0,n-count-2);
  // Keep enough actionable information while retaining every role in the pool.
  if(towns.filter(r=>['noble','balloonist','paperboy','bard','juggler','pixie','raven'].includes(r)).length<2)continue;
  if(!towns.some(r=>['balloonist','paperboy','bard'].includes(r)))continue;
  const roles=shuffle([...towns,...outs,minion,demon],rng),di=roles.indexOf(demon),mi=roles.indexOf('doll');
  if(mi>=0){const near=(di+(rng()<.5?1:n-1))%n;[roles[near],roles[mi]]=[roles[mi],roles[near]];}
  const players=roles.map((r,i)=>({id:'p'+(i+1),seat:i+1,role:r,shown:['lunatic','hermit'].includes(r)?shuffle(pool('d'),rng)[0]:r,alignment:/[md]/.test(R[r][1])?'evil':'good',alive:true,vote:true,used:false,version:0,enteredRound:1,firstDay:1}));
  const doll=players.find(p=>p.role==='doll');if(doll)doll.shown=shuffle(pool('t').filter(r=>!roles.includes(r)),rng)[0];
  if(asylumSetupError(players))continue;
  return {script:'asylum',players,red:null,bluffs:demonBluffs('asylum',players,rng)};
 }
 throw Error('未生成合适配置，请重新随机');
}
function asylumInitialize(){S.asylum={initialOutsiders:S.players.filter(p=>R[p.role][1]==='o').length,xaanStarted:null,mastermind:null};}
function asylumImpairments(p,seen=new Set()){
 if(!p||seen.has(p.id))return [];seen=new Set(seen);seen.add(p.id);const out=[];
 if(p.pukkaDeathPoison===S.round)out.push({kind:'poison',reason:'普卡致死时中毒（死亡触发尚未结算）'});
 for(const e of S.effects){
  const src=S.players.find(q=>q.id===e.source),target=e.target===p.id;
  if(e.kind==='as_martyr'&&['m','d'].includes(R[p.role][1]))out.push({kind:'drunk',reason:'殉教少女'});
  if(e.kind==='as_xaan'&&R[p.role][1]==='t'&&src?.alive&&asylumHas(src,'xaan')&&baseActive(src,seen))out.push({kind:'poison',reason:'限：第'+S.asylum.initialOutsiders+'夜'});
  if(!target)continue;
  if(e.kind==='as_pukka_self'&&src?.alive&&src.role==='pukka')out.push({kind:'poison',reason:'普卡选择自己'});
  if(e.kind==='as_pukka'&&src?.alive&&src.role==='pukka'&&baseActive(src,seen))out.push({kind:'poison',reason:'普卡'});
  if(e.kind==='as_inn_drunk'&&src?.alive&&asylumHas(src,'innkeeper')&&(src.id===p.id||baseActive(src,seen)))out.push({kind:'drunk',reason:'旅店老板'});
  if(e.kind==='as_bard'&&R[p.role][1]==='t'&&src?.alive&&asylumHas(src,'bard')&&(src.id===p.id||baseActive(src,seen)))out.push({kind:'drunk',reason:'游歌者',source:src.id});
 }
 return out;
}
function asylumProtected(p){return S.phase==='night'&&S.effects.some(e=>e.kind==='as_inn_safe'&&e.target===p.id&&asylumEffective(S.players.find(q=>q.id===e.source),'innkeeper'))}
function asylumExorcised(p){return S.effects.some(e=>e.kind==='as_exorcised'&&e.target===p.id&&asylumEffective(S.players.find(q=>q.id===e.source),'exorcist'))}
function asylumNightOrder(){const order=[...(S.round===1?SCRIPTS.asylum.first:SCRIPTS.asylum.other)];if(S.round>1)order.splice(order.indexOf('balloonist'),0,'pixie','noble');return order;}
function asylumTaskList(){
 const urgent=(S.pending||[]).filter(q=>['notice','as_pixie_gain','as_pixie_anchor','as_lunatic_report'].includes(q.kind));if(urgent.length)return urgent.map(q=>({r:q.kind,key:q.id,p:S.players.find(p=>p.id===q.player),pending:q}));
 const out=[];let index=0;const add=(r,p,extra={})=>{const key=asylumKey(r,p);if(!S.done.includes(key))out.push({r,p,key,index,...extra});};
 const order=asylumNightOrder();for(index=0;index<order.length;index++){const r=order[index];if(index<(S.nightCursor||0))continue;
  if(r==='minioninfo'){for(const p of S.players.filter(p=>R[p.role][1]==='m'&&p.role!=='doll'))add(r,p);continue;}
  if(r==='demoninfo'){for(const p of S.players.filter(isDemon))add(r,p);continue;}
  if(r==='xaan'){const p=S.players.find(p=>p.role==='xaan');if(p?.alive&&S.round===S.asylum.initialOutsiders)add(r,p);continue;}
  if(r==='doll'){for(const q of (S.pending||[]).filter(q=>q.kind==='as_doll'))add('as_doll',S.players.find(p=>p.id===q.player),{key:q.id,pending:q});continue;}
  if(r==='lunatic'){for(const p of S.players.filter(p=>p.alive&&asylumLunatic(p))){if(!p.lunaticStory){add('lunatic_setup',p);continue;}if(S.round>1||p.lunaticStory.form==='pukka')add('lunatic_attack',p);}continue;}
  for(const p of S.players){
   if(!asylumApparent(p,r))continue;
   if(r==='raven'){if(p.alive||p.diedNight!==S.round)continue;}else if(!p.alive)continue;
   if(['pixie','noble'].includes(r)&&p.asStarts?.[asylumKey(r,p)])continue;
   if(r==='martyra'&&p.martyrPending!==S.round)continue;
   if(['imp','pukka'].includes(r)&&isDemon(p)&&goodDemonCannotAttack(p))continue;
   if(r==='imp'&&asylumExorcised(p))continue;
   if(r==='pukka'&&asylumExorcised(p)){if(S.effects.some(e=>e.kind==='as_pukka'&&e.source===p.id))add('pukka_delayed',p);continue;}
   if(r==='bard'&&(p.bardDay!==S.round-1||!p.bardTargets))continue;
   if(r==='paperboy'&&(!p.news?.public||p.news.round!==S.round-1))continue;
   if(r==='juggler'&&(!p.juggle||p.juggle.delivered||p.juggle.round!==S.round-1))continue;
   add(r,p);
  }
 }
 return out;
}
function asylumTargets(r){return ['imp','pukka','lunatic_attack','exorcist','raven','as_doll','as_pixie_anchor'].includes(r)?1:r==='innkeeper'?2:0}
function asylumValidateTargets(t,ids){
 if(ids.length!==asylumTargets(t.r)||new Set(ids).size!==ids.length||ids.some(id=>!S.players.some(p=>p.id===id)))throw Error('请选择正确数量的不同座位');
 if(t.r==='exorcist'&&t.p.exorcistLast?.round===S.round-1&&t.p.exorcistLast.target===ids[0])throw Error('驱魔人不能连续两夜选择同一玩家');
}
function asylumEvilMessage(t, bluffs=S.bluffs||[]){
 const p=t.p,magicians=S.players.filter(q=>q.alive&&asylumEffective(q,'magician')),demon=S.players.find(isDemon),mins=S.players.filter(q=>R[q.role][1]==='m');
 const seats=ps=>[...ps].sort((a,b)=>a.seat-b.seat).map(q=>name(q.id)).join('、')||'无';
 if(t.r==='minioninfo')return `你的角色是${R[p.role][0]}。\n恶魔：${seats([demon,...magicians])}。\n其他爪牙：${seats(mins.filter(q=>q.id!==p.id))}。`;
 const lunatics=S.players.filter(q=>asylumHas(q,'lunatic')&&baseActive(q));
 return `你的角色是${R[p.role][0]}。\n爪牙：${seats([...mins,...magicians])}。\n不在场的善良角色：${bluffs.map(r=>R[r][0]).join('、')}。`+(lunatics.length?'\n疯子：'+seats(lunatics)+'。':'');
}
function asylumInformationOptions(t,ids=[]){
 const {r,p}=t,any=p&&asylumUnreliable(p,r),out=[],add=(value,label,extra={})=>out.push({value:String(value),label,reason:any?'无有效该能力或醉毒：允许此格式的任意信息':'按当前有效能力与已记录信息计算',...extra});
 if(['minioninfo','demoninfo'].includes(r)){add('show',asylumEvilMessage(t));return out;}
 if(r==='as_lunatic_report'){add('show',t.pending.text);return out;}
 if(r==='as_pixie_gain'){add('no','此前疯狂不足：不获得能力');add('yes',t.pending.healthy?'此前疯狂充分：获得能力':'记录疯狂充分；当前无有效能力，只能模拟');return out;}
 if(r==='innkeeper'){for(const id of ids)add(id,name(id)+'醉酒（不告知玩家）');return out;}
 if(r==='pixie'){for(const role of scriptRoles().filter(r=>R[r][1]==='t'&&r!=='pixie')){const q=S.players.find(q=>q.role===role);if(any||q)add(role,R[role][0],{target:q?.id||null});}return out;}
 if(r==='balloonist'){
  const previous=S.players.find(q=>q.id===p.balloonLast?.player),priorType=previous?R[previous.role][1]:null;
  for(const q of S.players)if(any||!previous||R[q.role][1]!==priorType)add(q.id,name(q.id));return out;
 }
 if(r==='paperboy'){for(const x of [true,false])if(any||x===p.news.truth)add(x?'yes':'no',x?'是':'否');return out;}
 if(r==='bard'){
  const n=S.players.filter(q=>S.effects.some(e=>e.kind==='as_bard'&&e.source===p.id&&e.target===q.id)&&asylumImpairments(q).some(e=>e.reason==='游歌者'&&e.source===p.id)).length;
  for(let i=0;i<=S.players.length;i++)if(any||i===n)add(i,String(i));return out;
 }
 if(r==='juggler'){const n=p.juggle?.correct||0;for(let i=0;i<=5;i++)if(any||i===n)add(i,String(i));return out;}
 if(r==='raven'){const q=S.players.find(q=>q.id===ids[0]);if(q)for(const id of any?scriptRoles():[q.role])add(id,R[id][0]);return out;}
 if(r==='noble'){
  for(let i=0;i<S.players.length;i++)for(let j=i+1;j<S.players.length;j++)for(let k=j+1;k<S.players.length;k++){
   const ps=[S.players[i],S.players[j],S.players[k]];if(any||ps.filter(q=>q.alignment==='evil').length===1)add(ps.map(q=>q.id).join(','),ps.map(q=>name(q.id)).join('、')+'中恰好一人是邪恶阵营');
  }return out;
 }
 if(r==='imp'&&ids[0]===p.id){const mins=S.players.filter(q=>q.alive&&R[q.role][1]==='m');for(const q of mins)add(q.id,'自杀成功时由'+name(q.id)+'继任小恶魔（保留阵营）');}
 if(r==='as_doll'){
  const q=S.players.find(q=>q.id===ids[0]);if(q){const shown=['lunatic','hermit'].includes(q.role)?q.role:q.role==='doll'?q.shown:role(q);if(['t','o'].includes(R[shown]?.[1]))add(shown,'保留自认身份：'+R[shown][0]);else for(const r of scriptRoles().filter(r=>R[r][1]==='t'))add(r,'新自认身份：'+R[r][0]);}return out;
 }
 return out;
}
function asylumDeliver(p,r,text,value,extra={}){event('information_delivered',{recipient:p.id,ability:r,content:text,value,...extra});}
function asylumLunaticSetup(p,form,minions,bluffs,imaginary=[]){
 if(!p?.alive||!asylumLunatic(p)||p.lunaticStory)throw Error('该玩家没有待处理的疯子开局');
 if(asylumTaskList()[0]?.r!=='lunatic_setup'||asylumTaskList()[0]?.p.id!==p.id)throw Error('请按当前夜序执行');
 if(!['imp','pukka'].includes(form)||minions.length>2||new Set(minions).size!==minions.length||minions.some(id=>id===p.id||!S.players.some(q=>q.id===id)))throw Error('请选择0—2名不同的虚假爪牙');
 if(bluffs.length!==3||new Set(bluffs).size!==3||bluffs.some(r=>!scriptRoles().includes(r)||!['t','o'].includes(R[r][1])))throw Error('请选择三个不同的善良伪装角色');
 if(imaginary.some(id=>id===p.id||!S.players.some(q=>q.id===id))||new Set(imaginary).size!==imaginary.length)throw Error('虚假疯子编号无效');
 p.shown=form;p.lunaticStory={form,minions:[...minions],bluffs:[...bluffs],imaginary:[...imaginary]};
 const text=asylumLunaticMessage(p.lunaticStory);asylumDeliver(p,'lunatic_setup',text,form);S.nightCursor=asylumNightOrder().indexOf('lunatic');S.done.push(asylumKey('lunatic_setup',p));event('ability_resolved',{actor:p.id,ability:'lunatic_setup'});
}
function asylumLunaticMessage(story){return `你的角色是${R[story.form][0]}。\n爪牙：${(story.minions.map(name).join('、')||'无')}。\n不在场的善良角色：${story.bluffs.map(r=>R[r][0]).join('、')}。`+(story.imaginary.length?'\n疯子：'+story.imaginary.map(name).join('、')+'。':'');}
function asylumResolveNight(t,ids=[],choice,note=''){
 if(!asylumTaskList().some(q=>q.key===t.key)||asylumTaskList()[0]?.key!==t.key)throw Error('请按当前夜序执行，不能重复结算');
 asylumValidateTargets(t,ids);const options=asylumInformationOptions(t,ids),selected=options.find(x=>x.value===choice?.value);
 if(options.length&&!selected)throw Error('请选择当前合法选项');
 if(['pixie','noble','balloonist','paperboy','bard','juggler','raven','as_doll','innkeeper'].includes(t.r)&&!selected)throw Error('当前没有合法选项，请检查目标和场面');
 const {r,p}=t,ok=p&&asylumEffective(p,r,r==='raven'),ps=ids.map(id=>S.players.find(p=>p.id===id));
 event('ability_chosen',{actor:p?.id,ability:r,targets:ids,note});
 if(r==='notice'){asylumDeliver(p,'notice',t.pending.text,'show');S.pending=S.pending.filter(q=>q.id!==t.key);
 }else if(r==='as_pixie_anchor'){p.pixie.target=ids[0];S.pending=S.pending.filter(q=>q.id!==t.key);
 }else if(r==='as_pixie_gain'){
  p.pixieResolved=true;if(selected.value==='yes'){if(t.pending.healthy&&asylumEffective(p,'pixie')){p.gained=t.pending.role;p.gainedUsed=false;p.gainVersion=(p.gainVersion||0)+1;p.firstDay=S.phase==='day'?S.round+1:S.round;p.juggle=null;event('ability_gained',{player:p.id,ability:p.gained,source:'pixie'});}else {p.simulatedGained=t.pending.role;p.gainVersion=(p.gainVersion||0)+1;}}
  S.pending=S.pending.filter(q=>q.id!==t.key);
 }else if(['minioninfo','demoninfo','as_lunatic_report'].includes(r)){
  asylumDeliver(p,r,selected.label,selected.value);if(r==='as_lunatic_report')S.pending=S.pending.filter(q=>q.id!==t.key);
 }else if(r==='lunatic_attack'){
  p.lunaticStory.lastTargets=[...ids];p.lunaticStory.lastRound=S.round;
  const d=S.players.find(q=>q.alive&&isDemon(q));if(d&&asylumEffective(p,'lunatic'))enqueue('as_lunatic_report',d,{text:`${name(p.id)}是疯子，今晚选择了${ids.map(name).join('、')}。`});
 }else if(r==='xaan'){
  S.asylum.xaanStarted=S.round;S.effects.push({kind:'as_xaan',source:p.id,expiresAtDusk:S.round});
 }else if(r==='martyra'){
  p.martyrPending=null;if(ok&&asylumDie(p,'martyra')){S.effects.push({kind:'as_martyr',source:p.id,expiresAtDusk:S.round});event('effect_created',{kind:'as_martyr',source:p.id});}
 }else if(r==='innkeeper'){
  if(ok){for(const q of ps)S.effects.push({kind:'as_inn_safe',source:p.id,target:q.id});S.effects.push({kind:'as_inn_drunk',source:p.id,target:selected.value,expiresAtDusk:S.round});}
 }else if(r==='exorcist'){
  p.exorcistLast={round:S.round,target:ids[0]};if(ok&&isDemon(ps[0])){S.effects.push({kind:'as_exorcised',source:p.id,target:ids[0]});enqueue('notice',ps[0],{text:`${name(p.id)}是驱魔人，今晚选择了你。你今晚不因自己的恶魔能力醒来。`});}
 }else if(r==='imp'){
  if(ok&&!goodDemonCannotAttack(p)&&!asylumExorcised(p))asylumDie(ps[0],ps[0].id===p.id?'imp_self':'demon',{killer:p.id,successor:selected?.value});
 }else if(r==='pukka'||r==='pukka_delayed'){
  if(asylumEffective(p,'pukka')&&!goodDemonCannotAttack(p))asylumPukka(p,r==='pukka'?ps[0]:null);
 }else if(r==='as_doll'){
  const q=ps[0],old=q.role,oldShown=role(q),oldVersion=q.version||0,completed=scriptRoles().filter(r=>S.done.includes(asylumKey(r,q))),started=['pixie','noble'].filter(r=>q.asStarts?.[asylumKey(r,q)]);
  q.role='doll';q.shown=selected.value;q.simulatedGained=q.gained||q.simulatedGained;q.gained=null;q.version=oldVersion+1;
  q.asStarts=q.asStarts||{};for(const r of started)q.asStarts[asylumKey(r,q)]=true;for(const r of completed)S.done.push(asylumKey(r,q));
  S.effects=S.effects.filter(e=>e.source!==q.id&&!(e.kind==='as_bard'&&e.target===q.id));S.pending=S.pending.filter(x=>x.id!==t.key);S.asylum.dollCreatedNight=S.round;
  event('character_changed',{player:q.id,from:old,to:'doll',shown:q.shown,alignment:q.alignment,secret:true});
  if(oldShown!==role(q)&&!['lunatic','hermit'].includes(old))enqueue('notice',q,{text:`你的角色现在是${R[q.shown][0]}。`});
 }else if(selected){
  const message=asylumPlayerMessage(t,ids,selected);asylumDeliver(p,r,message,selected.value,{targets:ids});
  if(r==='pixie'){p.pixie={role:selected.value,target:selected.target};if(!selected.target)enqueue('as_pixie_anchor',p,{role:selected.value});}
  if(['pixie','noble'].includes(r)){p.asStarts=p.asStarts||{};p.asStarts[asylumKey(r,p)]=true;}
  if(r==='balloonist'){const q=S.players.find(q=>q.id===selected.value);p.balloonLast={player:q.id,type:R[q.role][1]};}
  if(r==='juggler')p.juggle.delivered=true;
  if(r==='raven')p.pukkaDeathPoison=null;
 }
 if(!['notice','as_pixie_anchor','xaan','martyra','pukka_delayed','as_pixie_gain','as_doll','as_lunatic_report','minioninfo','demoninfo'].includes(r))event('night_woke',{player:p.id,ability:r,ownAbility:true});
 if(t.index!==undefined)S.nightCursor=Math.max(S.nightCursor||0,t.index);S.done.push(t.key);event('ability_resolved',{actor:p?.id,ability:r,...(R[r]||r==='lunatic_attack'||r==='pukka_delayed'?{effective:r==='lunatic_attack'?asylumEffective(p,'lunatic'):r==='pukka_delayed'?asylumEffective(p,'pukka'):!!ok}:{}),targets:ids,note});asylumCheck();
}
function asylumPukka(p,next){
 const old=S.effects.filter(e=>e.kind==='as_pukka'&&e.source===p.id);
 if(next){S.effects.push({kind:next.id===p.id?'as_pukka_self':'as_pukka',source:p.id,target:next.id});event('effect_created',{kind:'as_pukka',source:p.id,target:next.id});}
 if(!asylumEffective(p,'pukka'))return;
 for(const e of old){const q=S.players.find(q=>q.id===e.target);if(q?.alive)asylumDie(q,'pukka',{killer:p.id});S.effects=S.effects.filter(x=>x!==e);}
}
function asylumDie(p,cause,extra={}){
 if(!p?.alive)return false;if(asylumProtected(p)){event('death_prevented',{player:p.id,cause,source:'innkeeper'});return false;}
 const pixies=S.players.filter(q=>q.id!==p.id&&q.alive&&asylumApparent(q,'pixie')&&q.pixie?.target===p.id&&!q.pixieResolved).map(q=>({p:q,healthy:asylumEffective(q,'pixie')}));
 const martyrs=cause==='execution'&&R[p.role][1]==='m'?S.players.filter(q=>q.id!==p.id&&q.alive&&asylumApparent(q,'martyra')&&baseActive(q)):[];
 const healthy=baseActive(p),dollWorks=asylumHas(p,'doll')&&(healthy||(cause==='pukka'&&!asylumImpairments(p).some(e=>!e.reason.startsWith('普卡'))));
 if(cause==='pukka'&&asylumApparent(p,'raven'))p.pukkaDeathPoison=S.round;
 p.alive=false;if(S.phase==='night')p.diedNight=S.round;event('player_died',{player:p.id,cause,killer:extra.killer});
 S.effects=S.effects.filter(e=>e.source!==p.id||e.kind==='as_martyr');
 for(const q of pixies)enqueue('as_pixie_gain',q.p,{role:q.p.pixie.role,healthy:q.healthy});
 if(cause==='execution'){
  for(const q of martyrs)q.martyrPending=S.phase==='day'?S.round+1:S.round;
  if(isDemon(p)&&!S.players.some(q=>q.alive&&isDemon(q))){const m=S.players.find(q=>asylumEffective(q,'mastermind'));if(m){S.asylum.mastermind={source:m.id,day:S.round+1};event('ability_triggered',{actor:m.id,ability:'mastermind',extraDay:S.round+1});}}
 }
 if(p.role==='imp'&&cause==='imp_self'){
  const candidates=S.players.filter(q=>q.alive&&R[q.role][1]==='m'),q=candidates.find(q=>q.id===extra.successor)||candidates.find(q=>q.alignment==='evil')||candidates[0];
  if(q){changeCharacter(q,'imp');S.done.push(asylumKey('imp',q));}
 }
 if(dollWorks&&['demon','pukka'].includes(cause)){
  const d=S.players.find(q=>q.id===extra.killer&&q.alive&&isDemon(q));
  if(d&&!S.pending.some(q=>q.kind==='as_doll')&&S.asylum.dollCreatedNight!==S.round)enqueue('as_doll',d,{dead:p.id});
 }
 return true;
}
function asylumCheck(){
 if(S.phase==='ended'||S.batchDeaths)return;
 const ds=S.players.filter(p=>p.alive&&isDemon(p)),mm=S.asylum?.mastermind;
 if(!ds.length){if(mm&&asylumEffective(S.players.find(p=>p.id===mm.source),'mastermind'))return;finish('善良获胜','没有存活恶魔');}
 else if(S.players.filter(p=>p.alive).length<=2)finish('邪恶获胜','只剩两人存活');
}
function asylumExecute(p){
 const redirection=S.asylum.snowRedirect;
 if(redirection?.day===S.round&&p.id===redirection.demon){const snow=S.players.find(q=>q.id===redirection.target);if(asylumEffective(snow,'snowman'))p=snow;}
 S.executed=true;event('player_executed',{player:p.id});S.executedDead=p.alive?p.id:null;
 const mm=S.asylum.mastermind,decides=mm&&mm.day===S.round&&asylumEffective(S.players.find(q=>q.id===mm.source),'mastermind');
 asylumDie(p,'execution');if(decides)finish(p.alignment==='good'?'邪恶获胜':'善良获胜','主谋额外白天：被处决者的阵营落败');else asylumCheck();
}
function asylumEndDay(){
 if(S.phase!=='day'||S.currentVote)throw Error('请先完成当前投票');
 if((S.pending||[]).length)throw Error('请先处理未完成的即时裁定');
 const lead=dayLeader();if(!S.executed){if(!confirm(lead?'确认处决'+name(lead.target)+'？':'确认今天无人被处决？'))return;if(lead)asylumExecute(S.players.find(p=>p.id===lead.target));}
 if(S.phase==='ended'||S.pending.length)return;
 if(!S.executed){const snow=S.players.filter(p=>asylumEffective(p,'snowman'));if(snow.length){finish(snow.some(p=>p.alignment==='evil')?'善良获胜':'邪恶获胜','雪人能力：白天无人被处决，其阵营落败');return;}}
 if(S.asylum.mastermind?.day===S.round){finish('善良获胜','主谋额外白天结束，无善良玩家被处决');return;}
 asylumToNight();
}
function asylumToNight(){
 if(S.phase==='ended')return;if(S.pending.length)throw Error('请先处理即时裁定');
 S.effects=S.effects.filter(e=>!['as_xaan','as_martyr','as_inn_drunk','as_inn_safe','as_exorcised'].includes(e.kind));
 if(!S.executed)S.executedDead=null;S.phase='night';S.round++;S.done=[];S.nightCursor=0;event('phase_changed',{to:'night'});asylumCheck();
}
function asylumSaveNews(p,text,truth,publicRead=false){
 if(!p?.alive||S.phase!=='day')throw Error('请选择存活的新闻宣称者');
 if(p.news?.round===S.round)throw Error('今天已经提供新闻；请使用“确认已公开宣读”');
 if(!text.trim()||typeof truth!=='boolean')throw Error('请填写新闻并判断当时的客观真伪');p.news={round:S.round,text:text.trim(),truth,public:publicRead};asylumDeliver(p,'paperboy_news',p.news.text,null);event('news_prepared',{actor:p.id,...p.news});pendingResult={title:'送报童 · 新闻',body:p.news.text,copyText:p.news.text};
}
function asylumPublishNews(p){if(S.phase!=='day'||!p?.alive||p.news?.round!==S.round||p.news.public)throw Error('没有待宣读的新闻');p.news.public=true;event('news_published',{actor:p.id,text:p.news.text});pendingResult={title:'已记录公开宣读',body:'已记录这条新闻的公开宣读。'};}
function asylumBard(p,ids){
 if(S.phase!=='day'||!p?.alive||p.bardDay===S.round)throw Error('该宣称者今天已选择或不能行动');
 if(new Set(ids).size!==ids.length||ids.some(id=>!S.players.some(q=>q.id===id&&q.alive)))throw Error('只能选择不同的存活玩家');
 event('bard_declared',{actor:p.id,targets:ids});p.bardDay=S.round;
 if(asylumApparent(p,'bard'))p.bardTargets=[...ids];
 if(asylumHas(p,'bard')){S.effects=S.effects.filter(e=>!(e.source===p.id&&e.kind==='as_bard'));for(const id of ids)if(R[S.players.find(q=>q.id===id).role][1]==='t')S.effects.push({kind:'as_bard',source:p.id,target:id});}
 pendingResult={title:'游歌者 · 公开回复',body:`已记录${name(p.id)}公开选择${ids.length?ids.map(name).join('、'):'零名玩家'}。`,copyText:`已记录${name(p.id)}的公开选择。`};asylumCheck();
}
function asylumJuggle(p,guesses){return saveJuggle(p,guesses)}
function asylumSnowGuess(p,q){
 if(!p?.alive||!q||S.phase!=='day')throw Error('请选择宣称者及目标');
 event('snowman_guessed',{actor:p.id,target:q.id});
 if(isDemon(p)){
  const holders=S.players.filter(x=>asylumHas(x,'snowman')&&!x.snowGuessUsed);
  if(holders.includes(q)&&asylumEffective(q,'snowman'))S.asylum.snowRedirect={demon:p.id,target:q.id,day:S.round};
  for(const h of holders)h.snowGuessUsed=true;
 }
 const text=`已记录${name(p.id)}公开猜测${name(q.id)}是雪人。`;pendingResult={title:'雪人 · 公开回复',body:text,copyText:text};
}
function asylumWard(recipient,text){
 if(!['day','night'].includes(S.phase))throw Error('对局已结束');
 if(!recipient||!(R[recipient.role][1]==='m'||isDemon(recipient)||asylumLunatic(recipient)))throw Error('请选择恶魔、爪牙或模拟接收监控的疯子');
 if(!text.trim())throw Error('请填写关于疯子的信息');asylumDeliver(recipient,'ward',text.trim(),null);pendingResult={title:'病房监控 · 私下消息',body:text.trim(),copyText:text.trim()};
}
