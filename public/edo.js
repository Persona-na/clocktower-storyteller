// 江户志异 · 钟楼剧本博物馆第338期，夜序取自 998860301894942721.json
const EDO={
 miko:['巫女','t','首夜得知两个在场角色。每夜*选另外两人，得知其中是否有人是这两个角色之一。'],
 chonin:['町众','t','首夜得知三个善良角色，其中恰有一个不在场。每局一次，白天私下猜哪个不在场，猜中则当晚变成它。'],
 ronin:['浪人','t','每夜得知两侧最近存活玩家共有几种角色类型。[+1外来者]'],
 daimyo:['大名','t','每夜得知恶魔一侧一人的阵营，沿同一方向逐夜推进一位。'],
 puppeteerJP:['傀儡师','t','每夜可为一人造傀儡，其他玩家当夜对他的选择改为选中傀儡。生效后黎明损坏并失能。白天可私访修复，损坏则修好，未发动则获告损坏。'],
 yomiuri:['读卖','t','每天可以私访说书人，获得一条有关邪恶阵营的线索。'],
 ninjaJP:['忍者','t','每夜*可选一名未选过的玩家。若是镇民，获得其能力至下个黄昏，否则你中毒。'],
 hanabi:['花火师','t','每夜*可选另一人。若其善良，当夜任何能力选中你们之一时改为选中另一人。'],
 hokumen:['北面武士','t','每夜*选另一人。若他是镇民，他当夜免死，但你死时他也死亡。'],
 geisha:['艺伎','t','每夜*选一名此前未选过的玩家，使其醉酒至下个黄昏。'],
 kusushi:['药师','t','每夜*选一人解除其醉毒。两次选中同一名清醒健康玩家则他死亡。对恶魔无效。'],
 onmyoji:['阴阳师','t','每局一次，夜晚*可选一人。若其为爪牙，他失去能力。'],
 kaji:['冶刀匠','t','你提名并处决了玩家，当晚得知其角色。你免疫醉酒和中毒。'],
 susano:['须佐之男','o','每夜选两名活人，其中一人明天发起的提名整轮投票无效。'],
 izanagi:['伊邪那岐','o','每夜选一人，选中邪恶则你转邪，你与伊邪那美都失能，死亡后仍有效。结束时两人若仍善良则两人落败。[+伊邪那美]'],
 izanami:['伊邪那美','o','每夜选一人，选中邪恶则你转邪，你与伊邪那岐都失能，死亡后仍有效。结束时两人若仍善良则两人落败。[+伊邪那岐]'],
 kagutsu:['加具土命','o','你自认是镇民。最远的一名镇民醉酒，即使你已死亡。他死亡当晚你变成自认的镇民。'],
 tsuki:['月读','o','被镇民能力选中或影响时会被视作邪恶、爪牙或恶魔。结算后变成天照，你仍自认月读。'],
 amatera:['天照','o','不受恶魔负面影响。被恶魔选中后，结算完变回月读。[不参与初始配置]'],
 yuki:['雪姬','m','每夜*选与上夜不同的一人冰封，当晚不再醒来，明天不能提名、被提名或投票。黎明公开冰封者。'],
 hyaku:['百目妖','m','每夜选两人，累计选中过四名不同镇民后变成不在场的恶魔。你与其他爪牙和恶魔不互认。[-1外来者]'],
 shuten:['酒吞童子','m','首夜获得与邪恶人数相同的酒。每夜可按每人一份酒令若干人醉酒至下个黄昏。用完失能。'],
 rokuro:['飞头蛮','m','每夜*头颅向左移动至下一名存活镇民，使其中毒。每局一次可在夜晚*收回，杀死附着者，随后失能。'],
 orochi:['八岐大蛇','d','每夜选一人，使其下夜死亡。若他明天白天被处决，你之后死亡时一名存活爪牙成为八岐大蛇。'],
 hannya:['般若','d','首夜得知在场外来者角色，可让他们互认，也可加入。每夜*杀一人，白天有外来者死亡则再杀一人。[+1或2外来者]'],
 tengu:['大天狗','d','每夜*选一人杀死。每局一次，若因此自杀，指定一人成为邪恶的大天狗，一名存活爪牙永久失能。'],
 edoSail:['航海家','v','提名结束后其他人投票决定你获得谁的能力至下个黄昏。无人投票或平票则按顺时针逐夜顺延一位。'],
 edoSlave:['奴隶主','v','每局一次，提名结束时若无人待处决，可指定一人处决。'],
 edoEnvoy:['公使','v','每天可邀请一人共同拜访说书人，得知其角色。']
};
for(const [id,[label,type,hint]] of Object.entries(EDO)){
 R[id]=[label,type]; ROLE_INFO[id]={hint};
}
SCRIPTS.edo={name:'江户志异',min:9,max:15,author:'Tati罗老师桌游',source:'https://www.bilibili.com/opus/998860301894942721',
 description:'江户百鬼夜行 · 9–15 人。注意冰封、转移与恶魔继承。旅行者不进随机袋。',
 roles:Object.keys(EDO),playerRules:Object.fromEntries(Object.entries(EDO).map(([id,v])=>[id,{text:v[2]}])),
 first:'minioninfo demoninfo shuten hyaku hannya orochi kagutsu miko chonin ronin daimyo puppeteerJP susano izanagi izanami'.split(' '),
 other:'kagutsu yuki shuten rokuro geisha ninjaJP hanabi puppeteerJP hokumen kusushi onmyoji hyaku hannya orochi tengu miko ronin daimyo kaji susano izanagi izanami'.split(' '),
 boardGuide:[['互认','百目妖不参与邪恶互认。天照只能由月读转变。']]};
