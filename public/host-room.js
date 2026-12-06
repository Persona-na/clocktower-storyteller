if(location.pathname==='/host' && !new URLSearchParams(location.search).has('tutorial')){
  const panel=document.createElement('dialog');panel.className='room-panel';
  panel.innerHTML='<div class="bar"><h2>玩家通信</h2><button data-close>关闭</button></div><label>接收座位<select></select></label><button data-invite>生成新邀请</button><button data-card>发送所见身份卡</button><input hidden readonly aria-label="座位邀请链接"><div data-mail></div><label>给该座位的消息<textarea maxlength="2000"></textarea></label><button data-send>发送私信</button><p role="status"></p>';
  document.body.append(panel);
  const find=q=>panel.querySelector(q),select=find('select'),invite=find('input'),draft=find('textarea'),notice=find('[role=status]');
  const button=document.createElement('button');button.textContent='玩家通信';document.querySelector('header').append(button);
  let game, timer;
  const fields=()=>({game,seat:Number(select.value)});
  async function refresh(){
    const seat=select.value;
    try{const result=await roomRequest('/api/room?seat='+seat);if(seat===select.value&&panel.open)showRoomMail(find('[data-mail]'),result.messages);}
    catch(err){notice.textContent=err.message;}
  }
  button.onclick=()=>{
    if(!S?.players?.length)return toast('请先创建对局');
    game=S.startedSeq;select.replaceChildren(...S.players.map(p=>new Option(p.seat+' 号',p.seat)));
    invite.hidden=true;draft.value='';notice.textContent='';panel.showModal();refresh();timer=setInterval(refresh,3000);
  };
  select.onchange=()=>{invite.hidden=true;draft.value='';notice.textContent='';find('[data-mail]').replaceChildren();refresh();};
  panel.onclose=()=>clearInterval(timer);find('[data-close]').onclick=()=>panel.close();
  async function send(action,extra={}){
    return roomRequest('/api/room',{...fields(),action,...extra});
  }
  find('[data-invite]').onclick=async()=>{
    const seat=select.value;
    try{const result=await send('invite');if(select.value!==seat)return;invite.hidden=false;invite.value=location.origin+'/player#'+result.invite;invite.select();
      notice.textContent='请将此一次性链接发给 '+seat+' 号。该座位之前的链接和登录已失效。';
    }catch(err){notice.textContent=err.message;}
  };
  find('[data-card]').onclick=async()=>{
    try{
      const p=S.players.find(p=>p.seat===Number(select.value));
      const role=['drunk','marionette','lunatic'].includes(p.role)?p.shown:p.role;
      if(!role||(['drunk','marionette','lunatic'].includes(p.role)&&role===p.role))throw Error('请先设定可分发的所见身份');
      const existing=typeof initialCard==='function'&&CARD_SCRIPTS.has(scriptId())?initialCard(scriptId(),p):null;
      const name=existing?.name||R[role][0], rule=existing?.rule||SCRIPTS[scriptId()].playerRules?.[role]?.text||PLAYER_RULES.roles[role]?.text||R[role][2];
      if(typeof rule!=='string'||!rule)throw Error('缺少该角色的公开技能说明');
      await send('card',{name,rule,portrait:existing?.portrait||portraitForRole(role,scriptId())});notice.textContent='身份卡已发送给 '+p.seat+' 号';
    }catch(err){notice.textContent=err.message;}
  };
  find('[data-send]').onclick=async e=>{
    const b=e.currentTarget;b.disabled=true;
    try{await send('message',{text:draft.value});draft.value='';await refresh();notice.textContent='已发送';}
    catch(err){notice.textContent=err.message;}finally{b.disabled=false;}
  };
}
