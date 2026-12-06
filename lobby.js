const {randomBytes} = require('node:crypto');
const {eligibleScripts} = require('./cloud-delivery');
const fail = (message,status=409) => {throw Object.assign(Error(message),{status});};

function singleTable(db) {
  db.exec('CREATE TABLE IF NOT EXISTS lobby_cloud (id INTEGER PRIMARY KEY CHECK(id=1), data TEXT NOT NULL)');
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
    const game=db.prepare("SELECT json_extract(state,'$.phase') AS phase FROM games WHERE id='local'").get();
    if(game && !(game.phase==='ended' && openNext)) return null;
    const room={invite:randomBytes(24).toString('base64url'),version:0,members:[]};
    save(room);return room;
  }
  function view(room,session,admin=false) {
    if(!room) return {waiting:false};
    const members=room.members.map((m,i)=>({seat:i+1,ready:m.ready}));
    const seat=room.members.findIndex(m=>m.session===session)+1;
    return {waiting:true,version:room.version,members,seat,scripts:eligibleScripts(members.length),...(admin?{invite:room.invite}:{})};
  }
  function join(invite,session,newSession) {
    const room=read();
    if(!room || room.invite!==invite) fail('房间已关闭或邀请链接已失效',403);
    if(room.members.some(m=>m.session===session)) return false;
    if(room.members.length>=15) fail('本桌已满');
    room.members.push({session:newSession,ready:false});save(room);return true;
  }
  function edit(body,session,admin) {
    const room=read();
    if(!room) fail('候场已经结束');
    if(body.action==='ready') {
      const member=room.members.find(m=>m.session===session);
      if(!member) fail('请使用房间链接加入',403);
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
    const bind=db.prepare('INSERT INTO seats_cloud(game,seat,session) VALUES(?,?,?)');
    room.members.forEach((m,i)=>bind.run(state.startedSeq,i+1,m.session));
    db.exec('DELETE FROM lobby_cloud WHERE id=1');
  }
  return {host,read,view,join,edit,start};
}
module.exports={singleTable};
