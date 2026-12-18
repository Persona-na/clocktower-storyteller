
const CARD_SCRIPTS=new Set(['tb','sv','ngj','strings','pies','hengxing','sword','oasis','edo']);
async function copyCardPNG(blobPromise){
 if(!navigator.clipboard?.write||!window.ClipboardItem)throw Error('请使用「保存 PNG」后发送图片');
 await navigator.clipboard.write([new ClipboardItem({'image/png':blobPromise})]);
}
async function fetchCardPNG(url){
 const response=await fetch(url);
 if(!response.ok)throw Error('图片读取失败，请重试');
 return response.blob();
}
function initialCard(script,p){
 const hidden=['drunk','lunatic','marionette','kagutsu','amatera'].includes(p.role);
 const id=hidden?p.shown:p.role;
 if(!CARD_SCRIPTS.has(script)||!R[id]||hidden&&id===p.role)throw Error('缺少可分发的玩家身份');
 const {name,rule}=PLAYER_REFERENCE[script].roles[id];
 if(!rule)throw Error('缺少玩家技能说明');
 return {id,seat:p.seat,name,type:R[id][1],rule,portrait:portraitForRole(id,script),script:SCRIPTS[script].name};
}
async function drawInitialCard(card){
 const portrait=new Image();portrait.src=card.portrait;await portrait.decode();
 if(card.script==='江户志异')return new Promise((resolve,reject)=>edoCardFrame(card,portrait).toBlob(b=>b?resolve(b):reject(Error('身份卡生成失败')),'image/png'));
 if(card.script===SCRIPTS.sword.name)return drawSwordIdentity(card,portrait);
 const canvas=document.createElement('canvas');
 canvas.width=900;
 const ctx=canvas.getContext('2d'),bodyFont='37px "Songti SC","Noto Serif CJK SC",serif';
 ctx.font=bodyFont;
 const lines=[];let line='';
 for(const ch of card.rule){
  if(line&&ctx.measureText(line+ch).width>716&&!/[，。；、！？]/.test(ch)){lines.push(line);line=''}
  line+=ch;
 }
 if(line)lines.push(line);
 const h=canvas.height=Math.max(1320,1110+lines.length*55);
 const velvet={t:'#213e4a',o:'#274a40',m:'#50283b',d:'#4b2025'}[card.type];
 const gild=ctx.createLinearGradient(0,0,900,h);
 for(const [stop,tone] of [[0,'#885d31'],[.22,'#ffdfa0'],[.47,'#a87842'],[.75,'#f0cd88'],[1,'#97673e']])gild.addColorStop(stop,tone);
 ctx.fillStyle=velvet;ctx.fillRect(0,0,900,h);
 function rule(x,y,w,height,stroke,width){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.strokeRect(x,y,w,height)}
 rule(11,11,878,h-22,gild,5);rule(21,21,858,h-42,gild,1.5);
 // Engraved foliage, reflected around the four corners.
 function corner(x,y,sx,sy){
  ctx.save();ctx.translate(x,y);ctx.scale(sx,sy);ctx.strokeStyle=gild;ctx.fillStyle=gild;ctx.lineWidth=2.8;
  for(let axis=0;axis<2;axis++){
   ctx.save();if(axis)ctx.transform(0,1,1,0,0,0);
   ctx.beginPath();ctx.moveTo(0,1);ctx.bezierCurveTo(18,4,25,32,53,24);ctx.bezierCurveTo(73,17,61,1,51,9);ctx.bezierCurveTo(44,17,56,19,58,14);ctx.stroke();
   for(const [a,b] of [[18,12],[28,19],[67,12]]){
    ctx.beginPath();ctx.moveTo(a,b);ctx.quadraticCurveTo(a+5,b-15,a+16,b-13);ctx.quadraticCurveTo(a+13,b-4,a,b);ctx.fill();
   }
   ctx.restore();
  }
  ctx.restore();
 }
 const serif='"Songti SC","Noto Serif CJK SC",serif';
 function caption(s,x,y,size,color,align='center'){ctx.fillStyle=color;ctx.font=size+'px '+serif;ctx.textAlign=align;ctx.fillText(s,x,y)}
 caption(card.script,450,68,34,'#f6dfae');
 rule(41,87,818,818,gild,5);
 const side=Math.min(portrait.naturalWidth,portrait.naturalHeight);
 ctx.drawImage(portrait,(portrait.width-side)/2,(portrait.height-side)/2,side,side,45,91,810,810);
 const paper=ctx.createLinearGradient(0,983,0,h);paper.addColorStop(0,'#f9eed7');paper.addColorStop(1,'#e6d2ac');
 ctx.fillStyle=paper;ctx.fillRect(43,989,814,h-1032);rule(48,994,804,h-1042,'#9a7548',1.5);
 caption(card.name,450,969,54,'#ffe6ae');
 const kind={t:'镇民',o:'外来者',m:'爪牙',d:'恶魔'}[card.type];
 caption(kind,83,1055,30,velvet,'left');caption(card.seat+' 号',817,1055,30,velvet,'right');
 ctx.fillStyle='#b99963';ctx.fillRect(84,1073,732,1);
 ctx.textAlign='left';ctx.font=bodyFont;ctx.fillStyle='#30251e';
 lines.forEach((s,i)=>ctx.fillText(s,84,1134+i*55));
 corner(24,24,1,1);corner(876,24,-1,1);corner(24,h-24,1,-1);corner(876,h-24,-1,-1);
 return new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('身份卡生成失败')),'image/png'));
}
function openInitialCards(){
 if(document.documentElement?.classList?.contains("cloud-host"))return;
 const modal=$('initialCards'),list=$('cardSeats'),script=scriptId();
 if(!CARD_SCRIPTS.has(script))return;
 const start=currentGameEvents().find(e=>e.type==='game_started');
 const players=start?.payload.players||S.players;
 let imageURL='',version=0;
 const heroHost=$('heroArtHost');
 heroHost.replaceChildren();heroHost.hidden=true;
 let preferredArt='male';
 const preferenceKey='hero-card-art:'+String(S.startedSeq??start?.seq??0);
 if(script==='sword')try{if(sessionStorage.getItem(preferenceKey)==='female')preferredArt='female'}catch{}
 modal.onclose=()=>{version++;heroHost.replaceChildren();heroHost.hidden=true;if(imageURL)URL.revokeObjectURL(imageURL);$('cardPreview').removeAttribute('src')};
 list.innerHTML='';
 const buttons=[];
 async function select(i){
  const token=++version;
  const copy=$('cardCopy'),save=$('cardSave'),preview=$('cardPreview'),status=$('cardStatus');
  copy.disabled=true;save.hidden=true;preview.hidden=true;status.textContent='正在生成身份卡…';
  buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
  try{
   const hero=script==='sword'&&players[i].role==='hero';
   if(!hero){heroHost.hidden=true;heroHost.replaceChildren()}
   const card=initialCard(script,players[i]);
   heroHost.hidden=!hero;
   if(hero){
    if(!heroHost.firstElementChild)heroHost.innerHTML='<label id="heroArtLabel">勇者立绘 <select id="heroArt"><option value="male">男性勇者</option><option value="female">女性勇者</option></select></label>';
    const selector=heroHost.querySelector('select');
    selector.value=preferredArt;
    selector.onchange=()=>{
     preferredArt=selector.value;
     try{sessionStorage.setItem(preferenceKey,preferredArt)}catch{}
     select(i);
    };
    if(preferredArt==='female')card.portrait='portraits/sword-anime/hero-female.png';
   }
   const blob=await drawInitialCard(card);
   if(token!==version)return;
   if(imageURL)URL.revokeObjectURL(imageURL);imageURL=URL.createObjectURL(blob);
   preview.src=imageURL;preview.alt=card.seat+'号的'+card.name+'身份卡';preview.hidden=false;
   status.textContent='';save.href=imageURL;save.download=card.seat+'号-'+card.name+'.png';save.hidden=false;copy.disabled=false;
   copy.textContent='复制 '+card.seat+' 号身份卡';
   copy.onclick=async()=>{try{await copyCardPNG(Promise.resolve(blob));buttons[i].textContent=card.seat+'号 ✓';if(token===version)status.textContent='已复制，可粘贴给 '+card.seat+' 号'}catch{if(token===version)status.textContent='浏览器未允许复制图片，可保存 PNG 后发送。'}};
  }catch(e){if(token===version)status.textContent=e.message}
 }
 players.forEach((p,i)=>{const b=document.createElement('button');b.textContent=p.seat+'号';b.onclick=()=>select(i);list.append(b);buttons.push(b)});
 $('cardClose').onclick=()=>modal.close();modal.showModal();select(0);
}
function initialCardsEntry(){
 if(document.documentElement?.classList?.contains("cloud-host"))return;
 if(!CARD_SCRIPTS.has(scriptId())||S.phase!=='night'||S.round!==1)return;
 const b=document.createElement('button');b.textContent='分发开局身份卡';b.id='initialCardsOpen';b.onclick=openInitialCards;
 $('storytellerGuide').prepend(b);
}

