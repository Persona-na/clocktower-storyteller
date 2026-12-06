const SWORD_POTIONS = {
  "repeat": {
    "name": "全员复读露",
    "timing": "提名后 · 第一票前",
    "text": "公开使用。你率先投票，其他存活玩家必须跟你投相同的票。死者自行决定是否使用死亡票。"
  },
  "revive": {
    "name": "死者苏打",
    "timing": "白天 · 提名投票之外",
    "text": "公开选择一名死者。他以当前角色和阵营复活，已用过的一次性能力不会恢复。"
  },
  "reroll": {
    "name": "单抽转职液",
    "timing": "任意时刻 · 两次行动之间",
    "text": "你随机变成另一名镇民。新角色不会与在场角色或恶魔得到的善良伪装重复。你会私下得知新身份。"
  },
  "toxic": {
    "name": "全村吃席汤",
    "timing": "白天 · 两次行动之间",
    "text": "公开使用。所有玩家立即中毒，直到下一个黎明。即使你随后中毒、死亡或失去能力，药效仍会持续。"
  }
};

function potionMarkup(id){
 const card=SWORD_POTIONS[id],url='potions/'+id+'.png';
 return '<img class="potion-card" src="'+url+'" alt="'+card.name+'"><p>'+esc(card.timing)+' · 限用一次<br>'+esc(card.text)+'</p><button type="button" data-copy-potion="'+id+'">复制药剂卡图片</button> <a download="'+card.name+'.png" href="'+url+'">保存 PNG</a>';
}
function wirePotionCopies(container,status){
 const report=message=>{if(status)status.textContent=message;else toast(message)};
 for(const b of container.querySelectorAll('[data-copy-potion]'))b.onclick=async()=>{
  const url='potions/'+b.dataset.copyPotion+'.png';
  try{await copyCardPNG(fetchCardPNG(url));report('已复制「'+SWORD_POTIONS[b.dataset.copyPotion].name+'」图片，可粘贴给玩家')}
  catch{report('复制图片失败，可使用「保存 PNG」后发送')}
 };
}
function potionGrantPanel(t){
 const panel=$('panel');
 panel.innerHTML='<h2>'+esc(swordHeading(t))+' · 获得药剂</h2><label>选择药剂<select id="swPotion">'+Object.entries(SWORD_POTIONS).map(([k,c])=>'<option value="'+k+'">'+c.name+'</option>').join('')+'<option value="custom">自定义药水</option></select></label><div id="potionPreview"></div><button class="primary" id="grantPotion">确认发放</button>';
 const picker=$('swPotion');
 function preview(){
  $('potionPreview').innerHTML=picker.value==='custom'?'<label>药水能力<textarea id="swNote"></textarea></label>':potionMarkup(picker.value);
  wirePotionCopies(panel);
 }
 picker.onchange=preview;preview();
 $('grantPotion').onclick=()=>act(()=>{
  const card=SWORD_POTIONS[picker.value],note=card?card.name+' · '+card.timing+'。'+card.text:$('swNote').value;
  swordResolve(t,[],0,note,false);
  if(card){t.p.potionId=picker.value;event('potion_granted',{player:t.p.id,potion:picker.value})}
 });
}
function showGrantedPotions(){
 const panel=$('panel');
 for(const p of S.players.filter(p=>SWORD_POTIONS[p.potionId])){
  const d=document.createElement('details');d.innerHTML='<summary>'+name(p.id)+' · '+SWORD_POTIONS[p.potionId].name+'药剂卡</summary>'+potionMarkup(p.potionId);
  panel.append(d);wirePotionCopies(d);
 }
}
function potionAvailable(p){
 if(!p.alive||p.apothecaryResolved||p.potionIneffective||!activeAbility(p,'apothecary')||S.phase==='ended')return false;
 const v=S.currentVote;
 switch(p.potionId){
 case 'repeat':return S.phase==='day'&&v&&!v.votes.length&&!v.potionFirst;
 case 'revive':return S.phase==='day'&&!v&&S.players.some(q=>!q.alive);
 case 'toxic':return S.phase==='day'&&!v;
 case 'reroll':return !v;
 default:return false;
 }
}
function useSwordPotion(p){
 if(!potionAvailable(p))throw Error('当前不能使用这瓶药剂');
 const id=p.potionId;
 if(id==='repeat')S.currentVote.potionFirst=p.id;
 if(id==='revive'){
  const q=swordPick('复活哪位玩家？',S.players.filter(q=>!q.alive));
  q.alive=true;q.vote=true;delete q.diedNight;
  event('player_revived',{player:q.id,source:p.id});pendingResult={title:'公开播报',body:name(q.id)+'复活了。',copyText:name(q.id)+'复活了。'};
 }
 if(id==='toxic')S.globalPoisonDawn=S.round+1;
 if(id==='reroll'){
  const pool=SCRIPTS.sword.roles.filter(r=>R[r][1]==='t'&&r!=='apothecary'&&!S.players.some(q=>q.role===r)&&!S.bluffs.includes(r));
  if(!pool.length)throw Error('没有合法的未在场镇民');
  const r=shuffle(pool)[0],old=p.role;
  Object.assign(p,{role:r,shown:r,gained:null,used:false,gainedUsed:false});
  if(['hostess','arcanist'].includes(r))swordQueue(p,r,S.round+(S.phase==='day'?1:0));
  event('character_changed',{player:p.id,from:old,to:r,alignment:p.alignment});
  const text='你现在是'+R[r][0]+'。'+SWORD_ROLES[r][2];
  event('information_delivered',{recipient:p.id,content:text});pendingResult={title:'私下通知'+name(p.id),body:text,copyText:text};
 }
 p.apothecaryResolved=true;event('potion_used',{player:p.id,potion:id});swordRefresh();swordCheck();
}

function openPotionCards(){
 const dialog=$('potionCardsDialog'),picker=$('potionCardsSelect'),preview=$('potionCardsPreview'),status=$('potionCardsStatus');
 const holders=S?.script==='sword'?S.players.filter(p=>Object.hasOwn(SWORD_POTIONS,p.potionId)):[];
 picker.replaceChildren(...Object.entries(SWORD_POTIONS).map(([id,card])=>{
  const seats=holders.filter(p=>p.potionId===id).map(p=>p.seat+'号');
  return new Option(card.name+(seats.length?' · 已发给'+seats.join('、'):''),id);
 }));
 picker.value=holders[0]?.potionId||'repeat';
 function update(){
  preview.innerHTML=potionMarkup(picker.value);status.textContent='';
  wirePotionCopies(preview,status);
 }
 picker.onchange=update;update();
 $('potionCardsClose').onclick=()=>dialog.close();
 dialog.showModal();
}
