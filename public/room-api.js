let roomContext;
async function roomRequest(path, body) {
  const res=await fetch(path,body===undefined?{cache:'no-store'}:{
    method:'POST',headers:{'Content-Type':'application/json',...(roomContext?{'X-Room-Context':roomContext}:{})},body:JSON.stringify(body)
  });
  if(!res.ok) throw Object.assign(Error(await res.text()),{status:res.status});
  if(path==='/api/player'&&body===undefined)roomContext=res.headers.get('X-Room-Context');
  return res.json();
}
function showRoomMail(element, messages) {
  element.replaceChildren(...messages.map(m=>{
    const p=document.createElement('p');p.textContent=m.sender+' · '+m.content+(typeof m.confirmed==='boolean'?(m.confirmed?'（已确认）':'（待确认）'):'');if(m.image){const img=document.createElement('img');img.src=m.image;img.alt=m.content;img.loading='lazy';p.append(img);}return p;
  }));
}
