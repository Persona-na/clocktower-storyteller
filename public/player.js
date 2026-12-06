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
  const invite=location.hash.slice(1);
  try{
    if(invite){if(invite.startsWith('room=')){
      // A returning member can reopen the shared link even after the game starts.
      try{await roomRequest('/api/lobby',{action:'join',invite:invite.slice(5)});}
      catch(err){const current=await roomRequest('/api/player').catch(()=>null);if(!current || current.waiting)throw err;}
    }else await roomRequest('/api/join',{invite});history.replaceState(null,'','/player');}
  }catch(err){status(err.message);return;}
  let lastBoard,lastMail,ready=false,sending=false;
  el('toggleReady').onclick=async()=>{
    if(sending)return;sending=true;el('toggleReady').disabled=true;
    try{showWaiting(await roomRequest('/api/lobby',{action:'ready',ready:!ready}));}
    catch(err){status(err.message);}finally{sending=false;el('toggleReady').disabled=false;}
  };
  function showWaiting(data){
    ready=data.members[data.seat-1].ready;
    el('waiting').hidden=false;el('seat').hidden=el('chat').hidden=true;
    el('heading').textContent='候场圆桌';el('mySeat').textContent='你是 '+data.seat+' 号';
    el('readyCount').textContent=data.members.filter(m=>m.ready).length+' / '+data.members.length+' 人已准备';
    el('toggleReady').textContent=ready?'取消准备':'准备';status('');
  }
  async function refresh(){
    try{
      const data=await roomRequest('/api/player');
      if(data.waiting){if(!sending)showWaiting(data);setTimeout(refresh,2000);return;}
      el('waiting').hidden=true;
      el('heading').textContent=data.seat+' 号座位';
      el('identity').textContent=data.card?.name||'等待说书人分发身份';
      el('rule').textContent=data.card?.rule||'';
      const art=el('art');art.hidden=!data.card?.portrait;
      if(data.card?.portrait && art.getAttribute('src')!==data.card.portrait)art.src=data.card.portrait;
      el('phase').textContent=data.phase==='ended'?['对局已结束',data.result].filter(Boolean).join(' · '):'第 '+data.round+' 轮 · '+({day:'白天',night:'夜晚'}[data.phase]||'对局');
      const board=JSON.stringify(data.board),mail=JSON.stringify(data.messages);
      if(board!==lastBoard){lastBoard=board;el('roleList').replaceChildren(...data.board.map(c=>{const p=document.createElement('p');p.textContent=c.name+' · '+c.rule;return p;}));}
      if(mail!==lastMail){lastMail=mail;showRoomMail(el('mail'),data.messages);}el('seat').hidden=el('chat').hidden=false;status('');
    }catch(err){
      status(err.message);
      if([403,409].includes(err.status)){el('waiting').hidden=el('seat').hidden=el('chat').hidden=true;return;}
    }
    setTimeout(refresh,3000);
  }
  el('reply').onsubmit=async e=>{
    e.preventDefault();const btn=e.submitter;btn.disabled=true;
    try{await roomRequest('/api/player',{action:'message',text:el('message').value});el('message').value='';status('已发送');}
    catch(err){status(err.message);}finally{btn.disabled=false;}
  };
  refresh();
})();
