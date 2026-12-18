const SWORD_ROLES = {
  "hero": [
    "勇者",
    "t",
    "你的角色和阵营不会改变，即使你醉酒、中毒或死亡。勇者必定在场。"
  ],
  "hostess": [
    "看板娘",
    "t",
    "首夜得到两个座位，一个对应勇者，另一个对应非镇民；不标出谁对应哪一项。开局多一名外来者。"
  ],
  "arcanist": [
    "秘术师",
    "t",
    "首夜得到在场、场外角色各一个。第 2 天私猜场外项，猜中取得该角色的能力。"
  ],
  "fortune": [
    "占卜师",
    "t",
    "每夜查两人，有任一人识别成恶魔就得到「是」；固定一名善良干扰项。"
  ],
  "priest": [
    "牧师",
    "t",
    "每夜选自己及旅行者以外的两人，得到一个两人都不属于的角色类型。"
  ],
  "flowergirl": [
    "卖花女孩",
    "t",
    "从第二夜起获悉前一白天是否有恶魔投过票。"
  ],
  "seamstress": [
    "女裁缝",
    "t",
    "整局一次，夜里点自己以外的两人，获悉两人阵营是否相同。"
  ],
  "wiccan": [
    "威卡教徒",
    "t",
    "非首夜选一名存活的非旅行者，比较其角色类型和白天被处决者是否一致。"
  ],
  "elementalist": [
    "元素使",
    "t",
    "整局一次，存活非旅行者不超过五人时，可公开指定一人被处决。"
  ],
  "apothecary": [
    "药剂师",
    "t",
    "首次有邪恶玩家被处决，对应夜晚取得一次性药水。药水效果以你收到的药剂卡或说明为准。"
  ],
  "archbishop": [
    "大主教",
    "t",
    "不会因处决死亡，并阻止邪恶获胜。"
  ],
  "paladin": [
    "圣骑士",
    "t",
    "距你最远的两名存活善良玩家不会死亡。唯一最远者固定，第二名由说书人在次远组中选。"
  ],
  "berserker": [
    "狂战士",
    "t",
    "夜间死亡后获得一项在场爪牙角色信息，并决定是否造成对应死亡。"
  ],
  "lady": [
    "大小姐",
    "o",
    "首次将要死亡时，说书人可让两名存活玩家替她死亡。"
  ],
  "voyager": [
    "穿越者",
    "o",
    "首夜获知任务和失败后果。失败后果不因持有者醉毒或死亡而取消。"
  ],
  "sacrifice": [
    "活祭少女",
    "o",
    "白天没有存活玩家被处决时，恶魔当晚可看魔典；她死后仍适用。"
  ],
  "sectarian": [
    "异教徒",
    "o",
    "正派型在死亡时令一名邻近善良角色开始醉酒；邪教型在自己存活时让一名邻近善良角色醉酒。死后当晚才得知自己是哪一型。"
  ],
  "hexmage": [
    "黑魔法师",
    "m",
    "你首次提名时，若能力有效，被提名者将在当夜死亡。提名立即锁定目标，与票数无关。即使你随后死亡、醉酒或中毒，也照常结算；目标的防死能力照常生效。你可能被当作善良阵营、镇民角色或外来者角色。"
  ],
  "slime": [
    "史莱姆",
    "m",
    "首次被提名时，安排一名邻近善良玩家当夜转为邪恶史莱姆。死亡不阻断该能力，全局只可成功转化一次。"
  ],
  "mercenary": [
    "雇佣兵",
    "m",
    "首夜选择一人并获悉其角色；如果此人是镇民，就令此人中毒。目标死亡后在对应夜晚选新目标。"
  ],
  "mimic": [
    "宝箱怪",
    "m",
    "首次有爪牙将要死亡时防止该死亡；当夜说书人可令一名善良玩家死亡。"
  ],
  "overlord": [
    "魔王",
    "d",
    "非首夜通常选一人死亡，整局一次可改为双杀。你死后仍保留能力；勇者存活时善良无法获胜。"
  ],
  "hydra": [
    "双头龙",
    "d",
    "奇数夜（含首夜）选一人投毒，上一个由此能力毒中的玩家在奇数夜死亡并解毒。偶数夜选相邻两人死亡。"
  ],
  "shadowblade": [
    "阴影之刃",
    "d",
    "非首夜选一人死亡。首次杀死外来者时，再有一名善良玩家死亡，该额外死亡无视保护。开局多一名外来者。"
  ],
  "unspeakable": [
    "不可名状之物",
    "d",
    [
      "夜间行动　从第二夜起，每夜选择两名不同的玩家。他们各自死亡，防止死亡的能力照常结算。",
      "开局设置　场上没有真实爪牙，外来者数量任意。按原本的爪牙数指定善良玩家：7～9 人局指定 1 人，10～12 人局指定 2 人，13～15 人局指定 3 人。",
      "固定误认　每名被指定者各自对应一个固定的邪恶角色。其他能力查验角色、判断类型或按阵营选择目标时，都把他当作该邪恶爪牙或恶魔，死后也一样。本人领取真实身份卡，照常使用自己的能力，随善良阵营胜负。直接查看魔典时能看到真身和误认标记。",
      "例如　大小姐被当作双头龙时，清醒健康的占卜师选中她会得到「是」，圣骑士也不能保护她。她仍能发动大小姐的替死能力。",
      "首夜信息　你得知被当作爪牙的座位，以及三个不在场的善良伪装。被当作恶魔的座位不列入爪牙名单。",
      "首次免死　若开局指定了至少两人，你的能力有效时，首次本应死亡会存活。指定者后来死亡不会减少这个开局人数。"
    ].join('\n')
  ]
};

