let tableRoster={game:null,names:new Map()};
function tableNickname(seat){return tableRoster.game===S?.startedSeq?tableRoster.names.get(seat)||'':'';}
let S=null,selected=null,targets=[],draft=[],busy=false,pendingResult=null,boardFull=false;
const $=id=>document.getElementById(id),esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),name=id=>{const p=S.players.find(p=>p.id===id);return p?`${p.seat}号`:id},role=p=>p.role==='doll'&&['lunatic','hermit'].includes(p.shown)?(p.lunaticStory?.form||'imp'):['drunk','marionette','doll','lunatic','hermit','kagutsu'].includes(p.role)?p.shown:p.role;
function event(type,payload={}){S.seq++;S.events.push({seq:S.seq,type,payload,round:S.round,phase:S.phase});}
function goodDemonCannotAttack(p){return S.houseRules?.goodDemonNoAttack!==false&&isDemon(p)&&p.alignment==='good'}
function poison(p){return impairments(p).length>0}
function valid(p){return baseActive(p)}
function taskList(){if(scriptId()==='edo')return edoTasks();if(scriptId()==='oasis')return oasisTasks();if(scriptId()==="sword")return swordTasks();if(isV5())return v5TaskList();if(isAsylum())return asylumTaskList();if(isExpandedScript())return extraTaskList();if(scriptId()==='sv')return svTaskList();return (S.round===1?SCRIPTS.tb.first:SCRIPTS.tb.other).flatMap(r=>r==='evilinfo'?(S.players.length>=7?[{key:'evilinfo',r}]:[]):S.players.filter(p=>role(p)===r&&(r==='raven'?(!p.alive&&p.diedNight===S.round):p.alive)&&!(r==='imp'&&goodDemonCannotAttack(p))&&(r!=='undertaker'||S.executedDead)).map(p=>({key:r+':'+p.id,r,p}))).filter(t=>!S.done.includes(t.key));}
function finish(result,reason){S.result={result,reason};S.phase='ended';event('game_ended',S.result)}
function check(){if(scriptId()==='edo')return edoCheck();if(scriptId()==='oasis')return oasisCheck();if(scriptId()==="sword")return swordCheck();if(isV5())return v5Check();if(isAsylum())return asylumCheck();if(S.phase==='ended'||S.batchDeaths)return;if(scriptId()==='sv'&&(S.pending||[]).some(q=>['sweetheart','vig_choice','arbitrary'].includes(q.kind)))return;if(!S.players.some(p=>p.alive&&isDemon(p))){if(scriptId()==='sv'&&S.players.some(p=>p.alive&&activeAbility(p,'eviltwin')&&!twinPartner(p)))return;if(scriptId()!=='sv'||!svTwinBlocks())finish('善良获胜','没有存活恶魔');}else if(S.players.filter(p=>p.alive).length<=2)finish('邪恶获胜','只剩两人存活')}
function die(p,cause){if(scriptId()==='edo'){const died=edoKill(p,cause);edoCheck();return died}if(scriptId()==='oasis'){const died=oasisDie(p,cause);oasisCheck();return died}if(scriptId()==="sword"){const died=swordDie(p,cause);swordCheck();return died}if(isV5()){const died=v5Die(p,cause);v5Check();return died;}if(isAsylum()){const died=asylumDie(p,cause);asylumCheck();return died;}if(isExpandedScript())return extraDie(p,cause);if(!p.alive)return;const n=S.players.filter(x=>x.alive).length,was=p.role,healthy=valid(p);p.alive=false;if(S.phase==='night')p.diedNight=S.round;event('player_died',{player:p.id,cause});S.effects=S.effects.filter(e=>e.source!==p.id||['snake_poison','sweetheart_drunk'].includes(e.kind)||(scriptId()==='sv'&&abilityAlive(p)));if(scriptId()==='sv'){svOnDeath(p,healthy,cause);check();return}if(was==='saint'&&cause==='execution'&&healthy){finish('邪恶获胜','圣徒因处决死亡');return;}if(was==='imp'){let next=S.players.find(x=>x.alive&&x.role==='scarlet'&&valid(x)&&n>=5);if(!next&&cause==='imp_self')next=S.players.find(x=>x.alive&&R[x.role][1]==='m');if(next){const old=next.role;next.role='imp';next.shown='imp';next.used=false;event('character_changed',{player:next.id,from:old,to:'imp',notice:'请立即告知新恶魔身份'});S.effects=S.effects.filter(e=>e.source!==next.id);S.done.push('imp:'+next.id);}}check();}
async function act(fn,{undo=false,preserveTargets=false}={}){if(busy)return;busy=true;pendingResult=null;const receipt=typeof window!=="undefined"&&window.currentActionReceipt?.();const old=structuredClone(S),before=S.seq;try{fn();if(S.seq===before){S=old;return;}if(receipt)event('player_action_confirmed',receipt);if(!undo&&old.phase==='day')prepareDayAnnouncement(S.events.filter(e=>e.seq>before));
if(!undo && typeof location!=='undefined' && location.pathname==='/host'){
 const fresh=S.events.filter(e=>e.seq>before);
 const dawn=fresh.some(e=>e.type==='phase_changed'&&e.payload.to==='day');
 const announcement=dawn?dawnAnnouncement():old.phase==='day'?dayAnnouncement(fresh):'';
 if(announcement&&!fresh.some(e=>e.type==='public_announcement'&&e.payload.text===announcement))event('public_announcement',{text:announcement});
}if(!undo){const added=S.events.filter(e=>e.seq>before);S.undo=added.some(e=>e.type==='game_started')?null:{state:undoSnapshot(old),from:before+1,to:S.seq};}const res=await fetch('/api/game',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({state:S,requestId:receipt?.request,lobbyTicket:typeof window!=="undefined"?window.lobbyTicket:undefined,expectedRevision:old?.revision||0,events:S.events.filter(e=>e.seq>before)})});if(!res.ok)throw Error(await res.text());S=await res.json();if(!preserveTargets)targets=[];render();if(pendingResult)showResult(pendingResult.title,pendingResult.body,pendingResult.copyText??null);}catch(e){S=old;toast(e.message)}finally{busy=false}}
function dayAnnouncement(events){
 const lines=[],has=type=>events.some(e=>e.type===type),deaths=events.filter(e=>e.type==='player_died').map(e=>e.payload.player),executions=events.filter(e=>e.type==='player_executed').map(e=>e.payload.player);
 const shot=events.find(e=>e.type==='ability_chosen'&&e.payload.ability==='slayer');
 if(shot)lines.push(`${name(shot.payload.actor)}宣称使用猎手能力，目标是${name(shot.payload.target)}。`);
 const bonus=events.find(e=>e.type==='quest_vote_applied');
 if(bonus)lines.push(name(bonus.payload.target)+'最终获得'+bonus.payload.total+'票。');
 for(const id of executions)lines.push(`${name(id)}被处决，${deaths.includes(id)?'并死亡':'没有因此死亡'}。`);
 const extra=deaths.filter(id=>!executions.includes(id));if(extra.length)lines.push(`${extra.map(name).join('、')}死亡。`);else if(shot)lines.push('无事发生。');
 const klutz=events.find(e=>e.type==='ability_resolved'&&e.payload.ability==='klutz');if(klutz)lines.push(`已记录${name(klutz.payload.actor)}公开选择${name(klutz.payload.target)}。`);
 const finished=events.find(e=>e.type==='vote_finished');if(finished){const v=finished.payload,lead=dayLeader();lines.push(`${name(v.target)}获得${v.total}票。`,lead?`目前待处决的是${name(lead.target)}，共${lead.total}票。`:'目前无人待处决。');}
 if(has('vote_started')){const v=S.currentVote;if(v)lines.push(`现在对${name(v.target)}进行投票，至少需要${v.threshold}票。从其顺时针下一位开始计票。`);}
 if(S.phase==='ended')lines.push(`游戏结束，${S.result.result}。`);
 else if(events.some(e=>e.type==='phase_changed'&&e.payload.to==='night')){if(!executions.length)lines.push('今天没有玩家被处决。');lines.push('天黑了，所有人请闭眼。');}
 return lines.join('\n');
}
function prepareDayAnnouncement(events){const text=dayAnnouncement(events);if(!text)return;const internal=pendingResult;pendingResult={title:'日间行动 · 公开宣告',body:text+(internal?'\n\n仅供说书人核对：\n'+internal.body:''),copyText:text};}
function toast(s){$('toast').textContent=s;$('toast').style.display='block';setTimeout(()=>$('toast').style.display='none',5000)}
function opts(filter=()=>true){return S.players.filter(filter).map(p=>`<option value="${p.id}">${p.seat}号</option>`).join('')}
function render(){$("endGame").hidden=!S || S.phase==="ended";$("copyScriptBoard").disabled=!S;$('undo').disabled=!S?.undo;if(!S){$('panel').innerHTML='<h2>欢迎来到钟楼</h2><p>新建一局，选择人数和角色，开始说书。</p>';$('board').innerHTML='';return}$('scriptTitle').textContent=SCRIPTS[scriptId()].name;const task=S.phase==='night'?taskList()[0]:null;
renderStorytellerGuide();if(typeof initialCardsEntry==='function')initialCardsEntry();$('summary').textContent=S.phase==='ended'?S.result.result:`第 ${S.round} ${S.phase==='night'?'夜':'天'} · ${S.players.filter(p=>p.alive).length}/${S.players.length} 人存活 · 已保存`;
const diameter=Math.max(740,S.players.length*66);$('board').style.width=diameter+'px';$('board').style.height=diameter+'px';fitBoard();
$('board').innerHTML=`<div class="round-table"><small>RAVENSWOOD BLUFF</small><div class="table-clock">◷</div><h2>${SCRIPTS[scriptId()].name}</h2><p>第 ${S.round} ${S.phase==='night'?'夜':'天'} · ${S.players.filter(p=>p.alive).length} 人存活</p><span>说书人魔典</span></div>`+S.players.map((p,i)=>`<article class="player type-${R[p.role][1]} ${p.alignment==='evil'?'evil':''} ${p.alive?'':'dead'} ${selected===p.id||targets.includes(p.id)?'selected':''} ${task?.p?.id===p.id?'current':''} ${S.phase==='day'&&pendingVoters()[0]?.id===p.id?'voting-current':''}" style="left:${50+39*Math.sin(i*2*Math.PI/S.players.length)}%;top:${50-39*Math.cos(i*2*Math.PI/S.players.length)}%"><button class="player-history-open" data-history-player="${p.id}" aria-controls="playerHistory" aria-expanded="false" aria-label="记录${p.seat}号的宣称角色与信息" title="记录宣称角色与信息"><img class="avatar" src="${portraitPath(p)}" alt="${R[role(p)][0]}头像"><span class="history-dot" aria-hidden="true">≡</span></button><button class="player-select" data-player="${p.id}" aria-label="选择${p.seat}号；夜间用于选择行动目标"><small>${p.alive?'存活':'死亡'} · ${{t:'镇民',o:'外来者',m:'爪牙',d:'恶魔'}[R[p.role][1]]}</small><strong>${p.seat}号</strong><b class="seat-nickname" data-seat-nickname="${p.seat}">${esc(tableNickname(p.seat))}</b><span class="role">${R[p.role][0]}</span>${['drunk','marionette','doll','lunatic','hermit','kagutsu'].includes(p.role)?`<div class="drunk-banner">${R[p.role][0]} · 自认${R[p.shown][0]}</div>`:''}<div>${p.frozen?'<span class="tag">冰封</span>':isV5()?v5FearTargetTag(p):""}${impairments(p).map(e=>`<span class="tag poison" title="${esc(e.reason)}">${e.kind==='sealed'?'失能':e.kind==='drunk'?'醉酒':'中毒'}</span>`).join('')}${R[p.role][1]==='d'&&p.alignment==='good'?'<span class="tag good-demon">善良恶魔</span>':''}${p.gained?`<span class="tag">能力：${R[p.gained][0]}</span>`:''}${p.keptBy&&abilityAlive(p)?'<span class="tag">死后保留能力</span>':''}${S.effects.filter(e=>e.target===p.id&&['curse','mad'].includes(e.kind)&&activeAbility(S.players.find(q=>q.id===e.source),e.kind==='curse'?'witch':'cerenovus')).map(e=>`<span class="tag" title="${e.kind==='mad'?esc(madnessRoleText(e.role)):''}">${e.kind==='curse'?'诅咒':'疯狂：'+R[e.role][0]}</span>`).join('')}${S.effects.some(e=>e.kind==='protect'&&e.target===p.id&&S.players.some(x=>x.id===e.source&&valid(x)))?'<span class="tag">受保护</span>':''}${scriptId()==='sword'&&S.players.some(q=>q.guardIds?.includes(p.id))?'<span class="tag">圣骑士保护</span>':''}${scriptId()==='sword'&&p.mask?'<span class="tag">识别为'+R[p.mask][0]+'</span>':''}${isAsylum()&&asylumProtected(p)?'<span class="tag">今晚受保护</span>':''}${p.used?'<span class="tag">能力已用</span>':''}${!p.alive?`<span class="tag">死亡票${p.vote?'可用':'已用'}</span>`:''}${S.red===p.id?'<span class="tag">占卜干扰项</span>':''}</div></button></article>`).join('');
$('board').insertAdjacentHTML('beforeend',boardVoteMarkup());
if($('boardVoteYes')){$('boardVoteYes').onclick=()=>act(()=>recordVote(true));$('boardVoteNo').onclick=()=>act(()=>recordVote(false));}
$('board').querySelectorAll('[data-player]').forEach(el=>el.onclick=()=>{selected=el.dataset.player;if(task){if(targets.includes(selected))targets=targets.filter(x=>x!==selected);else if(needTargets(task.r)===1)targets=[selected];else if(targets.length<needTargets(task.r))targets.push(selected)}render()});
const p=S.players.find(x=>x.id===selected);$('detail').textContent=p?`${p.seat}号 · ${p.alignment==='evil'?'邪恶':'善良'}${p.master?' · 主人：'+name(p.master):''}${impairments(p).length?' · '+impairments(p).map(e=>e.reason).join('、'):''}${p.twin?' · 双子：'+name(p.twin):''}${madnessRoleSummary(p)?' · '+madnessRoleSummary(p):''}${ROLE_INFO[p.role]?' · '+(isV5()?SCRIPTS.hengxing.playerRules[p.role]?.text||ROLE_INFO[p.role].hint:ROLE_INFO[p.role].hint):''}`:'点击头像记录宣称角色与信息；夜间点击编号或角色区域选择行动目标。';
$('log').innerHTML=S.events.slice().reverse().map(e=>`<div class="entry">${e.seq} · ${e.round}${e.phase==='night'?'夜':'天'} · ${esc(e.type)} <span>${esc(JSON.stringify(e.payload,(key,value)=>key==='name'?undefined:value))}</span></div>`).join('');
if(S.phase!=='ended'&&isV5()&&S.v5Outcome)v5OutcomePanel();else if(S.phase==='night'){nightPanel(task);if(scriptId()==='sv')appendNightMadness();}else if(S.phase==='day'){if(scriptId()==='edo')edoDayPanel();else if(scriptId()==='oasis')oasisDayPanel();else if(scriptId()==='sword')swordDayPanel();else if(isV5())v5DayPanel();else if(isAsylum())asylumDayPanel();else if(isExpandedScript())extraDayPanel();else if(scriptId()==='sv')svDayPanel();else dayPanel();}else $('panel').innerHTML=`<h2>${S.result.result}</h2><p>${esc(S.result.reason)}</p>`;
if(S.phase==='day'){
 const ballots=hostBallotMarkup();
 if(ballots)$('panel').insertAdjacentHTML('afterbegin',ballots);
}
if(isAsylum())asylumAppendTools();
if(scriptId()==='oasis'&&S.phase!=='ended')oasisCustomControls();
if(scriptId()==='sword'&&S.phase==='night')swordAppendNightTools();
if(typeof refreshPlayerHistory==='function')refreshPlayerHistory();if(typeof window!=='undefined')window.syncPlayerActions?.();
if(typeof refreshDiscussionAnalysis==='function')refreshDiscussionAnalysis();
}
function needTargets(r){if(scriptId()==='edo')return edoForm(edoTasks()[0])?.max||0;if(scriptId()==='oasis')return oasisTargets(r);if(scriptId()==="sword"){const t=swordTasks()[0];return t?swordTargetRange(r,t.p)[1]:0}if(isV5())return v5Targets(r);if(isAsylum())return asylumTargets(r);if(isExpandedScript())return extraTargets(r);if(scriptId()==='sv')return ['dreamer','snakecharmer','eviltwin','witch','cerenovus','pithag','fanggu','vigormortis','nodashii','vortox'].includes(r)?1:['seamstress','barber_swap'].includes(r)?2:0;return ['poisoner','monk','imp','butler','raven'].includes(r)?1:r==='fortune'?2:0}
// Shared active roles use the same controls. Each script still adjudicates its own interactions.
const sharedNightRoles=new Set(['fortune','raven','flowergirl','seamstress','juggler','monk','poisoner','snakecharmer','philosopher','imp','barber_swap','v5_barber','lunatic_attack','v5_lunatic_pick']);
function sharedNightPanel(t){
 const script=scriptId(),r=t.r,need=needTargets(r),queue=taskList();
 const sends=['fortune','raven','flowergirl','seamstress','juggler'].includes(r);
 const barber=['barber_swap','v5_barber'].includes(r),lunatic=['lunatic_attack','v5_lunatic_pick'].includes(r);
 const optional=barber||['seamstress','philosopher'].includes(r);
 const hint=barber?'唤醒存活恶魔，可选择两名玩家交换角色，或本夜放弃。阵营保持不变。':lunatic?(isAsylum()?asylumAttackHint(t):'按自认恶魔收取模拟选择；若自认痢蛭，首次选择存活宿主。'):(script==='sword'?SWORD_ROLES[r]?.[2]:null)||SCRIPTS[script].playerRules?.[r]?.text||PLAYER_RULES.roles[r]?.text||ROLE_INFO[r]?.hint||'';
 const impaired=script==='asylum'?asylumUnreliable(t.p,r):script==='sv'?infoMode(t.p,r)==='any':poison(t.p)||t.p.role==='drunk';
 const caution=script==='sv'&&infoMode(t.p,r)==='false'?'涡流生效，镇民必须收到错误信息。':impaired?'当前能力受限，请照常收取玩家的选择。':'';
 const heading=q=>script==='sword'?swordHeading(q):isV5()?v5Heading(q):isAsylum()?asylumTaskHeading(q):script==='sv'?svTaskHeading(q):(q.p?name(q.p.id)+' · ':'')+(R[q.r]?.[0]||'邪恶初始信息');
 $('panel').innerHTML='<small>夜间 SOP · 剩余 '+queue.length+' 步</small><h2>'+esc(heading(t))+'</h2><p>'+esc(hint)+'</p>'+
 (caution?'<p class="notice">'+caution+'</p>':'')+
 (barber?abilityActorControl('barberDemon',isV5()?[t.p]:S.players.filter(p=>isDemon(p)&&p.alive),'无存活恶魔'):'')+
 (need?'<label>目标座位号<input id="seatInput" placeholder="'+(need===2?'例如 2,5':'例如 3')+'"></label><button id="applySeats">更新目标与信息选项</button>':'')+
 '<div id="informationChoices"></div><button id="resolve" class="primary">确认执行并记录</button>'+
 (optional?'<button id="pass">今晚不使用</button>':'')+'<ol>'+queue.map(q=>'<li>'+esc(heading(q))+'</li>').join('')+'</ol>';
 function read(){
  if(taskList()[0]?.key!==t.key)throw Error('夜间步骤已变化，请按当前顺序操作');
  const ids=need?parseSeats($('seatInput').value,S.players,need,t.p,['monk','seamstress'].includes(r)):[];
  if(r==='barber_swap'&&!$('barberDemon').value)throw Error('请选择行动恶魔');
  if(barber&&ids.some(id=>id!==$('barberDemon').value&&isDemon(S.players.find(p=>p.id===id))))throw Error('不能选择其他恶魔');
  if(r==='snakecharmer'&&!S.players.find(p=>p.id===ids[0])?.alive)throw Error('请选择存活玩家');
  const choices=script==='sword'?swordInfo(t,swordTargets(t,ids)).map((o,i)=>({value:String(i),label:o.text})):informationOptions(t,ids).filter(o=>!(r==='philosopher'&&o.value==='pass'));
  return {ids,choices};
 }
 function chosen(){
  const {ids,choices}=read(),choice=barber?choices[0]:choices.find(o=>o.value===$('infoChoice')?.value);
  if((choices.length||sends)&&!choice)throw Error('请选择当前可用的信息或角色');
  return {ids,choice};
 }
 function message(ids,choice){
  if(r==='juggler')return jugglerNightMessage(choice.label);
  if(r==='raven')return name(ids[0])+'的角色是'+choice.label+'。';
  return choice.label.replace(/。$/,'')+'。';
 }
 function update(){
  const area=$('informationChoices');
  try{
   const {ids,choices}=read();targets=ids;
   area.innerHTML=choices.length&&!barber?'<label>'+(sends?'可提供的信息':'行动选项')+'<select id="infoChoice">'+choices.map(o=>'<option value="'+esc(o.value)+'">'+esc(o.label)+'</option>').join('')+'</select></label><p id="choiceReason"></p>'+
    (sends?'<pre id="playerInformationMessage"></pre><button id="copyPlayerInformation">复制给此玩家</button>':''):'';
   if(choices.length&&!barber){
    const preview=()=>{const {ids,choice}=chosen();$('choiceReason').textContent=choice.reason||'';if(sends)$('playerInformationMessage').textContent=message(ids,choice)};
    $('infoChoice').onchange=preview;preview();
    if(sends)$('copyPlayerInformation').onclick=async()=>{let txt;try{const {ids,choice}=chosen();txt=message(ids,choice)}catch(e){return toast(e.message)}try{await navigator.clipboard.writeText(txt);toast('已复制玩家信息')}catch{showResult('玩家消息',txt,txt)}};
   }
   $('resolve').disabled=sends&&!choices.length;
  }catch(e){area.textContent=e.message;$('resolve').disabled=true}
 }
 if(barber)$('barberDemon').onchange=update;
 if(need){$('seatInput').value=targets.map(id=>S.players.find(p=>p.id===id)?.seat).join(',');$('seatInput').oninput=update;$('applySeats').onclick=update}
 $('resolve').onclick=()=>act(()=>{
  const {ids,choice}=chosen();
  if(r==='barber_swap')t.pending.demon=$('barberDemon').value;
  if(script==='sword')return swordResolve(t,ids,Number(choice?.value||0),'',false);
  if(isV5())return v5Resolve(t,ids,choice?.value,false);
  return resolveNight(t,ids,choice);
 });
 if(optional)$('pass').onclick=()=>act(()=>script==='sword'?swordResolve(t,[],0,'',true):isV5()?v5Resolve(t,[],undefined,true):skipSVTask(t));
 update();
}
function nightPanel(t){if(scriptId()==='edo'&&t&&t.r!=='evilinfo')return edoNightPanel(t);if(scriptId()==='oasis') {if(t)return oasisNightPanel(t);if(S.arbitraryNight===S.round&&!S.done.includes('arbitrary'))return oasisArbitraryPanel();}
 if(S.round===1&&S.players.length>=7&&['evilinfo','demoninfo'].includes(t?.r)&&
    !(t.r==='evilinfo'&&S.players.some(p=>isDemon(p)&&S.initialDeliveries?.includes(p.id))))return demonBluffPanel(t);
 if(['lunatic_setup','v5_lunatic_start'].includes(t?.r))return lunaticSetupPanel(t);if(t&&sharedNightRoles.has(t.r)&&!isExpandedScript())return sharedNightPanel(t);if(scriptId()==="sword"&&t)return swordNightPanel(t);if(isV5()&&t)return v5NightPanel(t);if(isAsylum()&&t){asylumNightPanel(t);return}if(isExpandedScript()&&t&&t.r!=='evilinfo'){extraNightPanel(t);return}if(scriptId()==='sv'&&t&&t.r!=='evilinfo'){svNightPanel(t);return}if(t?.r==='evilinfo'){evilPanel();return}if(!t){$('panel').innerHTML='<h2>夜间行动完成</h2><p>确认所有人已闭眼，准备宣布死亡。</p><button class="primary" id="dawn">进入白天</button>';$('dawn').onclick=()=>act(()=>{if(scriptId()==='edo')edoDawn();S.phase='day';S.nominations=[];S.currentVote=null;S.executed=false;S.abnormal=[];for(const q of S.pending||[])if(q.kind==='klutz')q.knownDead=true;clearDawnEffects();if(scriptId()==='sword'&&S.globalPoisonDawn){delete S.globalPoisonDawn;swordRefresh();swordCheck()}event('phase_changed',{to:'day',deaths:S.players.filter(p=>p.diedNight===S.round).map(p=>p.id)});const announcement=dawnAnnouncement();pendingResult={title:'黎明 · 公开播报',body:announcement,copyText:announcement}});return}
const hints={poisoner:'输入一名玩家的座位号。确认后立即中毒，影响今晚与明天的能力。',monk:'输入另一名玩家的座位号，保护其免受今晚恶魔影响。',imp:'输入目标座位号，可以选自己或死者。',fortune:'输入两名不同玩家的座位号，例如 2,5；再选择可告知的信息。',butler:'输入另一名玩家的座位号作为主人。',raven:'你于今晚死亡，因此触发守鸦人。输入一名玩家的座位号（可以是死者），选择可告知的角色。',spy:'让间谍查看魔典后确认。',evilinfo:'分开唤醒爪牙与恶魔，按各自范围告知信息。'};
const need=needTargets(t.r),unreliable=t.p&&(t.p.role==='drunk'||poison(t.p));
$('panel').innerHTML=`<small>夜间 SOP · 剩余 ${taskList().length} 步</small><h2>${t.p?esc(name(t.p.id))+' · '+R[t.r][0]:'邪恶初始信息'}</h2><p>${hints[t.r]||'从规则允许的信息中选择，向玩家展示后确认。'}</p>${unreliable?'<div class="notice">醉酒或中毒：表面行动照常，真实能力不生效。信息允许为真或假。</div>':''}${need?`<label>目标座位号<input id="seatInput" inputmode="numeric" placeholder="${need===2?'例如 2,5':'例如 3'}" value="${targets.map(id=>S.players.find(p=>p.id===id)?.seat).join(',')}"></label><button id="applySeats">更新目标与信息选项</button>`:''}<div id="informationChoices"></div><button class="primary" id="resolve">确认执行并记录</button><ol>${taskList().map(x=>`<li>${x.p?esc(name(x.p.id))+' · '+R[x.r][0]:'邪恶初始信息'}</li>`).join('')}</ol>`;
if(need){$('seatInput').oninput=()=>updateInformation(t);$('applySeats').onclick=()=>{try{targets=parseSeats($('seatInput').value,S.players,need,t.p,['monk','butler'].includes(t.r));updateInformation(t)}catch(e){toast(e.message)}}}updateInformation(t);
$('resolve').onclick=()=>act(()=>{if(need)targets=parseSeats($('seatInput').value,S.players,need,t.p,['monk','butler'].includes(t.r));const choices=informationOptions(t,targets),choice=choices.find(o=>o.value===$('infoChoice')?.value);if(choices.length&&!choice)throw Error('请选择本次要提供的信息');if(['fortune','raven'].includes(t.r)&&!choice)throw Error('先输入合法目标，再选择信息');resolveNight(t,targets,choice)});
}
function updateInformation(t){let ids=[];try{ids=needTargets(t.r)?parseSeats($('seatInput').value,S.players,needTargets(t.r),t.p,['monk','butler'].includes(t.r)):[];targets=ids}catch(e){$('informationChoices').innerHTML='<p>'+esc(e.message)+'</p>';return}const choices=informationOptions(t,ids);$('informationChoices').innerHTML=choices.length?`<label>可告知的信息（${choices.length}项）<select id="infoChoice">${choices.map(o=>`<option value="${esc(o.value)}">${esc(o.label)}</option>`).join('')}</select></label><div class="notice" id="choiceReason"></div>`:'<p>本步骤将根据目标直接更新场上状态。</p>';if(choices.length){const reason=()=>{$('choiceReason').textContent=choices.find(o=>o.value===$('infoChoice').value)?.reason||''};$('infoChoice').onchange=reason;reason()}}
function resolveNight(t,ids,choice,note=''){if(isAsylum())return asylumResolveNight(t,ids,choice,note);if(isExpandedScript())return extraResolveNight(t,ids,choice,note);if(scriptId()==='sv')return svResolveNight(t,ids,choice,note);const r=t.r,ps=ids.map(id=>S.players.find(p=>p.id===id));if(r==='raven'&&!taskList().some(x=>x.key===t.key))throw Error('守鸦人仅在当晚死亡后行动，且不能重复结算');if(ids.length!==needTargets(r))throw Error('目标数量错误');if(['monk','butler'].includes(r)&&ps[0].id===t.p.id)throw Error('不能选择自己');const legal=informationOptions(t,ids);if(legal.length&&!legal.some(o=>o.value===choice?.value))throw Error('该信息已不符合当前场面，请重新选择');event('ability_chosen',{actor:t.p?.id,ability:r,targets:[...ids]});const ok=!!(t.p&&(valid(t.p)||(r==='raven'&&t.p.role==='raven'&&!poison(t.p))));
if(ok){if(['poisoner','monk'].includes(r)){const e={id:'effect_'+S.seq,kind:r==='poisoner'?'poison':'protect',source:t.p.id,target:ps[0].id};S.effects.push(e);event('effect_created',e)}if(r==='butler'){t.p.master=ps[0].id;event('ability_state_changed',{player:t.p.id,master:ps[0].id})}if(r==='imp'&&!goodDemonCannotAttack(t.p)){const v=ps[0];if(!tbDemonProtected(v)){if(valid(v)&&v.role==='mayor'){const chosen=prompt('镇长可转移死亡。输入替代目标座位；留空不转移');if(chosen){const alt=S.players.find(p=>p.seat===Number(chosen));if(!alt||alt.id===v.id)throw Error('无效转移目标');event('storyteller_decided',{mayorBounce:alt.id});if(!tbDemonProtected(alt))die(alt,alt.id===t.p.id?'imp_self':'mayor_redirect')}else die(v,'imp')}else die(v,v.id===t.p.id?'imp_self':'imp')}}}
if(choice){event('storyteller_decided',{ability:r,choice:choice.value,reason:choice.reason,note});if(r==='evilinfo'){const evil=S.players.filter(p=>/[md]/.test(R[p.role][1]));for(const p of evil)event('information_delivered',{recipient:p.id,content:{demon:S.players.find(q=>q.role==='imp').id,minions:evil.filter(q=>R[q.role][1]==='m'&&q.id!==p.id).map(q=>q.id),...(p.role==='imp'?{bluffs:S.bluffs}: {})}})}else event('information_delivered',{recipient:t.p?.id,content:r==='spy'&&typeof location!=='undefined'&&location.pathname==='/host'?spyGrimoireText():choice.label,value:choice.value})}event('ability_resolved',{actor:t.p?.id,ability:r,effective:ok,targets:[...ids],note});S.done.push(t.key)}
function boardVoteMarkup(){
 const v=S.phase==='day'?S.currentVote:null,p=v&&pendingVoters(v)[0];if(!p||v.debating)return '';
 const i=S.players.findIndex(q=>q.id===p.id),angle=i*2*Math.PI/S.players.length,x=Math.sin(angle),y=-Math.cos(angle),horizontal=Math.abs(x)>.55;
 const offset=horizontal?`margin-left:${x>0?-155:155}px`:`margin-top:${y>0?-155:155}px`;
 if(document.documentElement?.classList?.contains('cloud-host'))return '';
 return `<div class="board-vote ${horizontal?'beside':'above-below'}" role="group" aria-label="${p.seat}号投票" style="left:${50+39*x}%;top:${50+39*y}%;${offset}"><strong>${p.seat}号 · 请计票</strong><span>是否赞成处决${esc(name(v.target))}？</span><small>已记 ${v.votes.length}/${voteOrder(v).length} · 赞成 ${v.votes.filter(q=>q.yes).length} · 门槛 ${v.threshold}</small>${!p.alive?'<em>赞成将消耗死亡票</em>':''}<div><button id="boardVoteYes" class="primary">赞成</button><button id="boardVoteNo">反对</button></div></div>`;
}
function hostBallotMarkup(){
 const current=S.currentVote;
 const v=current||S.nominations?.at(-1);
 if(!v||v.debating||!Array.isArray(v.votes)||(!current&&!v.votes.length))return '';
 const recorded=new Map(v.votes.map(x=>[x.player,x.yes]));
 const voters=current?voteOrder(v):v.votes.map(x=>S.players.find(p=>p.id===x.player)).filter(Boolean);
 const next=current&&voters.find(p=>!recorded.has(p.id));
 const rows=voters.map(p=>{
   const result=recorded.has(p.id)?(recorded.get(p.id)?'赞成':'反对'):(p===next?'正在投票':'待投');
   return `<li><span>${p.seat}号 <span data-seat-nickname="${p.seat}">${esc(tableNickname(p.seat))}</span></span><b>${result}</b></li>`;
 }).join('');
 const title=current?'本次投票':'上次投票';
 const count=v.votes.filter(x=>x.yes).length;
 return `<section class="host-ballots"><h3>${title} · 处决${esc(name(v.target))}</h3><p>已投 ${v.votes.length}/${voters.length} · 赞成 ${count} 票 · 门槛 ${v.threshold} 票</p><ol>${rows}</ol></section>`;
}
function voteOrder(v=S.currentVote){return orderedVoters(S.players,v)}
function pendingVoters(v=S.currentVote){return voteOrder(v).filter(p=>!v.votes.some(x=>x.player===p.id))}
function recordVote(yes,onePlayer=false){
 const v=S.currentVote;if(v?.debating)throw Error('请等待发言结束后开始投票');
 if(!v?.potionFirst)return recordSingleVote(yes);
 const first=v.votes.find(x=>x.player===v.potionFirst);
 recordSingleVote(first&&pendingVoters(v)[0]?.alive?first.yes:yes);
 if(onePlayer)return;
 const forced=v.votes.find(x=>x.player===v.potionFirst).yes;
 while(S.currentVote===v&&pendingVoters(v)[0]?.alive)recordSingleVote(forced);
}
function recordSingleVote(yes){const v=S.currentVote;if(!v)throw Error('当前没有投票');const p=pendingVoters(v)[0];if(!p)throw Error('当前投票已完成');if(yes&&valid(p)&&hasAbility(p,'butler'))toast('请私下核对主人举手状态；误投仍计票');v.votes.push({player:p.id,yes,...(yes&&p.alive&&p.questDouble?{questBonus:true}:{})});if(yes&&!p.alive)p.vote=false;event('vote_recorded',{nomination:v.id,player:p.id,yes,character:p.role,characterType:R[p.role][1],...(scriptId()==='sword'?{swordDemon:swordRegistered(p).some(k=>R[k][1]==='d')}:{})});if(!pendingVoters(v).length){v.total=v.votes.filter(x=>x.yes).length;if(scriptId()==='edo'&&S.voidBy===v.actor){v.total=0;v.invalid=true}S.nominations.push(v);event('vote_finished',v);S.currentVote=null}}
function resolveTbShot(actor,target,registerRecluse){
 event('ability_chosen',{actor:actor.id,ability:'slayer',target:target.id});
 const effective=valid(actor)&&actor.role==='slayer'&&!actor.used;
 if(role(actor)==='slayer'&&actor.alive)actor.used=true;
 if(effective&&(target.role==='imp'||(target.role==='recluse'&&valid(target)&&registerRecluse)))die(target,'slayer');
 event('ability_resolved',{ability:'slayer',effective});
}
function dayPanel(){const v=S.currentVote;const lead=dayLeader();
$('panel').innerHTML=`<small>日间工作台</small><h2>讨论与提名</h2><div class="notice">${lead?'当前待处决：'+esc(name(lead.target))+' · '+lead.total+'票':'当前无人待处决（未达门槛或平票）'}</div>${v?`<h3>投票：${esc(name(v.target))}</h3><p>门槛 ${v.threshold} 票 · 已记 ${v.votes.length}/${voteOrder(v).length}</p><p>轮到${esc(name(pendingVoters(v)[0].id))}投票。</p>`:`<label>提名者<select id="nom">${opts(p=>p.alive)}</select></label><label>被提名者<select id="target">${opts()}</select></label><button id="nominate">开始提名</button><div data-local-day><hr><h3>猎手公开开枪</h3><p>宣称者可为伪装猎手的存活玩家；实际能力由系统判断。</p><label>宣称者<select id="shooter">${opts(p=>p.alive)}</select></label><label>目标<select id="shot">${opts()}</select></label><label><input type="checkbox" id="recluse"> 隐士此次识别为恶魔</label><button id="shoot">结算开枪</button></div><hr><button class="primary" id="endday">结束白天，处理处决</button>`}<h3>今日提名</h3>${S.nominations.map(n=>`<p>${esc(name(n.actor))} → ${esc(name(n.target))}：${n.total}票</p>`).join('')}<p>${scriptId()==='edo'?'':'管家误投仍计票；请私下提醒。'}此视图含全部秘密，不可公共投屏。</p>`;
if(v)return;
$('nominate').onclick=()=>act(()=>nominate($('nom').value,$('target').value));
$('shoot').onclick=()=>act(()=>resolveTbShot(S.players.find(p=>p.id===$('shooter').value),S.players.find(p=>p.id===$('shot').value),$('recluse').checked));
$('endday').onclick=()=>act(()=>{if(!confirm(lead?'确认处决 '+name(lead.target)+'？':'确认今天无人被处决？'))return;if(lead)execute(S.players.find(p=>p.id===lead.target));else if(S.players.filter(p=>p.alive).length===3&&S.players.some(p=>p.role==='mayor'&&valid(p)))finish('善良获胜','镇长三人日无处决');toNight()});
}
function execute(p){if(scriptId()==='edo')return edoExecute(p);if(scriptId()==='oasis')return oasisExecute(p);if(scriptId()==="sword")return swordExecute(p);if(isAsylum())return asylumExecute(p);S.executed=true;if(scriptId()==='sv'){svExecutionCheck(p);if(S.phase==='ended')return}const alive=p.alive;event('player_executed',{player:p.id});S.executedDead=alive?p.id:null;die(p,'execution')}
function toNight(){if(scriptId()==='edo'&&S.phase!=='ended')edoDusk();if(scriptId()==="sword"&&!S.executed){S.lastExec=null;S.lastExecAlive=false;S.lastExecTypes=[]}if(isV5())S.effects=S.effects.filter(e=>!['v5_poison','v5_sailor','v5_da','v5_goon'].includes(e.kind));if(isV5()){v5Check();if(S.phase==='ended'||S.v5Outcome)return}if(isAsylum())return asylumToNight();if(S.phase==='ended')return;if(scriptId()==='sv')svEndDayCheck();if(S.phase==='ended')return;if(!S.executed)S.executedDead=null;S.effects=S.effects.filter(e=>!['poison','curse'].includes(e.kind));if(scriptId()==='sword'&&S.round===2){
 for(const p of S.players.filter(p=>p.questId==='false-hero'&&!p.voyagerResolved)){
  p.voyagerResolved=true;event('quest_resolved',{player:p.id,quest:p.questId,success:true});
 }
}
S.phase='night';S.round++;S.done=[];S.nightCursor=0;event('phase_changed',{to:'night'})}
let setupDraft=null;
function setupRows(){
 setupDraft=null;draft=[];$('start').disabled=true;$('seats').innerHTML='';
 const script=$('script').value,n=Number($('count').value),meta=SCRIPTS[script];
 $('scriptDescription').textContent=meta.description;
 try{setupDraft=randomSetup(n,Math.random,script);draft=setupDraft.players;$('setupError').textContent='';
 const actual=['t','o','m','d'].map(t=>draft.filter(p=>R[p.role][1]===t).length).join(' / '),delta=setupCounts(n,'imp',true,script)[1]-COUNTS[n][1];
 $('seats').innerHTML=`<div class="notice">镇民 / 外来者 / 爪牙 / 恶魔：${actual}${draft.some(p=>p.role==='baron')?' · 男爵 +'+delta+' 外来者':draft.some(p=>p.role==='fanggu')?' · 方古 +1 外来者':draft.some(p=>p.role==='vigormortis')?' · 亡骨魔 -1 外来者（最低0）':''}${n<7?'<br>6人小局：不提供邪恶互认和恶魔伪装。':''}</div>`+draft.map(p=>`<div class="seatrow"><span>${p.seat}号</span><strong>${R[p.role][0]}</strong><span>${['drunk','marionette','doll','lunatic','hermit','kagutsu'].includes(p.role)?'自认：'+R[p.shown][0]:''}</span></div>`).join('');$('start').disabled=false;
 }catch(e){$('setupError').textContent=e.message;}
}
$('script').innerHTML=Object.entries(SCRIPTS).filter(([id])=>!isExpandedScript(id)).map(([id,s])=>`<option value="${id}">${s.name} · ${s.min===s.max?s.min:s.min+'—'+s.max}人</option>`).join('');
$('script').onchange=()=>{const s=SCRIPTS[$('script').value];$('count').value=Math.min(s.max,Math.max(s.min,Number($('count').value)||s.min));setupRows()};
$('count').onchange=setupRows;$('generate').onclick=setupRows;$('new').onclick=()=>{$('setup').showModal();setupRows()};$('cancel').onclick=()=>$('setup').close();
$('start').onclick=async()=>{if(!setupDraft||isExpandedScript(setupDraft.script))return;const players=structuredClone(setupDraft.players);const error=setupError(players,setupDraft.script);if(error)return $('setupError').textContent=error;const old=S;S={startedSeq:(old?.seq||0)+1,script:setupDraft.script,pending:[],abnormal:[],nightCursor:0,revision:old?.revision||0,seq:old?.seq||0,events:old?.events||[],players,effects:[],round:1,phase:'night',done:[],red:setupDraft.red,bluffs:setupDraft.bluffs,nominations:[],currentVote:null,result:null,executedDead:null};if(scriptId()==='sword'){try{swordInitialize()}catch(e){S=old;$('setupError').textContent=e.message;return}}await act(()=>{if(scriptId()==='oasis'){S.oasisAtheist=players.some(p=>p.role==='atheist');S.oasisInitialEvil=players.filter(p=>p.alignment==='evil').length;}if(isAsylum())asylumInitialize();event('game_started',{players:structuredClone(players),red:S.red,bluffs:S.bluffs,script:S.script,rules:scriptId()==='sword'?'sword-table-v1':isV5()?'hengxing-v5.0.0':isAsylum()?'asylum-1.1.1-v1':'multi-script-v3'});});if(S?.revision===(old?.revision||0)){S=old;render();return;}if(typeof window!=='undefined')window.lobbyTicket=null;$('setup').close();if(typeof openInitialCards==='function'&&S?.revision> (old?.revision||0)&&CARD_SCRIPTS.has(S.script))openInitialCards()};
$('endGame').onclick=()=>{
 if(busy || !S || S.phase==='ended')return;
 if(!confirm('结束当前对局？本局将记为「未判胜负」，并保留完整回放。'))return;
 return act(()=>finish('未判胜负','说书人手动结束对局'));
};
$('export').onclick=()=>{if(!S)return;const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(S,null,2)],{type:'application/json'}));a.download='clocktower.json';a.click();URL.revokeObjectURL(a.href)};
fetch('/api/game').then(r=>r.json()).then(s=>{S=s;if(S&&!S.bluffs)S.bluffs=demonBluffs(scriptId(),S.players);render()}).catch(e=>toast(e.message));

