const {publicSeats,openingCard,publicBoard,publicBoardGuide,publicEvents}=require('./cloud-delivery');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const digest = value => crypto.createHash('sha256').update(value).digest('hex');
const token = () => crypto.randomBytes(32).toString('base64url');
const reject = (status, message) => { throw Object.assign(new Error(message), {status}); };

function canVisitSavant(state,p) {
  if(state.phase!=='day'||!p.alive||p.savantDay===state.round||p.oasisAdvice?.savant===state.round)return false;
  return p.role==='savant'||(['drunk','marionette'].includes(p.role)&&p.shown==='savant')
    ||(['philosopher','arcanist'].includes(p.role)&&p.gained==='savant');
}

function cloudGateway(db, secret, lobby, actions) {
  const chat=require('./game-chat').gameChat(db);
  if (secret.length < 32) throw Error('云端管理密钥过短');
  db.exec(`CREATE TABLE IF NOT EXISTS seats_cloud (
    game INTEGER, seat INTEGER, invite TEXT UNIQUE, session TEXT UNIQUE, card TEXT,
    PRIMARY KEY(game,seat));
    CREATE TABLE IF NOT EXISTS player_feedback_cloud(
      id INTEGER PRIMARY KEY, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      game INTEGER, phase TEXT NOT NULL, seat INTEGER NOT NULL, content TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS savant_visits_cloud(game INTEGER,round INTEGER,seat INTEGER,PRIMARY KEY(game,round,seat));
    CREATE TABLE IF NOT EXISTS mail_cloud (
    id INTEGER PRIMARY KEY, game INTEGER, seat INTEGER, sender TEXT, content TEXT);
  `);
  if(!db.prepare('PRAGMA table_info(seats_cloud)').all().some(column=>column.name==='nickname'))
    db.exec("ALTER TABLE seats_cloud ADD COLUMN nickname TEXT NOT NULL DEFAULT ''");
  const notices=require('./player-notices').playerNotices(db);
  function current() {
    const row = db.prepare("SELECT state FROM games WHERE id='local'").get();
    return row ? JSON.parse(row.state) : null;
  }
  return async function gateway(req,res) {
    const route = new URL(req.url,'http://localhost').pathname;
    const post = req.method === 'POST';
    if (post && req.headers.origin && req.headers.origin !== 'https://' + req.headers.host)
      reject(403,'请求来源不符');
    const admin = req.account?.kind==='host';
    res.setHeader('Referrer-Policy','no-referrer');
    res.setHeader('X-Content-Type-Options','nosniff');
    if (route.startsWith('/api/') || ['/', '/host','/player','/index.html'].includes(route)) res.setHeader('Cache-Control','no-store');
    function json(data) {
      res.setHeader('Content-Type','application/json; charset=utf-8');
      res.end(JSON.stringify(data));
      return true;
    }
    async function input() {
      if (!req.headers['content-type']?.startsWith('application/json')) reject(415,'需要 JSON');
      let size=0, chunks=[];
      for await (const chunk of req) {
        size+=chunk.length;
        if (size>(route==='/api/action-menu'&&admin?500000:24000)) reject(413,'内容太长');
        chunks.push(chunk);
      }
      req.checkAccount?.();
      return JSON.parse(Buffer.concat(chunks).toString());
    }
    const sessionHash='account:'+req.account?.id;
    if(['/api/player','/api/feedback'].includes(route)&&req.account?.kind!=='player')reject(403,'请先登录玩家账号');
    if(route==='/api/room-invite'&&req.method==='GET'){
      if(!admin)reject(403,'需要说书人登录');
      return json({invite:lobby.read()?.invite||db.prepare('SELECT invite FROM game_room_cloud WHERE game=?').get(current()?.startedSeq??-1)?.invite||null});
    }
    if(route==='/api/feedback'){
      if(!post)reject(405,'请使用提交按钮');
      const {text}=await input();
      const room=lobby.read(),state=room?null:current();
      const seat=room?room.members.findIndex(member=>member.session===sessionHash)+1:
        db.prepare('SELECT seat FROM seats_cloud WHERE game=? AND session=?').get(state?.startedSeq??-1,sessionHash)?.seat;
      if(!seat)reject(403,'请先入座再提交反馈');
      if(typeof text!=='string'||!text.trim()||text.length>2000)reject(400,'请填写 1–2000 字的反馈');
      db.prepare('INSERT INTO player_feedback_cloud(game,phase,seat,content) VALUES(?,?,?,?)')
        .run(state?.startedSeq??null,state?.phase??'waiting',seat,text.trim());
      return json({ok:true});
    }
    if (route==='/api/lobby') {
      if (!admin && !post) reject(403,'需要说书人登录');
      if (!post && req.method==='GET') return json(lobby.view(lobby.host(),null,true));
      if (!post) reject(405,'请求方式不支持');
      const body=await input();
      if(body.action==='dissolve'){
        if(!admin)reject(403,'需要说书人登录');
        return json(lobby.view(lobby.dissolve(body),null,true));
      }
      if(body.action==='open' && admin) return json(lobby.view(lobby.host(true),null,true));
      if(['join','nickname'].includes(body.action))reject(400,'请使用账号入口');
      return json(lobby.edit(body,sessionHash,admin && body.action!=='ready'));
    }
    if(route==='/api/join')reject(400,'请使用账号入口');
    if(['/api/action-menu','/api/action-queue'].includes(route)){
      if(!admin)reject(403,'需要说书人登录');
      const body=post?await input():null;
      const state=current();
      if(!state || lobby.read())return json([]);
      if(route==='/api/action-menu' && post){actions.publish(state,body);return json({ok:true});}
      if(route==='/api/action-queue' && post && body.action==='read-nomination'){
        if(body.game!==state.startedSeq||!Number.isSafeInteger(body.id))reject(409,'请刷新对局');
        notices.read(state.startedSeq,0,body.id);return json({ok:true});
      }
      if(route==='/api/action-queue' && post){if(body.game!==state.startedSeq)reject(409,'对局已切换');actions.reject(state,body.id,body.reason);return json({ok:true});}
      if(new URL(req.url,'http://localhost').searchParams.has('snapshot'))return json({revision:state.revision,nominationNotices:notices.list(state.startedSeq,0),rows:actions.pending(state),savantVisits:db.prepare('SELECT seat FROM savant_visits_cloud WHERE game=? AND round=? ORDER BY seat').all(state.startedSeq,state.round).filter(r=>state.players.some(p=>p.seat===r.seat&&canVisitSavant(state,p))).map(r=>r.seat)});
      return json(actions.pending(state));
    }
    if(route==='/api/inbox' && req.method==='GET'){
      if(!admin) reject(403,'需要说书人登录');
      const game=current()?.startedSeq;
      return json(db.prepare("SELECT seat,MAX(id) AS latest FROM mail_cloud WHERE game=? AND sender='玩家' GROUP BY seat ORDER BY latest DESC").all(game??-1));
    }
    if (route==='/api/player' || route==='/api/room') {
      if(route==='/api/room'&&!admin) reject(403,'需要说书人登录');
      const body=post?await input():{};
      if(!post && req.method!=='GET') reject(405,'请求方式不支持');
      const room=lobby.read();
      if(room){
        if(route==='/api/player' && !post && room.members.some(m=>m.session===sessionHash))return json(lobby.view(room,sessionHash));
        reject(route==='/api/player'?403:409,'当前没有绑定的对局座位，请使用最新房间邀请链接');
      }
      const state=current();
      if(!state) reject(409,'请先创建对局');
      const game=state.startedSeq;
      let seat;
      if(route==='/api/player') {
        const binding=db.prepare('SELECT seat FROM seats_cloud WHERE game=? AND session=?').get(game,sessionHash);
        if(body.game!==undefined && body.game!==game)reject(409,'对局已切换，请刷新');
        if(!binding) reject(403,'当前浏览器没有本局的座位记录。请用入座时的浏览器打开，或联系说书人为原座位生成找回链接。');
        seat=binding.seat;
      } else {
        if(post && body.game!==game) reject(409,'对局已切换，请重新打开面板');
        seat=Number(post?body.seat:new URL(req.url,'http://localhost').searchParams.get('seat'));
      }
      if(!state.players.some(p=>p.seat===seat)) reject(400,'无效座位');
      const viewer=state.players.find(p=>p.seat===seat);
      if(post&&route==='/api/player'&&['chat-read','chat-send'].includes(body.action))
        return json(chat.handle(state,viewer,body));
      const visitEligible=route==='/api/player'&&canVisitSavant(state,state.players.find(p=>p.seat===seat));
      if(post&&route==='/api/player'&&body.action==='visit-savant'){
        if(!visitEligible||body.game!==game||body.round!==state.round)reject(409,'当前无法拜访，请刷新对局');
        db.prepare('INSERT OR IGNORE INTO savant_visits_cloud(game,round,seat) VALUES(?,?,?)').run(game,state.round,seat);
        return json({ok:true});
      }
      if(post&&route==='/api/player'&&body.action==='notice-read'){
        if(body.game!==game||!Number.isSafeInteger(body.id))reject(400,'无效消息');
        notices.read(game,seat,body.id);return json({ok:true});
      }
      if(post && route==='/api/player' && body.action==='nickname'){
        reject(400,'请在我的页面修改昵称');
      }
      if(post && route==='/api/room' && body.action==='invite') {
        const invite=token();
        db.prepare('INSERT INTO seats_cloud(game,seat,invite) VALUES(?,?,?) ON CONFLICT(game,seat) DO UPDATE SET invite=excluded.invite').run(game,seat,digest(invite));
        return json({invite});
      }
      if(post && route==='/api/room' && body.action==='heroArt'){
        const card=openingCard(state,seat);
        if(state.script!=='sword'||card?.portrait!=='seat-art/sword-anime/hero.webp'||!['male','female'].includes(body.art)) reject(400,'该座位不支持选择勇者立绘');
        if(body.art==='female')card.portrait='seat-art/sword-anime/hero-female.webp';
        db.prepare('INSERT INTO seats_cloud(game,seat,card) VALUES(?,?,?) ON CONFLICT(game,seat) DO UPDATE SET card=excluded.card').run(game,seat,JSON.stringify(card));
        return json({ok:true});
      }
      if(post && route==='/api/room' && body.action==='ask'){actions.ask(state,seat,body);return json({ok:true});}
      if(post && route==='/api/player' && body.action==='answer'){actions.answer(state,seat,body);return json({ok:true});}
      if(post && route==='/api/player' && body.action==='submit'){
        actions.submit(state,seat,body);return json({ok:true});
      }
      if(post) {
        if(body.action!=='message'||typeof body.text!=='string'||!body.text.trim()||body.text.length>2000) reject(400,'请输入 1–2000 字的消息');
        if(route==='/api/room'&&body.confirmRead!==undefined&&typeof body.confirmRead!=='boolean')reject(400,'无效消息类型');
        const text=body.text.trim();
        lobby.transaction(()=>{
          const row=db.prepare('INSERT INTO mail_cloud(game,seat,sender,content) VALUES(?,?,?,?)').run(game,seat,route==='/api/room'?'说书人':'玩家',text);
          if(route==='/api/room')notices.add(game,seat,body.confirmRead?'private':'letter',{items:[{text}],...(body.confirmRead?{mailId:Number(row.lastInsertRowid)}:{})});
        });
        return json({ok:true});
      }
      const binding=db.prepare('SELECT card FROM seats_cloud WHERE game=? AND seat=?').get(game,seat);
      const messages=db.prepare('SELECT id,sender,content,image FROM (SELECT id,sender,content,image FROM mail_cloud WHERE game=? AND seat=? ORDER BY id DESC LIMIT 100) ORDER BY id').all(game,seat);
      if(route==='/api/room'){
        const receipts=new Map(db.prepare("SELECT json_extract(body,'$.mailId') AS mailId,seen FROM player_notices WHERE game=? AND seat=? AND kind='private' AND json_extract(body,'$.mailId') IS NOT NULL").all(game,seat).map(r=>[r.mailId,!!r.seen]));
        for(const m of messages)if(receipts.has(m.id))m.confirmed=receipts.get(m.id);
      }
      const options=actions.menus(state).filter(f=>f.seat===seat && (state.phase!=='day'||f.kind==='table'||f.id==='damsel'||f.id==='artist_question'||f.id==='arcanist'||f.id.startsWith('edo_')||f.directed));
      const seatRequests=actions.pending(state).filter(r=>r.seat===seat);
      const artistPending=seatRequests.some(r=>r.form.id==='artist_question');
      const pendingScopes=new Set(seatRequests.map(r=>r.scope));
      const nightSubmitted=state.phase==='night'&&options.some(f=>f.kind==='night'&&pendingScopes.has(f.scope));
      const card=openingCard(state,seat);
      const saved=JSON.parse(binding?.card||'null');
      if(card&&saved?.portrait)card.portrait=saved.portrait;
      let nominationStatus='';
      if(state.phase==='day'&&!state.executed&&!state.v5Outcome){
        const v=state.currentVote;
        if(v){
          const target=state.players.find(p=>p.id===v.target)?.seat;
          nominationStatus=v.debating?target+'号正在辩护，暂缓新提名':'正在对'+target+'号投票';
        }else nominationStatus=state.nominationRound===state.round||state.nominations?.length?'提名已开放':'自由讨论，提名尚未开放';
      }
      const names=new Map(db.prepare('SELECT seat,nickname FROM seats_cloud WHERE game=?').all(game).map(row=>[row.seat,row.nickname]));
      const members=publicSeats(state,names);
      return json({...(route==='/api/player'?{chat:state.phase==='ended'?null:chat.summary(state,viewer),savantVisit:visitEligible?(db.prepare('SELECT 1 FROM savant_visits_cloud WHERE game=? AND round=? AND seat=?').get(game,state.round,seat)?'pending':'available'):null,notices:notices.list(game,seat),noticeRoom:req.account.room}:{}),members,nominationStatus,nightSubmitted,actions:[...options.filter(f=>(!(f.directed||f.id.startsWith('edo_')||f.id==='arcanist'||f.id==='damsel')||!pendingScopes.has(f.scope))&&(!nightSubmitted||f.kind!=='night')&&(f.id!=='artist_question'||!artistPending)).map(({binding,...publicForm})=>publicForm),...actions.prompts(state,seat)],artistPending,game,seat,round:state.round,phase:state.phase,result:state.phase==='ended'?state.result?.result:null,card,publicEvents:publicEvents(state),messages,board:publicBoard(state.script),boardGuide:publicBoardGuide(state.script)});
    }
    if(route.startsWith('/api/') && !admin) reject(403,'需要说书人登录');
    if(req.method==='GET' && (['/','/player'].includes(route)||(['/host','/index.html'].includes(route)&&!admin))) {
      res.setHeader('Content-Type','text/html; charset=utf-8');
      res.end(fs.readFileSync(path.join(__dirname,'public/cloud-entry.html')));
      return true;
    }
    if(route==='/index.html' && admin){res.writeHead(302,{Location:'/host'});res.end();return true;}
    if(route==='/host' && admin) req.url='/index.html';
    return false;
  };
}
module.exports={cloudGateway};
