const assert=require('node:assert/strict');
const {DatabaseSync}=require('node:sqlite');
const {playerActions}=require('./cloud-actions');
const db=new DatabaseSync(':memory:');
db.exec('CREATE TABLE games(id TEXT,state TEXT); CREATE TABLE mail_cloud(game,seat,sender,content)');
const actions=playerActions(db);
const state={startedSeq:1,round:1,phase:'day',revision:2,players:[{id:'a',seat:1},{id:'b',seat:2}]};
db.prepare("INSERT INTO games VALUES('local',?)").run(JSON.stringify(state));
const form={id:'slayer',kind:'public',label:'猎手开枪',scope:'test/1',seat:1,min:1,max:1,targets:[1,2],roles:[]};
const submit={game:1,scope:form.scope,answer:{targets:[2],roles:[],pass:false}};
const publish=forms=>actions.publish(state,{game:1,revision:2,forms});
publish([form]);
assert.throws(()=>actions.submit(state,2,submit));
assert.throws(()=>actions.submit(state,1,{...submit,answer:{...submit.answer,targets:[3]}}));
actions.submit(state,1,submit);actions.submit(state,1,submit);
assert.equal(actions.pending(state).length,1);
const original=actions.pending(state)[0];
const chosen={type:'ability_chosen',payload:{actor:'a',ability:'slayer',target:'b'}};
assert.throws(()=>actions.consume(state,[chosen]));
assert.throws(()=>actions.consume(state,[chosen],original.id));
const receipt={type:'player_action_confirmed',payload:{request:original.id,seat:1,scope:form.scope}};
assert.throws(()=>actions.consume(state,[{...chosen,payload:{...chosen.payload,target:'a'}},receipt],original.id));
assert.equal(actions.pending(state).length,1);
actions.consume(state,[chosen,receipt],original.id);
assert.equal(actions.pending(state).length,0);
assert.throws(()=>actions.consume(state,[chosen,receipt],original.id));
actions.submit(state,1,submit);actions.reject(state,actions.pending(state)[0].id);
assert.equal(actions.pending(state).length,0);
actions.submit(state,1,submit);publish([]);assert.equal(actions.pending(state).length,0);
actions.ask(state,1,{label:'你选择如何行动？',options:['使用','放弃']});
const prompt=actions.prompts(state,1)[0];
assert.equal(actions.prompts(state,2).length,0);
assert.throws(()=>actions.answer(state,2,{game:1,scope:prompt.scope,choice:'1'}));
assert.throws(()=>actions.answer({...state,phase:'night'},1,{game:1,scope:prompt.scope,choice:'1'}));
actions.answer(state,1,{game:1,scope:prompt.scope,choice:'1'});
assert.equal(actions.prompts(state,1).length,0);
assert.equal(db.prepare("SELECT content FROM mail_cloud WHERE sender='玩家'").get().content,'你选择如何行动？ · 放弃');
const {openingCard}=require('./cloud-delivery');
for(const [role,shown] of [['doll','juggler'],['hermit','pukka']]){
  const card=openingCard({script:'asylum',players:[{seat:1,role,shown}]},1);
  assert.equal(card.name,shown==='juggler'?'杂耍艺人':'普卡');
}
console.log('PASS seat-scoped actions, choice validation, public confirmation, duplicate/stale/rejected requests and custom questions');

const nightState={...state,phase:'night',revision:3};
db.prepare("UPDATE games SET state=? WHERE id='local'").run(JSON.stringify(nightState));
const night={...form,kind:'night',id:'night',scope:'test/night',binding:{ability:'innkeeper',actor:'a'}};
actions.publish(nightState,{game:1,revision:3,forms:[night]});
const resolved={type:'ability_resolved',phase:'night',payload:{actor:'a',ability:'innkeeper',targets:['b']}};
assert.throws(()=>actions.consume(nightState,[resolved]));
actions.submit(nightState,1,{...submit,scope:night.scope});
const request=actions.pending(nightState)[0];
const chosenNight={...resolved,type:'ability_chosen'};
const nightReceipt={type:'player_action_confirmed',payload:{request:request.id,scope:night.scope,seat:1}};
assert.throws(()=>actions.consume(nightState,[{...chosenNight,payload:{...chosenNight.payload,targets:['a']}},resolved,nightReceipt],request.id));
actions.consume(nightState,[chosenNight,resolved,nightReceipt],request.id);