const edoPool=t=>Object.keys(EDO).filter(r=>EDO[r][1]===t&&r!=='amatera');
function edoError(ps){
 const n=ps.length,has=r=>ps.some(p=>p.role===r),num=t=>ps.filter(p=>R[p.role][1]===t).length;
 const delta=num('o')-COUNTS[n][1]-Number(has('ronin'))+Number(has('hyaku'));
 if(num('d')!==1||num('m')!==COUNTS[n][2]||num('v')||has('amatera')||
    (has('hannya')?![1,2].includes(delta):delta!==0))return '江户志异初始人数或增减不符';
 if(has('izanagi')!==has('izanami'))return '伊邪那岐与伊邪那美必须成对';
 if(ps.some(p=>p.role==='kagutsu'?(R[p.shown]?.[1]!=='t'||has(p.shown)):p.shown!==p.role))return '加具土命须自认不在场镇民';
 return '';
}
// Rejection sampling keeps the original legal-bag distribution as the prior.
// No weight depends on seats, bluffs or Kagutsu's apparent role.
function edoSetupWeight(bag){
 const roles=new Set(bag),has=r=>roles.has(r);
 const count=(...rs)=>rs.filter(has).length;
 const small=bag.length<=10;
 let w=1;
 if(count('geisha','kusushi','onmyoji')===3)w*=0.3;
 if(small&&count('hokumen','hanabi','puppeteerJP')===3)w*=0.4;
 if(count('miko','daimyo','yomiuri','kaji')>=3&&!count('shuten','rokuro','kagutsu','tsuki'))w*=0.35;
 if(has('orochi')&&!count('shuten','rokuro')&&
    count('geisha','kusushi','onmyoji','hokumen','hanabi','puppeteerJP')>=2)w*=0.5;
 if(small&&has('hyaku')&&has('tengu'))w*=0.2;
 if(has('hyaku')&&has('izanagi')&&has('izanami'))w*=0.4;
 return Math.max(0.05,w);
}
function edoSetup(n,rng){
 const pick=xs=>shuffle(xs,rng)[0],all=edoPool('o');
 const d=pick(edoPool('d'));
 for(let attempt=0;attempt<2000;attempt++){
  const ms=shuffle(edoPool('m'),rng).slice(0,COUNTS[n][2]);
  const base=COUNTS[n][1]-Number(ms.includes('hyaku'))+(d==='hannya'?pick([1,2]):0);
  const ts=shuffle(edoPool('t'),rng),nt=n-1-ms.length-base;
  const count=base+Number(ts.slice(0,nt-1).includes('ronin'));
  if(count<0||count>all.length)continue;
  const bag=[...ts.slice(0,n-1-ms.length-count),...shuffle(all,rng).slice(0,count),...ms,d];
  if(bag.includes('izanagi')!==bag.includes('izanami'))continue;
  if(ts.slice(0,n-1-ms.length-count).includes('ronin')!==(count===base+1))continue;
  if(rng()>=edoSetupWeight(bag))continue;
  const fake=pick(ts.filter(r=>!bag.includes(r)));
  const players=shuffle(bag,rng).map((r,i)=>({id:'p'+(i+1),seat:i+1,name:(i+1)+'号',role:r,unknownEvil:r==='hyaku',shown:r==='kagutsu'?fake:r,alignment:'md'.includes(R[r][1])?'evil':'good',alive:true,vote:true,used:false,version:0,enteredRound:1,firstDay:1}));
  for(const p of players)if(p.role==='shuten')p.wine=ms.length+1;
  if(!edoError(players))return {script:'edo',players,red:null,bluffs:demonBluffs('edo',players,rng)};
 }
 throw Error('无法生成合法配置，请重新随机');
}

