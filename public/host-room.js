if(location.pathname==='/host' && !new URLSearchParams(location.search).has('tutorial')){
  const panel=document.createElement('dialog');panel.className='room-panel';
  panel.innerHTML='<div class="bar"><h2>玩家通信</h2><button data-close>关闭</button></div><label>接收座位<select></select></label><label data-hero hidden>勇者立绘<select data-art><option value="male">男性勇者</option><option value="female">女性勇者</option></select></label><button data-invite>生成座位找回链接</button><input hidden readonly aria-label="座位邀请链接"><div data-mail></div><label>给该座位的消息<textarea maxlength="2000"></textarea></label><label><input type="checkbox" data-confirm-read> 需要玩家确认</label><button data-send>发送私信</button><details><summary>发送选择题</summary><label>给玩家的问题<input data-question maxlength="500"></label><label>可选回答（每行一项）<textarea data-options placeholder="是&#10;否"></textarea></label><button data-ask>发送选项</button></details><p role="status"></p>';
  document.body.append(panel);
  const find=q=>panel.querySelector(q),select=find('select'),invite=find('input'),draft=find('textarea'),notice=find('[role=status]');
  const button=document.createElement('button');button.textContent='玩家通信';document.querySelector('header').append(button);
  const rejoin=document.createElement('dialog');
  rejoin.id='playerRejoin';rejoin.className='room-panel';rejoin.setAttribute('aria-labelledby','rejoinTitle');
  rejoin.innerHTML='<h2 id="rejoinTitle">玩家回座</h2><p>玩家登录自己的账号后打开链接或扫码，即可回到本桌。</p><div data-code></div><input readonly aria-label="玩家回座链接"><button data-copy>复制回座链接</button><button data-close>关闭</button><p role="status"></p>';
  document.body.append(rejoin);
  const opener=document.createElement('button');opener.textContent='玩家回座';button.before(opener);
  const link=rejoin.querySelector('input'),feedback=rejoin.querySelector('[role=status]');
  opener.onclick=async()=>{
    if(!S?.players?.length)return toast('请先创建对局');
    try{const {invite}=await roomRequest('/api/room-invite');link.value=new URL('/player'+(invite?'#room='+invite:''),location.origin).href;}catch(e){return toast(e.message);}
    const qr=qrcode(0,'M');qr.addData(link.value);qr.make();
    rejoin.querySelector('[data-code]').innerHTML=qr.createSvgTag({cellSize:8,scalable:true,title:'玩家回座二维码'});
    feedback.textContent='';rejoin.showModal();
  };
  rejoin.querySelector('[data-copy]').onclick=async()=>{
    try{await navigator.clipboard.writeText(link.value);feedback.textContent='回座链接已复制';}
    catch{link.focus();link.select();feedback.textContent=document.execCommand('copy')?'回座链接已复制':'链接已选中，请手动复制';}
  };
  rejoin.querySelector('[data-close]').onclick=()=>rejoin.close();
  let game, timer;
  const seen=new Map();
  let newestSeat;
  async function updateInbox(){
    try{
      const inbox=await roomRequest('/api/inbox');
      const unread=inbox.filter(row=>row.latest>(seen.get(row.seat)||0));
      newestSeat=unread[0]?.seat;
      button.textContent=unread.length?'玩家通信 · '+unread.map(row=>row.seat+'号').join('、')+'有新消息':'玩家通信';
    }catch{/* Keep the last status until the connection resumes. */}
  }
  updateInbox();setInterval(updateInbox,5000);
  const fields=()=>({game,seat:Number(select.value)});
  async function refresh(){
    const seat=select.value;
    try{const result=await roomRequest('/api/room?seat='+seat);if(seat===select.value&&panel.open){showRoomMail(find('[data-mail]'),result.messages);const art=result.card?.portrait||'';find('[data-hero]').hidden=!/^seat-art\/sword-anime\/hero(-female)?\.webp$/.test(art);find('[data-art]').value=art.includes('hero-female')?'female':'male';const last=result.messages.filter(m=>m.sender==='玩家').at(-1);if(last)seen.set(Number(seat),last.id);}}
    catch(err){notice.textContent=err.message;}
  }
  button.onclick=()=>{
    if(!S?.players?.length)return toast('请先创建对局');
    game=S.startedSeq;select.replaceChildren(...S.players.map(p=>new Option(p.seat+' 号',p.seat)));
    if(newestSeat)select.value=String(newestSeat);
    invite.hidden=true;draft.value='';find('[data-confirm-read]').checked=false;notice.textContent='';panel.showModal();refresh();timer=setInterval(refresh,3000);
  };
  select.onchange=()=>{find('[data-question]').value='';find('[data-options]').value='';invite.hidden=true;draft.value='';find('[data-confirm-read]').checked=false;notice.textContent='';find('[data-mail]').replaceChildren();refresh();};
  panel.onclose=()=>clearInterval(timer);find('[data-close]').onclick=()=>panel.close();
  async function send(action,extra={}){
    return roomRequest('/api/room',{...fields(),action,...extra});
  }
  find('[data-art]').onchange=async e=>{
    try{await send('heroArt',{art:e.target.value});notice.textContent='勇者立绘已更新';}catch(err){notice.textContent=err.message;}
  };
  find('[data-invite]').onclick=async()=>{
    const seat=select.value;
    try{const result=await send('invite');if(select.value!==seat)return;invite.hidden=false;invite.value=location.origin+'/player#'+result.invite;invite.select();
      notice.textContent='请将此一次性链接发给 '+seat+' 号。该座位之前的链接和登录已失效。';
    }catch(err){notice.textContent=err.message;}
  };
  find('[data-ask]').onclick=async e=>{
    const b=e.currentTarget;b.disabled=true;
    try{
      await send('ask',{label:find('[data-question]').value.trim(),options:find('[data-options]').value.split(/\n/).map(s=>s.trim()).filter(Boolean)});
      find('[data-question]').value='';find('[data-options]').value='';await refresh();notice.textContent='已发送选择题';
    }catch(err){notice.textContent=err.message;}finally{b.disabled=false;}
  };
  find('[data-send]').onclick=async e=>{
    const b=e.currentTarget;b.disabled=true;
    try{await send('message',{text:draft.value,confirmRead:find('[data-confirm-read]').checked});draft.value='';find('[data-confirm-read]').checked=false;await refresh();notice.textContent='已发送';}
    catch(err){notice.textContent=err.message;}finally{b.disabled=false;}
  };
}

if(document.documentElement.classList.contains('cloud-host')){
 const signout=document.createElement('button');
 signout.textContent='退出账号';signout.onclick=async()=>{await roomRequest('/api/account/logout',{});location.replace('/host');};
 (document.querySelector('#lobby .lobby-actions')||document.querySelector('header')).append(signout);
}
