
function swordHeading(t){return name(t.p.id)+' · '+({minioninfo:'爪牙互认',demoninfo:'恶魔初始信息'}[t.r]||R[t.r][0]);}
function swordNightPanel(t){
 if(t.questNotice)return questTasksPanel(t);
 if(t.r==="voyager")return questGrant(t);
 if(t.r==="apothecary")return potionGrantPanel(t);
 const {r,p}=t,[min,max]=swordTargetRange(r,p);
 if(r==='berserker'&&location.pathname==='/host'&&S.berserkerOffer?.key===t.key){
  $('panel').innerHTML='<h2>'+esc(swordHeading(t))+'</h2><p>已告知'+esc(R[S.berserkerOffer.role][0])+'，等待玩家决定是否让他死亡。</p><select id="berserkerDecision" disabled><option value="">等待玩家</option><option value="yes">是</option><option value="no">否</option></select><button id="swResolve" disabled>确认并结算</button>';
  $('swResolve').onclick=()=>act(()=>{
   const choice=$('berserkerDecision').value;
   if(!['yes','no'].includes(choice))throw Error('等待狂战士决定');
   swordResolve(t,[],0,'',false,choice);
  });
  return;
 }
 const hint=r==='hexmage'?'结算首次提名锁定的 '+name(t.target)+'。无需唤醒黑魔法师。':r==='sacrifice'?'向恶魔展示魔典；恶魔可以放弃。':SWORD_ROLES[r]?.[2]||'仅向该玩家展示其私密信息。';
 const field=['voyager','apothecary'].includes(r);
 $('panel').innerHTML='<small>第 '+S.round+' 夜 · 说书人</small><h2>'+esc(swordHeading(t))+'</h2><p>'+esc(hint)+'</p>'+
 (poison(p)?'<p class="notice">当前醉酒或中毒。</p>':'')+
 (max?'<label>目标座位（'+(min===max?min:min+' 至 '+max)+' 人）<input id="swSeats" placeholder="例如 2,5"></label>':'')+
 (field?'<label>'+ (r==='voyager'?'任务及失败后果':'一次性药水能力')+'<textarea id="swNote"></textarea></label>':'')+
 '<div id="swChoices"></div><button id="swResolve" class="primary">确认执行</button>'+
 (['seamstress','sacrifice'].includes(r)?'<button id="swPass">本夜放弃</button>':'');
 if(max)$('swSeats').value=targets.map(id=>swordPlayer(id)?.seat).join(',');
 function ids(){
  if(!max)return [];
  const s=$('swSeats').value.trim(),nums=s?s.split(/[,，、\s]+/):[];
  return parseSeats(s,S.players,nums.length,p);
 }
 function update(){
  try{
   const selected=ids(),ps=swordTargets(t,selected);targets=selected;
   const options=swordInfo(t,ps);
   $('swChoices').innerHTML=options.length?'<label>可私发的信息<select id="swInfo">'+options.map((o,i)=>'<option value="'+i+'">'+esc(o.text)+'</option>').join('')+'</select></label><pre id="swPreview"></pre><button id="swCopy">复制给玩家</button>':r==='berserker'?'<p>无可识别的爪牙角色。</p>':field?'<button id="swCopy">复制给玩家</button>':'';
   const message=()=>field?$('swNote').value:options[Number($('swInfo').value)].text;
   if($('swInfo')){const preview=()=>$('swPreview').textContent=message();$('swInfo').onchange=preview;preview();}
   if($('swCopy'))$('swCopy').onclick=()=>{const txt=message();if(txt)navigator.clipboard.writeText(txt).catch(()=>showResult('玩家消息',txt,txt));};
   $('swResolve').disabled=false;
  }catch(e){$('swChoices').textContent=e.message;$('swResolve').disabled=true}
 }
 if(max)$('swSeats').oninput=update;update();
 $('swResolve').onclick=()=>act(()=>{
  const index=Number($('swInfo')?.value||0);
  if(r==='berserker'&&location.pathname==='/host'){
   const info=swordInfo(t,[])[index];
   if(info){
    S.berserkerOffer={key:t.key,role:info.data};
    event('information_delivered',{recipient:p.id,ability:r,content:info.text});
    return;
   }
  }
  swordResolve(t,ids(),index,$('swNote')?.value,false);
 });
 if($('swPass'))$('swPass').onclick=()=>act(()=>swordResolve(t,[],0,'',true));
}
function swordCustom(p,r){
 const potion=r==='apothecary',written=p[r+'Text'];
 if(!written||p[r+'Resolved'])throw Error('没有待结算的任务或药水');
 if(potion&&(!activeAbility(p,r)||p.potionIneffective))throw Error('当前没有有效的药水能力');
 const note=swordText('原约定：'+written+'\n填写实际结果');
 const choice=swordSelect('场上效果',['记录结果','造成死亡','造成中毒','造成醉酒'].map(label=>({label}))).label;
 if(choice==='造成死亡')swordDie(swordPick('选择目标',swordLive()),r);
 if(['造成中毒','造成醉酒'].includes(choice)){
  const target=swordPick('选择目标',S.players),until=Number(swordText('持续至第几轮结束（本轮为 '+S.round+'）'));
  if(!Number.isInteger(until)||until<S.round)throw Error('请输入有效轮次');
  p.potionState={target:target.id,kind:choice==='造成中毒'?'poison':'drunk',until};
 }
 p[r+'Resolved']=true;event('ability_resolved',{actor:p.id,ability:r,note});swordRefresh();swordCheck();
}
function swordDayPanel(){
 const due=S.players.find(questDue);
 if(due){
  $('panel').innerHTML='<h2>'+esc(VOYAGER_QUESTS[due.questId][0])+' · 黎明结算</h2><button id="questDue">结算任务</button>';
  $('questDue').onclick=()=>act(()=>questResolve(due));return;
 }
 const v=S.currentVote,leader=questFinalLeader(S.nominations),publicLead=dayLeader();
 $('panel').innerHTML='<h2>日间提名与行动</h2><p>'+(publicLead?'当前待处决：'+name(publicLead.target):'当前无人待处决')+'</p>'+
 (v?'<p>正在对'+name(v.target)+'投票，按座次依次投票。</p>':'<label>提名者<select id="nom">'+opts(p=>p.alive)+'</select></label><label>被提名者<select id="target">'+opts()+'</select></label><button id="nominate">开始提名</button><button id="endday">结束白天</button>')+
 '<div id="swActions"></div>';
 if(!v){
  $('nominate').onclick=()=>act(()=>nominate($('nom').value,$('target').value));
  $('endday').onclick=()=>act(()=>{if(!confirm(leader?'处决'+name(leader.target)+'并结束白天？':'无人被处决，结束白天？'))return;if(leader)questVoteExecution(leader);else toNight()});
 }
 const add=(p,label,fn)=>{const b=document.createElement('button');b.dataset.nightTool='';b.textContent=name(p.id)+' · '+label;b.onclick=()=>act(fn);$('swActions').appendChild(b)};
 for(const p of S.players){
  if(!document.documentElement?.classList?.contains('cloud-host')&&!v&&p.alive&&hasAbility(p,'elementalist')&&!abilityUsed(p,'elementalist')&&swordLive().length<=5)add(p,'元素使公开处决',()=>swordElementalist(p,swordPick('公开选择处决对象',S.players)));
  if(!document.documentElement?.classList?.contains('cloud-host')&&p.alive&&hasAbility(p,'arcanist')&&p.arcPair&&!p.arcGuessed&&S.round===2)add(p,'私下猜测场外角色',()=>swordArcGuess(p,swordSelect('玩家的猜测',p.arcPair.map(k=>({k,label:R[k][0]}))).k));
 }
 swordCustomButtons(add);
}
function swordElementalist(p,q){
 spendAbility(p,'elementalist');event('ability_chosen',{actor:p.id,ability:'elementalist',target:q.id});
 if(valid(p)){S.currentVote=null;execute(q);toNight()}
}
function swordArcGuess(p,k){
 if(!arcanistGuessForm(S,p)||!p.arcPair.includes(k))throw Error('当前不能猜测');
 p.arcGuessed=true;if(valid(p)&&!swordRoleInPlay(k))swordGain(p,k);
 event('ability_resolved',{actor:p.id,ability:'arcanist',guess:k,gained:p.gained||null});swordRefresh();swordCheck();
}
function swordCustomButtons(add){
 for(const p of S.players)for(const r of ['apothecary','voyager'])if(r==='apothecary'&&p.potionId){
  if(!document.documentElement?.classList?.contains('cloud-host')&&potionAvailable(p))add(p,'使用'+SWORD_POTIONS[p.potionId].name,()=>useSwordPotion(p));
 }else if(r==='voyager'&&p.questId){
  if(!p.voyagerResolved&&p.questId==='false-hero'&&S.phase==='day'&&S.round<3)add(p,'裁定破疯并处决',()=>{if(confirm('确认破疯、随机授予邪恶双票并处决穿越者？'))questResolve(p,true)});
 }else if(p[r+'Text']&&!p[r+'Resolved']&&(r!=='apothecary'||activeAbility(p,r)&&!p.potionIneffective))add(p,r==='voyager'?'结算穿越任务':'使用药水',()=>swordCustom(p,r));
}

function swordAppendNightTools(){
 const panel=$('panel');
 swordCustomButtons((p,label,fn)=>{
  const b=document.createElement('button');b.dataset.nightTool='';b.textContent=name(p.id)+' · '+label;b.onclick=()=>act(fn);panel.appendChild(b);
 });
}