function showResult(title,body,copyText=null){$('resultTitle').textContent=title;$('resultBody').textContent=body;$('resultCopy').hidden=copyText===null;$('resultCopy').playerText=copyText;$('resultDialog').showModal()}
$('resultClose').onclick=()=>$('resultDialog').close();
function evilMessages(bluffs=S.bluffs||[]){if(S.players.length<7)return [];const evil=S.players.filter(p=>/[md]/.test(R[p.role][1])&&p.role!=='marionette'&&p.role!=='hyaku'),demon=evil.find(isDemon),describe=p=>`${p.seat}号`;return evil.map(p=>({recipient:p.id,title:`给${describe(p)} · ${R[p.role][0]}`,text:isDemon(p)?`你的角色是${R[p.role][0]}。\n本次互认的爪牙：${evil.filter(q=>R[q.role][1]==='m').map(describe).join('、')}。\n不在场的善良伪装角色：${bluffs.map(r=>R[r][0]).join('、')}。`:`你的角色是${R[p.role][0]}。\n恶魔：${describe(demon)}。\n其他爪牙：${evil.filter(q=>R[q.role][1]==='m'&&q.id!==p.id).map(describe).join('、')||'无'}。`,spy:p.role==='spy'}))}
function deliverEvil(id){const m=evilMessages().find(m=>m.recipient===id);if(!m)throw Error('无效接收者');S.initialDeliveries=S.initialDeliveries||[];if(S.initialDeliveries.includes(id))throw Error('该信息已经确认展示');event('information_delivered',{recipient:id,content:m.text});S.initialDeliveries.push(id);if(evilMessages().every(m=>S.initialDeliveries.includes(m.recipient))){event('ability_resolved',{ability:'evilinfo'});S.done.push('evilinfo')}}
let bluffDraft=null;
function demonBluffPanel(t){
 const candidates=demonBluffCandidates(scriptId(),S.players);
 const key=[S.startedSeq,S.round,S.revision,t.key].join('/');
 if(bluffDraft?.key!==key)bluffDraft={key,picks:['','','']};
 const picks=bluffDraft.picks;
 const group=t.r==='evilinfo';
 const panel=$('panel');
 panel.innerHTML='<h2>恶魔初始信息</h2><fieldset><legend>选择三个不在场的善良角色作为伪装</legend>'+
  picks.map((_,i)=>'<label>伪装 '+(i+1)+'<select data-bluff="'+i+'"><option value="">请选择角色</option>'+
    ['t','o'].map(type=>'<optgroup label="'+(type==='t'?'镇民':'外来者')+'">'+candidates.filter(r=>R[r][1]===type).map(r=>'<option value="'+esc(r)+'">'+esc(R[r][0])+'</option>').join('')+'</optgroup>').join('')+
    '</select></label>').join('')+'</fieldset><div id="bluffPreview"></div><button class="primary" id="sendBluffs">确认并发送初始信息</button>';
 const selects=[...panel.querySelectorAll('[data-bluff]')];
 const valid=()=>picks.length===3&&new Set(picks).size===3&&picks.every(r=>candidates.includes(r));
 function update(){
  selects.forEach((select,i)=>{
   select.value=picks[i];
   for(const opt of select.options)opt.disabled=!!opt.value&&select.value!==opt.value&&picks.includes(opt.value);
  });
  $('sendBluffs').disabled=!valid();
  const preview=$('bluffPreview');preview.replaceChildren();
  if(!valid())return;
  const messages=group?evilMessages(picks).filter(m=>!S.initialDeliveries?.includes(m.recipient)):[
   {title:'给'+name(t.p.id)+' · '+R[t.p.role][0],text:isV5()?v5NightMessage(t,null,picks):isAsylum()?asylumEvilMessage(t,picks):swordInfo(t,[],picks)[0].text}
  ];
  for(const message of messages){
   const card=document.createElement('article'),title=document.createElement('h3'),text=document.createElement('pre');
   card.className='message-card';title.textContent=message.title;text.textContent=message.text;card.append(title,text);preview.append(card);
   if(location.pathname!=='/host'){
    const copy=document.createElement('button');copy.textContent='复制消息';copy.onclick=()=>navigator.clipboard.writeText(message.text).catch(()=>toast('请手动复制上方消息'));card.append(copy);
   }
  }
 }
 selects.forEach((select,i)=>{select.onchange=()=>{picks[i]=select.value;update();};});
 $('sendBluffs').onclick=()=>act(()=>{
  if(!valid()||taskList()[0]?.key!==t.key)throw Error('请核对当前夜序和三个不同的伪装角色');
  S.bluffs=[...picks];event('storyteller_decided',{ability:'demon_bluffs',roles:[...picks]});
  if(group){for(const m of evilMessages())if(!S.initialDeliveries?.includes(m.recipient))deliverEvil(m.recipient);}
  else if(isV5())v5Resolve(t,[],undefined,false,'');
  else if(isAsylum())asylumResolveNight(t,[],asylumInformationOptions(t,[])[0]);
  else swordResolve(t,[],0,'',false);
 });
 update();
}
function evilPanel(){const messages=evilMessages();
 if(typeof location!=='undefined' && location.pathname==='/host'){
  $('panel').innerHTML='<h2>邪恶初始信息</h2>'+messages.map(m=>'<article class="message-card"><h3>'+esc(m.title)+'</h3><pre>'+esc(m.text)+'</pre></article>').join('')+'<button id="sendEvilGroup">确认并分别发送</button>';
  $('sendEvilGroup').onclick=()=>act(()=>{for(const m of messages)if(!S.initialDeliveries?.includes(m.recipient))deliverEvil(m.recipient)});
  return;
 }
$('panel').innerHTML='<small>仅首夜 · 邪恶初始信息</small><h2>逐人分发信息</h2><p>每次只复制对应玩家的内容。复制不代表已展示，请分发后确认。</p>'+messages.map(m=>`<article class="message-card"><h3>${esc(m.title)}</h3><pre>${esc(m.text)}</pre>${m.spy?'<p class="notice">间谍另有每夜查看魔典能力，稍后按夜序处理；互认信息不包含所有角色与状态。</p>':''}<button data-copy="${m.recipient}">复制给此玩家</button><button data-deliver="${m.recipient}" ${(S.initialDeliveries||[]).includes(m.recipient)?'disabled':''}>${(S.initialDeliveries||[]).includes(m.recipient)?'已确认展示':'确认已展示'}</button></article>`).join('');$('panel').querySelectorAll('[data-copy]').forEach(b=>b.onclick=async()=>{const m=messages.find(m=>m.recipient===b.dataset.copy);try{await navigator.clipboard.writeText(m.text);toast('已复制，仅包含该玩家应知的信息')}catch(e){showResult('玩家消息',m.text,m.text);toast('浏览器未允许自动复制，请手动选中消息复制')}});$('panel').querySelectorAll('[data-deliver]').forEach(b=>b.onclick=()=>act(()=>deliverEvil(b.dataset.deliver)))}