for(const [id,[label,type,rule]] of Object.entries(SWORD_ROLES)){
 if(!R[id]){
  R[id]=[label,type];
  ROLE_INFO[id]={hint:rule,glyph:label[0]};
  PLAYER_RULES.roles[id]={text:rule,source:'https://www.bilibili.com/opus/1197018818602336276'};
 }
}
SCRIPTS.sword={name:'剑与魔法',min:7,max:15,roles:Object.keys(SWORD_ROLES),description:'勇者必定在场。使用遥的角色板及本桌裁定。',
 boardGuide:[
  ['可能','某件事情“可能”发生，代表说书人决定该事情是否发生。'],
  ['中毒/醉酒','中毒的玩家会失去能力，但会以为自己仍具有能力，说书人会做出这些玩家仍然具有能力的行为。如果中毒的玩家的角色能力会给他提供信息，说书人可能会给出错误信息，中毒的玩家不会得知自己中毒。醉酒同理。']
 ],
 first:'minioninfo demoninfo voyager arcanist mercenary hydra hostess priest fortune seamstress'.split(' '),
 other:'sectarian apothecary mercenary sacrifice slime mimic hexmage hydra overlord shadowblade unspeakable priest fortune flowergirl seamstress wiccan berserker'.split(' ')};
function swordBaseOutsiders(n){return n===13?1:COUNTS[n][1]}
function swordSetup(n,rng){
 const pool=t=>shuffle(SCRIPTS.sword.roles.filter(r=>R[r][1]===t),rng);
 const demon=pool('d')[0],fake=demon==='unspeakable';
 const mins=fake?[]:pool('m').slice(0,COUNTS[n][2]);
 // Enumerate valid compositions first so mandatory roles and modifiers cannot conflict.
 const compositions=[];
 for(const hostess of [false,true])for(let outsiders=0;outsiders<=4;outsiders++){
  const towns=n-1-mins.length-outsiders;
  if(towns<1+Number(hostess)||towns>12+Number(hostess))continue;
  if(fake?outsiders<Number(hostess):outsiders!==swordBaseOutsiders(n)+Number(hostess)+Number(demon==='shadowblade'))continue;
  compositions.push({towns,outsiders,hostess});
 }
 const c=shuffle(compositions,rng)[0],town=['hero',...(c.hostess?['hostess']:[])];
 town.push(...pool('t').filter(r=>!['hero','hostess'].includes(r)).slice(0,c.towns-town.length));
 const roles=shuffle([...town,...pool('o').slice(0,c.outsiders),...mins,demon],rng);
 const players=roles.map((r,i)=>({id:'p'+(i+1),seat:i+1,name:(i+1)+'号',role:r,shown:r,alignment:'md'.includes(R[r][1])?'evil':'good',alive:true,vote:true,used:false,version:0,enteredRound:1,firstDay:1}));
 const good=shuffle(players.filter(p=>p.alignment==='good'),rng);
 if(fake){const masks=shuffle([...pool('m'),...pool('d')],rng);good.filter(p=>!c.hostess||p.role!=='hero').slice(0,COUNTS[n][2]).forEach((p,i)=>p.mask=masks[i]);}
 return {script:'sword',players,red:shuffle(good,rng)[0].id,bluffs:shuffle([...pool('t'),...pool('o')].filter(r=>!roles.includes(r)),rng).slice(0,3)};
}
function swordError(ps){
 const n=ps.length,count=t=>ps.filter(p=>R[p.role][1]===t).length,has=r=>ps.some(p=>p.role===r),fake=has('unspeakable');
 if(!has('hero')||count('d')!==1||count('m')!==(fake?0:COUNTS[n][2]))return '勇者、恶魔或爪牙配置有误';
 if(fake?count('o')<Number(has('hostess')):count('o')!==swordBaseOutsiders(n)+Number(has('hostess'))+Number(has('shadowblade')))return '外来者配置有误';
 const marked=ps.filter(p=>p.mask);
 if(marked.length!==(fake?COUNTS[n][2]:0)||marked.some(p=>p.alignment!=='good'||!['m','d'].includes(R[p.mask]?.[1])))return '误认角色配置有误';
 return '';
}
const swordPlayer=id=>S.players.find(p=>p.id===id);
const swordLive=()=>S.players.filter(p=>p.alive);
const swordNight=()=>S.round+Number(S.phase==='day');
function swordSelect(label,options,optional=false){
 if(!options.length)return null;
 if(options.length===1&&!optional)return options[0];
 const input=prompt(label+'\n'+options.map((x,i)=>(i+1)+'. '+x.label).join('\n')+(optional?'\n留空跳过':''));
 if(optional&&!input?.trim())return null;
 const choice=options[Number(input)-1];if(!choice||!Number.isInteger(Number(input)))throw Error('请填写列表中的选项编号');
 return choice;
}
function swordPick(label,players,optional=false){
 return swordSelect(label,players.map(p=>({label:name(p.id),p})),optional)?.p;
}
function swordText(label){
 const text=prompt(label)?.trim();if(!text)throw Error('请填写内容后确认');return text;
}
// External ability checks see the fixed registration, including after death.
function swordApparentRole(p){return p.mask||p.role}
function swordApparentAlignment(p){return p.mask?'evil':p.alignment}
function swordReadsGood(p){return swordApparentAlignment(p)==='good'}
function swordReadsDemon(p){return R[swordApparentRole(p)][1]==='d'}
function swordRoleInPlay(r){return S.players.some(p=>swordApparentRole(p)===r)}
function swordNearby(p){
 const n=S.players.length,i=S.players.indexOf(p),choices=new Set();
 for(const step of [-1,1])for(let k=1;k<n;k++){
  const q=S.players[(i+k*step+n)%n];
  if(q!==p&&q.alive&&swordReadsGood(q)){choices.add(q);break}
 }
 return [...choices];
}
function swordRefresh(){
 for(const p of S.players.filter(p=>hasAbility(p,'paladin'))){
  const candidates=swordLive().filter(q=>q!==p&&swordReadsGood(q));
  const distance=q=>Math.min(Math.abs(q.seat-p.seat),S.players.length-Math.abs(q.seat-p.seat));
  const chosen=[];
  while(valid(p)&&chosen.length<2&&candidates.length){
   const far=Math.max(...candidates.map(distance)),ties=candidates.filter(q=>distance(q)===far);
   const q=ties.find(q=>p.guardIds?.includes(q.id))||(ties.length<=2-chosen.length?ties[0]:swordPick('圣骑士 · 选择并列保护对象',ties));
   chosen.push(q.id);candidates.splice(candidates.indexOf(q),1);
  }
  p.guardIds=chosen;
 }
}
function swordCheck(){
 if(S.phase==='ended')return;
 const living=swordLive(),boss=S.players.some(p=>hasAbility(p,'overlord')&&!poison(p));
 if(!living.length){
  const winner=swordSelect('无人存活，请确认本局结果',['善良获胜','邪恶获胜'].map(label=>({label})));
  return finish(winner.label,'所有人死亡，由说书人确认');
 }
 if(!living.some(isDemon)&&!(boss&&living.some(p=>p.role==='hero')))return finish('善良获胜','没有存活恶魔');
 if(living.length<=2&&!living.some(p=>activeAbility(p,'archbishop')))finish('邪恶获胜','至多两人存活');
}
function swordQueue(p,r,night=swordNight()){
 const entry={kind:'sword',r,id:p.id,night,key:'sw:'+r+':'+p.id+':'+S.seq+':'+S.pending.length};
 S.pending.push(entry);
 return entry;
}
function swordRegistered(p){
 if(p.mask)return [swordApparentRole(p)];
 if(hasAbility(p,'hexmage')&&!poison(p))return [p.role,...SCRIPTS.sword.roles.filter(r=>'to'.includes(R[r][1]))];
 return [p.role];
}
function swordDie(p,cause,force=false){
 if(!p?.alive)return false;
 swordRefresh();
 if(!force){
  if(S.players.some(q=>q.guardIds?.includes(p.id))||cause==='execution'&&activeAbility(p,'archbishop'))return false;
  if(activeAbility(p,'unspeakable')&&!p.ward&&S.players.filter(q=>q.mask).length>=2){p.ward=true;return false}
  if(activeAbility(p,'lady')&&!p.ladySpent){
   p.ladySpent=true;const others=swordLive().filter(q=>q!==p);
   if(others.length>=2&&confirm('大小姐首次将死，使用两人替死？')){
    const a=swordPick('第一位替死者',others),b=swordPick('第二位替死者',others.filter(q=>q!==a));
    swordDie(a,'lady');swordDie(b,'lady');return false;
   }
  }
  const mimic=S.players.find(q=>activeAbility(q,'mimic')&&!q.mimicSpent);
  if(mimic&&swordRegistered(p).some(r=>R[r][1]==='m')){mimic.mimicSpent=true;swordQueue(mimic,'mimic');return false}
 }
 const healthy=!poison(p);p.alive=false;
 if(S.phase==='night')p.diedNight=S.round;
 event('player_died',{player:p.id,cause});
 if(healthy&&hasAbility(p,'sectarian')){
  if(p.sect==='正派'){p.drunkTarget=swordPick('正派异教徒 · 选择醉酒目标',swordNearby(p))?.id;}
  else delete p.drunkTarget;
  swordQueue(p,'sectarian');
 }
 if(healthy&&hasAbility(p,'berserker')&&S.phase==='night')swordQueue(p,'berserker');
 for(const m of swordLive().filter(m=>hasAbility(m,'mercenary')&&m.contract===p.id))swordQueue(m,'mercenary');
 swordRefresh();return true;
}
function swordImpair(p,seen){
 if(!p||seen.has(p.id))return [];
 if(S.globalPoisonDawn)return [{kind:'poison',reason:'全村吃席汤'}];
 const chain=new Set(seen).add(p.id),out=[];
 for(const q of S.players){
  if(q.potionState?.target===p.id&&q.potionState.until>=S.round)out.push({kind:q.potionState.kind,reason:'自定药水或任务后果'});
  if(q.drunkTarget===p.id&&(q.sect==='正派'?!q.alive:q.alive)&&!swordImpair(q,chain).length)out.push({kind:'drunk',reason:'异教徒'});
  if(q.alive&&(q.contractPoison===p.id||q.dragonPoison===p.id)&&!swordImpair(q,chain).length)out.push({kind:'poison',reason:R[q.role][0]});
 }
 return out;
}
function swordInitialize(){
 for(const p of S.players.filter(p=>p.role==='sectarian')){
  p.sect=swordSelect('指定异教徒教派',['正派','邪教'].map(label=>({label}))).label;
  if(p.sect==='邪教')p.drunkTarget=swordPick('异教徒 · 选择醉酒目标',swordNearby(p))?.id;
 }
 swordRefresh();
}

