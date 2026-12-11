const crypto=require('node:crypto');
const {promisify}=require('node:util');
const {validateNickname}=require('./lobby');
const derive=promisify(crypto.scrypt);
const hash=s=>crypto.createHash('sha256').update(s).digest('hex');
const fail=(status,msg)=>{throw Object.assign(Error(msg),{status});};
function nickname(value){
 const n=validateNickname(value);
 if(!n||/^[PH]\d+$/i.test(n))fail(400,'请填写昵称，系统编号不能作为昵称');
 return n;
}
async function credential(password){
 if(typeof password!=='string'||[...password].length<8||Buffer.byteLength(password)>512)fail(400,'密码至少 8 个字符，支持中文，最多 512 字节');
 const salt=crypto.randomBytes(16).toString('hex');
 return salt+':'+(await derive(password,salt,64)).toString('hex');
}
function accountStore(db){
 db.exec(`CREATE TABLE IF NOT EXISTS accounts(id INTEGER PRIMARY KEY AUTOINCREMENT, nickname TEXT NOT NULL UNIQUE COLLATE NOCASE, kind TEXT NOT NULL CHECK(kind IN ('player','host')), verifier TEXT NOT NULL, room INTEGER);
 CREATE TABLE IF NOT EXISTS host_invites(digest TEXT PRIMARY KEY, redeemed_by INTEGER UNIQUE REFERENCES accounts(id));
 CREATE TABLE IF NOT EXISTS account_sessions(digest TEXT PRIMARY KEY, owner INTEGER NOT NULL, expires INTEGER NOT NULL);
 CREATE INDEX IF NOT EXISTS account_sessions_expiry ON account_sessions(expires);
 CREATE TRIGGER IF NOT EXISTS account_limit BEFORE INSERT ON accounts WHEN NEW.kind='player' AND (SELECT count(*) FROM accounts WHERE kind='player')>=50 BEGIN SELECT RAISE(ABORT,'玩家账号首批 50 个名额已满'); END;`);
 if(!db.prepare('PRAGMA table_info(accounts)').all().some(c=>c.name==='disabled'))
   db.exec('ALTER TABLE accounts ADD COLUMN disabled INTEGER NOT NULL DEFAULT 0');
 const byId=id=>db.prepare('SELECT * FROM accounts WHERE id=?').get(id);
 const uid=a=>(a.kind==='host'?'H':'P')+String(a.id).padStart(4,'0');
 function safe(a){return a?{uid:uid(a),nickname:a.nickname,kind:a.kind}:null;}
 function insert(n,kind,v){
  try{return byId(Number(db.prepare('INSERT INTO accounts(nickname,kind,verifier) VALUES(?,?,?)').run(n,kind,v).lastInsertRowid));}
  catch(e){if(e.message.includes('UNIQUE'))fail(409,'昵称已被使用');if(e.message.includes('50'))fail(409,'首批 50 个玩家账号已满');throw e;}
 }
 const owners=()=>db.prepare("SELECT * FROM accounts WHERE kind='host' ORDER BY id").all();
 function seedHostInvite(digest){
   if(/^[a-f0-9]{64}$/.test(digest||'')&&!owners().length)
     db.prepare('INSERT OR IGNORE INTO host_invites(digest) VALUES(?)').run(digest);
 }
 function mintHostInvite(){
   const code=crypto.randomBytes(18).toString('base64url');
   db.prepare('INSERT INTO host_invites(digest) VALUES(?)').run(hash(code));
   return code;
 }
 const isSuperadmin=a=>a?.kind==='host'&&a.id===owners()[0]?.id;
 async function activate(n,p,code){
   const digest=hash(typeof code==='string'?code.trim():'');
   const available=()=>db.prepare('SELECT 1 FROM host_invites WHERE digest=? AND redeemed_by IS NULL').get(digest);
   const invalid=()=>fail(403,'邀请码无效或已使用');
   if(!available())invalid();
   n=nickname(n);const verifier=await credential(p);
   db.exec('BEGIN IMMEDIATE');
   try{
     if(!available())invalid();
     const a=insert(n,'host',verifier);
     db.prepare('UPDATE host_invites SET redeemed_by=? WHERE digest=?').run(a.id,digest);
     db.exec('COMMIT');return a;
   }catch(e){db.exec('ROLLBACK');throw e;}
 }
 async function create(n,p){
   n=nickname(n);
   if(db.prepare("SELECT count(*) AS n FROM accounts WHERE kind='player'").get().n>=50)fail(409,'首批 50 个玩家账号已满');
   return insert(n,'player',await credential(p));
 }
 async function login(n,p){
  if(typeof n!=='string'||typeof p!=='string'||Buffer.byteLength(p)>512)fail(403,'账号或密码有误');
  const key=n.trim().normalize('NFC'),a=/^[PH]\d+$/i.test(key)?byId(Number(key.slice(1))):db.prepare('SELECT * FROM accounts WHERE nickname=?').get(key);
  const [salt,v]=(a?.verifier||'00000000000000000000000000000000:'+'0'.repeat(128)).split(':');
  const check=await derive(p,salt,64);
  if(!v||!crypto.timingSafeEqual(check,Buffer.from(v,'hex'))||!a||(/^[PH]\d+$/i.test(key)&&uid(a)!==key.toUpperCase()))fail(403,'账号或密码有误');
  if(byId(a.id).disabled)fail(403,'此账号已停用');
  return a;
 }
 function issue(a,admin=false){const key=crypto.randomBytes(32).toString('base64url');db.prepare('DELETE FROM account_sessions WHERE expires<=?').run(Date.now());db.prepare('INSERT INTO account_sessions VALUES(?,?,?)').run(sessionDigest(key,admin),a.id,Date.now()+30*86400000);return key;}
 const sessionDigest=(k,admin)=>hash(admin?'admin:'+k:k);
 const session=(k,admin=false)=>typeof k==='string'&&/^[A-Za-z0-9_-]{43}$/.test(k)&&db.prepare('SELECT a.* FROM accounts a JOIN account_sessions s ON s.owner=a.id WHERE s.digest=? AND s.expires>? AND a.disabled=0').get(sessionDigest(k,admin),Date.now());
 function users(){
   const admin=owners()[0]?.id;
   return db.prepare('SELECT id,nickname,kind,disabled FROM accounts ORDER BY id').all().map(a=>({...safe(a),disabled:!!a.disabled,superadmin:a.id===admin}));
 }
 function findUser(id){
   const a=typeof id==='string'&&/^[PH][0-9]+$/.test(id)&&byId(Number(id.slice(1)));
   if(!a||uid(a)!==id)fail(404,'账号不存在');
   return a;
 }
 function setDisabled(a,disabled){
   if(typeof disabled!=='boolean')fail(400,'无效账号状态');
   if(disabled&&isSuperadmin(a))fail(409,'超级管理员账号须保持启用');
   db.exec('BEGIN IMMEDIATE');
   try{
     db.prepare('UPDATE accounts SET disabled=? WHERE id=?').run(Number(disabled),a.id);
     if(disabled)db.prepare('DELETE FROM account_sessions WHERE owner=?').run(a.id);
     db.exec('COMMIT');
   }catch(e){db.exec('ROLLBACK');throw e;}
 }
 return {activate,mintHostInvite,seedHostInvite,isSuperadmin,users,findUser,setDisabled,create,owners,login,safe,issue,session,logout:(k,admin=false)=>db.prepare('DELETE FROM account_sessions WHERE digest=?').run(sessionDigest(k||'',admin)),bind:(id,room)=>db.prepare('UPDATE accounts SET room=? WHERE id=?').run(room,id),rename:(a,n)=>{n=nickname(n);try{db.prepare('UPDATE accounts SET nickname=? WHERE id=?').run(n,a.id);}catch(e){if(e.message.includes('UNIQUE'))fail(409,'昵称已被使用');throw e;}return n;}};
}
module.exports={accountStore,hash,fail};
