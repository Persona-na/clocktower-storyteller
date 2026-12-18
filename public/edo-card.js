// One woodblock print layout for the mobile reveal, saved identity and local export.
function edoCardFrame(card,art){
 const canvas=document.createElement('canvas'),c=canvas.getContext('2d');
 const ink='#122938',gold='#dfb769',paper='#f6e6c2',red='#af3522';
 const [label,accent]=({t:['镇民','#245477'],o:['外来者','#227269'],m:['爪牙','#a03524'],d:['恶魔','#762039'],v:['旅行者','#795433']})[card.type];
 const face=(n,w=600)=>w+' '+n+'px "Songti SC","Noto Serif CJK SC","Microsoft YaHei",serif';
 c.font=face(39,500);
 const lines=[''];
 for(const ch of card.rule){
  const i=lines.length-1;
  if(c.measureText(lines[i]+ch).width>690&&!/[。，、！：；）]/.test(ch))lines.push(ch);
  else lines[i]+=ch;
 }
 const h=1006+Math.max(2,lines.length)*60;
 canvas.width=840;canvas.height=h;
 function box(x,y,w,l,color){c.fillStyle=color;c.fillRect(x,y,w,l)}
 function edge(x,y,w,l,color,n=2){c.strokeStyle=color;c.lineWidth=n;c.strokeRect(x,y,w,l)}
 function words(s,x,y,size,color,align='center',weight=600){
  c.font=face(size,weight);c.fillStyle=color;c.textAlign=align;c.fillText(s,x,y);
 }
 function waves(y,rows){
  c.save();c.strokeStyle='#42606a';c.lineWidth=2;
  for(let j=0;j<rows;j++)for(let x=(j%2)*36;x<900;x+=72){
   const cy=y+j*18;
   c.beginPath();c.arc(x,cy,36,Math.PI,2*Math.PI);c.fillStyle=ink;c.fill();
   for(let r=10;r<=36;r+=8){c.beginPath();c.arc(x,cy,r,Math.PI,2*Math.PI);c.stroke()}
  }c.restore();
 }
 box(0,0,840,h,ink);waves(34,4);waves(h-18,3);
 box(29,29,782,h-80,paper);
 // Flecks in the paper use a fixed seed so the card is stable across refreshes.
 let seed=19;const rand=()=>((seed=seed*16807%2147483647)/2147483647);
 for(let i=0;i<12000;i++)box(32+rand()*774,780+rand()*(h-834),1+rand()*4,1,'#94611b21');
 c.drawImage(art,36,36,768,768);
 edge(14,14,812,h-28,gold,3);edge(25,25,790,h-72,gold);
 edge(35,35,770,h-94,ink,3);
 for(const x of [0,840])for(const y of [0,h]){
  c.save();c.translate(x,y);c.scale(x?-1:1,y?-1:1);
  box(8,8,28,28,ink);edge(9,9,26,26,gold,3);box(17,17,10,10,gold);c.restore();
 }
 // Vertical title cartouche and crest.
 box(64,36,79,237,ink);edge(70,42,67,225,gold,2);
 [...'江户志异'].forEach((v,i)=>words(v,104,96+49*i,39,paper));
 box(78,278,52,52,red);edge(83,283,42,42,paper);
 for(let i=0;i<5;i++){c.save();c.translate(104,304);c.rotate(i*2*Math.PI/5);c.fillStyle=paper;c.beginPath();c.ellipse(0,-9,4,8,0,0,7);c.fill();c.restore()}
 box(35,790,770,9,ink);box(36,793,768,2,gold);
 box(146,748,548,108,ink);edge(153,755,534,94,gold,3);
 words([...card.name].join(' '),420,826,64,paper);
 box(345,860,150,51,accent);words(label,420,898,34,'#fff4d6');
 for(const x of [88,535]){box(x,885,217,2,'#b58b48');c.save();c.translate(x===88?318:522,886);c.rotate(Math.PI/4);box(-6,-6,12,12,red);c.restore()}
 lines.forEach((s,i)=>words(s,65,963+i*60,39,ink,'left',500));
 return canvas;
}
function showEdoFrame(host,card){
 const prev=host.querySelector('.edo-frame');
 if(!card?.portrait?.startsWith('edo-art/')||!card.type){
  prev?.remove();host.classList.remove('edo-ready');return;
 }
 const key=JSON.stringify([card.portrait,card.name,card.rule,card.type]);
 if(prev?.dataset.key===key)return;
 prev?.remove();host.classList.remove('edo-ready');
 const holder=document.createElement('div');holder.className='edo-frame';holder.dataset.key=key;
 host.append(holder);
 const img=new Image();
 img.onload=()=>{
  if(!holder.isConnected)return;
  const canvas=edoCardFrame(card,img);
  canvas.setAttribute('role','img');canvas.setAttribute('aria-label',card.name+'。'+card.rule);
  holder.append(canvas);host.classList.add('edo-ready');
 };
 img.onerror=()=>holder.remove();img.src=card.portrait;
}