function nominationsOpen(){
 return S.phase==='day' && (S.nominationRound===S.round || !!S.currentVote || !!S.nominations?.length);
}
function openNominations(){
 if(S.phase!=='day'||S.executed||S.v5Outcome||nominationsOpen())throw Error('当前不能开启提名');
 S.nominationRound=S.round;
 event('nominations_opened');
 event('public_announcement',{text:'说书人已开放提名。存活玩家现在可以提名。'});
}
function playerNominate(actor,target){
 if(!nominationsOpen()||S.currentVote||S.executed||S.v5Outcome||!S.players.some(p=>p.id===actor&&p.alive))throw Error('当前无法提名');
 S.nominationRound=S.round;
 nominate(actor,target);
}
function markVoteReady(){
 if(S.nominationRound===S.round){
  S.currentVote.debating=true;
  event('nomination_debate',{nomination:S.currentVote.id});
 }else event('vote_started',{nomination:S.currentVote.id});
}
function startNominationVote(){
 const vote=S.currentVote;
 if(S.phase!=='day'||!vote?.debating)throw Error('当前没有待投票的提名');
 delete vote.debating;
 event('vote_started',{nomination:vote.id});
}
function nominate(a,b){if(scriptId()==='edo'&&(!edoAt(a)?.alive||!edoAt(b)||edoAt(a).frozen||edoAt(b).frozen))throw Error('冰封或无效座位不能参与提名');if((scriptId()==='sword'||isAsylum()||isV5())&&(S.phase!=='day'||S.executed||S.currentVote||!S.players.some(p=>p.id===a&&p.alive)||!S.players.some(p=>p.id===b)))throw Error('当前不能开始这次提名');if(isExpandedScript())return extraNominate(a,b);if(S.nominations.some(n=>n.actor===a)||S.nominations.some(n=>n.target===b))throw Error('该玩家今天已经提名或被提名');const p=S.players.find(p=>p.id===b),actor=S.players.find(p=>p.id===a);event('nomination_started',{actor:a,target:b,character:actor.role,characterType:R[actor.role][1]});if(scriptId()==='oasis'&&activeAbility(actor,'golem')){if(actor.golemNom)throw Error('魔像已经提名过');actor.golemNom=true;if(!isDemon(p))die(p,'golem');if(S.phase==='ended')return;}if(scriptId()==='sword')swordNomination(actor,p);if(scriptId()==='sv'){svNominationCurse(actor);if(S.phase==='ended')return};if(role(p)==='virgin'&&!p.used){p.used=true;event('ability_state_changed',{player:b,used:true});if(valid(p)&&(R[actor.role][1]==='t'||(actor.role==='spy'&&valid(actor)&&confirm('间谍此次识别为镇民并触发纯洁者？')))){event('ability_triggered',{ability:'virgin',actor:p.id,target:actor.id});execute(actor);toNight();pendingResult={title:'纯洁者能力触发',body:`${p.seat}号首次被提名，提名者${actor.seat}号被识别为镇民，立即被处决。无需投票，今天的处决已完成。${S.phase==='ended'?S.result.result:'已进入下一夜。'}`};return}pendingResult={title:'纯洁者首次提名已处理',body:!valid(p)?'纯洁者当前无有效能力，本次不立即处决；首次提名机会已消耗，继续普通投票。':'提名者不被识别为镇民，本次不立即处决；首次提名机会已消耗，继续普通投票。'}}S.currentVote={id:S.seq,actor:a,target:b,votes:[],threshold:Math.ceil(S.players.filter(p=>p.alive).length/2)};markVoteReady()}

