const VOYAGER_QUESTS={
 'death-return':['死亡回归','第三夜前，至少一次对善良玩家投赞成票，并由该次提名最终处决该玩家。完成当晚你会获知成功。失败时，第三天黎明随机处决一名存活善良玩家。'],
 'false-hero':['真假勇者','直到第三夜开始，疯狂地使他人相信你是勇者。失败时你被处决，一名随机存活邪恶玩家会获知：其存活时投的赞成票，仅在该提名最终导致处决时计为两票。'],
 'second-playthrough':['二周目攻略','第四夜前，亲自提名过一名被识别为恶魔的玩家。第四天结算。失败时，恶魔得知一名随机在场善良玩家的座位与角色。']
};
function questGrant(t){
 const panel=$('panel');
 panel.innerHTML='<h2>'+esc(swordHeading(t))+'</h2><label>选择穿越任务<select id="questPick">'+Object.entries(VOYAGER_QUESTS).map(([k,v])=>'<option value="'+k+'">'+v[0]+'</option>').join('')+'<option value="custom">自定义任务</option></select></label><div id="questPreview"></div><button id="questGrant" class="primary">确认发放</button>';
 const picker=$('questPick');
 async function preview(){
  const key=picker.value,card=VOYAGER_QUESTS[key],box=$('questPreview');
  if(!card){box.innerHTML='<label>任务及失败后果<textarea id="questNote"></textarea></label>';return}
  box.innerHTML='<p>'+esc(card[1])+'</p>';
  if(location.pathname==='/host'){const img=new Image();img.className='potion-card';img.src='voyager-quests/'+key+'.png';box.append(img);return;}
  try{
   const blob=await drawInitialCard({script:SCRIPTS.sword.name,type:'o',badge:'任务卡',section:'穿越任务',seat:t.p.seat,name:card[0],rule:card[1],portrait:'voyager-quests/art/'+key+'.png',wide:true});
   if(!box.isConnected||picker.value!==key)return;
   const reader=new FileReader();reader.onload=()=>{
    if(!box.isConnected||picker.value!==key)return;
    box.innerHTML='<img class="potion-card" alt="穿越者任务卡"><button>复制任务卡</button> <a>保存 PNG</a>';
    box.querySelector('img').src=reader.result;
    box.querySelector('a').href=reader.result;box.querySelector('a').download=card[0]+'.png';
    box.querySelector('button').onclick=()=>copyCardPNG(Promise.resolve(blob)).catch(()=>toast('请使用保存 PNG'));
   };reader.readAsDataURL(blob);
  }catch(e){if(box.isConnected&&picker.value===key)box.append(' 卡图读取失败：'+e.message)}
 }
 picker.onchange=preview;preview();
 $('questGrant').onclick=()=>act(()=>{
  const key=picker.value,card=VOYAGER_QUESTS[key];
  swordResolve(t,[],0,card?card.join(' · '):$('questNote').value,false);
  if(card){t.p.questId=key;t.p.voyagerResolved=false;event('quest_assigned',{player:t.p.id,quest:key})}
 });
}
function questDue(p){
 if(!p.questId||p.voyagerResolved)return false;
 if(S.phase==='night')return p.questId==='death-return'&&p.questNotifyNight===S.round;
 return S.phase==='day'&&(p.questId==='death-return'&&S.round>=3||p.questId==='second-playthrough'&&S.round>=4);
}
function questResolve(p,broken=false){
 if(p.voyagerResolved||(!broken&&!questDue(p)))throw Error('当前没有待结算任务');
 if(broken&&(p.questId!=='false-hero'||S.phase!=='day'||S.round>=3))throw Error('已超过疯狂裁定期限');
 const success=!broken&&(p.questId==='death-return'?!!p.questNotifyNight:!!p.questNominated);
 p.voyagerResolved=true;
 event('quest_resolved',{player:p.id,quest:p.questId,success});
 const pick=xs=>xs[Math.floor(Math.random()*xs.length)];
 function tell(q,text){
  if(!q)return;
  event('information_delivered',{recipient:q.id,ability:'voyager',content:text});
  pendingResult={title:name(q.id)+' · 私下通知',body:name(q.id)+'（私发）：'+text,copyText:text};
 }
 if(success){if(p.questId==='death-return')tell(p,'你已完成穿越者任务。');return}
 if(p.questId==='second-playthrough'){
  const q=pick(S.players.filter(swordReadsGood)),d=S.players.find(x=>isDemon(x)&&x.alive)||S.players.find(isDemon);
  if(q)tell(d,name(q.id)+'的角色是'+R[swordApparentRole(q)][0]+'。');return;
 }
 let target=p;
 if(broken){
  const q=pick(swordLive().filter(x=>!swordReadsGood(x)));
  if(q){q.questDouble=true;tell(q,'从现在起，你存活时投出的赞成票，在该提名最终导致处决时计为两票。')}
 }else target=pick(swordLive().filter(swordReadsGood));
 if(target){S.currentVote=null;execute(target);toNight()}
}
function questTasksPanel(t){
 const p=t.p;
 $('panel').innerHTML='<h2>'+esc(name(p.id))+' · 死亡回归</h2><p>请私下告知：你已完成穿越者任务。</p><button id="questNotify">确认结算</button>';
 $('questNotify').onclick=()=>act(()=>questResolve(p));
}
function questFinalLeader(nominations){
 const weighted=nominations.map(n=>({...n,total:n.total+n.votes.filter(v=>v.questBonus).length}));
 const leader=list=>{
  const max=Math.max(0,...list.map(n=>n.total)),top=list.filter(n=>n.total===max);
  return top.length===1&&max>=top[0].threshold?top[0]:null;
 };
 return leader(weighted)||leader(nominations);
}
function questVoteExecution(n){
 const target=swordPlayer(n.target);
 for(const p of S.players){
  if(p.questId==='death-return'&&!p.voyagerResolved&&!p.questNotifyNight&&S.round<3&&swordReadsGood(target)&&n.votes.some(v=>v.yes&&v.player===p.id))p.questNotifyNight=S.round+1;
 }
 const raw=S.nominations.find(v=>v.id===n.id)?.total;
 if(n.total>raw)event('quest_vote_applied',{nomination:n.id,target:n.target,total:n.total,publicTotal:raw});
 execute(target);toNight();
}
