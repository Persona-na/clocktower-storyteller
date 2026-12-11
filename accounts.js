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
 CREATE TABLE IF NOT EXISTS account_sessions(digest TEXT PRIMARY KEY, owner INTEGER NOT NULL, expires INTEGER NOT NULL);
 CREATE INDEX IF NOT EXISTS account_sessions_expiry ON account_sessions(expires);
 CREATE TRIGGER IF NOT EXISTS account_limit BEFORE INSERT ON accounts WHEN NEW.kind='player' AND (SELECT count(*) FROM accounts WHERE kind='player')>=50 BEGIN SELECT RAISE(ABORT,'玩家账号首批 50 个名额已满'); END;`);
 const byId=id=>db.prepare('SELECT * FROM accounts WHERE id=?').get(id);
 const uid=a=>(a.kind==='host'?'H':'P')+String(a.id).padStart(4,'0');
 function safe(a){return a?{uid:uid(a),nickname:a.nickname,kind:a.kind}:null;}
 function insert(n,kind,v){
  try{return byId(Number(db.prepare('INSERT INTO accounts(nickname,kind,verifier) VALUES(?,?,?)').run(n,kind,v).lastInsertRowid));}
  catch(e){if(e.message.includes('UNIQUE'))fail(409,'昵称已被使用');if(e.message.includes('50'))fail(409,'首批 50 个玩家账号已满');throw e;}
 }
 const owners=()=>db.prepare("SELECT * FROM accounts WHERE kind='host' ORDER BY id").all();
 async function create(n,p,kind='player',first=false){
   n=nickname(n);
   if(kind==='player'&&db.prepare("SELECT count(*) AS n FROM accounts WHERE kind='player'").get().n>=50)fail(409,'首批 50 个玩家账号已满');
   const v=await credential(p);
   if(first&&owners().length)fail(409,'首个说书人账号已激活');
   return insert(n,kind,v);
 }
 async function login(n,p){
  if(typeof n!=='string'||typeof p!=='string'||Buffer.byteLength(p)>512)fail(403,'账号或密码有误');
  const key=n.trim().normalize('NFC'),a=/^[PH]\d+$/i.test(key)?byId(Number(key.slice(1))):db.prepare('SELECT * FROM accounts WHERE nickname=?').get(key);
  const [salt,v]=(a?.verifier||'00000000000000000000000000000000:'+'0'.repeat(128)).split(':');
  const check=await derive(p,salt,64);
  if(!v||!crypto.timingSafeEqual(check,Buffer.from(v,'hex'))||!a||(/^[PH]\d+$/i.test(key)&&uid(a)!==key.toUpperCase()))fail(403,'账号或密码有误');
  return a;
 }
 function issue(a){const key=crypto.randomBytes(32).toString('base64url');db.prepare('DELETE FROM account_sessions WHERE expires<=?').run(Date.now());db.prepare('INSERT INTO account_sessions VALUES(?,?,?)').run(hash(key),a.id,Date.now()+30*86400000);return key;}
 const session=k=>k&&db.prepare('SELECT a.* FROM accounts a JOIN account_sessions s ON s.owner=a.id WHERE s.digest=? AND s.expires>?').get(hash(k),Date.now());
 return {create,owners,login,safe,issue,session,logout:k=>db.prepare('DELETE FROM account_sessions WHERE digest=?').run(hash(k||'')),bind:(id,room)=>db.prepare('UPDATE accounts SET room=? WHERE id=?').run(room,id),rename:(a,n)=>{n=nickname(n);try{db.prepare('UPDATE accounts SET nickname=? WHERE id=?').run(n,a.id);}catch(e){if(e.message.includes('UNIQUE'))fail(409,'昵称已被使用');throw e;}return n;}};
}
module.exports={accountStore,hash,fail};
