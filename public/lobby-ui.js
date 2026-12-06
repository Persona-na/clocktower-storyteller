if(document.documentElement.classList.contains('cloud-host')) {
  const panel=document.createElement('section');
  panel.id='lobby';panel.hidden=true;
  panel.innerHTML='<header><h1>候场圆桌</h1><button id="shareTable">复制邀请链接</button><button id="showTableQR">显示二维码</button></header><dialog id="tableQR" aria-labelledby="qrTitle"><h2 id="qrTitle">扫码入座</h2><div id="qrImage"></div><form method="dialog"><button>关闭</button></form></dialog><input id="tableLink" aria-label="房间邀请链接" readonly><div class="waiting-table"><div id="tableCount"></div><div id="waitingSeats"></div></div><p id="tableHint" role="status"></p><div class="lobby-actions"><button id="dismissLobby">解散房间</button><button id="removeMember" disabled>移出选中座位</button><button id="enterSetup" disabled>选择剧本并开局</button></div>';
  document.body.prepend(panel);
  let room,selectedSeat,drag,refreshing=false,generation=0;
  const ready=r=>r.scripts.length && r.members.every(m=>m.ready);
  function display(next) {
    if(!next.waiting){
      if($('tableQR').open)$('tableQR').close();
      if(room && !busy){
        if(!S || S.phase==='ended') {location.reload();return;}
        room=null;panel.hidden=true;document.body.classList.remove('waiting-room');
      }
      return;
    }
    if(room?.version===next.version && room.invite===next.invite) return;
    if(window.lobbyTicket && $('setup').open){$('setup').close();toast('候场有变化，请重新确认');}
    window.lobbyTicket=null;selectedSeat=null;
    room=next;panel.hidden=false;document.body.classList.add('waiting-room');
    const link=location.origin+'/player#room='+room.invite;
    if($('tableLink').value!==link && $('tableQR').open)$('tableQR').close();
    $('tableLink').value=link;
    const n=room.members.length,count=room.members.filter(m=>m.ready).length;
    $('tableCount').textContent=n?count+' / '+n+' 已准备':'等待玩家入座';
    $('tableHint').textContent=n?'拖动或依次点选两个座位调整顺序。'+(!room.scripts.length?' 当前人数尚无可选剧本。':''):'将同一个房间链接发给所有玩家。';
    $('removeMember').disabled=true;$('enterSetup').disabled=!ready(room);
    $('waitingSeats').replaceChildren(...room.members.map(({seat,ready})=>{
      const b=document.createElement('button'),angle=2*Math.PI*(seat-1)/n;
      b.className='waiting-seat';b.dataset.seat=seat;b.dataset.ready=ready;
      b.style.left=(50+44*Math.sin(angle))+'%';b.style.top=(50-44*Math.cos(angle))+'%';
      b.innerHTML='<strong>'+seat+'号</strong><small>'+(ready?'已准备':'候场中')+'</small>';
      b.onclick=()=>{if(selectedSeat && selectedSeat!==seat){edit('move',selectedSeat,seat);return;}
        selectedSeat=selectedSeat===seat?null:seat;
        panel.querySelectorAll('[data-seat]').forEach(el=>el.setAttribute('aria-pressed',String(Number(el.dataset.seat)===selectedSeat)));
        $('removeMember').disabled=!selectedSeat;};
      b.onpointerdown=e=>{drag={seat,x:e.clientX,y:e.clientY,version:room.version};};
      return b;
    }));
  }
  document.addEventListener('pointercancel',()=>{drag=null;});
  document.addEventListener('pointerup',e=>{
    const from=drag;drag=null;
    if(!from || from.version!==room.version || Math.hypot(e.clientX-from.x,e.clientY-from.y)<6)return;
    const to=Number(document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-seat]')?.dataset.seat);
    if(to && to!==from.seat) edit('move',from.seat,to);
  });
  async function edit(action,from,to){
    generation++;
    try{display(await roomRequest('/api/lobby',{action,from,to,version:room.version,invite:room.invite}));}
    catch(e){toast(e.message);await refresh();}
  }
  async function refresh(){
    if(refreshing || document.hidden)return;
    refreshing=true;const gen=generation;
    try{const data=await roomRequest('/api/lobby');if(gen===generation)display(data);}
    catch(e){if(!panel.hidden)$('tableHint').textContent=e.message;}
    finally{refreshing=false;}
  }
  $('shareTable').onclick=async()=>{try{await navigator.clipboard.writeText($('tableLink').value);toast('房间链接已复制');}
    catch{
      $('tableLink').focus();$('tableLink').select();
      toast(document.execCommand('copy')?'房间链接已复制':'链接已选中，请手动复制');
    }};
  $('showTableQR').onclick=()=>{
    const qr=qrcode(0,'M');
    qr.addData($('tableLink').value);qr.make();
    $('qrImage').innerHTML=qr.createSvgTag({cellSize:8,scalable:true,title:'本桌玩家邀请二维码'});
    $('tableQR').showModal();
  };
  $('removeMember').onclick=()=>{if(selectedSeat && confirm('移出 '+selectedSeat+' 号？'))edit('remove',selectedSeat);};
  $('enterSetup').onclick=()=>{
    if(!room || !ready(room))return;
    window.lobbyTicket={invite:room.invite,version:room.version};
    for(const opt of $('script').options)opt.disabled=opt.hidden=!room.scripts.includes(opt.value);
    if(!room.scripts.includes($('script').value))$('script').value=room.scripts[0];
    $('count').value=room.members.length;$('count').disabled=true;
    setupRows();$('setup').showModal();
  };
  const dismissGame=document.createElement('button');
  dismissGame.textContent='解散房间';$('new').after(dismissGame);
  async function dissolve(waiting){
    if(busy || (!waiting && !S))return;
    const ticket=waiting?{invite:room.invite,version:room.version}:{game:S.startedSeq,revision:S.revision};
    const warning=!waiting && S.phase!=='ended'?'本局将以未判胜负结束并保存回放。':'';
    if(!confirm(warning+'解散当前房间？所有玩家将离开，原邀请链接失效。'))return;
    try{await roomRequest('/api/lobby',{action:'dissolve',...ticket});location.reload();}
    catch(e){toast(e.message);}
  }
  $('dismissLobby').onclick=()=>dissolve(true);dismissGame.onclick=()=>dissolve(false);
  $('new').textContent='下一局候场';
  $('new').onclick=async()=>{try{
    const data=await roomRequest('/api/lobby',{action:'open'});
    if(data.waiting)display(data);else toast('本局结束后可以开始下一局');
  }catch(e){toast(e.message);}};
  refresh();setInterval(refresh,3000);document.addEventListener('visibilitychange',refresh);
}
