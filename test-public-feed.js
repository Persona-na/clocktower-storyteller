const assert=require('node:assert/strict');
const {publicEvents,publicBoardGuide,publicBoard,eligibleScripts}=require('./cloud-delivery');
for(const id of new Set(Array.from({length:11},(_,i)=>eligibleScripts(i+5)).flat())){
  const board=publicBoard(id),guide=publicBoardGuide(id);
  assert(board.length && board.every(r=>r.name&&r.rule&&(id==='edo'?'tomdv':'tomd').includes(r.type)));
  assert(guide.name && guide.notes.slice(0,2).every(([label,text])=>label&&text));
}
const state={startedSeq:2,players:[{id:'a',seat:1},{id:'b',seat:2}],events:[]};
function add(type,payload){state.events.push({seq:state.events.length+1,round:1,phase:'day',type,payload});}
add('public_announcement',{text:'上一局'});
add('player_died',{player:'a',cause:'imp'});
add('information_delivered',{recipient:'b',content:'私密信息'});
add('nomination_started',{actor:'a',target:'b',character:'imp'});
add('vote_recorded',{player:'b',yes:true,character:'spy'});
add('juggle_declared',{actor:'b',guesses:[{player:'a',role:'chef'}],correct:1});
add('public_announcement',{text:'已撤回'});
add('action_undone',{from:7,to:7});
assert.deepEqual(publicEvents(state).map(e=>e.text),['2号公开杂耍猜测：1号是厨师。','2号投了赞成票。','1号提名了2号。']);
console.log('PASS public board, public event projection, game boundaries and undo');
const {openingCard}=require('./cloud-delivery');
const reference=require('./cloud-delivery').playerReference();
const texts=require('./player-board-text.json');
const asylum=require('./fixtures/asylum-v1.1.1.json');
for(const [script,{roles,notes}] of Object.entries(reference)){
  const board=publicBoard(script);
  assert.equal(board.length,Object.keys(roles).length);
  assert.deepEqual(notes,publicBoardGuide(script).notes);
  for(const [role,text] of Object.entries(roles)){
    const row=board.find(x=>x.name===text.name);
    assert.equal(row.rule,text.rule);
    if(script==='asylum')assert.equal(row.rule,asylum.find(r=>r.name===row.name).ability);
    else if(!['edo','oasis'].includes(script))assert.deepEqual(text,texts[script]?.[role]||texts.official[role]);
    if(['drunk','marionette','doll','hermit','lunatic','kagutsu'].includes(role))continue;
    const card=openingCard({script,players:[{seat:1,role,shown:role}]},1);
    assert.equal(card.name,text.name);
    assert.equal(card.rule,text.rule);
  }
}
assert.equal(Object.keys(texts.hengxing).length,24);
assert.notEqual(reference.hengxing.roles.savant.rule,reference.sv.roles.savant.rule);