// Ephemeral effects live on the seat. Never serialize these fields to player forms.
const edoAt=id=>S.players.find(p=>p.id===id),edoType=p=>R[p.role][1],edoName=r=>R[r][0];
const edoPair=p=>['izanagi','izanami'].includes(p.role);
const edoTell=(p,r,content)=>event('information_delivered',{recipient:p.id,ability:r,content});
const edoHas=(p,r)=>role(p)===r||p.gained===r;
function edoImpair(p,seen=new Set()){
 if(!p||seen.has(p.id))return [];
 const out=[],add=(kind,reason)=>out.push({kind,reason});
 if(p.sealed)add('sealed','失去能力');
 if(p.role==='kagutsu')add('drunk','加具土命 · 自认'+edoName(p.shown));
 if(edoHas(p,'kaji')&&!p.sealed)return out;
 if(p.ninjaPoison)add('poison','忍者未选中镇民');
 const next=new Set(seen);next.add(p.id);
 for(const q of S.players){
  if(!q.fireCured&&q.fire===p.id&&q.role==='kagutsu')add('drunk','加具土命');
  if(!q.alive||q.sealed)continue;
  if(q.head===p.id&&!edoImpair(q,next).length)add('poison','飞头蛮');
  if(q.drinks?.includes(p.id)&&(q===p||!edoImpair(q,next).length))add('drunk',edoName(q.drinkRole));
 }
 return out;
}
function edoChange(p,r,alignment=p.alignment,silent=false){
 const previousAlignment=p.alignment,from=p.role;
 Object.assign(p,{role:r,alignment,shown:r==='amatera'?'tsuki':r,used:false,version:p.version+1,enteredRound:S.round,
  gained:null,sealed:false,head:null,drinks:[],fire:null,ninjaPoison:false,marked:null,guard:null,dollTarget:null,swap:null,historyJP:{},introJP:{},broken:false});
 event('character_changed',{player:p.id,from,to:r,alignment,previousAlignment});
 if(!silent)edoTell(p,r,'你现在是'+edoName(p.shown)+'，属于'+(alignment==='evil'?'邪恶':'善良')+'阵营。'+EDO[r][2]);
}
function edoCheck(){
 if(S.phase==='ended'||S.edoPending)return;
 const alive=S.players.filter(p=>p.alive&&edoType(p)!=='v');
 const pair=S.players.filter(edoPair);
 const lose=pair.length===2&&pair.every(p=>p.alignment==='good')?'；两位创世神均未转邪，个人落败':'';
 if(!alive.some(isDemon))finish('善良获胜','已无存活恶魔'+lose);
 else if(alive.length<=2)finish('邪恶获胜','仅余两名常规玩家'+lose);
}
function edoPick(ps,title){
 if(!ps.length)throw Error('没有合法目标');
 if(ps.length===1)return ps[0];
 const n=prompt(title+'（'+ps.map(q=>q.seat).join('、')+' 号）');
 const q=ps.find(x=>x.seat===Number(n));if(!q)throw Error('请从候选座位中选择');
 return q;
}
function edoKill(p,cause,force=false){
 if(!p?.alive)return false;
 if(!force&&S.phase==='night'&&S.players.some(q=>q.guard===p.id&&valid(q)))return false;
 const inherit=p.role==='orochi'&&p.insured&&valid(p);
 p.alive=false;
 if(S.phase==='night')p.diedNight=S.round;
 else if(edoType(p)==='o')S.outDeath=S.round;
 event('player_died',{player:p.id,cause});
 if(inherit){
  const ms=S.players.filter(q=>q.alive&&edoType(q)==='m');
  if(ms.length){const heir=edoPick(ms,'指定八岐大蛇继承者');edoChange(heir,'orochi');if(S.phase==='night')heir.inheritedRound=S.round}
 }
 if(p.guard&&!poison(p))edoKill(edoAt(p.guard),'hokumen',true);
 return true;
}
function edoExecute(p){
 S.executed=true;S.executedDead=p.alive?p.id:null;
 const leader=dayLeader();
 if(leader?.target===p.id)edoAt(leader.actor).smith={round:S.round+1,role:p.role};
 for(const q of S.players)if(q.marked===p.id&&q.role==='orochi'&&valid(q))q.insured=true;
 event('player_executed',{player:p.id});edoKill(p,'execution');edoCheck();
}
function edoDusk(){
 for(const p of S.players){
  if(p.gained){p.gained=null;p.gainedUsed=false;p.broken=false}
  p.drinks=[];p.frozen=false;p.swap=null;p.guard=null;p.dollTarget=null;
  if(p.turnInto&&p.alive&&valid(p))edoChange(p,p.turnInto);
  delete p.turnInto;
 }
 S.voidBy=null;
}
function edoDawn(){
 for(const p of S.players)if(p.dollHit){p.broken=true;p.dollHit=false}
}
function edoList(p,r){return p.historyJP?.[r]||[]}
function edoTasks(){
 const tasks=[],add=(r,p,mode='')=>{
  const key=[r,p?.id,p?.version,mode].join(':');
  if(!S.done.includes(key))tasks.push({p,r,key,mode});
 };
 if(S.edoPending){const {actor,r,mode}=S.edoPending;add(r,edoAt(actor),mode);return tasks}
 if(S.round===1&&!S.done.includes('evilinfo'))tasks.push({r:'evilinfo',key:'evilinfo'});
 const order=S.round===1?SCRIPTS.edo.first:SCRIPTS.edo.other;
 for(const p of S.players){
  if(!p.alive||p.frozen||p.sealed||p.inheritedRound===S.round)continue;
  if(p.role==='kagutsu'&&(!p.fire||!edoAt(p.fire)?.alive))add('kagutsu',p,'host');
  for(const r of [role(p),p.gained].filter(Boolean)){
   if(['miko','chonin','hannya'].includes(r)&&!p.introJP?.[r])add(r,p,'intro');
   else if(r==='hannya'&&p.introRound===S.round||!order.includes(r)||r==='chonin'||(r==='miko'&&p.introRound===S.round))continue;
   else if(r==='kaji'&&p.smith?.round!==S.round||r==='shuten'&&p.wine===0||
    r==='puppeteerJP'&&p.broken||['rokuro','onmyoji'].includes(r)&&abilityUsed(p,r)||
    ['ninjaJP','geisha'].includes(r)&&edoList(p,r).length>=S.players.length)continue;
   else if(r==='rokuro'&&p.moved!==S.round)add(r,p,'move');
   else add(r,p);
  }
 }
 const pos=t=>t.r==='evilinfo'?-10:t.mode==='intro'&&!order.includes(t.r)?order.indexOf('miko'):order.indexOf(t.r);
 return tasks.sort((a,b)=>pos(a)-pos(b));
}
function edoForm(t){
 const {p,r,mode}=t;
 if(!p||['host','move','team'].includes(mode))return null;
 const optional=['ninjaJP','hanabi','puppeteerJP','onmyoji','shuten','rokuro'].includes(r)&&mode!=='successor';
 const max=mode==='successor'?1:['intro','meet'].includes(mode)||r==='rokuro'?0:r==='shuten'?p.wine??S.players.filter(q=>q.alignment==='evil').length:
  ['hyaku','susano','miko'].includes(r)||r==='hannya'&&S.outDeath===S.round-1?2:
  ['ronin','daimyo','kaji'].includes(r)?0:1;
 const roles=mode==='meet'?[{id:'no',label:'不互认'},{id:'outs',label:'仅外来者互认'},{id:'join',label:'一起互认'}]:
  r==='rokuro'?[{id:'recall',label:'收回头颅'}]:[];
 if(!max&&!roles.length)return null;
 const targets=S.players.filter(q=>{
  if(['miko','hanabi','hokumen'].includes(r)&&p===q)return false;
  if(r==='yuki'&&p.snowRound===S.round-1&&q.id===p.snow)return false;
  if(['geisha','ninjaJP'].includes(r)&&edoList(p,r).includes(q.id))return false;
  if(r==='susano'&&!q.alive&&q.diedNight!==S.round)return false;
  return mode!=='successor'||q!==p;
 }).map(q=>q.seat);
 return {kind:'night',label:mode==='successor'?'指定新大天狗':mode==='meet'?'般若 · 互认方式':edoName(r)+' · 今夜选择',min:r==='shuten'?1:max,max,roles,targets,optional};
}

