const OASIS_RULES={
 "noble": [
  "贵族",
  "t",
  "在你的首个夜晚，你会得知三名玩家：其中有且只有一名玩家是邪恶的。"
 ],
 "snakecharmer": [
  "舞蛇人",
  "t",
  "每个夜晚，你要选择一名存活的玩家：如果你选中了恶魔，你和他交换角色和阵营，然后他中毒。"
 ],
 "balloonist": [
  "气球驾驶员",
  "t",
  "每个夜晚，你会得知一名与上个夜晚得知的玩家角色类型不同的玩家。[+0～1 外来者]"
 ],
 "huntsman": [
  "巡山人",
  "t",
  "每局游戏限一次，在夜晚时，你可以选择一名存活的玩家：如果你选中了落难少女，她会变成一个不在场的镇民角色。[+落难少女]"
 ],
 "engineer": [
  "工程师",
  "t",
  "每局游戏限一次，在夜晚时，你可以选择让恶魔变成你选择的恶魔角色，或让所有爪牙变成你选择的爪牙角色。"
 ],
 "fisherman": [
  "渔夫",
  "t",
  "每局游戏限一次，在白天时，你可以让说书人给你一些能帮助你的阵营获胜的建议。"
 ],
 "professor": [
  "教授",
  "t",
  "每局游戏限一次，在夜晚时*，你可以选择一名死亡的玩家：如果他是镇民，你会将他起死回生（复活）。"
 ],
 "savant": [
  "博学者",
  "t",
  "每个白天，你可以私下询问说书人以得知两条信息：一个是正确的，一个是错误的。"
 ],
 "amnesiac": [
  "失忆者",
  "t",
  "你不知道你的能力是什么。每个白天你可以找说书人猜测一次，你会得知你的猜测有多准确。"
 ],
 "farmer": [
  "农夫",
  "t",
  "当你在夜晚死亡时，一名存活的善良玩家会变成农夫。"
 ],
 "cannibal": [
  "食人族",
  "t",
  "你拥有上个死于处决的玩家的能力。如果该玩家属于邪恶阵营，你中毒直到下个善良玩家死于处决。"
 ],
 "poppygrower": [
  "罂粟种植者",
  "t",
  "爪牙和恶魔互相不认识。如果你死亡，当晚他们会互相认识。"
 ],
 "atheist": [
  "无神论者",
  "t",
  "说书人可以打破游戏规则，如果说书人被处决，善良阵营获胜，即使你已死亡。[无邪恶角色在场]"
 ],
 "drunk": [
  "酒鬼",
  "o",
  "你不知道你是酒鬼。你以为你是一个镇民角色，但其实你不是。"
 ],
 "barber": [
  "理发师",
  "o",
  "如果你死亡，在当晚恶魔可以选择两名玩家（不能选择其他恶魔）交换角色。"
 ],
 "golem": [
  "魔像",
  "o",
  "每局游戏你只能发起提名一次。当你发起提名时，如果被你提名的玩家不是恶魔，他死亡。"
 ],
 "damsel": [
  "落难少女",
  "o",
  "所有爪牙都知道落难少女在场。每局游戏限一次，任意爪牙可以公开猜测你是落难少女，如果猜对了，你的阵营落败。"
 ],
 "poisoner": [
  "投毒者",
  "m",
  "每个夜晚，你要选择一名玩家：他在当晚和明天白天中毒。"
 ],
 "psychopath": [
  "精神病患者",
  "m",
  "每个白天，在提名开始前，你可以公开选择一名玩家：他死亡。如果你被处决，提名你的玩家需要和你猜拳，只有你输了你才会死亡。"
 ],
 "mezepheles": [
  "灵言师",
  "m",
  "在你的首个夜晚，你会得知一个关键词。首个说出该关键词的善良玩家会在当晚转为邪恶阵营。"
 ],
 "pithag": [
  "麻脸巫婆",
  "m",
  "每个夜晚*，你要选择一名玩家和一个角色，如果该角色不在场，他变成该角色。如果因此创造了一个恶魔，当晚的死亡由说书人决定。"
 ],
 "alhadikhia": [
  "哈迪寂亚",
  "d",
  "每个夜晚*，你可以选择三名玩家（所有玩家都会得知你选了谁）：他们分别秘密决定自己的生死，然后如果他们都存活则都死亡。"
 ],
 "vigormortis": [
  "亡骨魔",
  "d",
  "每个夜晚*，你要选择一名玩家：他死亡。被你杀死的爪牙保留他的能力，且与他邻近的两名镇民之一中毒。[-1 外来者]"
 ]
};
for(const [id,[name,type]] of Object.entries(OASIS_RULES))R[id]||=[name,type];
SCRIPTS.oasis={name:'夜半狂欢',author:'Zets',subtitle:'旋转木马 · 快速上手',min:7,max:15,
 description:'Zets 的「旋转木马」快速上手剧本。角色会在游戏中改变，留意公开选择、角色继承与无神论者。',
 roles:Object.keys(OASIS_RULES),
 first:['amnesiac','poppygrower','minioninfo','damsel','demoninfo','engineer','poisoner','snakecharmer','mezepheles','huntsman','noble','balloonist'],
 other:['amnesiac','poppygrower','engineer','poisoner','snakecharmer','pithag','mezepheles','vigormortis','alhadikhia','barber','farmer','professor','huntsman','balloonist'],
 playerRules:Object.fromEntries(Object.entries(OASIS_RULES).map(([id,row])=>[id,{text:row[2]}])),
 fabled:[{name:'哨兵',text:'在初始设置时，可能会额外增加或减少一个外来者。'},{name:'圣洁之魂',text:'游戏过程中邪恶玩家的总数量最多能比初始设置多一名。'}],
 boardGuide:[['食人族与罂粟种植者','如果食人族获得了罂粟种植者的能力，当他获得下一个能力时，爪牙和恶魔也会互相认识。'],['落难少女换角','如果落难少女被交换，你不需要重新告知爪牙落难少女在场，尽管落难少女的能力已经重新进场，爪牙们会从之前的告知中继续知道落难少女在场。如果一名玩家之前不是爪牙，然后被交换为爪牙角色，他会被告知落难少女在场。'],['麻脸巫婆与落难少女','如果麻脸巫婆创造了落难少女，改为由说书人来决定哪一名玩家变成落难少女。']]};

