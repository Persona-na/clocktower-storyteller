const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const {DatabaseSync}=require('node:sqlite');
function playerAbilityState({id,name,seat,role,shown,alignment,alive,vote,...ability}){return ability}
const root=__dirname,file=process.env.GAME_DB_FILE||path.join(root,'data/game.sqlite');
const referenceJS='const PLAYER_REFERENCE='+JSON.stringify(require('./cloud-delivery').playerReference())+';';
function makeTable(filename){
const db=new DatabaseSync(filename);
db.exec(`PRAGMA journal_mode=WAL; CREATE TABLE IF NOT EXISTS games(id TEXT PRIMARY KEY,revision INTEGER NOT NULL,state TEXT NOT NULL); CREATE TABLE IF NOT EXISTS events(id INTEGER PRIMARY KEY AUTOINCREMENT,game_id TEXT,seq INTEGER,type TEXT,payload TEXT,created_at TEXT,UNIQUE(game_id,seq));`);
db.exec(`CREATE TABLE IF NOT EXISTS characters(id TEXT PRIMARY KEY,name TEXT,type TEXT,rule_data TEXT); CREATE TABLE IF NOT EXISTS players(id TEXT PRIMARY KEY,game_id TEXT,name TEXT,seat_no INTEGER,character_id TEXT,shown_character_id TEXT,alignment TEXT,alive INTEGER,dead_vote_available INTEGER,ability_state TEXT); CREATE TABLE IF NOT EXISTS effects(id TEXT PRIMARY KEY,game_id TEXT,kind TEXT,source_player_id TEXT,target_player_id TEXT,data TEXT);`);
const lobby=process.env.STORYTELLER_KEY ? require('./lobby').singleTable(db) : null;
function writeGame(state,events,revision){
  state.revision=revision;
  for(const e of events)db.prepare('INSERT INTO events(game_id,seq,type,payload,created_at) VALUES(?,?,?,?,?)').run('local',e.seq,e.type,JSON.stringify(e),new Date().toISOString());
  db.prepare('INSERT OR REPLACE INTO games VALUES(?,?,?)').run('local',state.revision,JSON.stringify(state));
  db.prepare('DELETE FROM players WHERE game_id=?').run('local');
  for(const p of state.players)db.prepare('INSERT INTO players VALUES(?,?,?,?,?,?,?,?,?,?)').run(p.id,'local',p.name||p.seat+'号',p.seat,p.role,p.shown,p.alignment,p.alive?1:0,p.vote?1:0,JSON.stringify(playerAbilityState(p)));
  db.prepare('DELETE FROM effects WHERE game_id=?').run('local');
  for(const [i,e] of state.effects.entries())db.prepare('INSERT INTO effects VALUES(?,?,?,?,?,?)').run('effect_'+i,'local',e.kind,e.source ?? null,e.target ?? null,JSON.stringify(e));
  if(deliver){deliver(state,events);lobby.record(state);}
}
const actions=lobby && require('./cloud-actions').playerActions(db,(state,form,answer,id)=>{
  const result=require('./auto-actions')(state,form,answer,id);
  if(!result)return false;
  actions.consume(result.state,result.events,id);
  writeGame(result.state,result.events,state.revision+1);
  return true;
});
const gateway=process.env.STORYTELLER_KEY ? require('./cloud').cloudGateway(db,process.env.STORYTELLER_KEY,lobby,actions) : null;
const deliver=gateway && require('./cloud-delivery').initDelivery(db);
async function handle(req,res){
if(req.method==='GET'&&req.url==='/player-reference.js'){
  res.setHeader('Content-Type','text/javascript; charset=utf-8');
  res.setHeader('Cache-Control','no-cache');
  return res.end(referenceJS);
}
if(gateway && await gateway(req,res))return;
if(req.url==='/api/game'&&req.method==='GET'){const row=db.prepare('SELECT * FROM games WHERE id=?').get('local');res.setHeader('Content-Type','application/json');return res.end(JSON.stringify(row?JSON.parse(row.state):null));}
if(req.url==='/api/game'&&req.method==='POST'){if(!gateway && req.headers.origin && req.headers.origin!=='http://'+req.headers.host){res.statusCode=403;return res.end('Forbidden origin');}let body='';for await(const c of req){body+=c;if(body.length>2000000)throw Error('请求过大');}const {state,expectedRevision,lobbyTicket,requestId,events=[]}=JSON.parse(body);if(!state||!Array.isArray(state.players)||!Array.isArray(events))throw Error('无效状态');db.exec('BEGIN IMMEDIATE');try{const old=db.prepare("SELECT revision,json_extract(state,'$.startedSeq') AS startedSeq FROM games WHERE id=?").get('local');if((old?.revision||0)!==expectedRevision){db.exec('ROLLBACK');res.statusCode=409;return res.end('对局已改变，请刷新后重试');}if(lobby && (!old || old.startedSeq!==state.startedSeq)) lobby.start(state,lobbyTicket);
else if(lobby && lobby.read()) throw Object.assign(Error('已进入下一桌候场，请刷新'),{status:409});
if(actions)actions.consume(state,events,requestId);
writeGame(state,events,expectedRevision+1);db.exec('COMMIT');res.setHeader('Content-Type','application/json');return res.end(JSON.stringify(state));}catch(e){if(db.isTransaction)db.exec('ROLLBACK');throw e;}}
if(req.url==='/api/events'){res.setHeader('Content-Type','application/json');return res.end(JSON.stringify(db.prepare('SELECT * FROM events ORDER BY id').all()));}
if(req.method!=='GET'){res.statusCode=405;return res.end();}const url=new URL(req.url,'http://localhost');const file=path.join(root,'public',url.pathname==='/'?'index.html':url.pathname);if(!file.startsWith(path.join(root,'public')+path.sep)){res.statusCode=403;return res.end();}res.setHeader('Content-Type',file.endsWith('.png')?'image/png':file.endsWith('.webp')?'image/webp':file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':'text/html; charset=utf-8');fs.createReadStream(file).on('error',()=>{res.statusCode=404;res.end('Not found');}).pipe(res);
}
return {db,lobby,handle};
}
const primary=makeTable(file);
const handler=process.env.STORYTELLER_KEY?require('./account-router').accountRouter(primary,file,makeTable):primary.handle;
const server=http.createServer(async(req,res)=>{try{await handler(req,res);}catch(e){res.statusCode=e.status||400;res.end(e.message);}});server.listen(Number(process.env.PORT||8787),'127.0.0.1',()=>console.log('http://127.0.0.1:'+server.address().port));