function edoPreview(t,ids){
 const {p,r}=t,moons=new Set(),suns=new Set(),dolls=new Set();
 const players=ids.map(id=>{
  let q=edoAt(id);
  for(const a of S.players)if(a.swap&&valid(a)){
   if(a===q)q=edoAt(a.swap);else if(a.swap===q.id)q=a;
  }
  const puppet=S.players.find(a=>a!==p&&a.dollTarget===q.id&&valid(a));
  if(puppet){dolls.add(puppet);return null}
  if(R[r][1]==='t'&&q.role==='tsuki'&&valid(q))moons.add(q);
  if(R[r][1]==='d'&&q.role==='amatera'&&valid(q)){suns.add(q);return null}
  return q;
 });
 return {players,moons,suns,dolls};
}
function edoFar(p){
 const ts=S.players.filter(q=>edoType(q)==='t'),distance=q=>Math.min(Math.abs(q.seat-p.seat),S.players.length-Math.abs(q.seat-p.seat));
 return ts.filter(q=>distance(q)===Math.max(...ts.map(distance)));
}
function edoNext(p,dir,n=1){return S.players[(p.seat-1+dir*n%S.players.length+S.players.length)%S.players.length]}
function edoOptions(t,ids){
 const {p,r,mode}=t,ps=S.players,ok=valid(p),form=edoForm(t),pair=(v,l)=>({v,l});
 if(form&&ids.length<form.min)return [];
 const actual=edoPreview(t,ids),qs=actual.players.filter(Boolean);
 if(mode==='intro'){
  if(r==='hannya')return [pair('list','在场外来者：'+(ps.filter(q=>edoType(q)==='o').map(q=>edoName(q.role)).join('、')||'无'))];
  const pool=Object.keys(EDO).filter(k=>r==='chonin'?'to'.includes(R[k][1]):R[k][1]!=='v');
  const choices=[];
  function walk(arr,i){
   if(arr.length===(r==='chonin'?3:2)){
    if(!ok||arr.filter(k=>ps.some(q=>q.role===k)).length===2)choices.push(pair(arr.join(','),arr.map(edoName).join('、')));
    return;
   }
   for(let j=i;j<pool.length;j++)walk([...arr,pool[j]],j+1);
  }
  walk([],0);return choices;
 }
 if(mode==='host')return (p.fire?[edoAt(p.fire)]:edoFar(p)).map(q=>pair(q.id,name(q.id)+(p.fire?'死亡，转为'+edoName(p.shown):'醉酒')));
 if(r==='susano')return qs.filter(q=>q.alive).map(q=>pair(q.id,name(q.id)+'发起的提名计票无效'));
 if(r==='hyaku'&&ok&&new Set([...edoList(p,r),...qs.filter(q=>edoType(q)==='t').map(q=>q.id)]).size>=4)
  return edoPool('d').filter(k=>!ps.some(q=>q.role===k)).map(k=>pair(k,'变为'+edoName(k)));
 if(r==='miko'){
  const yes=qs.some(q=>!actual.moons.has(q)&&p.miko.includes(q.role));
  return [true,false].filter(b=>!ok||yes===b||!yes&&actual.moons.size&&p.miko.some(k=>'md'.includes(R[k][1]))).map(b=>pair(String(b),b?'是':'否'));
 }
 if(r==='ronin'){
  const ns=neighbours(p),types=ns.map(q=>q.role==='tsuki'&&valid(q)?'md':edoType(q));
  const same=[...types[0]].some(k=>types[1].includes(k));
  return [1,2].filter(n=>!ok||(n===1?same:!same||types.includes('md'))).map(n=>pair(String(n),n+' 种'));
 }
 if(r==='daimyo'){
  const ds=p.direction?[edoAt(p.origin)]:ps.filter(isDemon);
  return ds.flatMap(d=>(p.direction?[p.direction]:[-1,1]).flatMap(dir=>{
   const q=edoNext(d,dir,(p.steps||0)+1);
   return (ok?[q.role==='tsuki'&&valid(q)?'evil':q.alignment]:['evil','good']).map(a=>pair([d.id,dir,a].join(','),name(d.id)+(dir===1?'顺':'逆')+'时针 · '+name(q.id)+' · '+(a==='evil'?'邪恶':'善良')));
  }));
 }
 if(r==='kaji')return [pair(p.smith.role,edoName(p.smith.role))];
 return [];
}
function edoStep(t,ids=[],answer='',pass=false,decision=''){
 const {p,r,key,mode}=t,ps=S.players,f=edoForm(t);
 if(edoTasks()[0]?.key!==key)throw Error('夜序已改变');
 if(pass?!f?.optional:f&&(ids.length<f.min||ids.length>f.max||new Set(ids).size!==ids.length||
  ids.some(id=>!f.targets.includes(edoAt(id)?.seat))||f.roles.length&&!f.roles.some(x=>x.id===answer)))throw Error('请选择合法目标');
 const options=pass?[]:edoOptions(t,ids),opt=options.find(x=>x.v===decision);
 if(options.length&&!opt)throw Error('请由说书人确认结果');
 const ok=valid(p),tell=text=>edoTell(p,r,text),later=mode=>{S.edoPending={actor:p.id,r,mode}};
 S.done.push(key);S.edoPending=null;
 if(pass){event('ability_passed',{actor:p.id,ability:r});return}
 event('ability_chosen',{actor:p.id,ability:r,targets:ids,choice:answer||decision});
 const {players,moons,suns,dolls}=edoPreview(t,ids),qs=players.filter(Boolean),q=qs[0];
 const memory=p.historyJP??={},track=()=>{memory[r]=[...edoList(p,r),...ids]};
 if(['geisha','ninjaJP'].includes(r))track();
 if(r==='yuki'){p.snow=ids[0];p.snowRound=S.round}
 if(r==='onmyoji')spendAbility(p,r);
 if(r==='shuten')p.wine=(p.wine??ps.filter(x=>x.alignment==='evil').length)-ids.length;
 if(mode==='intro'){
  (p.introJP??={})[r]=true;p.introRound=S.round;
  if(r==='hannya'){tell(opt.l);later('meet')}
  else {p[r]=decision.split(',');tell((r==='chonin'?'其中恰有一个不在场：':'在场角色：')+opt.l)}
 }else if(mode==='move'){
  const base=edoAt(p.head)||p;
  p.head=Array.from({length:ps.length},(_,i)=>edoNext(base,-1,i+1)).find(a=>a.alive&&edoType(a)==='t')?.id||null;
  p.moved=S.round;
 }else if(mode==='host'){
  if(p.fire)edoChange(p,p.shown);
  else p.fire=decision;
 }else if(mode==='successor'){
  const target=edoAt(ids[0]);
  edoChange(target,'tengu','evil');target.inheritedRound=S.round;
  const ms=ps.filter(x=>x.alive&&edoType(x)==='m');
  if(ms.length)edoPick(ms,'选择失去能力的爪牙').sealed=true;
 }else if(r==='miko'||r==='ronin'||r==='kaji'){
  tell(({miko:'目标中有先前得知的角色吗？',ronin:'相邻存活玩家的角色类型数为',kaji:'被处决者是'})[r]+opt.l);
  if(r==='ronin')for(const x of neighbours(p))if(x.role==='tsuki'&&valid(x))moons.add(x);
 }else if(r==='daimyo'){
  const [origin,d,a]=decision.split(',');
  p.origin=origin;p.direction=Number(d);p.steps=(p.steps||0)+1;tell('这一位是'+(a==='evil'?'邪恶':'善良')+'阵营。');
  const target=edoNext(edoAt(origin),p.direction,p.steps);
  if(target.role==='tsuki'&&valid(target))moons.add(target);
 }else if(ok){
  switch(r){
   case 'puppeteerJP':p.dollTarget=q?.id;break;
   case 'hanabi':if(q?.alignment==='good'&&!moons.has(q))p.swap=q.id;break;
   case 'hokumen':if(q&&edoType(q)==='t')p.guard=q.id;break;
   case 'ninjaJP':
    if(q&&edoType(q)==='t'){
     p.gained=q.role;p.gainedUsed=false;delete p.introJP?.[q.role];
     tell('你获得了'+edoName(q.role)+'的能力，持续至下个黄昏。'+EDO[q.role][2]);
    }else if(q)p.ninjaPoison=true;
    break;
   case 'kusushi':
    if(!q||isDemon(q)||moons.has(q)&&confirm('月读是否视为恶魔，使药师无效？'))break;
    if(poison(q)){
     for(const x of ps){
      if(x.drinks)x.drinks=x.drinks.filter(id=>id!==q.id);
      if(x.head===q.id)x.head=null;
      if(x.fire===q.id)x.fireCured=true;
     }
     q.ninjaPoison=false;
    }else if(edoList(p,r).includes(q.id))edoKill(q,r);
    else memory[r]=[...edoList(p,r),q.id];
    break;
   case 'onmyoji':if(q&&(edoType(q)==='m'||moons.has(q)&&confirm('将月读视为爪牙？')))q.sealed=true;break;
   case 'susano':S.voidBy=decision;break;
   case 'izanagi':case 'izanami':
    if(q?.alignment==='evil'){
     p.alignment='evil';for(const a of ps.filter(edoPair))a.sealed=true;
     event('alignment_changed',{player:p.id,alignment:'evil'});tell('你的阵营已变为邪恶。');
    }break;
   case 'yuki':if(q)q.frozen=true;break;
   case 'shuten':case 'geisha':p.drinks=qs.map(x=>x.id);p.drinkRole=r;break;
   case 'hyaku':
    memory[r]=[...new Set([...edoList(p,r),...qs.filter(x=>edoType(x)==='t').map(x=>x.id)])];
    if(opt){edoChange(p,decision);p.inheritedRound=S.round}break;
   case 'rokuro':if(p.head)edoKill(edoAt(p.head),r);p.head=null;spendAbility(p,r);break;
   case 'orochi':if(p.marked)edoKill(edoAt(p.marked),r);p.marked=q?.id;break;
   case 'hannya':
    if(mode==='meet'){
     if(answer!=='no'){
      const group=ps.filter(x=>edoType(x)==='o'||answer==='join'&&x===p);
      for(const a of group)edoTell(a,r,'参与本次互认的玩家：'+group.map(x=>name(x.id)).join('、')+'。');
     }
    }else for(const a of qs)edoKill(a,r);
    break;
   case 'tengu':
    if(q&&edoKill(q,r)&&q===p&&!p.used){p.used=true;later('successor')}
    break;
  }
 }
 if(ok&&mode!=='successor'){
  for(const x of dolls)x.dollHit=true;
  for(const x of moons)edoChange(x,'amatera',x.alignment,true);
  for(const x of suns)edoChange(x,'tsuki',x.alignment,true);
 }
 event('ability_resolved',{actor:p.id,ability:r,targets:qs.map(x=>x.id),effective:ok,mode,decision});
 edoCheck();
}