function oasisSetup(n,rng){
 const pool=t=>shuffle(scriptRoles('oasis').filter(r=>R[r][1]===t),rng);
 const [baseT,baseO,m]=COUNTS[n],d=pool('d')[0],towns=pool('t').filter(r=>r!=='atheist');
 const atheist=rng()<.1,delta=Math.floor(rng()*3)-1;
 let outsiders=Math.max(0,Math.min(4,baseO+delta-(d==='vigormortis'&&!atheist?1:0)));
 let count=n-outsiders-(atheist?0:m+1);
 if(count>13){outsiders+=count-13;count=13;}
 let chosen=atheist?['atheist',...towns.slice(0,count-1)]:towns.slice(0,count);
 if(chosen.includes('balloonist')&&rng()<.5&&outsiders<4&&chosen.some(r=>!['atheist','balloonist'].includes(r))){
   chosen.splice(chosen.findLastIndex(r=>!['atheist','balloonist'].includes(r)),1);outsiders++;
 }
 let outs=pool('o').slice(0,outsiders);
 if(chosen.includes('huntsman')&&!outs.includes('damsel')){
   if(outs.length)outs[0]='damsel';else{outs=['damsel'];chosen.splice(chosen.findLastIndex(r=>!['atheist','huntsman'].includes(r)),1);}
 }
 const bag=[...chosen,...outs,...(atheist?[]:[...pool('m').slice(0,m),d])];
 if(bag.includes('drunk')&&!towns.some(r=>!bag.includes(r))&&bag.includes('atheist')){
   const spare=pool('o').find(r=>!bag.includes(r));if(spare)bag[bag.indexOf('drunk')]=spare;
   else return oasisSetup(n,rng);
 }
 const players=shuffle(bag,rng).map((r,i)=>({id:'p'+(i+1),seat:i+1,role:r,shown:r==='drunk'?pool('t').find(k=>!bag.includes(k)):r,alignment:'md'.includes(R[r][1])?'evil':'good',alive:true,vote:true,used:false,version:0,enteredRound:1,firstDay:1}));
 return {script:'oasis',players,bluffs:atheist?[]:demonBluffs('oasis',players,rng),red:null};
}
const oasisPlayer=id=>S.players.find(p=>p.id===id);
const oasisKey=(r,p)=>[r,p.id,p.version||0,p.mealVersion||0].join(':');
const oasisNotify=(p,text,r)=>event('information_delivered',{recipient:p.id,ability:r,content:text});
function oasisChange(p,r,alignment=p.alignment){
 if(p.role===r&&p.alignment===alignment)return;
 changeCharacter(p,r,alignment);
 S.pending=S.pending.filter(q=>q.kind!=='notice'||q.player!==p.id);
 p.cannibalPoisoned=false;delete p.oasisKeyword;delete p.lastBalloonType;delete p.oasisStart;delete p.golemNom;if(R[r][1]!=='m'||R[p.role][1]!=='m')delete p.oasisDamselTold;
 if(r==='drunk')p.shown=scriptRoles().find(k=>R[k][1]==='t'&&!S.players.some(q=>q.role===k));
 oasisNotify(p,'你现在是'+R[p.shown][0]+'，属于'+(alignment==='evil'?'邪恶':'善良')+'阵营。',r);
}
function oasisCheck(){
 if(S.phase==='ended'||S.oasisAtheist||S.arbitraryNight===S.round&&S.phase==='night'||S.oasisAl)return;
 if(!S.players.some(p=>isDemon(p)&&p.alive))finish('善良获胜','没有存活恶魔');
 else if(S.players.filter(p=>p.alive).length<=2)finish('邪恶获胜','只剩两人存活');
}
function oasisDie(p,cause){
 if(!p?.alive)return false;
 if(baseActive(p)){
   if(hasAbility(p,'farmer')&&S.phase==='night')enqueue('farmer',p);
   if(hasAbility(p,'barber'))enqueue('barber',p);
   if(hasAbility(p,'poppygrower'))S.oasisReveal=true;
 }
 p.alive=false;if(S.phase==='night')p.diedNight=S.round;
 event('player_died',{player:p.id,cause});return true;
}
function oasisRevive(p){
 if(p.alive)return;
 p.alive=true;p.vote=true;p.used=false;p.gainedUsed=false;p.version=(p.version||0)+1;p.enteredRound=S.round;delete p.oasisStart;delete p.diedNight;delete p.keptBy;
 event('player_revived',{player:p.id});
}
function oasisExecute(p){
 S.executed=true;event('player_executed',{player:p.id});
 S.executedDead=null;
 if(!p.alive)return;
 if(activeAbility(p,'psychopath')&&!confirm('精神病患者与提名者猜拳。患者输了吗？'))return;
 oasisDie(p,'execution');S.executedDead=p.id;
 for(const c of S.players.filter(q=>q.role==='cannibal'&&q.alive)){
   const release=c.gained==='poppygrower'&&baseActive(c);
   c.cannibalPoisoned=p.alignment==='evil';c.gained=c.cannibalPoisoned?null:p.role;if(c.gained==='drunk')c.cannibalShown=p.shown;c.gainedUsed=false;c.mealVersion=(c.mealVersion||0)+1;delete c.oasisStart;
   if(release)S.oasisReveal=true;
 }
 oasisCheck();
}
function oasisTasks(){
 if(S.oasisAl){
   const a=S.oasisAl;return [{r:'al_choice',p:oasisPlayer(a.ids[a.answers.length]),key:'al:'+a.ids[a.answers.length]}];
 }
 const out=[],order=S.round===1?SCRIPTS.oasis.first:SCRIPTS.oasis.other;
 const blocked=S.players.some(p=>activeAbility(p,'poppygrower'));
 for(const [i,r] of order.entries()){
   const add=(p,key,extra={})=>{if(!S.done.includes(key))out.push({r,p,key,index:i,...extra});};
   if(r==='poppygrower'){
     if(S.oasisReveal&&!blocked)add(null,'oasis-reveal');continue;
   }
   if(r==='minioninfo'||r==='demoninfo'){
     if(!blocked||r==='demoninfo')for(const p of S.players.filter(p=>R[p.role][1]===(r==='minioninfo'?'m':'d')))add(p,r+p.id);
     continue;
   }
   if(r==='barber'||r==='farmer'){
     for(const q of S.pending.filter(q=>q.kind===r)){
       const actor=r==='barber'?S.players.find(p=>p.alive&&isDemon(p)):oasisPlayer(q.player);
       if(actor)add(actor,q.id,{pending:q});
     }
     continue;
   }
   if(r==='damsel'){
     if(S.players.some(p=>hasAbility(p,'damsel')))for(const p of S.players.filter(p=>R[p.role][1]==='m'&&!p.oasisDamselTold))add(p,'damsel:'+p.id);
     continue;
   }
   if(i<(S.nightCursor||0))continue;
   for(const p of S.players.filter(p=>apparentAbility(p,r)&&abilityAlive(p))){
     if(['professor','engineer','huntsman'].includes(r)&&abilityUsed(p,r))continue;
     if(r==='professor'&&!S.players.some(q=>!q.alive))continue;
     if(r==='noble'&&p.oasisStart?.noble)continue;
     if(r==='mezepheles'&&p.oasisStart?.mezepheles&&!p.oasisConvert)continue;
     add(p,oasisKey(r,p));
   }
 }
 if(S.round>1){
   for(const p of S.players){
     if(R[p.role][1]==='m'&&!p.oasisDamselTold&&S.players.some(q=>hasAbility(q,'damsel')))out.push({r:'damsel',p,key:'damsel:'+p.id});
     if(apparentAbility(p,'noble')&&p.alive&&!p.oasisStart?.noble&&!S.done.includes(oasisKey('noble',p)))out.push({r:'noble',p,key:oasisKey('noble',p)});
   }
 }
 return out;
}
const OASIS_NAMES={al_choice:'秘密决定生死',minioninfo:'爪牙初始信息',demoninfo:'恶魔初始信息',poppygrower:'邪恶互认'};
const oasisName=r=>OASIS_NAMES[r]||R[r]?.[0]||r;
const oasisTargets=r=>({poisoner:1,snakecharmer:1,huntsman:1,pithag:1,vigormortis:1,alhadikhia:3,barber:2,professor:1}[r]||0);
function oasisChoices(t){
 const {r,p}=t,options=[];
 const add=(id,label)=>options.push({id,label});
 if(r==='engineer'){
   for(const k of scriptRoles().filter(k=>R[k][1]==='d'))add(k,R[k][0]);
   const m=S.players.filter(q=>R[q.role][1]==='m').length;
   const expand=(list)=>{if(list.length===m){if(m)add(list.join(','),list.map(k=>R[k][0]).join('、'));return;}
     for(const k of scriptRoles().filter(k=>R[k][1]==='m'&&!list.includes(k)))expand([...list,k]);};
   expand([]);
 }
 if(r==='pithag')for(const k of scriptRoles())add(k,R[k][0]);
 if(r==='al_choice'){add('live','生存');add('die','死亡');}
 if(r==='balloonist')for(const q of S.players.filter(q=>S.oasisAtheist||!baseActive(p)||R[q.role][1]!==p.lastBalloonType))add(q.id,name(q.id));
 if(r==='farmer')for(const q of S.players.filter(q=>q.alive&&q.alignment==='good'))add(q.id,name(q.id));
 if(r==='noble'){
   const others=S.players.filter(q=>q!==p);
   others.forEach((a,i)=>others.slice(i+1).forEach((b,j)=>others.slice(i+j+2).forEach(c=>{
     const trio=[a,b,c];if(S.oasisAtheist||!baseActive(p)||trio.filter(q=>q.alignment==='evil').length===1)add(trio.map(q=>q.id).join(','),trio.map(q=>name(q.id)).join('、'));
   })));
 }
 return options;
}
function oasisTeam(p,bluffs=S.bluffs){
 const members=S.players.filter(q=>R[q.role][1]==='m'&&q!==p).map(q=>name(q.id)).join('、')||'无';
 const demons=S.players.filter(isDemon).map(q=>name(q.id)).join('、')||'无';
 return isDemon(p)?'爪牙：'+members+'。可用伪装：'+bluffs.map(k=>R[k][0]).join('、')+'。':'恶魔：'+demons+'。其他爪牙：'+members+'。';
}
function oasisFinishStep(t,ids=[],choice='',text='',pass=false,decision=''){
 if(oasisTasks()[0]?.key!==t.key)throw Error('行动已更新');
 const {r,p}=t,ps=ids.map(oasisPlayer),q=ps[0];
 if(!pass&&(ps.length!==oasisTargets(r)||ps.some(x=>!x)||new Set(ids).size!==ids.length))throw Error('座号数量不正确');
 const once=['engineer','huntsman','professor'].includes(r);
 if(pass&&!once&&!['barber','alhadikhia'].includes(r))throw Error('此步骤必须执行');
 const choices=oasisChoices(t);
 if(!pass&&choices.length&&!choices.some(x=>x.id===choice))throw Error('请选择有效选项');
 if(!pass&&['snakecharmer','huntsman'].includes(r)&&!q.alive)throw Error('请选择存活玩家');
 if(!pass&&r==='professor'&&q.alive)throw Error('请选择死亡玩家');
 const ok=p&&activeAbility(p,r);
 if(!pass){
   event('ability_chosen',{actor:p?.id,ability:r,targets:ids,choice});
   if(once)spendAbility(p,r);
   if(r==='minioninfo'||r==='demoninfo')oasisNotify(p,r==='demoninfo'&&S.players.some(x=>activeAbility(x,'poppygrower'))?'可用伪装：'+S.bluffs.map(k=>R[k][0]).join('、')+'。':oasisTeam(p),r);
   if(r==='poppygrower'){for(const x of S.players.filter(x=>'md'.includes(R[x.role][1])))oasisNotify(x,oasisTeam(x),r);S.oasisReveal=false;}
   if(r==='damsel'){oasisNotify(p,'落难少女在场。',r);p.oasisDamselTold=true;}
   if(r==='noble'||r==='balloonist'){
     if(!choice)throw Error('当前没有符合规则的信息，请核对场面');
     oasisNotify(p,(r==='noble'?'三名玩家中恰有一名邪恶：':'你得知的玩家是：')+choices.find(x=>x.id===choice).label+'。',r);
     if(r==='balloonist')p.lastBalloonType=R[oasisPlayer(choice).role][1];
   }
   if(r==='amnesiac'&&text.trim())oasisNotify(p,text.trim(),r);
   if(r==='mezepheles'){
     if(!p.oasisStart?.mezepheles){if(!text.trim())throw Error('请填写关键词');p.oasisKeyword=text.trim();oasisNotify(p,'你的关键词是：'+p.oasisKeyword,r);}
     else if(p.oasisConvert){const x=oasisPlayer(p.oasisConvert);if(ok&&x.alignment==='good'&&S.players.filter(y=>y.alignment==='evil').length<S.oasisInitialEvil+1){x.alignment='evil';oasisNotify(x,'你现在属于邪恶阵营。',r);event('alignment_changed',{player:x.id,alignment:'evil'});}delete p.oasisConvert;p.oasisWordSpent=true;}
   }
   if(ok&&r==='poisoner'){S.effects=S.effects.filter(e=>e.kind!=='poison'||e.source!==p.id);S.effects.push({kind:'poison',source:p.id,target:q.id});}
   if(ok&&r==='snakecharmer'&&q.alive&&isDemon(q)){const align=p.alignment;oasisChange(p,q.role,q.alignment);oasisChange(q,'snakecharmer',align);S.effects.push({kind:'snake_poison',source:q.id,target:q.id});S.done.push(oasisKey('snakecharmer',q));}
   if(ok&&r==='huntsman'&&q.alive&&q.role==='damsel'){
     if(!scriptRoles().includes(decision)||R[decision][1]!=='t'||S.players.some(x=>x.role===decision))throw Error('请选择不在场镇民');oasisChange(q,decision);
   }
   if(ok&&r==='pithag'&&!S.players.some(x=>x.role===choice)){
     const target=choice==='damsel'?oasisPlayer(decision):q;if(!target)throw Error('请选择落难少女');oasisChange(target,choice);
     if(R[choice][1]==='d')S.arbitraryNight=S.round;
   }
   if(ok&&r==='engineer'){
     const roles=choice.split(','),holders=S.players.filter(x=>R[x.role][1]===R[roles[0]][1]).sort((a,b)=>a.seat-b.seat);
     holders.forEach((x,i)=>oasisChange(x,roles[i]||roles[0]));
   }
   if(ok&&r==='professor'&&!q.alive&&R[q.role][1]==='t')oasisRevive(q);
   if(r==='barber'){if(ps.some(x=>isDemon(x)&&x!==p))throw Error('不能选择其他恶魔');const [a,b]=ps,ar=a.role;oasisChange(a,b.role);oasisChange(b,ar);}
   if(r==='farmer'&&choice)oasisChange(oasisPlayer(choice),'farmer');
   if(ok&&r==='vigormortis'&&!goodDemonCannotAttack(p)&&q.alive&&(S.arbitraryNight!==S.round||confirm('允许本次恶魔攻击？'))){
     if(R[q.role][1]==='m'){q.keptBy=p.id;q.vigSide=decision==='right'?1:0;}oasisDie(q,'demon');
   }
   if(ok&&r==='alhadikhia'&&!goodDemonCannotAttack(p)&&(S.arbitraryNight!==S.round||confirm('允许哈迪寂亚本夜发动？'))){
     S.oasisAl={ids,answers:[]};event('public_announcement',{text:'请保持安静。'+name(ids[0])+'被哈迪寂亚选中。'});
   }
   if(r==='al_choice'){
     const a=S.oasisAl;a.answers.push(choice);if(choice==='live')oasisRevive(p);else oasisDie(p,'alhadikhia');
     if(a.answers.length===3){if(a.ids.every(id=>oasisPlayer(id).alive))for(const id of a.ids)oasisDie(oasisPlayer(id),'alhadikhia');delete S.oasisAl;event('public_announcement',{text:'哈迪寂亚的选择结束。'});}
     else event('public_announcement',{text:name(a.ids[a.answers.length])+'被哈迪寂亚选中。'});
   }
   if(p&&['noble','mezepheles'].includes(r)){p.oasisStart||={};p.oasisStart[r]=true;}
 }
 if(t.pending)S.pending=S.pending.filter(q=>q.id!==t.pending.id);
 if(t.index!=null)S.nightCursor=Math.max(S.nightCursor||0,t.index);
 S.done.push(t.key);event(pass?'ability_passed':'ability_resolved',{actor:p?.id,ability:r,targets:ids,choice});oasisCheck();
}

