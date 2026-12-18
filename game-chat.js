// Each inbox is scoped to one game and seat. Group recipients are fixed at send time.
function gameChat(db){
  db.exec(`CREATE TABLE IF NOT EXISTS chat_inbox(
    id INTEGER PRIMARY KEY, game INTEGER NOT NULL, seat INTEGER NOT NULL, channel TEXT NOT NULL,
    sender INTEGER NOT NULL, text TEXT NOT NULL, sent TEXT NOT NULL, unread INTEGER NOT NULL);
    CREATE INDEX IF NOT EXISTS chat_thread ON chat_inbox(game,seat,channel,id);
    CREATE INDEX IF NOT EXISTS chat_unread ON chat_inbox(game,seat,channel) WHERE unread=1`);
  const add=db.prepare('INSERT INTO chat_inbox(game,seat,channel,sender,text,sent,unread) VALUES(?,?,?,?,?,?,?)');
  const counts=db.prepare('SELECT channel,count(*) AS n FROM chat_inbox WHERE game=? AND seat=? AND unread=1 GROUP BY channel');
  function summary(state,player){
    const evil=player.alignment==='evil'&&!player.unknownEvil;
    const unread=Object.fromEntries(counts.all(state.startedSeq,player.seat).filter(r=>r.channel!=='evil'||evil).map(r=>[r.channel,r.n]));
    return {evil,unread};
  }
  function handle(state,player,body){
    const fail=(status,message)=>{throw Object.assign(Error(message),{status});};
    const {startedSeq:game,players}=state,{seat}=player,{channel}=body;
    if(body.game!==game||state.phase==='ended')fail(409,'当前对局已切换或结束');
    const peer=players.find(q=>q.seat!==seat&&channel==='dm-'+q.seat);
    if(channel==='evil'&&(player.alignment!=='evil'||player.unknownEvil))fail(403,'无法进入该会话');
    if(!peer&&channel!=='all'&&channel!=='evil')fail(400,'无效会话');
    if(body.action==='chat-send'){
      if(typeof body.text!=='string'||!body.text.trim()||body.text.length>1000)fail(400,'请输入 1–1000 字的消息');
      const recipients=peer?[player,peer]:channel==='all'?players:players.filter(q=>q.alignment==='evil'&&!q.unknownEvil);
      const sent=new Date().toISOString();
      db.exec('BEGIN IMMEDIATE');
      try{
        for(const q of recipients)add.run(game,q.seat,peer&&q===peer?'dm-'+seat:channel,seat,body.text.trim(),sent,Number(q!==player));
        db.exec('COMMIT');
      }catch(err){db.exec('ROLLBACK');throw err;}
      return {ok:true};
    }
    const before=body.before??Number.MAX_SAFE_INTEGER;
    if(!Number.isSafeInteger(before)||before<=0)fail(400,'无效消息位置');
    const rows=db.prepare('SELECT id,sender,text,sent FROM chat_inbox WHERE game=? AND seat=? AND channel=? AND id<? ORDER BY id DESC LIMIT 61').all(game,seat,channel,before);
    const messages=rows.slice(0,60).reverse();
    if(messages.length)db.prepare('UPDATE chat_inbox SET unread=0 WHERE game=? AND seat=? AND channel=? AND id BETWEEN ? AND ? AND unread=1').run(game,seat,channel,messages[0].id,messages.at(-1).id);
    return {messages,older:rows.length>60};
  }
  return {summary,handle};
}
module.exports={gameChat};
