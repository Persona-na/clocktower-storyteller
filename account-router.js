const fs=require('node:fs'),path=require('node:path');
const {accountStore,hash,fail}=require('./accounts');
const {publicBoardGuide}=require('./cloud-delivery');
function accountRouter(primary,file,makeTable){
 const store=accountStore(primary.db),tables=new Map(),attempts=new Map();
 store.seedHostInvite(process.env.STORYTELLER_LINK_SHA256);
 let hashing=0;
 function table(id){
   if(!tables.has(id))tables.set(id,id===store.owners()[0]?.id?primary:makeTable(file+'.host-'+id));
   return tables.get(id);
 }
 function hosts(){return store.owners().map(h=>({id:h.id,...table(h.id)}));}
 function state(t){const row=t.db.prepare("SELECT state FROM games WHERE id='local'").get();return row&&JSON.parse(row.state);}
 function inSeat(t,session){return t.lobby.read()?.members.some(m=>m.session===session)||t.db.prepare("SELECT 1 FROM seats_cloud WHERE session=? AND game=(SELECT json_extract(state,'$.startedSeq') FROM games WHERE id='local')").get(session);}
 function adopt(a,legacy){
   if(a.kind!=='player'||a.room||!legacy||!store.owners().length)return;
   const old=hash(legacy);
   if(!inSeat(primary,old))return;
   primary.lobby.transaction(()=>{
     primary.lobby.memberChange(old,a.nickname,'account:'+a.id);
     store.bind(a.id,store.owners()[0].id);
     const s=state(primary);if(s)primary.lobby.record(s);
   });
 }
 function join(a,invite,recovery){
   if(typeof invite!=='string'||!invite||invite.length>128)fail(400,'无效邀请');
   const sid='account:'+a.id;
   for(const t of hosts()){
     const r=t.lobby.read(),game=r?null:state(t);
     const binding=game&&t.db.prepare('SELECT invite FROM game_room_cloud WHERE game=?').get(game.startedSeq);
     const found=recovery&&game&&t.db.prepare('SELECT seat,session FROM seats_cloud WHERE game=? AND invite=?').get(game.startedSeq,hash(invite));
     if(recovery?!found:(r?.invite??binding?.invite)!==invite)continue;
     if(found?.session?.startsWith('account:')&&found.session!==sid)fail(409,'该座位已绑定其他账号');
     if(!recovery&&a.room===t.id&&inSeat(t,sid))return;
     t.lobby.transaction(()=>{
       if(found){
         const mine=t.db.prepare('SELECT seat FROM seats_cloud WHERE game=? AND session=?').get(game.startedSeq,sid);
         if(mine&&mine.seat!==found.seat)fail(409,'你已经绑定本局的其他座位');
         t.db.prepare('UPDATE seats_cloud SET invite=NULL,session=?,nickname=? WHERE game=? AND seat=?').run(sid,a.nickname,game.startedSeq,found.seat);
         t.lobby.record(game);
       }else{
         if(!r&&game&&!inSeat(t,sid)){
           const prior=t.db.prepare('SELECT seat FROM account_games WHERE owner=? AND game=?').get(a.id,game.startedSeq);
           const restored=prior&&t.db.prepare('UPDATE seats_cloud SET session=?,nickname=? WHERE game=? AND seat=? AND session IS NULL AND invite IS NULL').run(sid,a.nickname,game.startedSeq,prior.seat);
           if(!restored?.changes)fail(403,'对局已开始，请联系说书人确认座位');
         }else t.lobby.join(invite,sid,sid);
         t.lobby.memberChange(sid,a.nickname);
       }
     });
     store.bind(a.id,t.id);
     if(a.room&&a.room!==t.id)table(a.room).lobby.memberChange(sid,a.nickname,null);
     return;
   }
   fail(403,'房间已关闭或邀请已失效');
 }
 // The account binding is authoritative even after interruption between room writes.
 for(const t of hosts()){
   const stale=new Set([...(t.lobby.read()?.members.map(m=>m.session)||[]),...t.db.prepare("SELECT session FROM seats_cloud WHERE session LIKE 'account:%'").all().map(m=>m.session)]);
   for(const sid of stale)if(sid?.startsWith('account:')&&primary.db.prepare('SELECT room FROM accounts WHERE id=?').get(Number(sid.slice(8)))?.room!==t.id)t.lobby.memberChange(sid,'',null);
 }
 return async function route(req,res){
   const url=new URL(req.url,'http://localhost'),p=url.pathname;
   const cookies=Object.fromEntries((req.headers.cookie||'').split(/; */).map(v=>v.split('=')));
   let account=store.session(cookies.ct_session);
   if(account?.kind==='player'&&!account.room&&cookies.ct_player){
     adopt(account,cookies.ct_player);account=store.session(cookies.ct_session);
   }
   const post=req.method==='POST';
   if(post&&req.headers.origin&&req.headers.origin!=='https://'+req.headers.host)fail(403,'请求来源不符');
   if(p==='/admin'&&req.method==='GET'){
     res.setHeader('Cache-Control','no-store');res.setHeader('Content-Type','text/html; charset=utf-8');
     res.end(fs.readFileSync(path.join(__dirname,'public','admin.html')));return;
   }
   const adminApi=p.startsWith('/api/admin/');
   if(!adminApi&&!p.startsWith('/api/account/')){
     if(p==='/api/login')fail(403,'请登录说书人账号');
     if(p.startsWith('/api/')&&!account)fail(403,'请先登录');
     if(account&&account.kind==='player'&&p.startsWith('/api/')&&!['/api/lobby','/api/player','/api/feedback'].includes(p))fail(403,'需要说书人账号');
     if(account?.kind==='player'&&p.startsWith('/api/')&&!account.room)fail(403,'请打开房间邀请链接入座');
     if(account?.kind==='player'&&p.startsWith('/api/')){
       if(post&&req.headers['x-room-context']&&req.headers['x-room-context']!==String(account.room))fail(409,'房间已切换，请刷新');
       res.setHeader('X-Room-Context',String(account.room));
       req.checkAccount=()=>{if(store.session(cookies.ct_session)?.room!==account.room)fail(409,'房间或登录状态已改变，请刷新');};
     }
     req.account=account;
     return (account?.kind==='host'?table(account.id):account?.room?table(account.room):primary).handle(req,res);
   }
   res.setHeader('Cache-Control','no-store');res.setHeader('Content-Type','application/json; charset=utf-8');
   const json=v=>res.end(JSON.stringify(v));
   const cookie=(v,age)=>res.setHeader('Set-Cookie','ct_session='+v+'; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age='+age);
   const adminCookie=(v,age)=>res.setHeader('Set-Cookie','ct_superadmin='+v+'; HttpOnly; Secure; SameSite=Strict; Path=/api/admin; Max-Age='+age);
   const adminLogin=p==='/api/admin/login';
   const requireAdmin=()=>{
     const a=store.session(cookies.ct_superadmin,true);
     if(!store.isSuperadmin(a))fail(403,'请登录超级管理员账号');
   };
   if(adminApi&&!adminLogin)requireAdmin();
   if(!post){
     if(req.method!=='GET')fail(405,'请求方式不支持');
     if(p==='/api/admin/users')return json(store.users());
     if(p==='/api/account/me')return json(store.safe(account));
     if(p==='/api/account/history'&&account?.kind==='player'){
       const rows=hosts().flatMap(t=>t.db.prepare('SELECT game,seat,script,result FROM account_games WHERE owner=? ORDER BY game DESC').all(account.id).map(g=>({...g,script:publicBoardGuide(g.script)?.name||g.script,host:store.safe(store.owners().find(h=>h.id===t.id)).nickname})));
       return json(rows);
     }
     fail(403,'请先登录玩家账号');
   }
   if(!req.headers['content-type']?.startsWith('application/json'))fail(415,'需要 JSON');
   const chunks=[];let size=0;for await(const c of req){if((size+=c.length)>8192)fail(413,'内容太长');chunks.push(c);}
   const b=JSON.parse(Buffer.concat(chunks).toString());
   if(adminApi&&!adminLogin){
     requireAdmin();
     if(p==='/api/admin/host-invites')return json({code:store.mintHostInvite()});
     if(p==='/api/admin/logout'){store.logout(cookies.ct_superadmin,true);adminCookie('',0);return json({ok:true});}
     if(p==='/api/admin/status'){store.setDisabled(store.findUser(b.uid),b.disabled);return json({ok:true});}
     if(p==='/api/admin/nickname'){const target=store.findUser(b.uid),n=store.rename(target,b.nickname);
       if(target.kind==='player'&&target.room)table(target.room).lobby.memberChange('account:'+target.id,n);return json({nickname:n});}
     fail(404,'未知操作');
   }
   if(adminLogin||['/api/account/register','/api/account/login','/api/account/activate'].includes(p)){
     const now=Date.now();
     for(const [k,v] of attempts)if(v.until<=now)attempts.delete(k);
     const key=String(b.nickname??'').normalize('NFC').trim().toLowerCase(),bucket=attempts.get(key)||{n:0,until:now+300000};
     if(bucket.n>=12||attempts.size>4000)fail(429,'请稍后再试');
     bucket.n++;attempts.set(key,bucket);
     if(hashing>=64)fail(429,'登录请求较多，请稍后再试');
     hashing++;try{
     let a;
     if(p.endsWith('/activate')){
       a=await store.activate(b.nickname,b.password,b.access);
     }else if(p.endsWith('/register'))a=await store.create(b.nickname,b.password);
     else a=await store.login(b.nickname,b.password);
     if(adminLogin){
       if(!store.isSuperadmin(a))fail(403,'需要超级管理员账号');
       attempts.delete(key);store.logout(cookies.ct_superadmin,true);adminCookie(store.issue(a,true),2592000);return json({ok:true});
     }
     attempts.delete(key);adopt(a,cookies.ct_player);
     store.logout(cookies.ct_session);cookie(store.issue(a),2592000);return json(store.safe(a));
     }finally{hashing--;}
   }
   if(!account)fail(403,'请先登录');
   if(p==='/api/account/logout'){store.logout(cookies.ct_session);cookie('',0);return json({ok:true});}
   if(account.kind!=='player')fail(403,'需要玩家账号');
   if(p==='/api/account/join'){join(account,b.invite,b.recovery===true);return json({ok:true});}
   if(p==='/api/account/nickname'){
     const n=store.rename(account,b.nickname);
     if(account.room)table(account.room).lobby.memberChange('account:'+account.id,n);
     return json({nickname:n});
   }
   fail(404,'未知操作');
 };
}
module.exports={accountRouter};
