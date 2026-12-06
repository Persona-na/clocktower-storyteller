async function roomRequest(path, body) {
  const res=await fetch(path,body===undefined?{cache:'no-store'}:{
    method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)
  });
  if(!res.ok) throw Object.assign(Error(await res.text()),{status:res.status});
  return res.json();
}
function showRoomMail(element, messages) {
  element.replaceChildren(...messages.map(m=>{
    const p=document.createElement('p');p.textContent=m.sender+' · '+m.content;if(m.image){const img=document.createElement('img');img.src=m.image;img.alt=m.content;img.loading='lazy';p.append(img);}return p;
  }));
}
