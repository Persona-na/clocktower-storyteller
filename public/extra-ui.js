function extraTaskHeading(t){return t.r==='evilinfo'?'邪恶初始信息':t.r==='cannibal_meal'?name(t.p.id)+' · 食人族继承裁定':t.r==='marionette'?name(t.p.id)+' · 告知恶魔提线木偶':svTaskHeading(t)}
function extraPlayerMessage(t,ids,choice){
 if(!choice)return '';
 if(t.r==='spy')return spyGrimoireText();
 if(t.r==='marionette')return choice.label;
 if(['chambermaid','clockmaker','empath','chef'].includes(t.r))return `${t.r==='chambermaid'?'查验目标：'+ids.map(name).join('、')+'。\n':''}你得到的数字是：${choice.label}。`;
 if(t.r==='fortune')return `查验目标：${ids.map(name).join('、')}。\n其中是否有恶魔：${choice.label}。`;
 return `你得到的信息：${choice.label}。`;
}
function spyGrimoireText(){
 const lines=['当前魔典（仅供你查看）：'];
 for(const p of S.players){const tags=[p.alive?'存活':'死亡',p.alignment==='evil'?'邪恶':'善良',...impairments(p).map(e=>e.reason)];
  if(['drunk','marionette'].includes(p.role))tags.push('自认'+R[p.shown][0]);
  if(p.gained)tags.push('获得'+R[p.gained][0]+'能力');
  if(p.used||p.gainedUsed)tags.push('一次性能力已用');if(!p.alive)tags.push(p.vote?'死亡票可用':'死亡票已用');
  if(p.master)tags.push('主人'+name(p.master));if(S.red===p.id)tags.push('占卜师固定干扰项');
  for(const e of S.effects.filter(e=>e.target===p.id))tags.push(e.kind+'，来源'+name(e.source));
  lines.push(`${p.seat}号：${R[p.role][0]}（${tags.join('；')}）`);
 }
 if(S.bluffs?.length)lines.push('恶魔伪装：'+S.bluffs.map(r=>R[r][0]).join('、'));
 return lines.join('\n');
}
function extraNightPanel(t){
 if(['notice','klutz'].includes(t.r)){svNightPanel(t);return;}
 const need=extraTargets(t.r),meal=t.r==='cannibal_meal';
 $('panel').innerHTML=`<small>${esc(SCRIPTS[scriptId()].name)} · ${S.phase==='day'?'即时裁定':'夜间 SOP'}</small><h2>${esc(extraTaskHeading(t))}</h2><p>${meal?`${name(t.pending.food.id)}死于处决，真实身份为${R[t.pending.food.role][0]}。选择如何结算继承；不要将此裁定告知食人族。`:esc(ROLE_INFO[t.r]?.hint||'只向对应玩家分发消息。')}</p>${!meal&&t.p&&extraUnreliable(t.p)?'<div class="notice">此信息可能失真。选项已按实际能力和醉毒状态筛选。</div>':''}${need?`<label>目标座位号<input id="seatInput" inputmode="numeric" placeholder="${need===2?'例如 2,5':'例如 3'}" value="${targets.map(id=>S.players.find(p=>p.id===id)?.seat).join(',')}"></label><button id="applySeats">更新目标与选项</button>`:''}<div id="informationChoices"></div><label>裁定备注（仅说书人）<textarea id="note"></textarea></label><button class="primary" id="resolve">确认执行并记录</button><ol>${taskList().map(q=>`<li>${esc(extraTaskHeading(q))}</li>`).join('')}</ol>`;
 const update=()=>{try{
  const ids=need?parseSeats($('seatInput').value,S.players,need,t.p):[];validateExtraTargets(t,ids);targets=ids;
  const choices=extraInformationOptions(t,ids);
  $('informationChoices').innerHTML=choices.length?`<label>${meal?'继承裁定（不告知玩家）':'可提供的信息'}<select id="infoChoice">${choices.map(c=>`<option value="${esc(c.value)}">${esc(c.label)}</option>`).join('')}</select></label><p id="choiceReason"></p>${meal?'':'<article class="message-card"><h3>发给此玩家</h3><pre id="playerInformationMessage"></pre><button id="copyPlayerInformation">复制消息</button><small>发送后仍需确认执行。</small></article>'}`:'<p>确认后按目标结算能力。</p>';
  if(choices.length){const selected=()=>choices.find(c=>c.value===$('infoChoice').value),draw=()=>{$('choiceReason').textContent=selected().reason;if(!meal)$('playerInformationMessage').textContent=extraPlayerMessage(t,ids,selected());};$('infoChoice').onchange=draw;draw();
   if(!meal)$('copyPlayerInformation').onclick=async()=>{const text=extraPlayerMessage(t,ids,selected());try{await navigator.clipboard.writeText(text);toast('已复制，请发送后确认执行')}catch{showResult('玩家消息',text,text)}};
  }
 }catch(e){$('informationChoices').innerHTML=`<p class="notice">${esc(e.message)}</p>`;}};
 if(need){$('seatInput').oninput=update;$('applySeats').onclick=update;}update();
 $('resolve').onclick=()=>act(()=>{const ids=need?parseSeats($('seatInput').value,S.players,need,t.p):[],choice=extraInformationOptions(t,ids).find(c=>c.value===$('infoChoice')?.value);extraResolveNight(t,ids,choice,$('note').value.trim());});
}
function extraDayPanel(){
 const pending=(S.pending||[]).find(q=>['notice','cannibal_meal'].includes(q.kind));
 if(pending){extraNightPanel({r:pending.kind,p:S.players.find(p=>p.id===pending.player),pending,key:pending.id});return;}
 const v=S.currentVote,lead=dayLeader(),klutzes=(S.pending||[]).filter(q=>q.kind==='klutz'&&q.knownDead),slayer=scriptRoles().includes('slayer'),artist=scriptRoles().includes('artist');
 $('panel').innerHTML=`<small>${esc(SCRIPTS[scriptId()].name)} · 日间工作台</small><h2>讨论与提名</h2>${klutzes.map(q=>`<article class="message-card"><h3>${name(q.player)} · 呆瓜公开选择</h3><p>等玩家自己宣称并公开选择后记录。</p><select id="klutz-${q.id}">${opts(p=>p.alive)}</select><button data-klutz="${q.id}">记录公开选择</button></article>`).join('')}<div class="notice">${lead?'当前待处决：'+name(lead.target)+' · '+lead.total+'票':'当前无人待处决'}</div>${v?`<p>正在对${name(v.target)}投票，请在圆桌上依次记票。</p>`:`<label>提名者<select id="nom">${opts(p=>p.alive)}</select></label><label>被提名者<select id="target">${opts()}</select></label><button id="nominate">开始提名</button>${slayer?`<hr><h3>猎手公开开枪</h3><label>宣称者<select id="shooter">${opts(p=>p.alive)}</select></label><label>目标<select id="shot">${opts()}</select></label><label><input id="recluse" type="checkbox"> 隐士此次识别为恶魔</label><button id="shoot">结算开枪</button>`:''}${artist?`<hr><h3>艺术家 · 私下问答</h3>${abilityActorControl('artistActor',S.players.filter(p=>p.alive&&apparentAbility(p,'artist')&&!abilityUsed(p,'artist')),'当前没有待使用的艺术家问答')}<label>玩家的问题<textarea id="artistQuestion"></textarea></label><label>真实答案（仅说书人）<select id="artistTruth"><option value="yes">是</option><option value="no">否</option><option value="unknown">不知道</option></select></label><label>提供的答案<select id="artistAnswer"></select></label><button id="artistSend">确认告知并消耗能力</button>`:''}<hr><button class="primary" id="endday">结束白天，处理处决</button>`}<h3>今日提名</h3>${S.nominations.map(n=>`<p>${name(n.actor)} → ${name(n.target)}：${n.total}票</p>`).join('')}`;
 $('panel').querySelectorAll('[data-klutz]').forEach(b=>b.onclick=()=>act(()=>resolveKlutz(S.pending.find(q=>q.id===b.dataset.klutz),S.players.find(p=>p.id===$('klutz-'+b.dataset.klutz).value))));
 if(v)return;
 $('nominate').onclick=()=>act(()=>extraNominate($('nom').value,$('target').value));$('endday').onclick=()=>act(extraEndDay);
 if(slayer)$('shoot').onclick=()=>act(()=>extraShoot(S.players.find(p=>p.id===$('shooter').value),S.players.find(p=>p.id===$('shot').value),$('recluse').checked));
 if(artist){const update=()=>{const p=S.players.find(p=>p.id===$('artistActor').value);$('artistAnswer').innerHTML=p?artistChoices(p,$('artistTruth').value).map(x=>`<option value="${x}">${{yes:'是',no:'否',unknown:'不知道'}[x]}</option>`).join(''):'';$('artistSend').disabled=!p;};$('artistTruth').onchange=update;$('artistActor').onchange=update;update();$('artistSend').onclick=()=>act(()=>extraArtist(S.players.find(p=>p.id===$('artistActor').value),$('artistQuestion').value,$('artistTruth').value,$('artistAnswer').value));}
}
