function v5RoleOptions(roles=scriptRoles()){return roles.map(r=>'<option value="'+r+'">'+esc(R[r][0])+'</option>').join('')}
function v5NightPanel(t){
 const n=v5Targets(t.r),optional=['philosopher','huntsman','v5_barber'].includes(t.r);
 const hint=SCRIPTS.hengxing.playerRules?.[t.r]?.text||(t.r==='v5_cannibal'?'由说书人决定中毒食人族要模拟的镇民能力。此选项仅用于安排表面行动。':t.r==='v5_host_setup'?'选择一名存活玩家作为宿主，本夜只选宿主。':PLAYER_RULES.roles[t.r]?.text||(t.r==='v5_lunatic_pick'?'收取疯子的模拟选择，系统会另行提示告知真恶魔。':t.r==='v5_barber'?'恶魔可以跳过，或选择两名玩家交换角色。':'按当前步骤私下传达信息。'));
 $('panel').innerHTML='<small>夜间 SOP</small><h2>'+esc(v5Heading(t))+'</h2><p>'+esc(hint)+'</p>'+(poison(t.p)?'<p class="notice">此玩家当前醉酒或中毒。</p>':'')+(n?'<label>目标座位<input id="seatInput" inputmode="numeric" value="'+targets.map(id=>v5Player(id)?.seat).join(',')+'" placeholder="'+(n===2?'例如 2,5':'例如 3')+'"></label>':'')+(t.r==='v5_lunatic_start'?'<label>发给疯子的模拟消息<textarea id="v5Fake" placeholder="按其自认恶魔编写"></textarea></label><p>自认角色：'+esc(R[t.p.shown][0])+'。</p>':'')+'<div id="v5Options"></div><pre id="v5Preview"></pre><button id="v5Copy" type="button" hidden>复制给该玩家</button><button id="resolve" class="primary">确认并记录</button>'+(optional?'<button id="v5Pass">今晚跳过</button>':'')+'<ol>'+v5TaskList().map(x=>'<li>'+esc(v5Heading(x))+'</li>').join('')+'</ol>';
 const ids=()=>n?parseSeats($('seatInput').value,S.players,n,t.p):[];
 const refresh=()=>{
  let choices=[],error='';
  try{choices=v5Choices(t,ids())}catch(e){if(t.r==='chambermaid'&&$('seatInput').value.trim())error=e.message}
  $('v5Options').innerHTML=error?'<p class="notice">'+esc(error)+'</p>':choices.length?'<label>'+(t.r==='sailor'?'说书人裁定 · 谁醉酒':'本次选项')+'<select id="v5Choice">'+(t.r==='general'||t.r==='sailor'?'<option value="">请选择</option>':'')+choices.map(o=>'<option value="'+esc(o.value)+'">'+esc(o.label)+'</option>').join('')+'</select></label>':'';
  const preview=()=>{
   const message=v5NightMessage(t,choices.find(o=>o.value===$('v5Choice')?.value))||$('v5Fake')?.value.trim()||'';
   $('v5Preview').textContent=message;
   $('v5Copy').hidden=!message;
  };
  if($('v5Fake'))$('v5Fake').oninput=preview;
  if($('v5Choice'))$('v5Choice').onchange=preview;
  preview();
 };
 if(n)$('seatInput').oninput=refresh;
 $('resolve').onclick=()=>act(()=>v5Resolve(t,ids(),$('v5Choice')?.value,false,$('v5Fake')?.value||''));
 $('v5Copy').onclick=()=>asylumCopy($('v5Preview').textContent);
 if(optional)$('v5Pass').onclick=()=>act(()=>v5Resolve(t,[],undefined,true));
 refresh();
}
function v5Execute(p,outcome){
 S.executed=true;event('player_executed',{player:p.id});
 if(p.v5Goblin===S.round&&activeAbility(p,'goblin'))v5Win(p.alignment,'哥布林公开宣称后被处决');
 if(!S.v5Outcome&&S.phase!=='ended'){
  const lead=dayLeader(),fear=v5Player(lead?.actor);
  if(fear?.v5Fear===p.id&&activeAbility(fear,'fearmonger'))v5Win(v5Opposite(p.alignment),'恐惧之灵亲自提名其目标并使其被处决');
 }
 if(activeAbility(p,'psychopath'))event('psychopath_rps',{player:p.id,outcome});
 S.executedDead=(!activeAbility(p,'psychopath')||outcome==='lose')&&v5Die(p,'execution')?p.id:null;
 v5Check();
}
function v5OutcomePanel(){
 const {team,politicians}=S.v5Outcome;
 $('panel').innerHTML='<h2>政客 · 结局裁定</h2><p>当前获胜阵营：'+(team==='good'?'善良':'邪恶')+'。选择符合桌规条件的政客。</p>'+politicians.map(id=>'<label><input type="checkbox" data-politician="'+id+'">'+name(id)+'</label>').join('')+'<button id="v5Finish">确认结局</button>';
 $('v5Finish').onclick=()=>act(()=>{
  const outcome=S.v5Outcome;
  for(const input of $('panel').querySelectorAll('[data-politician]:checked')){
   const p=v5Player(input.dataset.politician);
   p.alignment=outcome.team;event('alignment_changed',{player:p.id,alignment:p.alignment,cause:'politician'});
  }
  delete S.v5Outcome;finish(outcome.team==='good'?'善良获胜':'邪恶获胜',outcome.reason);
 });
}
function v5DayPanel(){
 const v=S.currentVote,lead=dayLeader(),p=v5Player(lead?.target),rps=activeAbility(p,'psychopath');
 const live=opts(q=>q.alive),all=opts();
 $('panel').innerHTML='<h2>讨论与提名</h2><div class="notice">'+(lead?'当前待处决：'+name(p.id)+' · '+lead.total+'票':'当前无人待处决')+'</div>'+(v?'<p>请在圆桌对应座位记录投票。本次门槛 '+v.threshold+' 票。</p>':'<label>提名者<select id="nom">'+live+'</select></label><label>被提名者<select id="target">'+all+'</select></label><button id="nominate">开始提名</button>'+(rps?'<label>精神病患者与提名者猜拳<select id="v5Rps"><option value="">请选择</option><option value="lose">患者猜输</option><option value="safe">患者未输</option></select></label>':'')+'<button class="primary" id="endday">结束白天，处理处决</button>')+
 '<h3>今日提名</h3>'+S.nominations.map(n=>'<p>'+name(n.actor)+' → '+name(n.target)+'：'+n.total+'票</p>').join('')+
 (!v&&!S.executed?jugglerDayMarkup()+savantDayMarkup():'')+'<details data-local-day><summary>其他日间角色行动</summary><label>行动<select id="v5DayAbility"><option value="psychopath">精神病患者公开选择</option><option value="goblin">哥布林被提名时公开宣称</option><option value="damsel">爪牙公开猜测落难少女</option></select></label><label>宣称者或收件者<select id="v5Actor">'+live+'</select></label><div id="v5DayFields"></div><button id="v5DaySave">结算并记录</button></details>';
 if(!v){
  $('nominate').onclick=()=>act(()=>nominate($('nom').value,$('target').value));
  $('endday').onclick=()=>act(()=>{
   if(!confirm(lead?'确认处决 '+name(p.id)+'？':'确认今天无人被处决？'))return;
   const outcome=$('v5Rps')?.value;
   if(rps&&!outcome)throw Error('请先记录猜拳结果');
   if(lead)v5Execute(p,outcome);
   if(!S.v5Outcome)toNight();
  });
 }
 if(!v&&!S.executed){bindJugglerDay();bindSavantDay()}
 const fields=()=>{
  const r=$('v5DayAbility').value;
  $('v5DayFields').innerHTML=['psychopath','damsel'].includes(r)?'<label>目标<select id="v5DayTarget">'+all+'</select></label>':'<p>当前投票对象必须是宣称者。</p>';
 };
 $('v5DayAbility').onchange=fields;fields();
 $('v5DaySave').onclick=()=>act(()=>resolveV5Declaration($('v5DayAbility').value,v5Player($('v5Actor').value),v5Player($('v5DayTarget')?.value)));
}
function resolveV5Declaration(r,a,q){
 const v=S.currentVote;
  if(!a||S.v5Outcome||(r==='damsel'?!['day','night'].includes(S.phase):(!a.alive||S.phase!=='day')))throw Error('目前不能处理该行动');
  if(r==='goblin'){
   if(v?.target!==a.id)throw Error('只能在本人的提名投票期间记录宣称');
   a.v5Goblin=S.round;
  }
  if(r==='psychopath'){
   if(S.nominationRound===S.round||v||currentGameEvents().some(e=>e.phase==='day'&&e.round===S.round&&e.type==='nomination_started')||a.v5Psychopath===S.round)throw Error('请在说书人开放提名前记录，每天至多一次');
   a.v5Psychopath=S.round;
   if(activeAbility(a,r))v5Die(q,'psychopath');
  }
  if(r==='damsel')v5DamselGuess(a,q);
  event('ability_resolved',{actor:a.id,ability:r,target:q?.id});
  v5Check();
  const message=r==='goblin'?name(a.id)+'公开宣称自己是哥布林。':r==='damsel'?name(a.id)+'公开猜测'+name(q.id)+'是落难少女。':name(a.id)+'公开选择了'+name(q.id)+'。';
  pendingResult={title:'公开行动',body:message,copyText:message};
}
function v5FearTargetTag(target){
 const sources=S.players.filter(p=>p.v5Fear===target.id&&p.alive&&hasAbility(p,'fearmonger'));
 if(!sources.length)return '';
 const active=sources.some(p=>activeAbility(p,'fearmonger'));
 const title=sources.map(p=>name(p.id)+(activeAbility(p,'fearmonger')?'已选定':'已选定，能力暂时失效')).join('、');
 return '<span class="tag fear-target" title="'+esc(title)+'">恐惧之灵目标'+(active?'':'（暂失效）')+'</span>';
}
