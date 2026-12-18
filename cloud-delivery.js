// Read only the bundled public rule catalog. No game or player data is evaluated.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const catalog = vm.createContext({});
for (const file of ['catalog.js','sword-rules.js','oasis.js','edo.js']) {
  vm.runInContext(fs.readFileSync(path.join(__dirname,'public',file),'utf8'),catalog);
}
const {scripts,roles,portrait,artistQuestionForm,arcanistGuessForm,damselGuessForm,playerBallot} = vm.runInContext(
  '({scripts:SCRIPTS,roles:R,portrait:portraitForRole,artistQuestionForm,arcanistGuessForm,damselGuessForm,playerBallot})',catalog
);
const boardTexts=require('./player-board-text.json');
const asylumBoard=new Map(require('./fixtures/asylum-v1.1.1.json').map(row=>[row.name,row]));
function boardText(script,role){
  if(['oasis','edo'].includes(script)&&scripts[script].playerRules[role])return {name:roles[role][0],rule:scripts[script].playerRules[role].text};
  if(script==='asylum'){
    const row=asylumBoard.get(role==='hermit'?'隐士':roles[role]?.[0]);
    if(row?.ability)return {name:row.name,rule:row.ability};
  }
  return boardTexts[script]?.[role]||boardTexts.official[role];
}
// The browser's image exports use the same public text and guides as the player API.
function playerReference(){
  return Object.fromEntries(Object.entries(scripts).map(([id,script])=>[id,{
    roles:Object.fromEntries(script.roles.map(role=>[role,boardText(id,role)])),
    notes:publicBoardGuide(id).notes
  }]));
}
function roleCard(script, role) {
  if (!roles[role] || !scripts[script]) return null;
  const text=boardText(script,role);
  if (!text) return null;
  const image=portrait(role,script);
  return {...text,...(script==='edo'?{type:roles[role][1]}:{}),portrait:image.replace(/^portraits\/(.*)\.(?:png|webp)$/,'seat-art/$1.webp')};
}
function openingCard(state, seat) {
  const start = state.events?.find(e=>e.seq===state.startedSeq && e.type==='game_started');
  const player=(start?.payload.players||state.players).find(p=>p.seat===seat);
  if (!player) return null;
  const hidden=['drunk','marionette','lunatic','doll','hermit','kagutsu'].includes(player.role);
  if (hidden && (!player.shown || player.shown===player.role)) return null;
  return roleCard(state.script||'tb',hidden?player.shown:player.role);
}
function publicBoard(script='tb') {
  return (scripts[script]?.roles||[]).map(id=>{
    const card=roleCard(script,id);
    return card && {name:card.name,rule:card.rule,type:roles[id][1]};
  }).filter(Boolean);
}
function publicBoardGuide(id='tb') {
  const script=scripts[id];
  if(!script)return null;
  const special={evilinfo:'邪恶初始信息',minioninfo:'爪牙初始信息',demoninfo:'恶魔初始信息'};
  const order=list=>list.map(role=>special[role]||boardText(id,role)?.name||roles[role][0]).join(' → ');
  return {name:script.name, notes:[
    ['首夜',order(script.first)],['其他夜晚',order(script.other)],
    ...(script.fabled||[]).map(f=>[f.name,id==='asylum'?asylumBoard.get(f.name).ability:f.text]),...(script.boardGuide||[]),
    ...(script.roles.some(r=>boardText(id,r)?.rule.includes('*'))?[['*','代表非首个夜晚。']]:[])
  ]};
}
// Project public facts only. Resolution details and unannounced night deaths stay private.
function publicEvents(state) {
  const names=new Map(state.players.map(p=>[p.id,p.seat+'号']));
  const seat=id=>names.get(id)||'未知座位';
  const events=(state.events||[]).filter(e=>e.seq>=state.startedSeq);
  const undone=new Set();
  for(const e of events)if(e.type==='action_undone'){
    for(const old of events)if(old.seq>=e.payload.from&&old.seq<=e.payload.to)undone.add(old.seq);
  }
  const result=[];
  for(const {seq,round,phase,type,payload:p} of events){
    if(undone.has(seq)||!p)continue;
    let text;
    if(type==='public_announcement')text=p.text;
    else if(type==='game_started')text='对局开始。';
    else if(type==='nomination_started')text=seat(p.actor)+'提名了'+seat(p.target)+'。';
    else if(type==='vote_recorded')text=seat(p.player)+(p.yes?'投了赞成票。':'投了反对票。');
    else if(type==='juggle_declared'){
      const guesses=p.guesses.map(g=>seat(g.player)+'是'+roles[g.role][0]);
      text=seat(p.actor)+'公开杂耍猜测：'+(guesses.join('、')||'零组猜测')+'。';
    }else if(type==='bard_declared')text=seat(p.actor)+'宣称游歌者，选择了'+(p.targets.map(seat).join('、')||'零人')+'。';
    else if(type==='snowman_guessed')text=seat(p.actor)+'公开猜测'+seat(p.target)+'是雪人。';
    else if(type==='news_published'||(type==='news_prepared'&&p.public))text=seat(p.actor)+'公开宣读新闻：'+p.text;
    else if(type==='player_revived'&&phase==='day')text=seat(p.player)+'复活了。';
    else if(type==='ability_chosen'&&p.ability==='elementalist')text=seat(p.actor)+'宣称元素使，选择处决'+seat(p.target)+'。';
    else if(type==='ability_resolved'&&p.ability==='damsel'&&p.target!=null)
      text=seat(p.actor)+'公开猜测'+seat(p.target)+'是落难少女。';
    else if(type==='ability_resolved'&&phase!=='night'){
      if(p.ability==='goblin')text=seat(p.actor)+'公开宣称自己是哥布林。';
      if(p.ability==='psychopath')text=seat(p.actor)+'宣称精神病患者，选择了'+seat(p.target)+'。';
    }
    if(text)result.push({round,text});
  }
  if(state.phase==='ended'&&state.result?.result&&!result.some(e=>e.text.includes('游戏结束，'+state.result.result)))
    result.push({round:state.round,text:'游戏结束，'+state.result.result+'。'});
  return result.reverse();
}
function initDelivery(db) {
  if(!db.prepare('PRAGMA table_info(mail_cloud)').all().some(c=>c.name==='image'))
    db.exec('ALTER TABLE mail_cloud ADD COLUMN image TEXT');
  const save=db.prepare('INSERT INTO mail_cloud(game,seat,sender,content,image) VALUES(?,?,?,?,?)');
  const notices=require('./player-notices').playerNotices(db);
  return function deliver(state,events) {
    const privateMail=new Map();
    for(const {type,payload:p,phase,seq} of events) {
      if(!p)continue;
      const notifySeat=(id,kind,body)=>{const q=state.players.find(q=>q.id===id);if(q)notices.add(state.startedSeq,q.seat,kind,body,seq);};
      if(type==='game_started'||type==='game_ended'){
        for(const q of state.players)notices.add(state.startedSeq,q.seat,type==='game_started'?'identity':'result',type==='game_started'?{}:{text:state.result?.result||p.result||'对局结束'},seq);
      }
      if(type==='nomination_started'){
        const actor=state.players.find(q=>q.id===p.actor),target=state.players.find(q=>q.id===p.target);
        if(actor&&target){
          const body={actorSeat:actor.seat,targetSeat:target.seat,text:actor.seat+'号提名了'+target.seat+'号。'};
          notices.add(state.startedSeq,0,'nomination',body,seq);
          for(const q of state.players)notices.add(state.startedSeq,q.seat,'nomination',body,seq);
        }
      }
      if(type==='phase_changed'&&p.to==='day')for(const id of p.deaths||[])if(state.players.some(q=>q.id===id&&!q.alive))notifySeat(id,'banner',{text:'黎明已公布，你已死亡。'});
      if(phase==='day'&&['player_died','player_revived'].includes(type))notifySeat(p.player,'banner',{text:type==='player_died'?'你已死亡。':'你已复活。'});
      if(type==='action_undone')notices.undo(state.startedSeq,p.from,p.to);
      if(type==='public_announcement' && typeof p.text==='string'){
        for(const seat of state.players)save.run(state.startedSeq,seat.seat,'公开播报',p.text,null);
        continue;
      }
      let text,image=null,recipient=p.recipient;
      if(type==='information_delivered'){
        if(typeof p.content==='string') text=p.content;
        else if(p.ability==='artist') text=({yes:'是。',no:'否。',unknown:'不知道。'})[p.answer];
      }else if(type==='potion_granted' && ['repeat','revive','reroll','toxic'].includes(p.potion)){
        recipient=p.player;text='你的药剂卡';image='/potions/'+p.potion+'.png';
      }else if(type==='quest_assigned' && ['death-return','false-hero','second-playthrough'].includes(p.quest)){
        recipient=p.player;text='你的穿越任务卡';image='/voyager-quests/'+p.quest+'.png';
      }
      const player=state.players.find(q=>q.id===recipient);
      if(player && text){
        save.run(state.startedSeq,player.seat,'说书人',text,image);
        if(!privateMail.has(player.seat))privateMail.set(player.seat,[]);
        privateMail.get(player.seat).push({text,image});
      }
    }
    for(const [seat,items] of privateMail)notices.add(state.startedSeq,seat,'private',{items},events.at(-1)?.seq);
  };
}
function eligibleScripts(n) {
  return Object.keys(scripts).filter(id=>!scripts[id].expanded && n>=scripts[id].min && n<=scripts[id].max);
}
function publicSeats(state,names){
  const undone=(state.events||[]).filter(e=>e.type==='action_undone').map(e=>e.payload);
  const executed=new Set((state.events||[]).filter(e=>e.seq>=state.startedSeq&&e.round===state.round&&e.phase==='night'&&
    e.type==='player_executed'&&!undone.some(range=>e.seq>=range.from&&e.seq<=range.to)).map(e=>e.payload.player));
  return state.players.map(p=>{
    const hiddenDeath=state.phase==='night'&&p.diedNight===state.round&&!executed.has(p.id);
    const member={seat:p.seat,nickname:names.get(p.seat)||''};
    if(p.alive===false&&!hiddenDeath)member.ghostVote=!!p.vote;
    return member;
  }).sort((a,b)=>a.seat-b.seat);
}
module.exports={playerReference,artistQuestionForm,arcanistGuessForm,publicSeats,playerBallot,damselGuessForm,eligibleScripts,openingCard,publicBoard,publicBoardGuide,publicEvents,initDelivery};
