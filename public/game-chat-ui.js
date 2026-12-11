function gameChatView(el){
  const dialog=el('gameChat'),open=el('openChat'),select=el('chatChannel'),list=el('chatLines');
  const input=el('chatText'),compose=el('chatCompose'),older=el('olderChat'),status=el('chatStatus');
  let context='',data=null,generation=0,reading=false,rows=new Map(),menu='',hasOlder=false;
  function resetThread(){
    generation++;reading=false;rows.clear();list.replaceChildren();older.hidden=true;hasOlder=false;
    input.value='';status.textContent='';compose.querySelector('button').disabled=false;
  }
  const label=seat=>seat+'号 '+(data?.members.find(p=>p.seat===seat)?.nickname||'');
  async function read(previous=false){
    if(!dialog.open||!data||reading)return;
    const version=generation;reading=true;
    const before=previous?Math.min(...rows.keys()):undefined;
    try{
      const result=await roomRequest('/api/player',{action:'chat-read',game:data.game,channel:select.value,before});
      if(version!==generation)return;
      const empty=!rows.size,atBottom=list.scrollHeight-list.scrollTop-list.clientHeight<8;
      if(empty||previous)hasOlder=result.older;
      // A full new page can follow a disconnected client. Keep a continuous history.
      if(!previous&&!empty&&result.older&&result.messages.length&&!rows.has(result.messages[0].id)){
        rows.clear();hasOlder=true;
      }
      const changed=result.messages.some(m=>!rows.has(m.id));
      for(const m of result.messages)rows.set(m.id,m);
      if(changed){
        const height=list.scrollHeight;
        const items=[...rows.values()].sort((a,b)=>a.id-b.id).map(m=>{
          const li=document.createElement('li'),title=document.createElement('small');
          title.textContent=label(m.sender)+' · '+new Date(m.sent).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'});
          li.append(title,document.createTextNode(m.text));return li;
        });
        list.replaceChildren(...items);
        if(previous)list.scrollTop+=list.scrollHeight-height;
        else if(empty||atBottom)list.scrollTop=list.scrollHeight;
      }
      older.hidden=!hasOlder;
    }catch(err){if(version===generation)status.textContent=err.message;}
    finally{if(version===generation)reading=false;}
  }
  select.onchange=()=>{resetThread();read();};
  open.onclick=()=>{dialog.showModal();read();};
  el('closeChat').onclick=()=>dialog.close();
  dialog.addEventListener('close',resetThread);
  older.onclick=()=>read(true);
  compose.onsubmit=async e=>{
    e.preventDefault();const version=generation,button=compose.querySelector('button');
    if(button.disabled||!input.value.trim())return;
    const text=input.value;button.disabled=true;
    try{
      await roomRequest('/api/player',{action:'chat-send',game:data.game,channel:select.value,text});
      if(version===generation){if(input.value===text)input.value='';status.textContent='已发送';await read();}
    }catch(err){if(version===generation)status.textContent=err.message;}
    finally{if(version===generation)button.disabled=false;}
  };
  function update(next){
    const key=next?.chat?[next.noticeRoom,next.game,next.seat].join('/'):'';
    if(key!==context){if(dialog.open)dialog.close();resetThread();menu='';select.replaceChildren();context=key;}
    data=next;open.hidden=!key;if(!key)return;
    const unread=data.chat.unread,count=Object.values(unread).reduce((n,x)=>n+x,0);
    open.textContent=count?'聊天室（'+count+' 条未读）':'聊天室';
    const choices=[['all','全体成员']];
    if(data.chat.evil)choices.push(['evil','邪恶阵营']);
    for(const p of data.members)if(p.seat!==data.seat)choices.push(['dm-'+p.seat,'私信 · '+label(p.seat)]);
    const signature=JSON.stringify([choices,unread]);
    if(signature!==menu){
      menu=signature;const old=select.value;
      select.replaceChildren(...choices.map(([id,name])=>new Option(name+(unread[id]?'（'+unread[id]+'）':''),id)));
      if(choices.some(([id])=>id===old))select.value=old;
      else resetThread();
    }
    if(!document.hidden)read();
  }
  return {update};
}
