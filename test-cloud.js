const assert=require('node:assert/strict');
const {mkdtempSync,rmSync}=require('node:fs');
const {tmpdir}=require('node:os');
const {join}=require('node:path');
const {spawn}=require('node:child_process');
const {once}=require('node:events');
async function test(){
  const dir=mkdtempSync(join(tmpdir(),'clocktower-room-'));
  const key='local-test-only-'.repeat(4);
  const child=spawn(process.execPath,[join(__dirname,'server.js')],{env:{...process.env,PORT:'0',GAME_DB_FILE:join(dir,'db'),STORYTELLER_KEY:key}});
  try {
    const [line]=await once(child.stdout,'data');
    const base=line.toString().trim();
    const req=(path,cookie='',body)=>fetch(base+path,{method:body?'POST':'GET',headers:{cookie,'content-type':'application/json'},body:body?JSON.stringify(body):undefined});
    const session=r=>r.headers.get('set-cookie').split(';')[0];
    assert.equal((await req('/api/game')).status,403);
    const admin=session(await req('/api/login','',{key}));
    const state={players:[{id:'a',seat:1,role:'drunk',shown:'chef',alignment:'good'},{id:'b',seat:2,role:'imp',shown:'imp',alignment:'evil'}],round:1,phase:'night',effects:[],startedSeq:1};
    assert.equal((await req('/api/game',admin,{state,expectedRevision:0})).status,200);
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
    await bind(1);assert.equal((await req('/api/player',a)).status,403);
    await req('/api/game',admin,{state:{...state,startedSeq:2},expectedRevision:3});
    assert.equal((await req('/api/player',b)).status,403);
    console.log('PASS cloud permissions, invitations, seat isolation, correspondence and game rollover');
  } finally { child.kill();await once(child,'exit');rmSync(dir,{recursive:true,force:true}); }
}
test().catch(e=>{console.error(e);process.exitCode=1});