function oasisSetupError(players){
 const has=r=>players.some(p=>p.role===r),count=t=>players.filter(p=>R[p.role][1]===t).length;
 const atheist=has('atheist'),drunk=players.find(p=>p.role==='drunk');
 if(count('m')!==(atheist?0:COUNTS[players.length][2])||count('d')!==(atheist?0:1))return '请核对邪恶角色数量';
 if(has('huntsman')&&!has('damsel'))return '巡山人需要落难少女在场';
 if(drunk&&(!SCRIPTS.oasis.roles.includes(drunk.shown)||R[drunk.shown][1]!=='t'||has(drunk.shown)))return '酒鬼需要一个不在场的镇民身份';
 return '';
}
function oasisDeclaration(r,p,q){
 if(r==='psychopath'){
   if(!p.alive||S.phase!=='day'||nominationsOpen()||p.v5Psychopath===S.round)throw Error('只能在开放提名前使用一次');
   p.v5Psychopath=S.round;
   if(activeAbility(p,r))die(q,'psychopath');
 }else if(r==='damsel')v5DamselGuess(p,q);
 event('ability_resolved',{actor:p.id,ability:r,target:q.id});
}
function oasisSelect(id,label,options){
 return '<label>'+esc(label)+'<select id="'+id+'">'+options.map(o=>'<option value="'+esc(o.id)+'">'+esc(o.label)+'</option>').join('')+'</select></label>';
}
function oasisNightPanel(t){
 const {r,p}=t,n=oasisTargets(r),choices=oasisChoices(t);
 let extra='',decision=[];
 if(r==='huntsman')decision=scriptRoles().filter(k=>R[k][1]==='t'&&!S.players.some(q=>q.role===k)).map(id=>({id,label:R[id][0]}));
 if(r==='pithag')decision=S.players.map(q=>({id:q.id,label:name(q.id)}));
 if(r==='vigormortis')decision=[{id:'left',label:'逆时针最近镇民'},{id:'right',label:'顺时针最近镇民'}];
 if(decision.length)extra+=oasisSelect('oasisDecision',r==='huntsman'?'救援成功时获得的角色':r==='pithag'?'创造落难少女时的实际受领人':'击杀爪牙时的中毒方向',decision);
 if(r==='amnesiac'||r==='mezepheles'&&!p.oasisKeyword)extra+='<label>'+ (r==='amnesiac'?'按本局自定义能力裁定并填写要发送的信息':'发送给灵言师的关键词')+'<textarea id="oasisText"></textarea></label>';
 const optional=['professor','engineer','huntsman','barber','alhadikhia'].includes(r);
 $('panel').innerHTML='<h2>'+esc(nightTaskHeading(t))+'</h2><p>'+esc(OASIS_RULES[r]?.[2]||'按当前步骤分发信息或记录决定。')+'</p>'+
 (n?'<label>目标座号（'+n+'名）<input id="seatInput" value="'+targets.map(id=>oasisPlayer(id)?.seat).join(',')+'"></label>':'')+
 (choices.length?oasisSelect('infoChoice','选择',choices):'')+extra+'<button id="resolve" class="primary">确认并结算</button>'+(optional?'<button id="pass">本夜放弃</button>':'');
 $('resolve').onclick=()=>act(()=>oasisFinishStep(t,n?parseSeats($('seatInput').value,S.players,n,p):[],$('infoChoice')?.value||'',$('oasisText')?.value||'',false,$('oasisDecision')?.value||''));
 if(optional)$('pass').onclick=()=>act(()=>oasisFinishStep(t,[],'','',true));
}
function oasisArbitraryPanel(){
 $('panel').innerHTML='<h2>麻脸巫婆创造恶魔</h2><label>当晚额外死亡座号（可留空）<input id="oasisDeaths"></label><button id="resolve">确认死亡裁定</button>';
 $('resolve').onclick=()=>act(()=>{
   const xs=$('oasisDeaths').value.trim().split(/[ ,，、]+/).filter(Boolean);
   for(const id of parseSeats(xs.join(','),S.players,xs.length))oasisDie(oasisPlayer(id),'pithag');
   S.done.push('arbitrary');delete S.arbitraryNight;event('storyteller_decided',{ability:'pithag',deaths:xs});oasisCheck();
 });
}
function oasisDayPanel(){
 dayPanel();
 $('panel').querySelector('[data-local-day]')?.remove();
 const panel=$('panel');
 panel.insertAdjacentHTML('beforeend',savantDayMarkup());
 bindSavantDay();
 for(const p of S.players.filter(p=>p.alive)){
   for(const r of ['fisherman','amnesiac']){
     if(!apparentAbility(p,r)||p.oasisAdvice?.[r]===S.round||(r==='fisherman'&&abilityUsed(p,r)))continue;
     const b=document.createElement('button');b.textContent=name(p.id)+' · '+oasisName(r)+'私下答复';
     b.onclick=()=>{const msg=prompt(OASIS_RULES[r][2]+'\n填写发给玩家的答复');if(!msg?.trim())return;act(()=>{p.oasisAdvice||={};p.oasisAdvice[r]=S.round;if(r==='fisherman')spendAbility(p,r);oasisNotify(p,msg.trim(),r);});};panel.append(b);
   }
   if(hasAbility(p,'mezepheles')&&p.oasisKeyword&&!p.oasisConvert&&!p.oasisWordSpent){
     const b=document.createElement('button');b.textContent='记录首位说出关键词的善良玩家';
     b.onclick=()=>{const s=prompt('关键词「'+p.oasisKeyword+'」 · 输入座号');if(!s)return;act(()=>{const [id]=parseSeats(s,S.players,1);if(oasisPlayer(id).alignment!=='good')throw Error('请选择善良玩家');p.oasisConvert=id;event('keyword_spoken',{actor:p.id,target:id});});};panel.append(b);
   }
 }
 const b=document.createElement('button');b.textContent='结算说书人被处决';b.onclick=()=>{if(confirm('确认桌上已投票处决说书人？'))act(()=>finish(S.oasisAtheist?'善良获胜':'邪恶获胜','说书人被处决'));};panel.append(b);
}