function edoNightPanel(t){
 const f=edoForm(t),p=t.p,r=t.r;
 const hints={move:'先移动头颅并标记中毒，然后询问飞头蛮。',host:'仅说书人处理。选择最远镇民，若已死亡则转正。',meet:'确认是否互认。',successor:'先指定继承人，再指定失能爪牙。',intro:'核对后私发给本人。'};
 const select=rows=>rows.map(({v,l})=>'<option value="'+esc(v)+'">'+esc(l)+'</option>').join('');
 $('panel').innerHTML='<h2>'+name(p.id)+' · '+edoName(r)+'</h2><p>'+esc(hints[t.mode]||EDO[r][2])+'</p>'+
 (poison(p)?'<p class="notice">醉毒或模拟行动，能力无效。信息可真可假。</p>':'')+
 (f?.max?'<label>目标座位号<input id="seatInput" value="'+targets.map(id=>edoAt(id).seat).join(',')+'"></label>':'')+
 (f?.roles.length?'<select id="infoChoice">'+select(f.roles.map(o=>({v:o.id,l:o.label})))+'</select>':'')+
 '<div id="edoReview"></div><button id="resolve" class="primary">确认结算与发送</button>'+
 (f?.optional?'<button id="pass">放弃</button>':'');
 const ids=()=>($('seatInput')?.value||'').split(/[,，\s]+/).filter(Boolean).map(x=>S.players.find(q=>q.seat===Number(x))?.id);
 const refresh=()=>{
  const selected=ids();if(selected.some(id=>!id))return;
  const options=edoOptions(t,selected);
  const {players}=edoPreview(t,selected);
  $('edoReview').innerHTML=(selected.length?'<p>实际目标 · '+players.map(q=>q?name(q.id):'被拦截').join('、')+'</p>':'')+
   (options.length?'<label>说书人确认<select id="edoChoice">'+select(options)+'</select></label>':'');
 };
 if($('seatInput'))$('seatInput').oninput=refresh;
 refresh();
 $('resolve').onclick=()=>act(()=>edoStep(t,ids(),$('infoChoice')?.value,false,$('edoChoice')?.value));
 if($('pass'))$('pass').onclick=()=>act(()=>edoStep(t,[],'',true));
}
function edoDayForms(p,add){
 if(!p.alive||p.sealed||S.currentVote||S.executed)return;
 const offer=(r,label,roles=[])=>add('edo_'+r,label,0,0,{kind:'private',roles});
 if(edoHas(p,'yomiuri')&&p.visit!==S.round)offer('yomiuri','读卖 · 私访');
 if(edoHas(p,'chonin')&&p.chonin&&!abilityUsed(p,'chonin'))offer('chonin','町众 · 猜测不在场角色',p.chonin.map(id=>({id,label:edoName(id)})));
 if(edoHas(p,'puppeteerJP')&&p.repair!==S.round)offer('puppeteerJP','傀儡师 · 尝试修复');
}
function edoVisit(p,r,k){
 if(!p.alive||!edoHas(p,r))throw Error('行动不可用');
 event('ability_chosen',{actor:p.id,ability:r,choice:k});
 if(r==='yomiuri'){
  const text=prompt('给'+name(p.id)+'一条邪恶线索'+(valid(p)?'':'（醉毒，可错）'));
  if(!text?.trim())throw Error('未发送');
  p.visit=S.round;edoTell(p,r,text.trim());
 }else if(r==='chonin'){
  if(!p.chonin.includes(k)||abilityUsed(p,r))throw Error('无效猜测');
  spendAbility(p,r);if(!S.players.some(q=>q.role===k)&&valid(p))p.turnInto=k;
 }else if(r==='puppeteerJP'){
  p.repair=S.round;const repaired=valid(p)?p.broken:confirm('醉毒，是否告知修复成功？');
  if(valid(p))p.broken=!p.broken;
  edoTell(p,r,repaired?'傀儡已修复。':'傀儡已损坏。');
 }
 event('ability_resolved',{actor:p.id,ability:r});
}
function edoDayPanel(){
 dayPanel();
 const panel=$('panel');
 panel.querySelector('[data-local-day]')?.remove();
 const frozen=S.players.filter(p=>p.frozen);
 if(frozen.length)panel.insertAdjacentHTML('afterbegin','<p>冰封中 · '+frozen.map(p=>name(p.id)).join('、')+'</p>');
 if(S.voidBy)panel.insertAdjacentHTML('afterbegin','<p>须佐之男 · '+name(S.voidBy)+'发起的提名计票无效。</p>');
 if(S.currentVote)return;
 for(const p of S.players)edoDayForms(p,(id,label,min,max,{roles})=>{
  const row=document.createElement('label');
  row.dataset.localDay='';
  const pick=document.createElement('select');
  for(const item of roles)pick.add(new Option(item.label,item.id));
  if(roles.length)row.append(pick);
  const b=document.createElement('button');b.textContent=name(p.id)+' · '+label;
  b.onclick=()=>act(()=>edoVisit(p,id.slice(4),pick.value));row.append(b);panel.append(row);
 });
}

