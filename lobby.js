const {randomBytes} = require('node:crypto');
const {eligibleScripts} = require('./cloud-delivery');
const fail = (message,status=409) => {throw Object.assign(Error(message),{status});};

const characters=new Intl.Segmenter('zh',{granularity:'grapheme'});
function validateNickname(value){
  if(typeof value!=='string'||/[\p{Cc}\p{Zl}\p{Zp}\u202a-\u202e\u2066-\u2069]/u.test(value))fail('昵称含有无效字符',400);
  const name=value.trim().normalize('NFC');
  if([...characters.segment(name)].length>6)fail('昵称最多 6 个字符',400);
  return name;
}

function singleTable(db) {
  db.exec('CREATE TABLE IF NOT EXISTS lobby_cloud (id INTEGER PRIMARY KEY CHECK(id=1), data TEXT NOT NULL)');
  db.exec('CREATE TABLE IF NOT EXISTS game_room_cloud (game INTEGER PRIMARY KEY, invite TEXT NOT NULL, version INTEGER NOT NULL)');
  db.exec('CREATE TABLE IF NOT EXISTS account_games(owner INTEGER,game INTEGER,seat INTEGER,script TEXT,result TEXT,PRIMARY KEY(owner,game))');
  function record(state){
    for(const m of db.prepare("SELECT seat,session FROM seats_cloud WHERE game=? AND session LIKE 'account:%'").all(state.startedSeq)){
      db.prepare('INSERT OR IGNORE INTO account_games VALUES(?,?,?,?,NULL)').run(Number(m.session.slice(8)),state.startedSeq,m.seat,state.script);
    }
    db.prepare('UPDATE account_games SET result=? WHERE game=?').run(state.phase==='ended'?(state.result?.result||'已结束'):null,state.startedSeq);
  }
  function memberChange(session,nickname,replacement=session){
    const room=read(),idx=room?.members.findIndex(m=>m.session===session)??-1;
    if(idx>=0){if(replacement===null)room.members.splice(idx,1);else Object.assign(room.members[idx],{session:replacement,nickname});save(room);}
    db.prepare('UPDATE seats_cloud SET session=?,nickname=? WHERE session=?').run(replacement,nickname,session);
  }
  function transaction(fn){
    db.exec('BEGIN IMMEDIATE');
    try{const result=fn();db.exec('COMMIT');return result;}
    catch(err){db.exec('ROLLBACK');throw err;}
  }
  function emptyRoom(){
    return {invite:randomBytes(24).toString('base64url'),version:0,members:[]};
  }
  function releaseSeats(game){
    db.prepare('UPDATE seats_cloud SET invite=NULL,session=NULL WHERE game=?').run(game);
  }
  function read() {
    const row=db.prepare('SELECT data FROM lobby_cloud WHERE id=1').get();
    return row && JSON.parse(row.data);
  }
  function save(room) {
    room.version++;
    db.prepare('INSERT OR REPLACE INTO lobby_cloud VALUES(1,?)').run(JSON.stringify(room));
  }
  function host(openNext=false) {
    const existing=read();
    if(existing) return existing;
    const game=db.prepare("SELECT json_extract(state,'$.phase') AS phase,json_extract(state,'$.startedSeq') AS id FROM games WHERE id='local'").get();
    if(game && !(game.phase==='ended' && openNext)) return null;
    return transaction(()=>{
      const room=emptyRoom();
      if(game){
        const previous=db.prepare('SELECT invite,version FROM game_room_cloud WHERE game=?').get(game.id);
        if(previous){room.invite=previous.invite;room.version=previous.version;}
        const seats=db.prepare('SELECT session,nickname FROM seats_cloud WHERE game=? AND session IS NOT NULL ORDER BY seat').all(game.id);
        room.members=seats.map(({session,nickname})=>({session,nickname,ready:false}));
        releaseSeats(game.id);
      }
      save(room);return room;
    });
  }
  function view(room,session,admin=false) {
    if(!room){
      if(!admin)return {waiting:false};
      const game=db.prepare("SELECT json_extract(state,'$.startedSeq') AS id FROM games WHERE id='local'").get()?.id;
      const members=game==null?[]:db.prepare('SELECT seat,nickname FROM seats_cloud WHERE game=? ORDER BY seat').all(game);
      return {waiting:false,game,members};
    }
    const members=room.members.map((m,i)=>({seat:i+1,nickname:m.nickname||'',ready:m.ready}));
    const seat=room.members.findIndex(m=>m.session===session)+1;
    return {waiting:true,version:room.version,members,seat,scripts:eligibleScripts(members.length),...(admin?{invite:room.invite}:{})};
  }
  function join(invite,session,newSession) {
    const room=read();
    if(!room && typeof invite==='string'){
      const binding=db.prepare(`SELECT g.invite FROM seats_cloud s JOIN games ON games.id='local'
        AND s.game=json_extract(games.state,'$.startedSeq') LEFT JOIN game_room_cloud g ON g.game=s.game
        WHERE s.session=?`).get(session);
      if(binding && (binding.invite===invite || binding.invite===null))return false;
    }
    if(!room || room.invite!==invite) fail('房间已关闭或邀请链接已失效',403);
    if(room.members.some(m=>m.session===session)) return false;
    if(room.members.length>=15) fail('本桌已满');
    room.members.push({session:newSession,ready:false});save(room);return true;
  }
  function edit(body,session,admin) {
    const room=read();
    if(!room) fail('候场已经结束');
    if(body.action==='ready'||body.action==='nickname') {
      const member=room.members.find(m=>m.session===session);
      if(!member) fail('请使用房间链接加入',403);
      if(body.action==='nickname'){
        const nickname=validateNickname(body.nickname);
        if((member.nickname||'')!==nickname){member.nickname=nickname;save(room);}
        return view(room,session);
      }
      if(typeof body.ready!=='boolean') fail('准备状态无效',400);
      if(member.ready!==body.ready){member.ready=body.ready;save(room);}
    } else {
      if(!admin) fail('需要说书人登录',403);
      if(body.invite!==room.invite || body.version!==room.version) fail('座次已更新，请重试');
      const valid=n=>Number.isInteger(n)&&n>=1&&n<=room.members.length;
      if(!valid(body.from)||!['move','remove'].includes(body.action)||(body.action==='move'&&!valid(body.to))) fail('无效的座位操作',400);
      const [member]=room.members.splice(body.from-1,1);
      if(body.action==='move') room.members.splice(body.to-1,0,member);
      save(room);
    }
    return view(room,session,admin);
  }
  // The caller commits the seat bindings and the new game together.
  function start(state,ticket) {
    const room=read();
    if(!room || ticket?.invite!==room.invite || ticket.version!==room.version) fail('候场状态已改变，请重新确认开局');
    const n=room.members.length;
    if(!eligibleScripts(n).includes(state.script)||room.members.some(m=>!m.ready)||state.players.length!==n||
       !room.members.every((_,i)=>state.players.some(p=>p.seat===i+1))) fail('请确认人数、剧本和全员准备状态');
    db.prepare('INSERT INTO game_room_cloud(game,invite,version) VALUES(?,?,?)').run(state.startedSeq,room.invite,room.version);
    const bind=db.prepare('INSERT INTO seats_cloud(game,seat,session,nickname) VALUES(?,?,?,?)');
    room.members.forEach((m,i)=>bind.run(state.startedSeq,i+1,m.session,m.nickname||''));
    db.exec('DELETE FROM lobby_cloud WHERE id=1');
  }
  function dissolve(ticket){
    return transaction(()=>{
      const room=read();
      if(room){
        if(ticket.invite!==room.invite || ticket.version!==room.version)fail('候场已改变，请重新确认');
      }else{
        const row=db.prepare("SELECT revision,state FROM games WHERE id='local'").get();
        if(!row)fail('没有可解散的房间');
        const state=JSON.parse(row.state);
        if(ticket.game!==state.startedSeq || ticket.revision!==row.revision)fail('对局已改变，请刷新后重新确认');
        if(state.phase!=='ended'){
          state.result={result:'未判胜负',reason:'说书人解散房间'};
          state.phase='ended';state.undo=null;state.revision=row.revision+1;
          const event={seq:++state.seq,type:'game_ended',payload:state.result,round:state.round,phase:'ended'};
          state.events.push(event);
          db.prepare('INSERT INTO events(game_id,seq,type,payload,created_at) VALUES(?,?,?,?,?)')
            .run('local',event.seq,event.type,JSON.stringify(event),new Date().toISOString());
          db.prepare("UPDATE games SET state=?,revision=? WHERE id='local'").run(JSON.stringify(state),state.revision);
        }
        record(state);releaseSeats(state.startedSeq);
      }
      const fresh=emptyRoom();save(fresh);return fresh;
    });
  }
  return {host,read,view,join,edit,start,dissolve,memberChange,record,transaction};
}
module.exports={singleTable,validateNickname};