function swordTasks(){
 const first=S.round===1,order=first?SCRIPTS.sword.first:[...SCRIPTS.sword.other];
 if(!first)order.unshift(...['voyager','arcanist','hostess'].filter(r=>S.pending.some(q=>q.kind==='sword'&&q.night===S.round&&q.r===r)));
 const tasks=S.players.filter(p=>p.questId&&questDue(p)).map(p=>({key:'questNotice:'+p.id,r:'voyager',p,questNotice:true}));
 for(const r of order){
  const pending=S.pending.filter(q=>q.kind==='sword'&&q.night===S.round&&q.r===r);
  for(const q of pending.filter(q=>swordPlayer(q.id).alive||['slime','sectarian','berserker','hexmage'].includes(r))){
   const p=swordPlayer(q.id);
   tasks.push(r==='hexmage'?{key:q.key,r,p,target:q.target??p.hexTarget}:{key:q.key,r,p});
  }
  if(['minioninfo','demoninfo'].includes(r)){
   for(const p of S.players.filter(p=>R[p.role][1]===(r==='minioninfo'?'m':'d')))tasks.push({key:r+p.id,r,p});
   continue;
  }
  if(['sectarian','apothecary','slime','mimic','hexmage','berserker'].includes(r)||!first&&['mercenary','voyager','arcanist','hostess'].includes(r))continue;
  for(const p of S.players.filter(p=>hasAbility(p,r))){
   if(r==='sacrifice'){if(S.lastExecAlive||poison(p))continue}
   else if(!p.alive&&r!=='overlord')continue;
   if(R[r][1]==='d'&&p.alignment==='good'&&S.houseRules?.goodDemonNoAttack!==false)continue;
   if(r==='seamstress'&&abilityUsed(p,r)||r==='wiccan'&&!S.lastExec)continue;
   tasks.push({key:r+p.id,r,p});
  }
 }
 return tasks.filter(t=>!S.done.includes(t.key));
}
const swordType={t:'镇民',o:'外来者',m:'爪牙',d:'恶魔'};
function swordInfo(t,ps, bluffs=S.bluffs||[]){
 const {r,p}=t,broken=poison(p),all=S.players,roles=SCRIPTS.sword.roles;
 const texts=[],add=(text,data)=>texts.push({text,data});
 const types=q=>swordRegistered(q).map(r=>R[r][1]);
 const aligns=q=>[...new Set(swordRegistered(q).map(k=>k===swordApparentRole(q)?!swordReadsGood(q):'md'.includes(R[k][1])))];
 const yesno=(bits)=>{for(const v of [true,false])if(broken||bits.includes(v))add(v?'是。':'否。')};
 if(r==='minioninfo'||r==='demoninfo'){
  const evil=all.filter(q=>R[swordApparentRole(q)][1]==='m').filter(q=>q!==p).map(q=>name(q.id)).join('、')||'无';
  add(r==='demoninfo'?'爪牙：'+evil+'。可用伪装：'+bluffs.map(r=>R[r][0]).join('、')+'。':'恶魔：'+all.filter(swordReadsDemon).map(q=>name(q.id)).join('、')+'。其他爪牙：'+evil+'。');
 }else if(r==='hostess'){
  for(let i=0;i<all.length;i++)for(const b of all.slice(i+1)){const a=all[i];if(broken||[a,b].some((q,j)=>swordRegistered(q).includes('hero')&&types([b,a][j]).some(x=>x!=='t')))add(name(a.id)+'与'+name(b.id)+'之中，一位是勇者，另一位是非镇民。')}
 }else if(r==='arcanist'){
  const present=roles.filter(swordRoleInPlay);
  for(let i=0;i<roles.length;i++)for(const b of roles.slice(i+1)){
   const a=roles[i];if(broken||present.includes(a)!==present.includes(b))add('你的两个角色是'+R[a][0]+'和'+R[b][0]+'。',[a,b]);
  }
 }else if(r==='fortune'&&ps.length===2){
  const choices=ps.map(q=>types(q).map(x=>x==='d'||S.red===q.id));yesno(choices[0].flatMap(a=>choices[1].map(b=>a||b)));
 }else if(r==='seamstress'&&ps.length===2)yesno(aligns(ps[0]).flatMap(a=>aligns(ps[1]).map(b=>a===b)));
 else if(r==='priest'&&ps.length===2){for(const k of Object.keys(swordType))if(broken||ps.every(q=>types(q).some(v=>v!==k)))add('两人都不是'+swordType[k]+'。')}
 else if(r==='wiccan'&&ps.length===1)yesno(types(ps[0]).flatMap(a=>S.lastExecTypes.map(b=>a===b)));
 else if(r==='flowergirl'){
  const votes=currentGameEvents().filter(e=>e.type==='vote_recorded'&&e.round===S.round-1&&e.payload.yes);
  yesno([votes.some(e=>e.payload.swordDemon)]);
 }else if(r==='mercenary'&&ps.length===1){
  for(const k of broken?roles:swordRegistered(ps[0]))add('你选择的玩家是'+R[k][0]+'。',k);
 }else if(r==='sectarian')add('你的教派是'+p.sect+'。');
 else if(r==='berserker'){
  for(const k of roles.filter(k=>R[k][1]==='m'&&all.some(q=>swordRegistered(q).includes(k))))add('在场的爪牙角色是'+R[k][0]+'。你希望让他死亡吗？',k);
 }else if(r==='sacrifice')add(all.map(q=>name(q.id)+' · '+R[q.role][0]+' · '+(q.alignment==='good'?'善良':'邪恶')+' · '+(q.alive?'存活':'死亡')+(poison(q)?' · '+impairments(q).map(e=>e.reason).join('、'):'')+(q.mask?' · 被识别为'+R[q.mask][0]:'')).join('\n'));
 return texts;
}
function swordTargetRange(r,p){
 if(r==='overlord'&&!abilityUsed(p,r))return [1,2];
 const n=['fortune','priest','seamstress','unspeakable'].includes(r)||r==='hydra'&&S.round%2===0?2:['mercenary','hydra','overlord','shadowblade','wiccan'].includes(r)?1:0;
 return [n,n];
}
function swordTargets(t,ids){
 const [min,max]=swordTargetRange(t.r,t.p);
 if(ids.length<min||ids.length>max||new Set(ids).size!==ids.length)throw Error('目标人数或座位重复，请核对');
 const ps=ids.map(swordPlayer);if(ps.some(q=>!q))throw Error('座位不存在');
 if(['seamstress','priest'].includes(t.r)&&ps.includes(t.p))throw Error('不能选择自己');
 if(t.r==='wiccan'&&!ps[0].alive)throw Error('威卡教徒只可选择存活玩家');
 if(t.r==='hydra'&&ps.length===2&&![1,S.players.length-1].includes(Math.abs(ps[0].seat-ps[1].seat)))throw Error('需要选择固定座位相邻的两人');
 return ps;
}
function swordResolve(t,ids,index,note,pass,decision){
 if(swordTasks()[0]?.key!==t.key)throw Error('夜序已变化');
 const {r,p}=t;
 if(pass&&!['seamstress','sacrifice'].includes(r))throw Error('这一步不能跳过');
 const ps=pass?[]:swordTargets(t,ids),q=ps[0],choices=pass?[]:swordInfo(t,ps),info=decision?choices.find(c=>c.data===S.berserkerOffer?.role):choices[index];
 if(choices.length&&!info)throw Error('请选择私发信息');
 const ok=!poison(p);
 event('ability_chosen',{actor:p.id,ability:r,targets:r==='hexmage'?[t.target]:ids,...(decision?{choice:decision}:{})});
 S.done.push(t.key);
 if(!pass){
  if(info&&!decision)event('information_delivered',{recipient:r==='sacrifice'?S.players.find(isDemon).id:p.id,ability:r,content:info.text});
  if(['voyager','apothecary'].includes(r)){
   if(!note?.trim())throw Error('请填写要交付的任务与后果或药水能力');
   event('information_delivered',{recipient:p.id,ability:r,content:note});p[r+'Text']=note;if(r==='apothecary')p.potionIneffective=!ok;
  }
  if(r==='seamstress')spendAbility(p,r);
  if(r==='arcanist')p.arcPair=info?.data;
  if(r==='mercenary'&&ok){p.contract=q.id;p.contractPoison=R[info.data][1]==='t'?q.id:null;}
  if(r==='overlord'&&ps.length===2)spendAbility(p,r);
  if(r==='hexmage')swordDie(swordPlayer(t.target),r);
  else if(ok&&(p.alive||['overlord','slime','sectarian','berserker','sacrifice'].includes(r))){
   if(r==='hydra'&&S.round%2===1){const prev=swordPlayer(p.dragonPoison);p.dragonPoison=q.id;if(prev)swordDie(prev,r);}
   else if(['overlord','shadowblade','unspeakable','hydra'].includes(r)){
    for(const target of ps){
     const possible=swordRegistered(target).map(k=>R[k][1]);
     const outsider=possible.includes('o')&&(possible.every(x=>x==='o')||r==='shadowblade'&&!p.shadowUsed&&confirm('阴影之刃此次将目标识别为外来者？'));
     if(swordDie(target,r)&&r==='shadowblade'&&!p.shadowUsed&&outsider){
      p.shadowUsed=true;swordDie(swordPick('阴影之刃 · 额外死亡',swordLive().filter(swordReadsGood)),r,true);
     }
    }
   }else if(r==='mimic')swordDie(swordPick('宝箱怪 · 可选一名善良玩家死亡',swordLive().filter(swordReadsGood),true),r);
   else if(r==='slime'&&!S.slimeConverted){
    const victim=swordPick('史莱姆 · 选择邻近的善良玩家',swordNearby(p));
    if(victim&&victim.role!=='hero'){
     event('character_changed',{player:victim.id,from:victim.role,to:'slime',alignment:'evil'});
     Object.assign(victim,{role:'slime',shown:'slime',alignment:'evil',gained:null,used:false,guardIds:[],drunkTarget:null,contractPoison:null});
     S.slimeConverted=true;
     event('information_delivered',{recipient:victim.id,content:'你现在是邪恶的史莱姆。'});
     pendingResult={title:'通知'+name(victim.id),body:'你现在是邪恶的史莱姆。',copyText:'你现在是邪恶的史莱姆。'};
    }
   }else if(r==='berserker'&&info&&(decision?decision==='yes':confirm('狂战士决定让该角色死亡？')))swordDie(swordPick('选择被识别为此角色的玩家',S.players.filter(q=>swordRegistered(q).includes(info.data))),r);
  }
 }
 if(decision)delete S.berserkerOffer;
 event(pass?'ability_passed':'ability_resolved',{actor:p.id,ability:r});swordRefresh();swordCheck();
}
function swordNomination(actor,target){
 if(actor.questId==='second-playthrough'&&S.round<4&&swordReadsDemon(target))actor.questNominated=true;
 if(hasAbility(actor,'hexmage')&&!actor.firstNom){
  actor.firstNom=true;
  if(valid(actor))swordQueue(actor,'hexmage').target=target.id;
 }
 if(hasAbility(target,'slime')&&!target.firstNominated){target.firstNominated=true;if(!poison(target)&&!S.slimeConverted)swordQueue(target,'slime')}
}
function swordExecute(p){
 S.executed=true;S.lastExec=p.id;S.lastExecAlive=p.alive;S.lastExecTypes=swordRegistered(p).map(k=>R[k][1]);
 event('player_executed',{player:p.id});
 const registeredEvil=!p.mask&&hasAbility(p,'hexmage')&&!poison(p)&&p.alignment==='evil'?confirm('药剂师此次将黑魔法师识别为邪恶？'):!swordReadsGood(p);
 if(registeredEvil&&!S.firstEvilExec){
  S.firstEvilExec=true;
  for(const a of swordLive().filter(q=>activeAbility(q,'apothecary')))swordQueue(a,'apothecary');
 }
 S.executedDead=swordDie(p,'execution')?p.id:null;swordCheck();
}

function swordGain(p,r){
 p.gained=r;p.gainedUsed=false;
 if(['hostess','voyager','mercenary'].includes(r))swordQueue(p,r);
 if(r==='sectarian'){
  p.sect=swordSelect('为取得异教徒能力的玩家指定教派',['正派','邪教'].map(label=>({label}))).label;
  if(p.sect==='邪教')p.drunkTarget=swordPick('指定醉酒目标',swordNearby(p))?.id;
 }
}
