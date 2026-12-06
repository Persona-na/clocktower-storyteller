(async()=>{
  const el=id=>document.getElementById(id);
  const status=message=>{el('status').textContent=message;};
  if(location.pathname==='/')return;
  el('landing').hidden=true;
  if(location.pathname!=='/player'){
    el('login').hidden=false;
    const access=new URLSearchParams(location.hash.slice(1)).get('access');
    if(access){
      status('正在进入说书人后台…');
      try{await roomRequest('/api/login',{access});location.reload();}
      catch(err){status(err.message);}
    }
    return;
  }
  const refreshButton=el('refreshPlayer');
  refreshButton.hidden=false;refreshButton.onclick=()=>location.reload();
  const invite=location.hash.slice(1);
  try{
    if(invite){if(invite.startsWith('room=')){
      await roomRequest('/api/lobby',{action:'join',invite:invite.slice(5)});
    }else await roomRequest('/api/join',{invite});history.replaceState(null,'','/player');}
  }catch(err){status(err.message);return;}
  const feedback=el('feedbackDialog'),feedbackText=el('feedbackText'),sendFeedback=el('sendFeedback');
  el('openFeedback').onclick=()=>{
    el('feedbackSaved').hidden=true;el('feedbackError').textContent='';feedback.showModal();
  };
  el('closeFeedback').onclick=()=>feedback.close();
  feedback.oncancel=e=>{if(sendFeedback.disabled)e.preventDefault();};
  el('feedbackForm').onsubmit=async e=>{
    e.preventDefault();
    if(sendFeedback.disabled)return;
    const text=feedbackText.value.trim();
    if(!text){el('feedbackError').textContent='请填写反馈内容';feedbackText.focus();return;}
    sendFeedback.disabled=el('closeFeedback').disabled=feedbackText.readOnly=true;
    try{
      await roomRequest('/api/feedback',{text});
      feedbackText.value='';feedback.close();el('feedbackSaved').hidden=false;

    }catch(error){el('feedbackError').textContent=error.message;}
    finally{sendFeedback.disabled=el('closeFeedback').disabled=feedbackText.readOnly=false;}
  };
  const actionDialog=el('playerActionDialog'),openActions=el('openActions');
  let previousRequired=new Set(),submittedScope=null;
  openActions.onclick=()=>actionDialog.showModal();
  el('closeActions').onclick=()=>actionDialog.close();
  const drawActions=playerActionControls(async body=>{
    await roomRequest('/api/player',body);
    submittedScope=body.scope;
    await refresh();
  });
  function updateActions(data){
    const actions=data.actions||[];
    const required=actions.filter(f=>!['nominate','damsel'].includes(f.id));
    const next=new Set(required.map(f=>f.scope));
    const fresh=required.some(f=>!previousRequired.has(f.scope));
    const available=actions.length>0||data.allowQuestion;
    el('reply').hidden=!data.allowQuestion;
    openActions.hidden=!available;
    const ordered=[...required.filter(f=>f.id==='vote'),...required.filter(f=>f.id!=='vote'),
      ...actions.filter(f=>!next.has(f.scope))];
    drawActions(ordered,data.game);
    if(!available||(previousRequired.size&&!next.size)||(submittedScope&&!required.some(f=>f.scope!==submittedScope))){
      if(actionDialog.open)actionDialog.close();
    }else if(fresh&&!actionDialog.open)actionDialog.showModal();
    previousRequired=next;submittedScope=null;
  }
  let lastPublic,lastBoard,lastMail,game,timer,loading=false,ready=false,sending=false;
  let seatKey='',ownName='',lastSeats='',draft=false,saving=false;
  const nickname=el('nickname');
  nickname.oninput=()=>{draft=true;el('renameStatus').textContent='';};
  function drawTable(data){
    const key=JSON.stringify([data.seat,data.members]);
    const mine=data.members.find(m=>m.seat===data.seat);
    if(!mine)return;
    el('openFeedback').hidden=false;
    seatKey=data.waiting?'waiting':data.game;
    ownName=mine.nickname||'';
    if(!draft&&!saving)nickname.value=ownName;
    el('publicTable').hidden=false;
    el('seatLegend').hidden=!data.members.some(m=>typeof m.ghostVote==='boolean');
    if(lastSeats===key)return;
    lastSeats=key;
    el('publicSeats').replaceChildren(...data.members.map(({seat,nickname,ghostVote},i)=>{
      const node=document.createElement('li'),number=document.createElement('b'),label=document.createElement('span');
      const angle=i*2*Math.PI/data.members.length;
      node.style.left=(50+40*Math.sin(angle))+'%';node.style.top=(50-40*Math.cos(angle))+'%';
      number.textContent=seat;label.textContent=nickname||'';
      if(seat===data.seat){node.className='my-place';number.textContent+='·我';}
      node.setAttribute('aria-label',seat+'号 '+(nickname||'')+(seat===data.seat?'（我）':''));
      if(typeof ghostVote==='boolean'){
        node.classList.add('fallen');
        const token=document.createElement('i');
        token.className='ghost-token'+(ghostVote?'':' spent');token.setAttribute('aria-hidden','true');
        node.append(token);node.title=ghostVote?'已死亡，死亡票可用':'已死亡，死亡票已用';
        node.setAttribute('aria-label',node.getAttribute('aria-label')+'，'+node.title);
      }
      node.append(number,label);return node;
    }));
  }
  el('rename').onsubmit=async e=>{
    e.preventDefault();if(saving)return;
    const value=nickname.value.trim(),waiting=seatKey==='waiting';
    saving=true;e.submitter.disabled=true;
    try{
      await roomRequest(waiting?'/api/lobby':'/api/player',{action:'nickname',nickname:value,...(waiting?{}:{game:seatKey})});
      if(nickname.value.trim()===value){draft=false;nickname.value=value;}
      el('renameStatus').textContent='昵称已保存';await refresh();
    }catch(err){el('renameStatus').textContent=err.message;}
    finally{saving=false;e.submitter.disabled=false;}
  };
  const dialog=el('scriptBoard'),openBoard=el('openBoard');
  openBoard.onclick=()=>dialog.showModal();
  el('closeBoard').onclick=()=>dialog.close();
  function hideBoard(){
    if(dialog.open)dialog.close();
    updateActions({});
    openBoard.hidden=true;el('nightTurn').hidden=true;el('tableFeed').hidden=true;lastPublic=undefined;
    lastBoard=undefined;
  }
  function renderBoard(data){
    const key=JSON.stringify([data.boardGuide,data.board]);
    if(key===lastBoard)return;
    const list=el('roleList'),guide=data.boardGuide;
    const item=(tag,text)=>{
      const node=document.createElement(tag);node.textContent=text;return node;
    };
    list.replaceChildren();
    el('boardTitle').textContent=(guide?.name||'本局')+' · 角色板';
    for(const [type,label] of Object.entries({t:'镇民',o:'外来者',m:'爪牙',d:'恶魔'})){
      const group=data.board.filter(role=>role.type===type);
      if(!group.length)continue;
      list.append(item('h3',label));
      for(const role of group)list.append(item('strong',role.name),item('p',role.rule));
    }
    for(const [index,[label,text]] of (guide?.notes||[]).entries()){
      if(index===2)list.append(item('h2','剧本附加规则'));
      list.append(item('h3',label),item('p',text));
    }
    list.scrollTop=0;
    openBoard.hidden=false;lastBoard=key;
  }
  refreshButton.onclick=()=>refresh(true);
  el('toggleReady').onclick=async()=>{
    if(sending)return;sending=true;el('toggleReady').disabled=true;
    try{showWaiting(await roomRequest('/api/lobby',{action:'ready',ready:!ready}));}
    catch(err){status(err.message);}finally{sending=false;el('toggleReady').disabled=false;}
  };
  function showWaiting(data){
    hideBoard();drawTable(data);
    ready=data.members[data.seat-1].ready;
    el('waiting').hidden=false;el('seat').hidden=el('chat').hidden=true;
    el('heading').textContent='候场圆桌';el('mySeat').textContent='你是 '+data.seat+' 号';
    el('readyCount').textContent=data.members.filter(m=>m.ready).length+' / '+data.members.length+' 人已准备';
    el('toggleReady').textContent=ready?'取消准备':'准备';status('');
  }
  async function refresh(manual=false){
    if(loading)return;
    clearTimeout(timer);loading=true;refreshButton.disabled=true;
    let delay=3000;

    try{
      const data=await roomRequest('/api/player');
      if(data.waiting){if(!sending)showWaiting(data);delay=2000;game=undefined;if(manual)status('已刷新');return;}
      if(game!==data.game){hideBoard();el('message').value='';game=data.game;}
      drawTable(data);el('waiting').hidden=true;
      el('heading').textContent=data.seat+' 号座位';
      el('identity').textContent=data.card?.name||'等待说书人分发身份';
      el('rule').textContent=data.card?.rule||'';
      const art=el('art');art.hidden=!data.card?.portrait;
      if(data.card?.portrait && art.getAttribute('src')!==data.card.portrait)art.src=data.card.portrait;
      el('phase').textContent=data.phase==='ended'?['对局已结束',data.result].filter(Boolean).join(' · '):'第 '+data.round+' 轮 · '+({day:'白天',night:'夜晚'}[data.phase]||'对局');
      if(data.nominationStatus)el('phase').textContent+=' · '+data.nominationStatus;
      const actions=data.actions||[],night=data.phase==='night';
      const turn=actions.find(f=>f.kind==='night');
      el('nightTurn').hidden=!night;
      if(night){
        delay=1200;
        el('nightTurnTitle').textContent=turn?'轮到你行动':data.nightSubmitted?'选择已提交，等待结算':'请等待夜间通知';
      }
      updateActions(data);
      renderBoard(data);
      const events=data.publicEvents||[],eventKey=JSON.stringify(events);
      if(lastPublic!==eventKey){
        el('tableEvents').replaceChildren(...events.map(e=>{
          const p=document.createElement('p');p.textContent='第 '+e.round+' 轮 · '+e.text;return p;
        }));
        el('tableFeed').hidden=!events.length;
        lastPublic=eventKey;
      }
      const mail=JSON.stringify(data.messages);
      if(mail!==lastMail){lastMail=mail;showRoomMail(el('mail'),data.messages.filter(m=>m.sender!=='公开播报'));}el('seat').hidden=el('chat').hidden=false;status(manual?'已刷新':'');
    }catch(err){
      status(err.message);
      if([403,409].includes(err.status)){hideBoard();feedback.close();el('openFeedback').hidden=true;el('publicTable').hidden=true;el('waiting').hidden=el('seat').hidden=el('chat').hidden=true;el('heading').textContent='当前未入座';delay=0;return;}
    }finally{loading=false;refreshButton.disabled=false;if(delay)timer=setTimeout(refresh,delay);}

  }
  el('reply').onsubmit=async e=>{
    e.preventDefault();const btn=e.submitter;btn.disabled=true;
    try{await roomRequest('/api/player',{action:'message',game,text:el('message').value});el('message').value='';status('已发送');}
    catch(err){status(err.message);}finally{btn.disabled=false;}
  };
  refresh();
})();
