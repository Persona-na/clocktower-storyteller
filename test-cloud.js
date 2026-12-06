const assert=require('node:assert/strict');
const {mkdtempSync,rmSync}=require('node:fs');
const {tmpdir}=require('node:os');
const {join}=require('node:path');
const {spawn}=require('node:child_process');
const {once}=require('node:events');
async function test(){
  const dir=mkdtempSync(join(tmpdir(),'clocktower-room-'));
  const key='local-test-only-'.repeat(4);
  const crypto=require('node:crypto');
  const access=crypto.randomBytes(32).toString('base64url');
  const linkHash=crypto.createHash('sha256').update(access).digest('hex');
  const child=spawn(process.execPath,[join(__dirname,'server.js')],{env:{...process.env,PORT:'0',GAME_DB_FILE:join(dir,'db'),STORYTELLER_KEY:key,STORYTELLER_LINK_SHA256:linkHash}});
  try {
    const [line]=await once(child.stdout,'data');
    const base=line.toString().trim();
    const req=(path,cookie='',body)=>fetch(base+path,{method:body?'POST':'GET',headers:{cookie,'content-type':'application/json'},body:body?JSON.stringify(body):undefined});
    const session=r=>r.headers.get('set-cookie').split(';')[0];
    assert.equal((await req('/api/game')).status,403);
    for(const body of [{key},{access:key},{access:'x'.repeat(43)},{}]){
      const result=await req('/api/login','',body);
      assert.equal(result.status,403);assert.equal(result.headers.get('set-cookie'),null);
    }
    const admin=session(await req('/api/login','',{access}));
    assert.equal((await req('/api/game',admin)).status,200);
    assert.doesNotMatch(await(await req('/host')).text(),/type="password"/);
    const state={script:'tb',players:[{id:'a',seat:1,role:'drunk',shown:'chef',alignment:'good'},{id:'b',seat:2,role:'imp',shown:'imp',alignment:'evil'}],round:1,phase:'night',effects:[],startedSeq:1};
    for(let seat=3;seat<=6;seat++) state.players.push({id:'p'+seat,seat,role:'chef',shown:'chef',alignment:'good'});
    const lobby=(cookie,body)=>req('/api/lobby',cookie,body);
    async function fillRoom(){
      const initial=await (await lobby(admin)).json();
      assert.equal(initial.members.length,0);
      const clients=[];
      for(let i=0;i<6;i++){
        const join={action:'join',invite:initial.invite};
        const cookie=session(await lobby('',join));
        assert.equal((await lobby(cookie,join)).headers.get('set-cookie'),null);
        const personal=await(await req('/api/player',cookie)).json();
        assert.equal(personal.seat,i+1);assert(!personal.invite);
        clients.push(cookie);
        await lobby(cookie,{action:'ready',ready:true});
      }
      assert.equal((await lobby(clients[0],{action:'nickname',nickname:'一二三四五六七'})).status,400);
      assert.equal((await lobby(clients[0],{action:'nickname',nickname:'一二三四五👩‍🚀'})).status,200);
      const snapshot=await(await lobby(admin)).json();
      assert.deepEqual(snapshot.scripts,['tb']);
      const move={...snapshot,action:'move',from:1,to:2};
      assert.equal((await lobby(clients[0],move)).status,403);
      const ticket=await(await lobby(admin,move)).json();
      assert.equal((await lobby(admin,move)).status,409);
      return {ticket,clients};
    }
    const {ticket,clients}=await fillRoom();
    const sendFeedback=(cookie,text)=>req('/api/feedback',cookie,{text,seat:99});
    assert.equal((await sendFeedback('','意见')).status,403);
    assert.equal((await sendFeedback(clients[0],'  ')).status,400);
    assert.equal((await sendFeedback(clients[0],' 候场建议 ')).status,200);
    const start=t=>req('/api/game',admin,{state,expectedRevision:0,lobbyTicket:t});
    assert.equal((await start()).status,409);
    await lobby(clients[0],{action:'ready',ready:false});
    assert.equal((await start(ticket)).status,409);
    assert.equal((await start(await(await lobby(admin)).json())).status,409);
    await lobby(clients[0],{action:'ready',ready:true});
    assert.equal((await start(await(await lobby(admin)).json())).status,200);
    assert.equal((await(await req('/api/player',clients[0])).json()).seat,2);
    assert.equal((await lobby('',{action:'join',invite:ticket.invite})).status,403);
    assert.equal((await(await lobby(admin,{action:'open'})).json()).waiting,false);
    assert.equal((await sendFeedback(clients[1],'对局建议')).status,200);
    const feedbackDb=new (require('node:sqlite').DatabaseSync)(join(dir,'db'),{readOnly:true});
    assert.deepEqual(feedbackDb.prepare('SELECT game,seat,phase,content FROM player_feedback_cloud ORDER BY id').all().map(row=>({...row})),[
      {game:null,seat:2,phase:'waiting',content:'候场建议'},
      {game:1,seat:1,phase:'night',content:'对局建议'}
    ]);
    feedbackDb.close();
    assert.doesNotMatch(JSON.stringify(await(await req('/api/player',clients[0])).json()),/候场建议|对局建议/);
    const roster=async cookie=>(await(await req('/api/player',cookie)).json()).members;
    assert.deepEqual((await roster(clients[1]))[1],{seat:2,nickname:'一二三四五👩‍🚀'});
    assert.equal((await req('/api/player',clients[0],{action:'nickname',game:1,seat:1,nickname:'夜鸦'})).status,200);
    assert.deepEqual((await roster(clients[1])).slice(0,2),[{seat:1,nickname:''},{seat:2,nickname:'夜鸦'}]);
    const bind=async seat=>{
      const {invite}=await (await req('/api/room',admin,{action:'invite',game:1,seat})).json();
      const cookie=session(await req('/api/join','',{invite}));
      assert.equal((await req('/api/join','',{invite})).status,403);return cookie;
    };
    const a=await bind(1),b=await bind(2);
    for(const url of ['/api/game','/api/events','/api/room?seat=2'])assert.equal((await req(url,a)).status,403);
    const info={seq:2,type:'information_delivered',payload:{recipient:'a',content:'你得到的数字是 0。',reason:'SECRET_REASON',normalResult:false}};
    const save={state,expectedRevision:1,events:[info]};
    assert.equal((await req('/api/game',admin,save)).status,200);
    assert.equal((await req('/api/game',admin,save)).status,409);
    await req('/api/room',admin,{game:1,seat:1,action:'message',text:'你的数字是 1'});
    await req('/api/player',a,{action:'message',text:'收到',seat:2});
    const view=await (await req('/api/player?seat=2',a)).json();
    assert.equal(view.seat,1);assert.equal(view.card.name,'厨师');assert.equal(view.messages.length,3);
    assert.doesNotMatch(JSON.stringify(view),/SECRET_REASON|normalResult/);
    assert.equal((await (await req('/api/player',b)).json()).messages.length,0);
    const gift={seq:3,type:'potion_granted',payload:{player:'a',potion:'revive'}};
    const announcement={seq:4,type:'public_announcement',payload:{text:'天亮了。'}};
    assert.equal((await req('/api/game',admin,{state,expectedRevision:2,events:[gift,announcement]})).status,200);
    const own=await (await req('/api/player',a)).json(),other=await (await req('/api/player',b)).json();
    assert(own.messages.some(m=>m.image==='/potions/revive.png'));
    assert.equal(other.messages.length,1);assert.equal(other.messages[0].content,'天亮了。');
    assert.equal((await req('/api/inbox',a)).status,403);
    assert.equal((await (await req('/api/inbox',admin)).json())[0].seat,1);
    const replacement=await bind(1);assert.equal((await req('/api/player',a)).status,403);
    assert.equal((await req('/api/game',admin,{state:{...state,phase:'ended',result:{result:'未判胜负',reason:'说书人手动结束对局'}},expectedRevision:3})).status,200);
    assert.equal((await(await req('/api/player',b)).json()).result,'未判胜负');
    const next=await(await lobby(admin,{action:'open'})).json();
    assert.equal(next.invite,ticket.invite);assert.equal(next.members.length,6);
    assert.equal(next.members[1].nickname,'夜鸦');
    assert(next.members.every(m=>!m.ready));
    const retained=[replacement,b,...clients.slice(2)];
    for(let i=0;i<retained.length;i++){
      const player=await(await req('/api/player',retained[i])).json();
      assert.equal(player.waiting,true);assert.equal(player.seat,i+1);assert(!player.card && !player.messages);
      await lobby(retained[i],{action:'ready',ready:true});
    }
    const ticket2=await(await lobby(admin)).json();
    const state2={...state,seq:5,events:[{seq:5,type:'game_started',payload:{players:state.players}}],startedSeq:5};
    assert.equal((await req('/api/game',admin,{state:state2,expectedRevision:4,lobbyTicket:ticket2})).status,200);
    const again=await(await req('/api/player',b)).json();
    assert.equal(again.seat,2);assert.deepEqual(again.messages,[]);
    assert.equal((await lobby(b,{action:'join',invite:next.invite})).status,200);
    assert.equal((await req('/api/player',b,{action:'message',game:1,text:'旧局草稿'})).status,409);
    const dissolve={action:'dissolve',game:5,revision:5};
    assert.equal((await lobby(b,dissolve)).status,403);
    assert.equal((await lobby(admin,{...dissolve,revision:4})).status,409);
    const fresh=await(await lobby(admin,dissolve)).json();
    assert.equal(fresh.members.length,0);assert.notEqual(fresh.invite,ticket.invite);
    assert.equal((await lobby(b,{action:'join',invite:ticket.invite})).status,403);
    assert.equal((await req('/api/player',b)).status,403);
    const ended=await(await req('/api/game',admin)).json();
    assert.equal(ended.phase,'ended');assert.equal(ended.events.at(-1).type,'game_ended');
    const joined=session(await lobby('',{action:'join',invite:fresh.invite}));
    const snapshot=await(await lobby(admin)).json();
    const emptied=await(await lobby(admin,{action:'dissolve',invite:snapshot.invite,version:snapshot.version})).json();
    assert(!emptied.members.length);assert.notEqual(emptied.invite,snapshot.invite);
    assert.equal((await req('/api/player',joined)).status,403);
    console.log('PASS cloud permissions, invitations, seat isolation, correspondence and game rollover');
  } finally { child.kill();await once(child,'exit');rmSync(dir,{recursive:true,force:true}); }
}
test().catch(e=>{console.error(e);process.exitCode=1});
