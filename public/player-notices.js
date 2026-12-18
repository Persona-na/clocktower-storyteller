function playerNoticeView(el){
 const modal=el('noticeDialog'),bar=el('noticeBar');
 let context='',current=null,latest=null,revealed=false,saving=false;
 const later=new Set(),read=new Set();
 function reset(){
   if(modal.open)modal.close();
   current=latest=null;context='';revealed=false;later.clear();read.clear();bar.replaceChildren();delete bar.dataset.signature;bar.hidden=true;
   el('noticeBody').replaceChildren();el('identityDetails').open=el('mailDetails').open=false;el('retryReason').hidden=true;
 }
 function title(n){
   if(n.kind==='nomination'){
     const seat=num=>num+'号'+(latest.members?.find(m=>m.seat===num)?.nickname||'');
     return seat(n.body.actorSeat)+' 提名了 '+seat(n.body.targetSeat)+'。';
   }
   if(n.kind==='letter')return '说书人发来私信';
   if(n.kind==='identity')return '你有新的身份信息';
   if(n.kind==='result')return '对局结束';
   if(n.kind==='retry')return '你的行动已退回';
   return n.kind==='banner'?n.body.text:'你有新的私密信息';
 }
 function open(n){
   if(!latest||current||modal.open)return;
   current=n;revealed=false;el('noticeTitle').textContent=title(n);el('noticeBody').replaceChildren();el('noticeError').textContent='';
   if(n.kind==='result'){el('noticeBody').textContent=n.body.text;revealed=true;}
   el('noticeRead').textContent=revealed?'知道了':'查看内容';modal.showModal();
 }
 async function acknowledge(n){
   const key=context;
   await roomRequest('/api/player',{action:'notice-read',game:latest.game,id:n.id});
   if(key===context)read.add(n.id);
 }
 function postpone(){if(saving)return;if(current)later.add(current.id);modal.close();el('noticeBody').replaceChildren();current=null;if(latest)update(latest);}
 modal.oncancel=e=>{e.preventDefault();postpone();};el('noticeLater').onclick=postpone;
 el('noticeRead').onclick=async()=>{
   const n=current;if(!n||saving)return;
   if(!revealed){
     const card=latest.card;
     const items=n.kind==='identity'?(card?[{text:card.name+' · '+card.rule,image:card.portrait}]:[{text:'等待分发身份'}]):n.body.items||[];
     for(const item of items){
       const p=document.createElement('p');p.textContent=item.text;el('noticeBody').append(p);
       if(item.image){const img=document.createElement('img');img.alt='';img.src=item.image;el('noticeBody').append(img);}
     }
     if(n.kind==='identity'&&card?.portrait?.startsWith('edo-art/'))showEdoFrame(el('noticeBody'),card);
     revealed=true;el('noticeRead').textContent='确认已读';return;
   }
   saving=true;el('noticeRead').disabled=true;
   try{await acknowledge(n);if(current===n){modal.close();current=null;el('noticeBody').replaceChildren();update(latest);}}
   catch(e){el('noticeError').textContent=e.message;}
   finally{saving=false;el('noticeRead').disabled=false;}
 };
 function update(data){
   const key=[data.noticeRoom,data.game,data.seat].join('/');
   if(context!==key){reset();context=key;}
   latest=data;
   const pending=(data.notices||[]).filter(n=>!read.has(n.id));
   if(current&&!pending.some(n=>n.id===current.id)){modal.close();el('noticeBody').replaceChildren();current=null;}
   const active=!document.hidden&&!document.body.classList.contains('profile-view');
   const hasDialog=!!document.querySelector('dialog[open]');
   const retry=pending.find(n=>n.kind==='retry'&&data.actions.some(f=>f.scope===n.body.scope));
   if(retry&&active&&!hasDialog){
     el('retryReason').dataset.scope=retry.body.scope;
     el('retryReason').textContent=retry.body.text;el('retryReason').hidden=false;
     if(!read.has(retry.id)){read.add(retry.id);acknowledge(retry).catch(()=>read.delete(retry.id));}
   }
   const auto=pending.find(n=>['identity','private','result'].includes(n.kind)&&!later.has(n.id));
   if(auto&&active&&!document.querySelector('dialog[open]'))open(auto);
   const display=pending.filter(n=>n!==retry&&n.id!==current?.id);
   const signature=display.map(n=>n.id).join(',');
   if(bar.dataset.signature!==signature){
     bar.dataset.signature=signature;bar.replaceChildren();
     for(const n of display){
       const button=document.createElement('button');button.textContent=title(n);
       button.onclick=async()=>{
         if(n.kind==='banner'||n.kind==='retry'||n.kind==='nomination'){
           try{await acknowledge(n);if(latest)update(latest);}catch(e){el('status').textContent=e.message;}
         }else open(n);
       };bar.append(button);
     }
   }
   bar.hidden=!display.length;
 }
 return {update,reset};
}
