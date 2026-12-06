// Read only the bundled public rule catalog. No game or player data is evaluated.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const catalog = vm.createContext({});
for (const file of ['catalog.js','sword-rules.js']) {
  vm.runInContext(fs.readFileSync(path.join(__dirname,'public',file),'utf8'),catalog);
}
const {scripts,roles,rules,sword,portrait} = vm.runInContext(
  '({scripts:SCRIPTS,roles:R,rules:PLAYER_RULES.roles,sword:SWORD_ROLES,portrait:portraitForRole})',catalog
);
function roleCard(script, role) {
  if (!roles[role] || !scripts[script]) return null;
  const rule = script==='sword' ? sword[role]?.[2] : (scripts[script].playerRules?.[role]||rules[role])?.text;
  if (!rule) return null;
  const image = portrait(role,script);
  return {name:roles[role][0],rule,portrait:image.replace(/^portraits\/(.*)\.png$/,'seat-art/$1.webp')};
}
function openingCard(state, seat) {
  const start = state.events?.find(e=>e.seq===state.startedSeq && e.type==='game_started');
  const player=(start?.payload.players||state.players).find(p=>p.seat===seat);
  if (!player) return null;
  const hidden=['drunk','marionette','lunatic','doll','hermit'].includes(player.role);
  if (hidden && (!player.shown || player.shown===player.role)) return null;
  return roleCard(state.script||'tb',hidden?player.shown:player.role);
}
function publicBoard(script='tb') {
  return (scripts[script]?.roles||[]).map(id=>{
    const card=roleCard(script,id);
    return card && {name:card.name,rule:card.rule};
  }).filter(Boolean);
}
function initDelivery(db) {
  if(!db.prepare('PRAGMA table_info(mail_cloud)').all().some(c=>c.name==='image'))
    db.exec('ALTER TABLE mail_cloud ADD COLUMN image TEXT');
  const save=db.prepare('INSERT INTO mail_cloud(game,seat,sender,content,image) VALUES(?,?,?,?,?)');
  return function deliver(state,events) {
    for(const {type,payload:p} of events) {
      if(!p)continue;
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
      if(player && text)save.run(state.startedSeq,player.seat,'说书人',text,image);
    }
  };
}
function eligibleScripts(n) {
  return Object.keys(scripts).filter(id=>!scripts[id].expanded && n>=scripts[id].min && n<=scripts[id].max);
}
module.exports={eligibleScripts,openingCard,publicBoard,initDelivery};
