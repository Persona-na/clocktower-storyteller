const assert=require('node:assert/strict');
const resolve=require('./auto-actions');
function game(first,second='chef'){
  const roles=[first,second,'soldier','saint','virgin','slayer'];
  return {script:'tb',round:2,phase:'night',seq:0,events:[],done:[],startedSeq:1,revision:1,pending:[],effects:[],nominations:[],bluffs:[],
    players:roles.map((role,i)=>({id:'p'+i,seat:i+1,role,shown:role,alive:true,vote:true,alignment:i===0?'evil':'good'}))};
}
const form={id:'night',kind:'night',seat:1,scope:'test'},answer={targets:[2],roles:[],pass:false};
const original=game('imp');
const killed=resolve(original,form,answer,7);
assert.equal(killed.state.players[1].alive,false);
assert.equal(original.players[1].alive,true);
assert.equal(killed.state.undo.state.players[1].alive,true);
assert(killed.events.at(-1).payload.automatic);
assert(!killed.events.some(e=>e.type==='information_delivered'));
const protectedResult=resolve(game('imp','soldier'),form,answer,8);
assert(protectedResult.state.players[1].alive);
assert.equal(resolve(game('imp','mayor'),form,answer,9),null);
assert.equal(resolve(game('fortune'),form,{...answer,targets:[2,3]},10),null);
assert.equal(resolve(original,{...form,kind:'public'},answer,11),null);
const poisoned=resolve(game('poisoner'),form,answer,12);
assert(poisoned.state.effects.some(e=>e.kind==='poison'&&e.target==='p1'));
console.log('PASS automatic targets: kill, protection, poison, undo snapshot; information, public and discretionary actions held');

const day={...game('slayer'),phase:'day'};
const nomination={...form,id:'nominate',kind:'table'};
assert.equal(resolve(day,nomination,answer,13),null);
day.nominationRound=day.round;
const debate=resolve(day,nomination,answer,14).state;
assert.equal(debate.currentVote.debating,true);
assert.equal(resolve(debate,nomination,answer,15),null);
const ballot={...nomination,id:'vote',seat:3};
assert.equal(resolve(debate,ballot,{targets:[],roles:['yes'],pass:false},16),null);
day.players[0].alive=false;
assert.equal(resolve(day,nomination,answer,17),null);