// A private daytime instruction can never take the automatic settlement path.
const directed={...form,scope:'directed/1',id:'potion_reroll',kind:'private',directed:true};
const manual=playerActions(db,()=>{throw Error('unexpected automatic resolution');});
db.prepare("UPDATE games SET state=? WHERE id='local'").run(JSON.stringify(state));
publish([directed]);
assert.throws(()=>manual.submit(state,2,{...submit,scope:directed.scope}));
manual.submit(state,1,{...submit,scope:directed.scope});
const declaration=manual.pending(state)[0];
manual.consume(state,[
  {type:'day_claim_confirmed',payload:{actor:'a',action:'potion_reroll'}},
  {type:'player_action_confirmed',payload:{request:declaration.id,seat:1,scope:directed.scope}}
],declaration.id);
assert.equal(manual.pending(state).length,0);

const dusk={...state,script:'hengxing',phase:'night',players:[
  {seat:1,id:'a',role:'goblin'},{seat:2,id:'b',role:'poisoner'},{seat:3,id:'c',role:'imp'}
]};
const guesses=actions.menus(dusk).filter(f=>f.id==='damsel');
assert.deepEqual(guesses.map(f=>f.seat),[1,2]);
const guess={...submit,scope:guesses[0].scope};
actions.submit(dusk,1,guess);
assert.throws(()=>actions.submit(dusk,3,guess));
assert.throws(()=>actions.submit(dusk,2,{...guess,scope:guesses[1].scope}));
assert.equal(actions.menus({...dusk,phase:'day'}).find(f=>f.id==='damsel').scope,guesses[0].scope);
assert(!actions.menus({...dusk,v5DamselSpent:true}).some(f=>f.id==='damsel'));

const arcState={...state,script:'sword',round:2,players:[
  {id:'m',seat:1,alive:true,role:'arcanist',arcPair:['hero','priest']},
  {id:'h',seat:2,alive:true,role:'hero'}]};
const arcForms=()=>actions.menus(arcState).filter(f=>f.id==='arcanist');
assert.equal(arcForms().length,1);
const arc=arcForms()[0];
assert.deepEqual(Array.from(arc.roles,x=>x.id),['hero','priest']);
const arcSubmission={game:arcState.startedSeq,scope:arc.scope,answer:{targets:[],roles:['priest'],pass:false}};
assert.throws(()=>actions.submit(arcState,2,arcSubmission));
assert.throws(()=>actions.submit(arcState,1,{...arcSubmission,answer:{...arcSubmission.answer,roles:['fortune']}}));
actions.submit(arcState,1,arcSubmission);
assert.throws(()=>actions.submit(arcState,1,{...arcSubmission,answer:{...arcSubmission.answer,roles:['hero']}}));
arcState.players[0].arcGuessed=true;assert.equal(arcForms().length,0);
arcState.players[0].arcGuessed=false;arcState.round=1;assert.equal(arcForms().length,0);

const artistState={...state,startedSeq:9,script:'sv',round:2,currentVote:{target:'h',debating:true,votes:[]},
 players:[{role:'artist',seat:1,alive:true},{role:'philosopher',gained:'artist',seat:2,alive:true},{role:'witch',seat:3,alive:true}]};
const question=manual.menus(artistState).find(f=>f.id==='artist_question'&&f.seat===1);
assert(question?.question);
const ask={game:9,scope:question.scope,answer:{targets:[],roles:[],pass:false,question:'3号是恶魔吗？'}};
assert.throws(()=>manual.submit(artistState,3,ask));
manual.submit(artistState,1,ask);
assert.equal(manual.pending(artistState).length,1);
assert.throws(()=>manual.submit(artistState,1,{...ask,answer:{...ask.answer,question:'另一个问题'}}));
manual.reject(artistState,manual.pending(artistState)[0].id,'请澄清');
manual.submit(artistState,1,ask);
assert.equal(manual.pending(artistState).length,1);
artistState.players[0].used=true;
assert(!manual.menus(artistState).some(f=>f.seat===1&&f.id==='artist_question'));
assert(!manual.menus({...artistState,phase:'night'}).some(f=>f.id==='artist_question'));