function fitBoard(){const b=$('board');if(!b?.parentElement)return;const d=parseFloat(b.style.width)||740;b.style.zoom=boardFull?1:Math.min(1,b.parentElement.clientWidth/d)}
$('tableZoom').onclick=()=>{boardFull=!boardFull;$('tableZoom').textContent=boardFull?'适应窗口':'原尺寸查看';fitBoard()};
if(typeof window!=='undefined')window.addEventListener('resize',fitBoard);

function tbDemonProtected(p){return (valid(p)&&hasAbility(p,'soldier'))||S.effects.some(e=>e.kind==='protect'&&e.target===p.id&&valid(S.players.find(q=>q.id===e.source)))}

$('resultCopy').onclick=async()=>{try{await navigator.clipboard.writeText($('resultCopy').playerText);toast('已复制回复内容')}catch(e){toast('浏览器未允许自动复制，请选中文字手动复制')}};

function nightTaskHeading(t){if(scriptId()==='oasis')return (t.p?name(t.p.id)+' · ':'')+oasisName(t.r);
 if(t.r==='evilinfo')return '邪恶初始信息';
 if(scriptId()==='sword')return swordHeading(t);
 if(isV5())return v5Heading(t);
 if(isAsylum())return asylumTaskHeading(t);
 if(isExpandedScript())return extraTaskHeading(t);
 if(scriptId()==='sv')return svTaskHeading(t);
 return name(t.p.id)+' · '+R[t.r][0];
}
function nightTimeline(tasks,events){
 const rows=[],choices=new Map(),woke=new Set();
 const special={evilinfo:'邪恶初始信息',minioninfo:'爪牙初始信息',demoninfo:'恶魔初始信息',v5_host_setup:'痢蛭选择宿主',v5_team:'邪恶互认',v5_barber:'理发师交换',v5_lunatic_pick:'模拟恶魔选择',v5_cannibal:'食人族模拟能力',v5_lunatic_start:'模拟恶魔初始信息',notice:'私下通知'};
 for(const e of events){
  const p=e.payload||{},key=p.actor+'/'+p.ability;
  if(e.type==='night_woke'){woke.add((p.actor||p.player)+'/'+p.ability);continue;}
  if(e.type==='ability_chosen'){choices.set(key,p);continue;}
  if(e.type==='player_died'||e.type==='player_revived'){
   rows.push({status:'场上变化',title:name(p.player),detail:e.type==='player_died'?'死亡':'复活'});continue;
  }
  if(e.type==='effect_created'&&p.target){
   const effects={v5_sailor:'水手能力：醉酒至黄昏',v5_poison:'中毒',poison:'中毒',protect:'获得保护',curse:'受到诅咒',mad:'受到疯狂要求',snake_poison:'舞蛇人中毒'};
   if(effects[p.kind])rows.push({status:'状态变化',title:name(p.target),detail:effects[p.kind]});
   continue;
  }
  if(e.type==='information_delivered'){
   const text=typeof p.content==='string'?p.content:'已送达信息';
   rows.push({status:'已告知',title:name(p.recipient),detail:text});continue;
  }
  if(!['ability_resolved','ability_passed'].includes(e.type))continue;
  const choice=choices.get(key)||{};
  const ids=p.targets||choice.targets||(p.target?[p.target]:[]);
  const ability=special[p.ability]||R[p.ability]?.[0]||((typeof ASYLUM_TASK_NAMES!=='undefined'&&ASYLUM_TASK_NAMES[p.ability])||svTaskTitle({r:p.ability}));
  const detail=[woke.delete(key)?'已唤醒':'',ids.length?'选择 '+ids.map(name).join('、'):'',R[p.choice||choice.choice]?.[0],p.effective===false?'能力未生效':'',p.note].filter(Boolean).join(' · ');
  rows.push({status:e.type==='ability_passed'?'已放弃':'已结算',title:[p.actor&&name(p.actor),ability].filter(Boolean).join(' · '),detail});
  choices.delete(key);
 }
 for(const [i,t] of tasks.entries())rows.push({status:i?'未开始':'当前',title:nightTaskHeading(t),current:!i});
 return rows;
}
function nightTimelineMarkup(rows){
 return '<ol class="night-timeline">'+rows.map(row=>'<li'+(row.current?' aria-current="step"':'')+'><small>'+esc(row.status)+'</small><strong>'+esc(row.title)+'</strong>'+(row.detail?'<p>'+esc(row.detail)+'</p>':'')+'</li>').join('')+'</ol>';
}
function storytellerGuidance(){
 if(!S)return null;
 if(S.phase==='ended')return {title:'对局已结束',lines:['可导出对局，复盘信息、死亡与换角记录。']};
 const alive=S.players.filter(p=>p.alive).length;
 if(S.phase==='night'){
  const tasks=taskList(),events=currentGameEvents().filter(e=>e.round===S.round&&e.phase==='night'),completed=events.filter(e=>['ability_resolved','ability_passed'].includes(e.type)).length;
  return {title:'第 '+S.round+' 夜 · 夜间进度',completed,remaining:tasks.length,timeline:nightTimeline(tasks,events),lines:tasks.length?[]:['夜间队列已完成，可以准备黎明播报。']};
 }
 const lines=[`存活 ${alive} 人 · 赞成票门槛至少 ${Math.ceil(alive/2)} 票（以本次投票显示为准）`,S.currentVote?'正在投票：按座位唱票，检查死者死亡票是否已消耗。':'讨论、私访与公开技能按玩家提出的时机处理，无固定先后顺序。'];
 const able=r=>S.players.filter(p=>hasAbility(p,r)&&abilityAlive(p));
 if(scriptId()==='sv'){
  if(able('savant').some(p=>p.savantDay!==S.round))lines.push('博学者：今日仍有人未私访；收到申请后给两条信息。');
  if(able('artist').some(p=>!abilityUsed(p,'artist')))lines.push('艺术家：仍有每局一次问答可用，等玩家主动申请。');
  if(able('juggler').some(p=>(p.firstDay||1)===S.round&&!p.juggle))lines.push('杂耍艺人：今天是其首个白天，关注公开猜测；数字在夜间给出。');
  if(S.effects.some(e=>e.kind==='curse'&&activeAbility(S.players.find(p=>p.id===e.source),'witch')))lines.push('女巫诅咒生效：目标提名时立即结算死亡，提名仍有效。');
  if(able('mutant').length||S.effects.some(e=>e.kind==='mad'&&activeAbility(S.players.find(p=>p.id===e.source),'cerenovus')))lines.push('疯狂：根据实际言行裁定，可能处决，不要求固定台词。');
  if((S.pending||[]).some(q=>q.kind==='klutz'))lines.push('优先记录呆瓜已公开的死亡选择。');
  if(vortoxActive())lines.push('涡流：今天必须有处决，处决死者也算；技能致死不算处决。');
  if(svTwinBlocks())lines.push('双子双方存活：恶魔死亡也不会直接令善良获胜。');
 }else{
  if(able('slayer').some(p=>!p.used))lines.push('猎手：可在白天公开开枪，每局一次。');
  if(able('virgin').some(p=>!p.used))lines.push('纯洁者：首次被提名时先判断能力，再决定是否投票。');
  if(able('butler').length)lines.push('管家：请私下核对主人举手状态，不公开泄露其身份。');
  if(alive===3&&able('mayor').length)lines.push('镇长：三人存活且今天无人被处决，可能触发胜利。');
 }
 if(scriptId()==='edo')lines.push('读卖、町众和傀儡师可主动私访。注意冰封与无效提名。');
 if(scriptId()==='sword')lines.push('处决立即结束白天。关注第二天的秘术师私猜、五人及以下的元素使、穿越任务和药水。');
 if(isAsylum())lines.push(...asylumDayGuidance());
 if(isExpandedScript()){if(S.players.some(p=>p.alive&&apparentAbility(p,'artist')&&!abilityUsed(p,'artist')))lines.push('艺术家：等玩家私下提问，再提供允许的答案。');if(scriptRoles().includes('cannibal'))lines.push('食人族：只在处决确实致死后更新能力；继承裁定不要公开。');if((S.pending||[]).some(q=>q.kind==='klutz'))lines.push('呆瓜：先记录玩家已公开的死亡选择。');}
 lines.push('结束白天前：确认公开技能与私访已处理，再处理处决及死亡触发。');return {title:'白天关注',lines};
}
function dawnAnnouncement(){
 const executed=new Set(currentGameEvents().filter(e=>e.round===S.round&&e.phase==='night'&&e.type==='player_executed').map(e=>e.payload.player));
 const deaths=S.players.filter(p=>p.diedNight===S.round&&!executed.has(p.id)).sort((a,b)=>a.seat-b.seat);
 return `天亮了，所有人请睁眼。\n${deaths.length?'昨晚死亡的玩家是：'+deaths.map(p=>p.seat+'号').join('、')+'。':executed.size?'除已宣布的处决外，昨晚没有其他玩家死亡。':'昨晚没有玩家死亡。'}\n${scriptId()==='edo'?S.players.filter(p=>p.frozen).map(p=>name(p.id)+'被冰封。').join(''):''}现在是第${S.round}天，大家可以开始讨论。`;
}
function renderStorytellerGuide(){const g=storytellerGuidance();$('storytellerGuide').innerHTML=g?`<small>仅供说书人查看</small><h2>${g.title}</h2>${S.phase==='day'?`<article class="message-card dawn-announcement"><h3>黎明公开播报</h3><pre>${esc(dawnAnnouncement())}</pre><button id="copyDawn">复制播报</button><p>仅供说书人：按座位列出死者，不暗示死亡先后；不公开角色、死因、醉毒或夜间行动。夜间已公开宣布过的处决，不作为新消息重复宣布。</p></article>`:''}${g.remaining!==undefined?`<div class="night-progress"><strong>已结算 ${g.completed} 项</strong><span>待处理 ${g.remaining} 步</span></div>`:''}${g.timeline?nightTimelineMarkup(g.timeline):''}<ul>${g.lines.map(t=>`<li>${esc(t)}</li>`).join('')}</ul>`:'';if(S.phase==='day')$('copyDawn').onclick=async()=>{const text=dawnAnnouncement();try{await navigator.clipboard.writeText(text);toast('已复制公开播报')}catch(e){showResult('黎明 · 公开播报',text,text)}}}

function undoSnapshot(state){const {events,seq,revision,undo,...snapshot}=state;return structuredClone(snapshot)}
function undoLastAction(){if(!S?.undo)throw Error('没有可撤销的行动');const step=S.undo,keep={events:S.events,seq:S.seq,revision:S.revision};S={...structuredClone(step.state),...keep,undo:null};selected=null;targets=[];pendingResult=null;event('action_undone',{from:step.from,to:step.to});}
$('undo').onclick=()=>act(()=>undoLastAction(),{undo:true});
