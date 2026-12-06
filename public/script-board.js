// This export takes a script ID only. A player's copy always contains the full public roster.
async function playerBoardPNG(id){
 const script=SCRIPTS[id],canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
 const width=1100,margin=30,gap=24,column=(width-margin*2-gap)/2;
 const font=(size,bold=false)=>(bold?'600 ':'400 ')+size+'px "PingFang SC","Microsoft YaHei",sans-serif';
 function lines(text,maxWidth){
  let line='';const result=[];
  for(const ch of text){
   if(ch==='\n'||(line&&ctx.measureText(line+ch).width>maxWidth)){result.push(line);line=''}
   if(ch!=='\n')line+=ch;
  }
  if(line)result.push(line);
  return result;
 }
 const rows=await Promise.all(script.roles.map(async role=>{
  const rule=id==='sword'?SWORD_ROLES[role][2]:(script.playerRules?.[role]||PLAYER_RULES.roles[role]).text;
  let image;
  if(role!=='drunk'){
   const img=new Image();img.src=portraitForRole(role,id);
   try{await img.decode();image=img}catch{/* Use the role name as its token when artwork is unavailable. */}
  }
  ctx.font=font(17);
  return {role,image,body:lines(rule,column-77)};
 }));
 const labels={t:'镇民',o:'外来者',m:'爪牙',d:'恶魔'};
 const colors={t:'#28556b',o:'#436d7b',m:'#823c51',d:'#772f39'};
 const drawText=(text,x,y,size,color,bold=false)=>{ctx.font=font(size,bold);ctx.fillStyle=color;ctx.fillText(text,x,y)};
 function drawColumn(types,x,paint){
  let y=101;
  for(const type of types){
   const list=rows.filter(row=>R[row.role][1]===type);
   if(!list.length)continue;
   if(paint){ctx.fillStyle=colors[type];ctx.fillRect(x,y,column,33);drawText(labels[type],x+12,y+23,18,'#fff',true)}
   y+=42;
   for(const {role,image,body} of list){
    const h=Math.max(70,35+body.length*23);
    if(paint){
     ctx.save();ctx.beginPath();ctx.arc(x+29,y+30,27,0,Math.PI*2);ctx.clip();
     if(image){const size=Math.min(image.width,image.height);ctx.drawImage(image,(image.width-size)/2,(image.height-size)/2,size,size,x+2,y+3,54,54)}
     else{ctx.fillStyle='#e4dac5';ctx.fillRect(x+2,y+3,54,54);drawText(role==='drunk'?'醉':R[role][0][0],x+16,y+39,24,colors[type],true)}
     ctx.restore();drawText(R[role][0],x+69,y+21,21,colors[type],true);
     body.forEach((line,i)=>drawText(line,x+69,y+45+i*23,17,'#262b31'));
     ctx.fillStyle='#d9cfbc';ctx.fillRect(x,y+h,column,1);
    }
    y+=h+9;
   }
  }
  return y;
 }
 const bottom=Math.max(drawColumn('t',margin,false),drawColumn('omd',margin+column+gap,false));
 const special={evilinfo:'邪恶初始信息',minioninfo:'爪牙初始信息',demoninfo:'恶魔初始信息'};
 const notes=[['首夜',script.first],['其他夜晚',script.other]].map(([label,order])=>[label,order.map(r=>special[r]||R[r][0]).join(' → ')]);
 notes.push(...(script.fabled||[]).map(f=>[f.name,f.text]),...(script.boardGuide||[]));
 ctx.font=font(17);
 const footer=notes.map(([title,text])=>({title,body:lines(text,width-2*margin-32)}));
 const height=bottom+55+footer.reduce((n,row)=>n+40+row.body.length*24,0);
 canvas.width=width*2;canvas.height=height*2;ctx.scale(2,2);ctx.fillStyle='#faf6ed';ctx.fillRect(0,0,width,height);
 drawText(script.name,margin,51,35,'#232f39',true);
 drawText('玩家角色板 · '+(script.min===script.max?script.min:script.min+'—'+script.max)+'人',margin,79,17,'#675d4f');
 drawColumn('t',margin,true);drawColumn('omd',margin+column+gap,true);
 ctx.fillStyle='#ede6d7';ctx.fillRect(margin,bottom+6,width-2*margin,height-bottom-27);
 let y=bottom+36;
 for(const row of footer){drawText(row.title,margin+16,y,19,'#4e4435',true);y+=25;for(const line of row.body){drawText(line,margin+16,y,17,'#303438');y+=24}y+=15}
 return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(Error('角色板图片生成失败')),'image/png'));
}

$('copyScriptBoard').onclick=async function(){
 if(!S||this.disabled)return;
 const id=scriptId(),title=SCRIPTS[id].name,button=this;
 button.disabled=true;button.textContent='正在生成角色板…';
 const png=playerBoardPNG(id);
 try{
  await copyCardPNG(png);toast('已复制《'+title+'》玩家角色板，可粘贴到群聊');
 }catch{
  try{
   const url=URL.createObjectURL(await png),link=document.createElement('a');
   link.href=url;link.download=title+'-玩家角色板.png';link.click();setTimeout(()=>URL.revokeObjectURL(url),60000);
   toast('浏览器未允许复制，已改为下载角色板 PNG');
  }catch(e){toast('角色板生成失败：'+e.message)}
 }finally{button.disabled=!S;button.textContent='复制本剧本角色板'}
};