function oasisCustomControls(){
 if(!S.oasisAtheist&&!S.players.some(p=>apparentAbility(p,'amnesiac')))return;
 const box=document.createElement('details');box.dataset.nightTool='1';
 box.innerHTML='<summary>说书人裁定 · 自定义能力</summary><label>座位<select id="oasisOverrideSeat">'+opts()+'</select></label>'+
 oasisSelect('oasisOverrideKind','效果',[{id:'message',label:'私下发送信息'},{id:'death',label:'死亡'},{id:'revive',label:'复活'},...(S.oasisAtheist?[{id:'good',label:'善良获胜'},{id:'evil',label:'邪恶获胜'}]:[])])+
 '<button id="oasisOverrideApply">执行裁定</button>';
 $('panel').append(box);
 $('oasisOverrideApply').onclick=()=>{const p=oasisPlayer($('oasisOverrideSeat').value),kind=$('oasisOverrideKind').value;
 const reason=prompt(kind==='message'?'发给该玩家的信息':'请记录裁定原因');if(!reason?.trim())return;
 act(()=>{event('storyteller_decided',{target:p.id,kind,reason});
 if(kind==='message')oasisNotify(p,reason,'amnesiac');else if(kind==='death')die(p,'storyteller');else if(kind==='revive')oasisRevive(p);else finish(kind==='good'?'善良获胜':'邪恶获胜',reason);});};
}
