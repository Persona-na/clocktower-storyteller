// Only the host builds these forms. Send seat numbers and public script labels,
// never character records, registration alternatives, or the storyteller's answers.
if(document.documentElement.classList.contains('cloud-host')){
  const queue=document.createElement('section');
  queue.hidden=true;queue.setAttribute('aria-label','玩家待处理行动');
  const panel=$('panel'),heading=document.createElement('h2'),requests=document.createElement('div');
  heading.textContent='待处理行动';
  queue.append(heading,requests);
  const nominations=document.createElement('section');
  nominations.hidden=true;nominations.setAttribute('aria-live','polite');
  panel.before(nominations,queue);
  function showNominations(rows){
    const key=JSON.stringify([S.startedSeq,rows.map(n=>[n.id,tableNickname(n.body.actorSeat),tableNickname(n.body.targetSeat)])]);
    if(nominations.dataset.key===key)return;
    nominations.dataset.key=key;nominations.hidden=!rows.length;
    nominations.replaceChildren(...rows.map(n=>{
      const line=document.createElement('p'),button=document.createElement('button');
      const seat=num=>num+'号'+tableNickname(num);
      line.append(seat(n.body.actorSeat)+' 提名了 '+seat(n.body.targetSeat)+'。 ');
      const game=S.startedSeq;
      button.textContent='知道了';button.onclick=async()=>{
        button.disabled=true;
        try{await roomRequest('/api/action-queue',{game,action:'read-nomination',id:n.id});line.remove();if(!nominations.children.length)nominations.hidden=true;}
        catch(err){button.disabled=false;toast(err.message);}
      };
      line.append(button);return line;
    }));
  }
  function showWorkbench(waiting,hasRequests){
    const night=S?.phase==='night';
    if(night&&panel.parentElement!==queue)queue.append(panel);
    if(!night&&panel.parentElement===queue)queue.after(panel);
    panel.classList.toggle('await-night-choice',!!(night&&waiting));
    const tools=panel.querySelector('#asylumWard:not(:empty),[data-night-tool]');
    queue.hidden=!(hasRequests||(night&&(!waiting||tools)));
  }
  let published='',sending='',signature='',currentForms=[],received=null;
  const pool=()=>scriptRoles().map(id=>({id,label:R[id][0]}));
  function buildForms(catalog=false){
    if(!S || S.phase==='ended')return [];
    const out=[],all=S.players.map(p=>p.seat),live=S.players.filter(p=>p.alive).map(p=>p.seat);
    const night=S.phase==='night'?taskList()[0]:null;
    const v=S.currentVote,discussion=S.phase==='day'&&!v&&!S.executed&&!S.v5Outcome;
    const events=currentGameEvents();
    // A public guess can resolve while another player is making their night choice.
    const last=events.at(-1);
    const nightRevision=last?.type==='player_action_confirmed'&&last.payload.afterGuessRevision===S.revision
      ?last.payload.nightRevision:S.revision;
    for(const p of S.players){
      const identity=role(p);
      const known=r=>identity===r || (p.role==='philosopher'&&p.gained===r) || (p.role==='alchemist'&&p.v5Alchemy===r) || (p.role==='arcanist'&&p.gained===r);
      function add(id,label,min,max,options={}){
        const kind=options.kind||'public';
        const context=kind==='night'?nightRevision:id==='goblin'||id==='potion_repeat'||id==='vote'||id==='nominate'?(v?.target||'')+'-'+S.nominations.length:'';
        const scope=[S.startedSeq,S.round,S.phase,p.seat,id,context].join('/');
        if(events.some(e=>e.type==='player_action_confirmed'&&e.payload.scope===scope))return;
        out.push({id,label,seat:p.seat,scope,kind,min,max,targets:all,roles:[],...(kind==='night'?{binding:{ability:night.r,actor:night.p.id}}:{}),...options});
      }
      if(discussion && !p.frozen && p.alive && nominationsOpen() && $('nominate') && !S.nominations.some(n=>n.actor===p.id)){
        const available=S.players.filter(q=>!q.frozen&&!S.nominations.some(n=>n.target===q.id)).map(q=>q.seat);
        if(available.length)add('nominate','提名一名玩家',1,1,{kind:'table',targets:available});
      }
      if(scriptId()==='edo'){
        if(discussion)edoDayForms(p,add);
        if(night?.p===p){
          const f=edoForm(night);
          if(f)add('night',f.label,f.min,f.max,f);
        }
        continue;
      }
      const artist=artistQuestionForm(S,p);if(artist)out.push(artist);
      const arc=arcanistGuessForm(S,p);if(arc)out.push(arc);
      const guess=damselGuessForm(S,p);
      if(guess)out.push(guess);
      if(S.pending?.some(q=>q.kind==='notice'&&q.player===p.id))continue;
      const offer=r=>catalog?scriptRoles().includes(r):known(r)||hasAbility(p,r);
      if(discussion && !p.frozen && p.alive){
        if(offer('slayer')&&(catalog||!p.used))add('slayer','猎手开枪',1,1);
        if(scriptRoles().includes('juggler')&&offer('juggler')&&(catalog||((p.firstDay||1)===S.round&&!p.juggle)))
          add('juggler','杂耍猜测',0,5,{pairs:true,roles:pool()});
        if(isAsylum()&&offer('bard')&&(catalog||p.bardDay!==S.round))add('bard','游歌者公开选择',0,live.length,{targets:live});
        if(isAsylum()&&(catalog||R[identity]?.[1]==='d'))add('snowman_guess','公开猜测雪人',1,1);
        if(isAsylum()&&offer('paperboy')&&(catalog||(p.news?.round===S.round&&!p.news.public)))add('paperboy','公开宣读已收到的新闻',0,0);
        if((isV5()||scriptId()==='oasis')&&offer('psychopath')&&!nominationsOpen()&&(catalog||p.v5Psychopath!==S.round))add('psychopath','精神病患者公开选择',1,1);
        if(scriptId()==='sword'&&offer('elementalist')&&live.length<=5&&(catalog||!abilityUsed(p,'elementalist')))add('elementalist','元素使公开处决',1,1);

      }
      if(isV5()&&S.phase==='day'&&p.alive&&!S.v5Outcome){
        if(offer('goblin')&&v?.target===p.id&&(catalog||p.v5Goblin!==S.round))add('goblin','被提名时宣称哥布林',0,0);
      }
      if((catalog&&offer('klutz')&&!p.alive)||(known('klutz')&&S.pending?.some(q=>q.kind==='klutz'&&q.player===p.id&&(S.phase==='day'||q.knownDead))))add('klutz','呆瓜公开选择',1,1,{targets:live});
      if(scriptId()==='sword'&&offer('apothecary')&&p.alive&&(catalog||(p.potionId&&!p.apothecaryResolved))){
        const dead=S.players.filter(q=>!q.alive).map(q=>q.seat);
        for(const k of catalog?Object.keys(SWORD_POTIONS):[p.potionId])if(k==='repeat'?S.phase==='day'&&v&&!v.votes.length&&!v.potionFirst:k==='reroll'?!v:S.phase==='day'&&!v&&(k!=='revive'||dead.length))
          add('potion_'+k,SWORD_POTIONS[k].name,k==='revive'?1:0,k==='revive'?1:0,{kind:k==='reroll'?'private':'public',targets:k==='revive'?dead:[]});
      }
      if(night?.r==='sacrifice'){
        if(p.id===S.players.find(isDemon)?.id)add('night','是否查看魔典',0,0,{kind:'night',optional:true});
        continue;
      }
      if(night?.r==='berserker'&&night.p.id===p.id&&S.berserkerOffer?.key===night.key){
        add('night','是否让已告知的爪牙角色死亡',0,0,{kind:'night',roles:[{id:'yes',label:'是'},{id:'no',label:'否'}]});
        continue;
      }
      if(night && ['barber_swap','v5_barber','as_doll'].includes(night.r)){
        const acting=night.r==='barber_swap'?$('barberDemon')?.value:night.p?.id;
        if(p.id===acting&&R[identity]?.[1]==='d'){
          const swap=night.r!=='as_doll';
          add('night',swap?'理发师 · 选择交换的两名玩家':'选择一名玩家成为玩偶',swap?2:1,swap?2:1,{kind:'night',optional:swap});
        }
        continue;
      }
      if(!night || night.p?.id!==p.id)continue;
      const r=night.r;
      if(scriptId()==='oasis'&&['engineer','al_choice','alhadikhia','professor','barber'].includes(r)){
        const n=oasisTargets(r);
        add('night',oasisName(r)+' · 今夜选择',n,n,{kind:'night',roles:oasisChoices(night),optional:r!=='al_choice',targets:r==='professor'?S.players.filter(q=>!q.alive&&q.diedNight!==S.round).map(q=>q.seat):all});
        continue;
      }
      const apparent=['v5_lunatic_pick','lunatic_attack'].includes(r)?identity:r==='v5_host_setup'?'lleech':r;
      const inherited=hasAbility(p,r)||p.simulatedGained===r;
      if(!known(apparent)&&!inherited)continue;
      // These are player choices. ST-owned selections (e.g. the Evil Twin's twin) stay private.
      const targetRoles=['fortune','raven','butler','monk','poisoner','imp','dreamer','seamstress','snakecharmer','witch','cerenovus','pithag','fanggu','vigormortis','nodashii','vortox','sailor','chambermaid','lleech','devilsadvocate','fearmonger','huntsman','pukka','exorcist','innkeeper','mercenary','wiccan','priest','hydra','overlord','shadowblade','unspeakable'];
      if(!targetRoles.includes(apparent)&&apparent!=='philosopher')continue;
      const [min,max]=scriptId()==='sword'?swordTargetRange(r,p):[needTargets(r),needTargets(r)];
      const roles=['philosopher','pithag','cerenovus'].includes(r)?pool().filter(q=>(r==='pithag'||['t','o'].includes(R[q.id][1]))&&!(isV5()&&r==='philosopher'&&q.id===r)):[];
      const publicAlive=q=>q.alive||q.diedNight===S.round;
      const targets=S.players.filter(q=>{
        if(['sailor','snakecharmer','chambermaid','huntsman','devilsadvocate','wiccan'].includes(apparent)&&!publicAlive(q))return false;
        if(['butler','monk','dreamer','seamstress','priest','chambermaid'].includes(apparent)&&q===p)return false;
        if(apparent==='exorcist'&&p.exorcistLast?.round===S.round-1&&p.exorcistLast.target===q.id)return false;
        if(apparent==='devilsadvocate'&&p.v5LastDANight===S.round-1&&p.v5LastDA===q.id)return false;
        return true;
      }).map(q=>q.seat);
      add('night',known(apparent)?R[apparent][0]+' · 今夜选择':'今夜选择',min,max,{kind:'night',targets,roles,optional:!!($('pass')||$('v5Pass')||$('swPass')||$('asPass')||$('asylumPass'))});
    }
    return out;
  }
  const dayRole=f=>f.id!=='artist_question'&&f.id!=='arcanist'&&f.id!=='damsel'&&!['night','table'].includes(f.kind);
  function forms(){
    if(S?.phase!=='day'||scriptId()==='edo')return buildForms();
    const events=currentGameEvents();
    const issued=new Map(events.filter(e=>e.round===S.round&&e.phase==='day'&&e.type==='day_instruction').map(e=>[e.payload.scope,e.seq]));
    return buildForms(true).flatMap(f=>{
      if(!dayRole(f))return [f];
      const seq=issued.get(f.scope);
      if(!seq)return [];
      const scope=f.scope+'/instruction/'+seq;
      return events.some(e=>e.type==='player_action_confirmed'&&e.payload.scope===scope)?[]:[{...f,scope,directed:true}];
    });
  }
  function instructionPanel(){
    if(scriptId()==='edo')return;
    const choices=buildForms(true).filter(dayRole);
    if(!choices.length||$('dayInstruction'))return;
    const box=document.createElement('fieldset');box.id='dayInstruction';
    const legend=document.createElement('legend');legend.textContent='发送日间行动指令';
    const seats=document.createElement('select'),abilities=document.createElement('select'),send=document.createElement('button');
    seats.setAttribute('aria-label','接收玩家');abilities.setAttribute('aria-label','日间行动');
    for(const n of new Set(choices.map(f=>f.seat)))seats.add(new Option(n+'号',n));
    function update(){
      const options=choices.filter(f=>f.seat===Number(seats.value));
      abilities.replaceChildren(...options.map(f=>new Option(f.label,f.scope)));
    }
    seats.onchange=update;update();send.textContent='发送指令';
    send.onclick=()=>act(()=>{
      const f=buildForms(true).find(f=>f.scope===abilities.value);
      if(!f||S.phase!=='day')throw Error('行动时机已变化');
      if(forms().some(item=>item.scope.startsWith(f.scope+'/instruction/')))throw Error('该指令已发送，正在等待处理');
      event('day_instruction',{seat:f.seat,scope:f.scope,action:f.id});
      toast('已向 '+f.seat+' 号发送指令');
    });
    box.append(legend,seats,abilities,send);panel.prepend(box);
  }
  function select(id,value){
    const el=$(id);if(!el)throw Error('当前工作台没有这项操作，请刷新');
    el.value=value;if(el.value!==String(value))throw Error('选项已变化，请重新申报');
    el.dispatchEvent(new Event('input'));el.dispatchEvent(new Event('change'));
  }
  function apply(r,judgment={}){
    if(busy)return;
    const f=currentForms.find(f=>f.scope===r.scope);
    if(!f || published!==S.startedSeq+'/'+S.revision)return toast('行动时机已变化，请刷新');
    const p=S.players.find(p=>p.seat===r.seat),ps=r.answer.targets.map(n=>S.players.find(p=>p.seat===n)),q=ps[0],roles=r.answer.roles;
    const receipt={request:r.id,seat:p.seat,scope:f.scope};
    if(f.id==='damsel'&&S.phase==='night'){
      const step=currentForms.find(item=>item.kind==='night');
      if(step){receipt.nightRevision=Number(step.scope.split('/').at(-1));receipt.afterGuessRevision=S.revision+1;}
    }
    try{
      if(f.kind==='night'){
        if(r.answer.pass){
          const pass=$('pass')||$('v5Pass')||$('swPass')||$('asPass')||$('asylumPass');if(!pass)throw Error('此步不能放弃');
          received=receipt;try{pass.onclick();}finally{received=null;}return;
        }
        const resolveButton=$('resolve')||$('swResolve');if(resolveButton)resolveButton.disabled=false;
        const input=$('seatInput')||$('swSeats');
        if(input){input.value=r.answer.targets.join(',');input.dispatchEvent(new Event('input'));}
        const roleSelect=$('berserkerDecision')||$('infoChoice')||$('v5Choice')||$('asChoice');
        if(roles.length){select(roleSelect.id,roles[0]);roleSelect.disabled=true;}
        const button=$('resolve')||$('swResolve');if(!button||button.disabled)throw Error('目标当前不可用，请退回玩家重选');
        const original=button.onclick;
        if(!button.dataset.receipt){
          button.dataset.receipt='1';button.onclick=()=>{
            const expected=button.playerChoice;
            if(input && input.value.trim()!==expected.targets.join(','))return toast('当前目标与玩家申报不符，请重新采用或退回');
            if(expected.roles.length && roleSelect?.value!==expected.roles[0])return toast('当前角色与玩家申报不符');
            received=button.actionReceipt;try{return original();}finally{received=null;}
          };
        }
        button.actionReceipt=receipt;button.playerChoice=r.answer;
        return;
      }
      if(f.directed && !buildForms().some(item=>item.seat===f.seat&&item.id===f.id)){
        if(!confirm(r.summary+'。确认记录本次宣称，技能不产生效果？'))return;
        received=receipt;
        try{act(()=>{
          event('day_claim_confirmed',{actor:p.id,action:f.id});
          const declaration={actor:p.id,ability:f.id,target:q?.id};
          if(['slayer','elementalist'].includes(f.id))event('ability_chosen',declaration);
          else if(['goblin','psychopath','damsel','klutz'].includes(f.id))event('ability_resolved',declaration);
          else if(f.id==='juggler')event('juggle_declared',{actor:p.id,guesses:ps.map((player,i)=>({player:player.id,role:roles[i]})),correct:null});
          else if(f.id==='bard')event('bard_declared',{actor:p.id,targets:ps.map(player=>player.id)});
          else if(f.id==='snowman_guess')event('snowman_guessed',{actor:p.id,target:q.id});
          else if(f.kind==='public')event('public_announcement',{text:p.seat+'号 · '+r.summary+'。'});
        });}finally{received=null;}
        return;
      }
      if(f.kind==='public'&&!confirm(r.summary+'。确认该玩家已在桌面公开此行动？'))return;
      received=receipt;
      try{
        const id=f.id;
        if(id.startsWith('edo_'))act(()=>edoVisit(p,id.slice(4),roles[0]));
        else if(id==='artist_question'){
          const resolve=isExpandedScript()?extraArtist:giveArtist;
          act(()=>resolve(p,r.answer.question,judgment.truth.value,judgment.answer.value));
        }else if(id==='nominate')act(()=>playerNominate(p.id,q.id));
        else if(id==='slayer')act(()=>(isExpandedScript()?extraShoot:resolveTbShot)(p,q,!!judgment.recluse?.checked));
        else if(id==='juggler')act(()=>saveJuggle(p,ps.map((q,i)=>({player:q.id,role:roles[i]}))));
        else if(id==='bard')act(()=>asylumBard(p,ps.map(q=>q.id)));
        else if(id==='paperboy')act(()=>asylumPublishNews(p));
        else if(id==='snowman_guess')act(()=>asylumSnowGuess(p,q));
        else if(id==='klutz')act(()=>resolveKlutz(S.pending.find(x=>x.kind==='klutz'&&x.player===p.id),q));
        else if(['goblin','psychopath','damsel'].includes(id)){
          act(()=>scriptId()==='oasis'?oasisDeclaration(id,p,q):resolveV5Declaration(id,p,q));
        }else if(id==='elementalist')act(()=>swordElementalist(p,q));
        else if(id==='arcanist')act(()=>swordArcGuess(p,roles[0]));
        else if(id.startsWith('potion_'))act(()=>{
          if(potionAvailable(p))useSwordPotion(p,q);
          else {p.apothecaryResolved=true;event('potion_used',{player:p.id,potion:p.potionId,effective:false});}
        });
      }finally{received=null;}
    }catch(e){toast(e.message);}
  }
  window.currentActionReceipt=()=>received;
  function updateNightTurn(active){
    const marker=document.querySelector('.night-timeline [aria-current="step"] small');
    if(!marker||S.phase!=='night')return;
    const form=currentForms.find(f=>f.kind==='night');
    const received=form&&active.some(r=>r.scope===form.scope);
    marker.textContent=received?'待说书人裁定':form?'等待 '+form.seat+' 号选择':'说书人处理';
  }
  function draw(rows){
    const active=rows.filter(r=>currentForms.some(f=>f.scope===r.scope));
    updateNightTurn(active);
    const form=currentForms.find(f=>f.kind==='night');
    const request=form&&active.find(r=>r.scope===form.scope);
    if(form){
      const input=$('seatInput')||$('swSeats');
      if(input){input.readOnly=true;input.placeholder='等待玩家选择座号';}
      const pass=$('pass')||$('v5Pass')||$('swPass')||$('asPass')||$('asylumPass');
      if(pass)pass.hidden=true;
      const button=$('resolve')||$('swResolve');
      if(button && (!request||request.answer.pass))button.disabled=true;
    }
    showWorkbench(form&&(!request||request.answer.pass),active.length);
    const key=JSON.stringify(active.map(r=>r.id));if(signature===key)return;signature=key;
    requests.replaceChildren();
    panel.querySelectorAll('[data-request-detail]').forEach(el=>el.remove());
    for(const r of active){
      const no=document.createElement('button');no.textContent='退回重选';
      no.onclick=async()=>{const reason=prompt('退回原因（可留空）','');if(reason===null)return;try{await roomRequest('/api/action-queue',{game:S.startedSeq,id:r.id,reason});await sync();}catch(e){toast(e.message);}};
      if(r.form.kind==='night'&&!r.answer.pass){
        apply(r);
        const confirmButton=$('resolve')||$('swResolve');
        const summary=document.createElement('p');
        summary.dataset.requestDetail='';
        const choices=[...r.answer.targets.map(n=>n+'号'),...r.answer.roles.map(id=>r.form.roles.find(o=>o.id===id)?.label)].filter(Boolean);
        summary.textContent=choices.length?'玩家已选择：'+choices.join('、'):'玩家已提交';
        panel.querySelector('h2')?.after(summary);
        const input=$('seatInput')||$('swSeats');
        if(input?.closest('label'))input.closest('label').hidden=true;
        if($('applySeats'))$('applySeats').hidden=true;
        if(r.answer.roles.length){
          const selected=$('berserkerDecision')||$('infoChoice')||$('v5Choice')||$('asChoice');
          if(selected)(selected.closest('label')||selected).hidden=true;
        }
        if(confirmButton){no.dataset.requestDetail='';confirmButton.after(no);}
        else{no.dataset.requestDetail='';summary.after(no);}
        continue;
      }
      const line=document.createElement('p');line.textContent=r.seat+'号 · '+r.summary+' ';
      const ok=document.createElement('button');
      ok.textContent=r.form.kind==='night'?'确认本夜放弃':r.form.kind==='public'?'确认已公开并结算':r.form.id==='nominate'?'处理提名触发的裁定':'确认处理';
      const judgment={};
      if(r.form.id==='slayer'&&S.players.some(p=>p.seat===r.answer.targets[0]&&p.role==='recluse')){
        const label=document.createElement('label');judgment.recluse=document.createElement('input');
        judgment.recluse.type='checkbox';label.append(judgment.recluse,'隐士此次识别为恶魔');line.append(label);
      }
      if(r.form.id==='artist_question'&&buildForms().some(f=>f.seat===r.seat&&f.id==='artist_question')){
        const actor=S.players.find(p=>p.seat===r.seat),labels={yes:'是',no:'否',unknown:'不知道'};
        for(const [key,title] of [['truth','真实答案'],['answer','告知玩家']]){
          const label=document.createElement('label');judgment[key]=document.createElement('select');
          label.append(title,judgment[key]);line.append(label);
        }
        for(const [key,title] of Object.entries(labels))judgment.truth.add(new Option(title,key));
        const options=()=>judgment.answer.replaceChildren(...artistChoices(actor,judgment.truth.value).map(k=>new Option(labels[k],k)));
        judgment.truth.onchange=options;options();
      }
      ok.onclick=()=>apply(r,judgment);line.append(ok,no);requests.append(line);
    }
  }
  async function sync(){
    if(!S || document.body.classList.contains('waiting-room')){queue.hidden=true;return;}
    const key=S.startedSeq+'/'+S.revision;
    if(sending)return;
    sending=key;
    try{
      const snapshot=await roomRequest('/api/action-queue?snapshot=1');
      if(busy || key!==S.startedSeq+'/'+S.revision || !snapshot.rows)return;
      if(snapshot.revision!==S.revision){
        const latest=await roomRequest('/api/game');
        if(!busy && key===S.startedSeq+'/'+S.revision){S=latest;targets=[];render();}
        return;
      }
      if(key!==published){
        const menu=forms();await roomRequest('/api/action-menu',{game:S.startedSeq,revision:S.revision,forms:menu});
        currentForms=menu;published=key;
      }
      const visits=document.getElementById('savantVisits');
      if(visits)visits.textContent=(snapshot.savantVisits||[]).map(n=>n+'号已请求拜访').join('、');
      showNominations(snapshot.nominationNotices||[]);
      draw(snapshot.rows);
    }catch(e){if(e.status!==409)console.warn('玩家行动同步失败',e.message);}
    finally{sending='';}
  }
  window.syncPlayerActions=()=>{
    const waiting=S?.phase==='night'&&forms().some(f=>f.kind==='night');
    showWorkbench(waiting,false);
    if(waiting){
      signature='';
      const input=$('seatInput')||$('swSeats');
      if(input){input.readOnly=true;input.placeholder='等待玩家选择座号';}
      const button=$('resolve')||$('swResolve');if(button)button.disabled=true;
      const pass=$('pass')||$('v5Pass')||$('swPass')||$('asPass')||$('asylumPass');
      if(pass)pass.hidden=true;
    }
    if(S?.phase==='day'){
      panel.querySelectorAll('[data-local-day]').forEach(el=>el.remove());
      instructionPanel();
      const nominateButton=$('nominate');
      if(nominateButton){
        for(const id of ['nom','target']){const label=$(id)?.closest('label');if(label)label.hidden=true;}
        nominateButton.textContent=nominationsOpen()?'提名已开放':'开启提名阶段';
        nominateButton.disabled=nominationsOpen()||S.executed;
        nominateButton.onclick=()=>act(openNominations);
      }
      if(S.currentVote?.debating){
        const button=document.createElement('button');
        button.className='primary';button.id='startNominationVote';
        button.textContent=name(S.currentVote.target)+'辩护结束，开始投票';
        button.onclick=()=>act(startNominationVote);
        if(!$(button.id))$('panel').prepend(button);
      }
    }
    if(S?.phase==='night'&&$('klutzImmediateDone'))$('klutzImmediateDone').disabled=true;
    signature='';
    sync();
  };
  window.syncPlayerActions();setInterval(sync,2000);
}
