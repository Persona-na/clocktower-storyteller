// The storyteller publishes only player-safe choices from the active rules engine.
const {artistQuestionForm,arcanistGuessForm,damselGuessForm,playerBallot}=require('./cloud-delivery');
function playerActions(db,autoResolve){
  db.exec(`CREATE TABLE IF NOT EXISTS action_menu_cloud(game INTEGER PRIMARY KEY,revision INTEGER,menu TEXT);
    CREATE TABLE IF NOT EXISTS player_prompt_cloud(id INTEGER PRIMARY KEY,game INTEGER,seat INTEGER,round INTEGER,phase TEXT,label TEXT,options TEXT,answered INTEGER DEFAULT 0);
    CREATE TABLE IF NOT EXISTS action_request_cloud(id INTEGER PRIMARY KEY,game INTEGER,seat INTEGER,scope TEXT,form TEXT,answer TEXT,summary TEXT,status TEXT);
    CREATE INDEX IF NOT EXISTS action_request_pending ON action_request_cloud(game,status,seat);`);
  const notices=require('./player-notices').playerNotices(db);
  const fail=msg=>{throw Object.assign(Error(msg),{status:409});};
  const mail=(game,seat,text)=>db.prepare('INSERT INTO mail_cloud(game,seat,sender,content) VALUES(?,?,?,?)').run(game,seat,'行动记录',text);
  function menus(s){
    const row=db.prepare('SELECT menu FROM action_menu_cloud WHERE game=? AND revision=?').get(s.startedSeq,s.revision);
    const forms=row?JSON.parse(row.menu).filter(f=>f.id!=='artist_question'&&f.id!=='arcanist'&&f.id!=='damsel'&&f.id!=='vote'):[];
    const ballot=playerBallot(s);if(ballot)forms.push(ballot);
    for(const player of s.players||[]){
      const artist=artistQuestionForm(s,player);if(artist)forms.push(artist);
      const arc=arcanistGuessForm(s,player);if(arc)forms.push(arc);
      const guess=damselGuessForm(s,player);if(guess)forms.push(guess);}
    return forms;
  }
  function publish(s,body){
    if(body.game!==s.startedSeq || body.revision!==s.revision)fail('对局已更新');
    if(!Array.isArray(body.forms)||body.forms.length>160)fail('行动选项无效');
    db.prepare('INSERT OR REPLACE INTO action_menu_cloud VALUES(?,?,?)').run(s.startedSeq,s.revision,JSON.stringify(body.forms));
    // Expire choices only after the host has published the new SOP.
    const available=menus(s);
    for(const r of pending(s)){
      const artist=available.find(f=>f.id==='artist_question'&&f.seat===r.seat);
      if(artist&&r.form.id==='artist_question'&&r.form.directed&&r.scope.startsWith(artist.scope+'/instruction/')){
        db.prepare('UPDATE action_request_cloud SET scope=?,form=? WHERE id=?').run(artist.scope,JSON.stringify(artist),r.id);
        continue;
      }
      if(!available.some(f=>f.seat===r.seat && f.scope===r.scope)){
        db.prepare("UPDATE action_request_cloud SET status='expired' WHERE id=?").run(r.id);
        mail(s.startedSeq,r.seat,r.summary+' · 行动时机已过');
      }
    }
  }
  function pending(s){
    return db.prepare("SELECT id,seat,scope,form,answer,summary FROM action_request_cloud WHERE game=? AND status='pending' ORDER BY id").all(s.startedSeq)
      .map(r=>({...r,form:JSON.parse(r.form),answer:JSON.parse(r.answer)}));
  }
  function submit(s,seat,b){
    const form=menus(s).find(f=>f.scope===b.scope && f.seat===seat);
    if(!form || form.kind==='question' || b.game!==s.startedSeq)fail('行动时机已变化，请刷新');
    if(form.id==='damsel'&&(form.directed||s.v5DamselSpent||s.v5Outcome||!['day','night'].includes(s.phase)))
      fail('当前无法猜测落难少女');
    if(form.id==='damsel'&&pending(s).some(r=>r.form.id==='damsel'&&r.seat!==seat))
      fail('已有爪牙提交猜测，请等待说书人确认');
    if(form.id==='nominate'){
      const nominations=s.nominations||[];
      if(s.phase!=='day'||s.executed||s.v5Outcome||s.currentVote||
         (s.nominationRound!==s.round&&!nominations.length))fail('当前未开放新提名');
      const actor=s.players.find(p=>p.seat===seat),target=s.players.find(p=>p.seat===b.answer?.targets?.[0]);
      if(!actor?.alive||!target||actor.frozen||target.frozen||nominations.some(n=>n.actor===actor.id||n.target===target.id))fail('今日提名资格或目标已变化');
      if(pending(s).some(r=>r.form.id==='nominate'))fail('已有提名正在处理，请在该次结束后再提名');
    }
    if(form.id==='vote'&&s.currentVote?.debating)fail('请等待辩护结束后投票');
    if(form.id==='psychopath'&&s.nominationRound===s.round)fail('提名已开放');
    const {targets,roles,pass}=b.answer||{};
    if(!Array.isArray(targets)||!Array.isArray(roles)||typeof pass!=='boolean')fail('无效选项');
    if(pass){
      if(!form.optional||targets.length||roles.length)fail('不能跳过此行动');
    }else{
      if(targets.length<form.min||targets.length>form.max||targets.some(n=>!form.targets.includes(n))||
        (!form.pairs && new Set(targets).size!==targets.length))fail('请选择有效座位');
      if(roles.length!==(form.pairs?targets.length:form.roles.length?1:0)||roles.some(k=>!form.roles.some(r=>r.id===k)))fail('请选择有效角色');
    }
    const answer={targets,roles,pass};
    if(form.question){
      const question=b.answer.question;
      if(typeof question!=='string'||!question.trim()||question.length>500)fail('请输入 1–500 字的问题');
      answer.question=question.trim();
    }
    const names=roles.map(k=>form.roles.find(r=>r.id===k).label);
    const choices=form.pairs?targets.map((n,i)=>n+'号 · '+names[i]):[...targets.map(n=>n+'号'),...names];
    const summary=form.label+(answer.question?' · '+answer.question:'')+(pass?' · 本次放弃':choices.length?' · '+choices.join('、'):'');
    const old=pending(s).find(r=>r.seat===seat&&(r.scope===form.scope||(form.id==='artist_question'&&r.form.id===form.id&&r.scope.startsWith(form.scope+'/instruction/'))));
    if(old && JSON.stringify(old.answer)===JSON.stringify(answer))return {automatic:false};
    if(old&&(form.id==='artist_question'||form.id==='arcanist'||form.directed||form.kind==='night'||form.id==='damsel'))fail('本步选择已提交，等待说书人处理');
    if(old)db.prepare("UPDATE action_request_cloud SET status='replaced' WHERE id=?").run(old.id);
    const inserted=db.prepare("INSERT INTO action_request_cloud(game,seat,scope,form,answer,summary,status) VALUES(?,?,?,?,?,?,'pending')")
      .run(s.startedSeq,seat,form.scope,JSON.stringify(form),JSON.stringify(answer),summary);
    if(form.id!=='artist_question'&&!form.directed&&(s.phase!=='night'||s.script==='edo')&&autoResolve?.(s,form,answer,Number(inserted.lastInsertRowid)))return {automatic:true};
    if(form.id==='vote')fail('投票未记录，请刷新后重试');
    mail(s.startedSeq,seat,summary+(form.kind==='public'?' · 等待说书人确认公开':' · 选择已记录'));
    return {automatic:false};
  }
  function transact(fn){
    db.exec('BEGIN IMMEDIATE');
    try{const result=fn();db.exec('COMMIT');return result;}catch(e){db.exec('ROLLBACK');throw e;}
  }
  function reject(s,id,reason){
    const r=pending(s).find(r=>r.id===id);if(!r)fail('申报已处理');
    db.prepare("UPDATE action_request_cloud SET status='rejected' WHERE id=?").run(id);
    if(reason!=null&&(typeof reason!=='string'||reason.length>300))fail('原因最多 300 字');
    const text=reason?.trim()||'说书人退回了这次选择，请重新提交。';
    notices.add(s.startedSeq,r.seat,'retry',{scope:r.scope,text});
    mail(s.startedSeq,r.seat,r.summary+' · '+text);
  }
  function publicEvent(e){
    const p=e.payload||{};
    if(e.type==='ability_chosen'&&['slayer','klutz','elementalist'].includes(p.ability))return p.ability;
    if(e.type==='ability_resolved'&&(['psychopath','goblin'].includes(p.ability)||(p.ability==='damsel'&&p.target!=null)))return p.ability;
    return {juggle_declared:'juggler',bard_declared:'bard',news_published:'paperboy',snowman_guessed:'snowman_guess',potion_used:'potion_'+p.potion}[e.type];
  }
  // Called inside the game-save transaction, before any effects or mail are committed.
  function consume(state,events,id){
    if(events.some(e=>e.type==='vote_recorded')&&(!id||!pending(state).some(r=>r.id===id&&r.form.id==='vote')))
      fail('请等待对应玩家在客户端投票');
    const guarded=events.map(publicEvent).filter(Boolean);
    const nightEvents=events.filter(e=>['ability_chosen','ability_resolved','ability_passed'].includes(e.type));
    if(!id&&!guarded.length&&!nightEvents.length)return;
    const row=db.prepare("SELECT state FROM games WHERE id='local'").get();
    const old=JSON.parse(row.state);
    const menu=menus(old);
    const night=menu.find(f=>f.kind==='night');
    if(!id&&!guarded.length){
      if(old.phase==='night'&&nightEvents.length){
        const ready=db.prepare('SELECT 1 FROM action_menu_cloud WHERE game=? AND revision=?').get(old.startedSeq,old.revision);
        if(!ready)fail('正在同步本步行动，请稍后确认');
        if(night)fail('需要先收到并确认本步玩家选择');
      }
      return;
    }
    const r=pending(state).find(r=>r.id===id);
    if(!r||guarded.some(k=>k!==r.form.id))fail('请先由对应玩家申报，再从待处理行动确认');
    const current=menu.find(f=>f.scope===r.scope && f.seat===r.seat);
    if(!current)fail('行动时机已变化');
    const seatOf=id=>old.players.find(p=>p.id===id)?.seat;
    if(current.kind==='night'&&current.binding){
      const {actor,ability}=current.binding;
      const steps=nightEvents.filter(e=>e.payload.actor===actor&&e.payload.ability===ability);
      const finished=steps.find(e=>e.type===(r.answer.pass?'ability_passed':'ability_resolved'));
      if(!finished)fail('本次夜间行动与玩家申报不符');
      if(!r.answer.pass){
        const chosen=steps.find(e=>e.type==='ability_chosen')||finished;
        const targets=(chosen.payload.targets||[]).map(seatOf);
        if(JSON.stringify(targets)!==JSON.stringify(r.answer.targets)||
           (r.answer.roles.length&&chosen.payload.choice!==r.answer.roles[0]))fail('夜间目标或角色与玩家提交不符');
      }
    }
    if(r.answer.targets.some(n=>!current.targets.includes(n))||r.answer.roles.some(k=>!current.roles.some(o=>o.id===k)))fail('所选目标已变化，请退回重选');
    for(const e of events.filter(e=>publicEvent(e))){
      const p=e.payload;
      if(seatOf(p.actor||p.player)!==r.seat)fail('行动者与申报不符');
      let targets=p.target?[seatOf(p.target)]:(p.targets||[]).map(seatOf);
      if(e.type==='juggle_declared'){
        targets=p.guesses.map(g=>seatOf(g.player));
        if(JSON.stringify(p.guesses.map(g=>g.role))!==JSON.stringify(r.answer.roles))fail('杂耍角色与申报不符');
      }
      if(e.type==='potion_used' && p.potion==='revive' && p.effective!==false)
        targets=[seatOf(events.find(e=>e.type==='player_revived'&&e.payload.source===p.player)?.payload.player)];
      if(p.effective!==false && JSON.stringify(targets)!==JSON.stringify(r.answer.targets))fail('行动目标与申报不符');
    }
    const receipt=events.find(e=>e.type==='player_action_confirmed')?.payload;
    const claim=r.form.directed && old.phase==='day' && events.some(e=>e.type==='day_claim_confirmed'&&e.payload.action===r.form.id&&seatOf(e.payload.actor)===r.seat);
    if(receipt?.request!==id || receipt.seat!==r.seat || receipt.scope!==r.scope || (r.form.kind==='public'&&!claim&&!guarded.includes(r.form.id)))fail('申报与本次行动不符');
    db.prepare("UPDATE action_request_cloud SET status='done' WHERE id=?").run(id);
    mail(state.startedSeq,r.seat,r.summary+(r.form.kind==='public'?' · 已确认公开并结算':receipt.automatic?' · 选择已记录':' · 已处理'));
  }
  function prompts(s,seat){
    if(s.phase==='ended')return [];
    return db.prepare('SELECT id,label,options FROM player_prompt_cloud WHERE game=? AND seat=? AND round=? AND phase=? AND answered=0 ORDER BY id')
      .all(s.startedSeq,seat,s.round,s.phase).map(p=>({id:'prompt',scope:String(p.id),label:p.label,seat,kind:'prompt',min:0,max:0,targets:[],
        roles:JSON.parse(p.options).map((label,i)=>({id:String(i),label}))}));
  }
  function ask(s,seat,body){
    if(s.phase==='ended'||typeof body.label!=='string'||!body.label.trim()||body.label.length>500||!Array.isArray(body.options)||
       body.options.length<2||body.options.length>50||body.options.some(x=>typeof x!=='string'||!x.trim()||x.length>100)||
       new Set(body.options).size!==body.options.length)fail('请提供问题及至少两个不同的有效选项');
    db.prepare('INSERT INTO player_prompt_cloud(game,seat,round,phase,label,options) VALUES(?,?,?,?,?,?)')
      .run(s.startedSeq,seat,s.round,s.phase,body.label.trim(),JSON.stringify(body.options));
    mail(s.startedSeq,seat,'说书人发起选择：'+body.label.trim());
  }
  function answer(s,seat,b){
    const f=prompts(s,seat).find(x=>x.scope===b.scope),choice=f?.roles.find(r=>r.id===b.choice);
    if(!choice||b.game!==s.startedSeq)fail('选项已失效，请刷新');
    db.prepare('UPDATE player_prompt_cloud SET answered=1 WHERE id=?').run(Number(f.scope));
    db.prepare('INSERT INTO mail_cloud(game,seat,sender,content) VALUES(?,?,?,?)').run(s.startedSeq,seat,'玩家',f.label+' · '+choice.label);
  }
  return {menus,pending,consume,prompts,ask:(s,n,b)=>transact(()=>ask(s,n,b)),answer:(s,n,b)=>transact(()=>answer(s,n,b)),publish:(s,b)=>transact(()=>publish(s,b)),submit:(s,n,b)=>transact(()=>submit(s,n,b)),reject:(s,id,reason)=>transact(()=>reject(s,id,reason))};
}
module.exports={playerActions};
