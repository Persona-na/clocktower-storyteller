const assert=require('node:assert/strict');
const resolve=require('./auto-actions');
function game(first,second='chef'){
  const roles=[first,second,'soldier','saint','virgin','slayer'];
  return {script:'tb',round:2,phase:'night',seq:0,events:[],done:[],startedSeq:1,revision:1,pending:[],effects:[],nominations:[],bluffs:[],
    players:roles.map((role,i)=>({id:'p'+i,seat:i+1,role,shown:role,alive:true,vote:true,alignment:i===0?'evil':'good'}))};
}
const form={id:'night',kind:'night',seat:1,scope:'test'},answer={targets:[2],roles:[],pass:false};
const original=game('imp');
for(const role of ['imp','poisoner','sailor','fortune','seamstress']){
 const state=game(role);
 assert.equal(resolve(state,form,answer,7),null);
 assert.equal(resolve(state,form,{pass:true,roles:[],targets:[]},8),null);
 assert.equal(state.events.length,0);
}
assert.equal(resolve(original,{...form,kind:'public'},answer,11),null);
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

const {publicSeats,playerBallot}=require('./cloud-delivery');
const voting={...debate,currentVote:{...debate.currentVote,debating:false}};
voting.players[2].alive=false;voting.players[3].alive=false;voting.players[3].vote=false;
const first=playerBallot(voting);
assert.equal(first.seat,3);
const afterVote=resolve(voting,first,{targets:[],roles:['yes'],pass:false},18).state;
assert.equal(afterVote.players[2].vote,false);
assert.equal(playerBallot(afterVote).seat,5);
assert.equal(publicSeats(afterVote,new Map())[2].ghostVote,false);
voting.players[2].diedNight=voting.round;
assert.equal(publicSeats({...voting,phase:'night'},new Map())[2].ghostVote,undefined);
assert.equal(publicSeats(voting,new Map())[2].ghostVote,true);

// Exercise the actual two ballot buttons with a synchronous, cancellable dialog.
{
 const el=()=>({dataset:{},children:[],append(...nodes){this.children.push(...nodes)},insertBefore(n){this.append(n)}});
 let prompts=0,accepted=false,sent=[];
 const box=el(),ctx={document:{getElementById:()=>box,createElement:el},window:{confirm(text){
  prompts++;assert(text.includes(first.targetSeat+' 号'));return accepted;
 }}};
 require('node:vm').runInNewContext(require('node:fs').readFileSync(__dirname+'/public/player-actions.js','utf8'),ctx);
 function buttons(form){
  box.children=[];
  ctx.playerActionControls(body=>sent.push(body.answer.roles[0]))([form],'day',1);
  return box.children[0].children.at(-1).children;
 }
 const [yes,no]=buttons(first);
 yes.onclick();assert.equal(prompts,1);assert.deepEqual(sent,[]);
 no.onclick();assert.equal(prompts,1);assert.deepEqual(sent,['no']);
 accepted=true;buttons(first)[0].onclick();assert.equal(prompts,2);
 buttons(playerBallot(afterVote))[0].onclick();assert.equal(prompts,2);
 assert.deepEqual(sent,['no','yes','yes']);
 assert.equal(resolve(voting,first,{targets:[],roles:['no'],pass:false},19).state.players[2].vote,true);
}
