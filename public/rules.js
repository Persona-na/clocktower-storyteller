// Pure setup and information rules; UI supplies the current state.
const COUNTS={6:[3,1,1,1],7:[5,0,1,1],8:[5,1,1,1],9:[5,2,1,1],10:[7,0,2,1],11:[7,1,2,1],12:[7,2,2,1],13:[9,0,3,1],14:[9,1,3,1],15:[9,2,3,1]};
function shuffle(xs,rng=Math.random){const a=[...xs];for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function demonBluffCandidates(script,players){
 return scriptRoles(script).filter(r=>r!=='lunatic'&&r!=='amatera'&&['t','o'].includes(R[r][1])&&!players.some(p=>p.role===r||p.shown===r));
}
function demonBluffs(script,players,rng=Math.random){
 return shuffle(demonBluffCandidates(script,players),rng).slice(0,3);
}
function setupCounts(n,demon,baron=false,script='tb'){const counts=[...COUNTS[n]];const delta=baron?Math.min(2,Math.max(0,(SCRIPTS[script]?.roles.filter(r=>R[r][1]==='o').length||4)-counts[1])):demon==='fanggu'?1:demon==='vigormortis'&&counts[1]>0?-1:0;counts[0]-=delta;counts[1]+=delta;return counts}
function randomSetup(n,rng=Math.random,script='tb'){
 if(setupRangeError(n,script))throw Error(setupRangeError(n,script));
 if(script==="edo")return edoSetup(n,rng);
 if(script==="oasis")return oasisSetup(n,rng);
 if(script==="sword")return swordSetup(n,rng);
 if(isV5(script))return v5RandomSetup(n,rng);
 if(isAsylum(script))return asylumRandomSetup(n,rng);
 if(isExpandedScript(script))return extraRandomSetup(n,rng,script);
 const pool=t=>SCRIPTS[script].roles.filter(r=>R[r][1]===t),demon=shuffle(pool('d'),rng)[0],mins=shuffle(pool('m'),rng).slice(0,COUNTS[n][2]),[nt,no]=setupCounts(n,demon,mins.includes('baron')),towns=script==='tb'?randomTBTowns(nt,rng):randomSVTowns(nt,rng),outs=shuffle(pool('o'),rng).slice(0,no),shown=shuffle(pool('t').filter(r=>!towns.includes(r)),rng)[0];
 const players=shuffle([...towns,...outs,...mins,demon],rng).map((r,i)=>({id:'p'+(i+1),seat:i+1,name:(i+1)+'号',role:r,shown:r==='drunk'?shown:r,alignment:/[md]/.test(R[r][1])?'evil':'good',alive:true,vote:true,used:false,version:0,enteredRound:1,firstDay:1}));
 return{script,players,red:script==='tb'?shuffle(players.filter(p=>p.alignment==='good'),rng)[0].id:null,bluffs:n<7?[]:shuffle(pool('t').concat(pool('o')).filter(r=>!players.some(p=>p.role===r||p.shown===r)),rng).slice(0,3)}
}
function setupError(players,script='tb'){
 if(setupRangeError(players.length,script))return setupRangeError(players.length,script);
 if(players.some(p=>!SCRIPTS[script].roles.includes(p.role)))return '角色不属于所选剧本';
 if(new Set(players.map(p=>p.role)).size!==players.length)return '真实角色不可重复';
 if(script==="edo")return edoError(players);
 if(script==="oasis")return oasisSetupError(players);
 if(script==="sword")return swordError(players);
 if(isV5(script))return v5SetupError(players);
 if(isAsylum(script))return asylumSetupError(players);
 const demon=players.find(isDemon),expected=setupCounts(players.length,demon?.role,players.some(p=>p.role==='baron'),script);
 if(['t','o','m','d'].some((t,i)=>players.filter(p=>R[p.role][1]===t).length!==expected[i]))return '角色数量不符：需按男爵、方古或亡骨魔调整初始外来者数量';
 const drunk=players.find(p=>p.role==='drunk');if(drunk&&(!R[drunk.shown]||R[drunk.shown][1]!=='t'||players.some(p=>p.role===drunk.shown)))return '酒鬼必须看到一个未在场的镇民角色';if(isExpandedScript(script))return extraSetupError(players,script);return ''
}
function parseSeats(text,players,need,actor,other=false){const values=text.trim()?text.trim().split(/[\s,，、]+/).map(Number):[];if(values.length!==need||values.some(n=>!Number.isInteger(n))||new Set(values).size!==values.length)throw Error(`请输入${need}个不同的座位号`);return values.map(n=>{const p=players.find(p=>p.seat===n);if(!p)throw Error('不存在座位：'+n);if(other&&p.id===actor.id)throw Error('不能选择自己');return p.id})}
function canMisregister(p){return p&&!poison(p)&&(hasAbility(p,'spy')||hasAbility(p,'recluse'))}
function registeredRoles(p){if(!p)return[];let rs=[p.role];if(canMisregister(p)){const types=hasAbility(p,'spy')?['t','o']:['m','d'];rs.push(...scriptRoles().filter(r=>types.includes(R[r][1])))}return [...new Set(rs)]}
function alignChoices(p){return canMisregister(p)?[0,1]:[p.alignment==='evil'?1:0]}
function neighbours(p){const i=S.players.indexOf(p);return [-1,1].map(dir=>{for(let k=1;k<S.players.length;k++){const q=S.players[(i+dir*k+S.players.length*2)%S.players.length];if(q.alive)return q}}).filter(Boolean)}
function informationOptions(t,ids=[]){return isV5()?v5Choices(t,ids):isAsylum()?asylumInformationOptions(t,ids):isExpandedScript()?extraInformationOptions(t,ids):scriptId()==='sv'?svInformationOptions(t,ids):tbInformationOptions(t,ids)}
function tbInformationOptions(t,ids=[]){const r=t.r,p=t.p,ps=ids.map(id=>S.players.find(p=>p.id===id)),unreliable=p&&(p.role==='drunk'||p.role==='marionette'||poison(p)),out=[];const add=(value,label,reason)=>out.push({value,label,reason});const why=unreliable?'醉酒或中毒：可提供该格式的任意信息（包括真信息）':'按当前场面与合法错误识别计算';
if(r==='evilinfo'){const mins=S.players.filter(p=>R[p.role][1]==='m').map(p=>p.seat+'号').join('、'),imp=S.players.find(p=>p.role==='imp');add('evilinfo',`分别展示：恶魔${imp.seat}号；爪牙${mins}；伪装${(S.bluffs||[]).map(r=>R[r][0]).join('、')}`,'爪牙只获知恶魔与其他爪牙；三个伪装只告知恶魔');return out}
if(r==='spy'){add('grimoire','展示完整魔典','确认玩家已查看当前场面');return out}
if(['chef','empath'].includes(r)){let nums=new Set();if(unreliable){for(let n=0;n<=(r==='chef'?S.players.length:2);n++)nums.add(n)}else if(r==='empath'){const ns=neighbours(p);for(const a of alignChoices(ns[0]))for(const b of alignChoices(ns[1]))nums.add(a+b)}else{let states=[[]];for(const q of S.players)states=states.flatMap(a=>alignChoices(q).map(v=>[...a,v]));for(const a of states)nums.add(a.reduce((sum,v,i)=>sum+(v&&a[(i+1)%a.length]?1:0),0))}for(const n of [...nums].sort((a,b)=>a-b))add(String(n),String(n),why+(r==='empath'?'；存活邻座：'+neighbours(p).map(q=>q.seat+'号').join('、'):''));return out}
if(r==='fortune'){if(ps.length!==2)return [];const forced=ps.some(q=>q.role==='imp'||q.id===S.red),optional=ps.some(q=>hasAbility(q,'recluse')&&canMisregister(q));if(unreliable||!forced)add('no','否',why);if(unreliable||forced||optional)add('yes','是',unreliable?why:forced?'目标中有恶魔（包括已死恶魔）或固定干扰项':'目标包含健康隐士，可将其识别为恶魔');return out}
if(['undertaker','raven'].includes(r)){const q=r==='undertaker'?S.players.find(q=>q.id===S.executedDead):ps[0];if(!q)return [];for(const id of unreliable?scriptRoles():registeredRoles(q))add(id,R[id][0],why+'；查询'+q.seat+'号');return out}
if(['washerwoman','librarian','investigator'].includes(r)){const typ={washerwoman:'t',librarian:'o',investigator:'m'}[r];const others=S.players.filter(q=>q.id!==p.id);for(const id of scriptRoles().filter(id=>R[id][1]===typ))for(let i=0;i<others.length;i++)for(let j=i+1;j<others.length;j++){const a=others[i],b=others[j];if(unreliable||registeredRoles(a).includes(id)||registeredRoles(b).includes(id))add(`${id}:${a.id}:${b.id}`,`${a.seat}号或${b.seat}号是${R[id][0]}`,why)}if(r==='librarian'&&(unreliable||S.players.every(q=>q.role==='spy'||!registeredRoles(q).every(id=>R[id][1]==='o'))))add('zero','没有外来者',why);return out}
return out}

// House setup preferences for novice storytelling, not character legality rules.
const TB_TOWN_SET_CACHE=new Map();
function tbSetupPruningReasons(towns){const set=new Set(towns),info=['washerwoman','librarian','investigator','chef','empath','fortune','undertaker','raven'],ongoing=['empath','fortune','undertaker'],reasons=[];
 if(info.filter(r=>set.has(r)).length<Math.min(2,towns.length))reasons.push('至少两名真实信息镇民');
 if(!ongoing.some(r=>set.has(r)))reasons.push('至少一名持续信息镇民');
 if(['monk','raven','soldier','mayor'].every(r=>set.has(r)))reasons.push('避免四名防护或诱导恶魔攻击的角色同时出现');
 return reasons;
}
function randomTBTowns(n,rng=Math.random){if(!TB_TOWN_SET_CACHE.has(n)){const pool=TB_ROLES.filter(r=>R[r][1]==='t'),sets=[];const visit=(start,picked)=>{if(picked.length===n){if(!tbSetupPruningReasons(picked).length)sets.push(picked);return}for(let i=start;i<=pool.length-(n-picked.length);i++)visit(i+1,[...picked,pool[i]])};visit(0,[]);TB_TOWN_SET_CACHE.set(n,sets)}const sets=TB_TOWN_SET_CACHE.get(n);if(!sets.length)throw Error('没有满足新手偏好的镇民组合');return [...sets[Math.floor(rng()*sets.length)]]}

const SV_TOWN_SET_CACHE=new Map();
function svSetupPruningReasons(towns){const has=r=>towns.includes(r),info=['clockmaker','dreamer','mathematician','flowergirl','towncrier','oracle','savant','seamstress','artist','juggler','sage'],steady=['dreamer','flowergirl','towncrier','oracle','savant'],out=[];
 if(info.filter(has).length<3)out.push('至少三名真实信息镇民');
 if(!steady.some(has))out.push('至少一名较稳定的持续信息镇民');
 if(['mathematician','savant','philosopher'].every(has)&&towns.length<=5)out.push('小局避免数学家、博学者、哲学家同时出现');
 return out;
}
function randomSVTowns(n,rng=Math.random){if(!SV_TOWN_SET_CACHE.has(n)){const pool=SV_ROLES.filter(r=>R[r][1]==='t'),sets=[];const visit=(start,picked)=>{if(picked.length===n){if(!svSetupPruningReasons(picked).length)sets.push(picked);return}for(let i=start;i<=pool.length-(n-picked.length);i++)visit(i+1,[...picked,pool[i]])};visit(0,[]);SV_TOWN_SET_CACHE.set(n,sets)}const sets=SV_TOWN_SET_CACHE.get(n);if(!sets.length)throw Error('没有满足新手偏好的镇民组合');return [...sets[Math.floor(rng()*sets.length)]]}
