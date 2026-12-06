// Use the same synchronous rule functions as the grimoire. Only bundled code is evaluated.
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
let run;
function createEngine(){
  const manual=()=>{throw new Error('需要说书人裁定');};
  const ctx=vm.createContext({structuredClone,confirm:manual,prompt:manual,
    document:{getElementById:()=>({style:{}})},fetch:()=>new Promise(()=>{}),setTimeout:()=>{}});
  for(const file of ['catalog','rules','sv-rules','sv-ui','extra-rules','extra-ui','asylum-rules','asylum-ui','v5-rules','v5-ui','sword-rules','voyager-quests','sword-ui','sword-potions','app']){
    vm.runInContext(fs.readFileSync(path.join(__dirname,'public',file+'.js'),'utf8'),ctx,{filename:file+'.js'});
  }
  return vm.runInContext(`(function(state,form,answer,id){
    S=structuredClone(state);pendingResult=null;
    const actor=S.players.find(p=>p.seat===form.seat);
    const ids=answer.targets.map(n=>S.players.find(p=>p.seat===n).id);
    if(form.kind==='night'){
      const t=taskList()[0];if(!t)return null;
      if(t.r==='barber_swap'){
        if(!actor.alive||!isDemon(actor))return null;
        t.pending.demon=actor.id;
      }else if(t.p?.id!==actor.id)return null;
      if(answer.pass){
        if(isV5())v5Resolve(t,[],undefined,true);
        else if(scriptId()==='sword')swordResolve(t,[],0,'',true);
        else skipSVTask(t);
      }else{
        if(['fortune','dreamer','seamstress','raven','chambermaid','priest','mercenary','wiccan'].includes(t.r))return null;
        if(scriptId()==='sword'){
          if(swordInfo(t,swordTargets(t,ids)).length)return null;
          swordResolve(t,ids,0,'',false);
        }else{
          const choices=informationOptions(t,ids);
          const role=answer.roles[0];
          const choice=choices.find(c=>c.value===role || (t.r==='barber_swap'&&c.value==='swap'));
          if((choices.length||role)&&!choice)return null;
          if(isV5())v5Resolve(t,ids,choice?.value,false,'');
          else resolveNight(t,ids,choice,'');
        }
      }
    }else if(form.kind==='table'&&S.phase==='day'){
      if(form.id==='vote'){
        if(pendingVoters()[0]?.id!==actor.id)return null;
        recordVote(answer.roles[0]==='yes');
      }else if(form.id==='nominate')playerNominate(actor.id,ids[0]);
      else return null;
    }else if(form.kind==='private'&&form.id==='arcanist')swordArcGuess(actor,answer.roles[0]);
    else return null;
    const fresh=S.events.filter(e=>e.seq>state.seq);
    if(!fresh.length || fresh.some(e=>['information_delivered','potion_granted','quest_assigned'].includes(e.type)))return null;
    if(form.kind==='table'){
      const text=dayAnnouncement(fresh);
      if(text)event('public_announcement',{text});
    }
    event('player_action_confirmed',{request:id,seat:actor.seat,scope:form.scope,automatic:true});
    S.undo={state:undoSnapshot(state),from:state.seq+1,to:S.seq};
    return {state:S,events:S.events.filter(e=>e.seq>state.seq)};
  })`,ctx);
}
module.exports=function automaticResult(state,form,answer,id){
  if(!['night','table','private'].includes(form.kind))return null;
  run ||= createEngine();
  try{return run(state,form,answer,id);}
  catch{return null;} // A rule may require adjudication or reject a target. Keep the original request for review.
};
