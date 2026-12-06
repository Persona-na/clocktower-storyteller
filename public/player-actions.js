function playerActionControls(submit,boxId='actionChoices',statusId='actionStatus'){
  const box=document.getElementById(boxId),notice=document.getElementById(statusId);
  let previous='';
  function dropdown(label,opts){
    const wrap=document.createElement('label'),select=document.createElement('select');
    wrap.append(label,select);
    select.append(new Option('请选择',''),...opts.map(([text,value])=>new Option(text,value)));
    return {wrap,select};
  }
  return function draw(forms,game){
    const key=JSON.stringify([game,forms]);if(key===previous)return;previous=key;
    box.replaceChildren();notice.textContent='';
    for(const form of forms){
      const section=document.createElement('fieldset'),title=document.createElement('legend');
      title.textContent=form.label;section.append(title);
      const targetFields=[],roleFields=[];
      const roles=form.roles.map(r=>[r.label,r.id]);
      const seats=form.targets.map(n=>[n+' 号',n]);
      if(form.id==='bard'){
        for(const n of form.targets){
          const wrap=document.createElement('label'),input=document.createElement('input');
          input.type='checkbox';input.value=n;wrap.append(input,n+'号');section.append(wrap);targetFields.push(input);
        }
      }else{
        for(let i=0;i<form.max;i++){
          const field=dropdown((form.pairs?'猜测 ':'目标 ')+(form.max>1?i+1:''),seats);
          section.append(field.wrap);targetFields.push(field.select);
          if(form.pairs){const role=dropdown('角色',roles);section.append(role.wrap);roleFields.push(role.select);}
        }
      }
      if(roles.length&&!form.pairs&&form.id!=='vote'){
        const role=dropdown('选择',roles);section.append(role.wrap);roleFields.push(role.select);
      }
      const question=form.question?document.createElement('textarea'):null;
      if(question){question.maxLength=500;question.setAttribute('aria-label','你的问题');section.append(question);}
      async function send(pass,ballot){
        const targets=[],choices=ballot?[ballot]:[];
        if(!pass){
          for(let i=0;i<targetFields.length;i++){
            const field=targetFields[i];
            if(field.type==='checkbox'&&!field.checked)continue;
            if(form.pairs && Boolean(field.value)!==Boolean(roleFields[i].value)){notice.textContent='每组猜测都要同时选择座位和角色';return;}
            if(field.value)targets.push(Number(field.value));
          }
          for(const field of roleFields)if(field.value)choices.push(field.value);
          if(targets.length<form.min || (!form.pairs && new Set(targets).size!==targets.length) || (!form.pairs&&roles.length&&!choices.length)){
            notice.textContent='请完成选择，目标座位不可重复';return;
          }
        }
        let recorded=false;section.disabled=true;
        try{
          await submit(form.kind==='prompt'?{action:'answer',game,scope:form.scope,choice:choices[0]}:{action:'submit',game,scope:form.scope,answer:{targets,roles:choices,pass,...(question?{question:question.value}:{})}});
          recorded=true;notice.textContent=form.kind==='public'?'已申报，请在桌面公开，等候说书人确认。':'选择已记录。';
        }catch(e){notice.textContent=e.message;}finally{if(form.id!=='vote'||!recorded)section.disabled=false;}
      }
      if(form.id==='vote'){
        for(const role of form.roles){
          const button=document.createElement('button');button.textContent=role.label;
          button.onclick=()=>send(false,role.id);section.append(button);
        }
        box.append(section);continue;
      }
      const ok=document.createElement('button');ok.textContent=form.kind==='public'?'申报公开行动':'提交选择';ok.onclick=()=>send(false);section.append(ok);
      if(form.optional){const skip=document.createElement('button');skip.textContent='本夜放弃';skip.onclick=()=>send(true);section.append(skip);}
      box.append(section);
    }
  };
}
