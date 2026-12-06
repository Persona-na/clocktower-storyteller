(async()=>{
  const el=id=>document.getElementById(id);
  const status=message=>{el('status').textContent=message;};
  if(location.pathname==='/')return;
  el('landing').hidden=true;
  if(location.pathname!=='/player'){
    el('login').hidden=false;
    el('signin').onsubmit=async e=>{
      e.preventDefault();
      try{await roomRequest('/api/login',{key:el('key').value});location.replace('/host');}
      catch(err){status(err.message);}
    };
    return;
  }
  const invite=location.hash.slice(1);
  try{
    if(invite){await roomRequest('/api/join',{invite});history.replaceState(null,'','/player');}
  }catch(err){status(err.message);return;}
  let lastBoard,lastMail;
  async function refresh(){
    try{
      const data=await roomRequest('/api/player');
      el('heading').textContent=data.seat+' 号座位';
      el('identity').textContent=data.card?.name||'等待说书人分发身份';
      el('rule').textContent=data.card?.rule||'';
      const art=el('art');art.hidden=!data.card?.portrait;
      if(data.card?.portrait && art.getAttribute('src')!==data.card.portrait)art.src=data.card.portrait;
      el('phase').textContent='第 '+data.round+' 轮 · '+({day:'白天',night:'夜晚'}[data.phase]||'对局');
      const board=JSON.stringify(data.board),mail=JSON.stringify(data.messages);
      if(board!==lastBoard){lastBoard=board;el('roleList').replaceChildren(...data.board.map(c=>{const p=document.createElement('p');p.textContent=c.name+' · '+c.rule;return p;}));}
      if(mail!==lastMail){lastMail=mail;showRoomMail(el('mail'),data.messages);}el('seat').hidden=el('chat').hidden=false;status('');
    }catch(err){
      status(err.message);
      if([403,409].includes(err.status)){el('seat').hidden=el('chat').hidden=true;return;}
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
