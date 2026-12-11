const el=id=>document.getElementById(id);
let users=[];
function message(text){el('status').textContent=text;}
function showConsole(active){
 el('login').hidden=active;
 for(const id of ['users','invites','logout'])el(id).hidden=!active;
 if(!active){users=[];el('rows').replaceChildren();el('issued').hidden=true;el('code').value=el('link').value='';}
}
function render(){
 const term=el('filter').value.trim().toLowerCase();
 const rows=users.filter(u=>(u.nickname+' '+u.uid).toLowerCase().includes(term)).map(u=>{
   const row=document.createElement('tr'),name=row.insertCell(),uid=document.createElement('small');
   name.textContent=u.nickname;uid.textContent=u.uid;name.append(uid);
   row.insertCell().textContent=u.superadmin?'超级管理员':u.kind==='host'?'说书人':'玩家';
   row.insertCell().textContent=u.disabled?'已停用':'启用';
   const actions=row.insertCell();
   function button(label,handler){
     const b=document.createElement('button');b.textContent=label;b.onclick=async()=>{b.disabled=true;try{await handler();}catch(e){message(e.message);}finally{b.disabled=false;}};actions.append(b);
   }
   button('改名',async()=>{const nickname=prompt('为 '+u.uid+' 设置昵称',u.nickname);if(nickname===null||nickname===u.nickname)return;
     await roomRequest('/api/admin/nickname',{uid:u.uid,nickname});await load();message('昵称已更新');});
   if(!u.superadmin)button(u.disabled?'启用':'停用',async()=>{
     if(!u.disabled&&!confirm('停用 '+u.nickname+' 并结束该用户的登录会话？'))return;
     await roomRequest('/api/admin/status',{uid:u.uid,disabled:!u.disabled});await load();message('账号状态已更新');});
   return row;
 });
 el('rows').replaceChildren(...rows);
}
async function load(){
 try{users=await roomRequest('/api/admin/users');showConsole(true);render();}
 catch(e){if(e.status===403){showConsole(false);return;}throw e;}
}
el('filter').oninput=render;
el('auth').onsubmit=async e=>{e.preventDefault();const form=e.currentTarget,b=e.submitter;b.disabled=true;
 try{await roomRequest('/api/admin/login',Object.fromEntries(new FormData(form)));form.reset();await load();message('');}
 catch(err){message(err.message);}finally{b.disabled=false;}};
el('logout').onclick=async()=>{try{await roomRequest('/api/admin/logout',{});showConsole(false);message('');}catch(e){message(e.message);}};
el('issue').onclick=async e=>{const b=e.currentTarget;b.disabled=true;
 try{const {code}=await roomRequest('/api/admin/host-invites',{});el('code').value=code;el('link').value=location.origin+'/host#access='+code;el('issued').hidden=false;message('邀请码已生成');}
 catch(err){message(err.message);}finally{b.disabled=false;}};
el('copy').onclick=async()=>{try{await navigator.clipboard.writeText(el('link').value);message('激活链接已复制');}catch{el('link').select();message('请复制选中的激活链接');}};
load().catch(e=>message(e.message));
