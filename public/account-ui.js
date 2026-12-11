async function accountEntry(el,status){
 const host=['/host','/index.html'].includes(location.pathname);
 const access=host&&new URLSearchParams(location.hash.slice(1)).get('access');
 let me;
 try{me=await roomRequest('/api/account/me');}catch(e){status(e.message);return;}
 if(location.pathname==='/'){location.replace('/player'+location.hash);return;}
 el('landing').hidden=true;
 if(!me||(host&&me.kind!=='host')){
   let mode=host?(access?'activate':'login'):'register';
   el('hostInviteCode').value=access||'';
   const draw=()=>{
     el('login').hidden=false;
     el('authTitle').textContent=(host?'说书人':'玩家')+({register:'注册',login:'登录',activate:'账号激活'}[mode]);
     el('nameLabel').textContent=mode==='login'?'账号编号或昵称':'昵称（最多 6 个字符）';
     el('accountPass').autocomplete=mode==='login'?'current-password':'new-password';
     el('authSubmit').textContent={register:'注册并继续',login:'登录',activate:'激活账号'}[mode];
     el('hostInviteField').hidden=mode!=='activate';
     el('hostInviteCode').required=mode==='activate';
     el('switchAuth').textContent=mode==='login'?(host?'使用邀请码激活':'注册新账号'):'已有账号，登录';
   };
   el('switchAuth').onclick=()=>{mode=mode==='login'?(host?'activate':'register'):'login';draw();};
   el('authForm').onsubmit=async e=>{e.preventDefault();const b=el('authSubmit');b.disabled=true;
     try{const a=await roomRequest('/api/account/'+mode,{nickname:el('accountName').value,password:el('accountPass').value,...(mode==='activate'?{access:el('hostInviteCode').value.trim()}:{})});
       if(a.kind==='host')location.replace('/host');
       else if(host){status('此入口需要说书人账号');}
       else location.reload();
     }catch(err){status(err.message);}finally{b.disabled=false;}
   };draw();return;
 }
 if(me.kind==='host'){location.replace('/host');return;}
 el('uid').textContent='账号编号　'+me.uid;el('nickname').value=me.nickname;
 el('accountTabs').hidden=false;
 el('gameTab').onclick=()=>{document.body.classList.remove('profile-view');el('profile').hidden=true;el('gameTab').setAttribute('aria-current','page');el('meTab').removeAttribute('aria-current');};
 el('meTab').onclick=async()=>{
   document.body.classList.add('profile-view');el('profile').hidden=false;el('meTab').setAttribute('aria-current','page');el('gameTab').removeAttribute('aria-current');
   try{const rows=await roomRequest('/api/account/history');
     el('gameHistory').replaceChildren(...(rows.length?rows.map(r=>r.script+' · '+r.seat+'号 · '+(r.result||'进行中')+' · '+r.host):['还没有参加过对局']).map(t=>{const li=document.createElement('li');li.textContent=t;return li;}));
   }catch(e){el('gameHistory').textContent=e.message;}
 };
 el('rename').onsubmit=async e=>{e.preventDefault();try{const a=await roomRequest('/api/account/nickname',{nickname:el('nickname').value});el('nickname').value=a.nickname;el('renameStatus').textContent='昵称已保存';}catch(err){el('renameStatus').textContent=err.message;}};
 el('logout').onclick=async()=>{try{await roomRequest('/api/account/logout',{});location.replace('/player');}catch(e){status(e.message);}};
 return me;
}