function drawSwordIdentity(card,portrait){
 const palette={t:['#87dfff','#1777a3'],o:['#99f4cb','#287c70'],m:['#fab1ff','#8b499d'],d:['#ffada8','#af394b']}[card.type];
 const [glow,ink]=palette,canvas=document.createElement('canvas');
 canvas.width=880;const c=canvas.getContext('2d'),body='34px system-ui, sans-serif';
 c.font=body;const lines=[];let line='';
 for(const ch of card.rule){
  if(ch==='\n'){lines.push(line);line='';continue}
  if(line&&c.measureText(line+ch).width>744&&!/[。，、；！？]/.test(ch)){lines.push(line);line=''}
  line+=ch;
 }
 if(line)lines.push(line);const artHeight=card.wide?Math.round(812*portrait.height/portrait.width):782,shift=artHeight-782;const h=1030+shift+lines.length*52;canvas.height=h;
 const poly=(points,fill,stroke,width=2)=>{
  c.beginPath();for(let i=0;i<points.length;i+=2){if(i)c.lineTo(points[i],points[i+1]);else c.moveTo(points[i],points[i+1])}
  c.closePath();if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke()}
 };
 const panel=(x,y,w,height,cut,fill,stroke)=>poly([x+cut,y,x+w,y,x+w,y+height-cut,x+w-cut,y+height,x,y+height,x,y+cut],fill,stroke);
 function text(s,x,y,font,color){c.font=font;c.fillStyle=color;c.fillText(s,x,y)}
 c.fillStyle='#12152a';c.fillRect(0,0,880,h);
 panel(12,12,856,h-24,32,'#242943',glow);
 panel(24,24,832,h-48,26,'#101523','#768096');
 c.save();panel(34,34,812,artHeight,28,null,null);c.clip();
 const scale=Math.max(812/portrait.width,artHeight/portrait.height),w=portrait.width*scale,ph=portrait.height*scale;
 c.drawImage(portrait,440-w/2,34+(artHeight-ph)/2,w,ph);
 c.translate(0,shift);const grad=c.createLinearGradient(0,610,0,819);grad.addColorStop(0,'#11152800');grad.addColorStop(1,'#111528fa');c.fillStyle=grad;c.fillRect(34,610,812,210);c.restore();
 panel(38,43,228,54,14,'#161b30ee',glow);text('剑与魔法',71,82,'bold 32px sans-serif','#fff3df');
 panel(670,43,166,54,14,'#161b30ee',glow);text(card.seat+' 号位',688,82,'bold 30px sans-serif','#fff3df');
 c.translate(0,shift);const typeLabel=card.badge||{t:'镇民',o:'外来者',m:'爪牙',d:'恶魔'}[card.type];
 panel(55,708,158,51,14,ink,glow);text(typeLabel,79,744,'bold 30px sans-serif','#ffffff');
 poly([33,811,307,811,332,790,846,790,846,855,812,891,33,891],'#181c34',glow,3);
 text(card.name,59,868,'bold 58px serif','#fff8e8');
 // A four-point cut jewel punctuates the nameplate on every role card.
 poly([790,814,808,843,790,872,772,843],ink,glow,3);
 poly([790,824,797,843,790,860,785,843],glow);
 panel(34,909,812,h-shift-949,19,'#f1eff3',glow);
 panel(51,925,154,42,9,ink);text(card.section||'角色技能',64,956,'bold 28px sans-serif','#ffffff');
 lines.forEach((s,i)=>text(s,61,1018+52*i,body,'#23253b'));
 return new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('身份卡生成失败')),'image/png'));
}
