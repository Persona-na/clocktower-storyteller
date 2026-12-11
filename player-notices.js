// Only enqueue information already released to this seat.
function playerNotices(db){
 db.exec(`CREATE TABLE IF NOT EXISTS player_notices(
   id INTEGER PRIMARY KEY,game INTEGER NOT NULL,seat INTEGER NOT NULL,kind TEXT NOT NULL,
   body TEXT NOT NULL,seq INTEGER,seen INTEGER NOT NULL DEFAULT 0);
   CREATE INDEX IF NOT EXISTS unread_notices ON player_notices(game,seat,seen,id)`);
 const insert=db.prepare('INSERT INTO player_notices(game,seat,kind,body,seq) VALUES(?,?,?,?,?)');
 const unread=db.prepare('SELECT id,kind,body FROM player_notices WHERE game=? AND seat=? AND seen=0 ORDER BY id LIMIT 100');
 const seen=db.prepare('UPDATE player_notices SET seen=1 WHERE game=? AND seat=? AND id=?');
 return {
   add:(game,seat,kind,body,seq=null)=>insert.run(game,seat,kind,JSON.stringify(body),seq),
   list:(game,seat)=>unread.all(game,seat).map(row=>({...row,body:JSON.parse(row.body)})),
   read:(game,seat,id)=>seen.run(game,seat,id),
   undo:(game,from,to)=>db.prepare('DELETE FROM player_notices WHERE game=? AND seq BETWEEN ? AND ?').run(game,from,to)
 };
}
module.exports={playerNotices};
