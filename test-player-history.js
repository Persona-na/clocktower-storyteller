const vm = require('node:vm'), fs = require('node:fs'), assert = require('node:assert/strict');
const ctx = { document: { getElementById: () => ({}), addEventListener() {} } };
vm.createContext(ctx);
for (const file of ['catalog.js', 'player-history.js']) vm.runInContext(fs.readFileSync(`${__dirname}/public/${file}`, 'utf8'), ctx);

function fixture(roles) {
  const players = roles.map((role, i) => ({ id: `p${i + 1}`, seat: i + 1, role, shown: role, alive: true, alignment: 'good' }));
  return { players, startedSeq: 100, seq: 100, round: 1, phase: 'night', events: [{ seq: 100, round: 1, phase: 'night', type: 'game_started', payload: { players: structuredClone(players) } }] };
}
function event(s, type, payload) { s.events.push({ seq: ++s.seq, round: s.round, phase: s.phase, type, payload }); return s.seq; }
const history = (s, id, category) => ctx.buildPlayerHistory(s, id).filter(e => !category || e.category === category);

// Old games reuse player IDs. Only the latest game's effective events belong in the panel.
let s = fixture(['washerwoman', 'poisoner', 'spy']);
s.events.unshift({ seq: 1, type: 'game_started', payload: { players: s.players } }, { seq: 2, type: 'information_delivered', payload: { recipient: 'p1', content: '旧局消息' } });
event(s, 'ability_chosen', { actor: 'p1', ability: 'washerwoman', targets: [] });
event(s, 'storyteller_decided', { ability: 'washerwoman', note: '本次使用间谍错误识别' });
event(s, 'information_delivered', { recipient: 'p1', content: '2号或3号是厨师', value: 'chef:p2:p3' });
event(s, 'ability_resolved', { actor: 'p1', ability: 'washerwoman', targets: [], effective: true });
const undone = event(s, 'information_delivered', { recipient: 'p1', content: '撤销的消息' });
event(s, 'action_undone', { from: undone, to: undone });
event(s, 'information_delivered', { recipient: 'p2', content: '只发给2号' });
let before = JSON.stringify(s), info = history(s, 'p1', 'information');
assert.equal(info.length, 1);
assert.match(info[0].title, /洗衣妇/);
assert.equal(info[0].body, '2号或3号是厨师');
assert.match(info[0].note, /间谍错误识别/);
assert.equal(history(s, 'p1', 'action').length, 0, 'empty information steps are not duplicate actions');
assert.equal(JSON.stringify(s), before, 'history must not mutate the game');

// A committed choice/result appears once; poison state belongs to the target, not their inbox.
event(s, 'ability_chosen', { actor: 'p2', ability: 'poisoner', targets: ['p1'] });
event(s, 'effect_created', { kind: 'poison', source: 'p2', target: 'p1' });
event(s, 'ability_resolved', { actor: 'p2', ability: 'poisoner', targets: ['p1'], effective: true, note: '次日持续' });
let actions = history(s, 'p2', 'action');
assert.equal(actions.length, 1);
assert.match(actions[0].title, /投毒者.*已结算/);
assert.equal(actions[0].body, '目标：1号');
assert.match(actions[0].note, /次日持续/);
assert.ok(history(s, 'p1', 'state').some(e => /中毒/.test(e.title)));
assert.equal(history(s, 'p1', 'information').length, 1, 'hidden poison is not a delivered message');

// Structured old evil information and Spy confirmation do not fabricate a past grimoire.
event(s, 'information_delivered', { recipient: 'p3', content: { demon: 'p2', minions: ['p1'], bluffs: ['chef', 'monk', 'saint'] } });
event(s, 'ability_chosen', { actor: 'p3', ability: 'spy', targets: [] });
event(s, 'information_delivered', { recipient: 'p3', content: '展示完整魔典', value: 'grimoire' });
event(s, 'ability_resolved', { actor: 'p3', ability: 'spy', effective: true });
info = history(s, 'p3', 'information');
assert.match(info[0].note, /未保存.*快照/);
assert.match(info[1].body, /恶魔：2号/);
assert.match(info[1].body, /厨师、僧侣、圣徒/);

// Character changes do not relabel past ability messages or count as confirmed notifications.
s = fixture(['dreamer', 'fanggu', 'artist', 'savant', 'eviltwin']);
event(s, 'ability_chosen', { actor: 'p1', ability: 'dreamer', targets: ['p2'] });
event(s, 'information_delivered', { recipient: 'p1', ability: 'dreamer', content: '厨师 或 方古', normalResult: true });
event(s, 'ability_resolved', { actor: 'p1', ability: 'dreamer', effective: true });
event(s, 'character_changed', { player: 'p1', from: 'dreamer', to: 'snakecharmer', alignment: 'evil' });
event(s, 'trigger_queued', { kind: 'notice', player: 'p1', text: '尚未发送的新角色通知' });
s.players[0].role = 'snakecharmer';
info = history(s, 'p1', 'information');
assert.equal(info.length, 1);
assert.match(info[0].title, /筑梦师/);
assert.match(info[0].body, /目标：2号\n厨师 或 方古/);
event(s, 'information_delivered', { recipient: 'p1', content: '你现在的角色是舞蛇人，阵营是邪恶。' });
assert.equal(history(s, 'p1', 'information').length, 2);

// Both twins receive recognition, while the pairing is a storyteller decision, not a player action.
event(s, 'ability_chosen', { actor: 'p5', ability: 'eviltwin', targets: ['p3'] });
event(s, 'twins_paired', { player: 'p5', twin: 'p3' });
event(s, 'information_delivered', { recipient: 'p5', ability: 'eviltwin', content: '双方互认：5号 镜像双子 ↔ 3号 艺术家' });
event(s, 'ability_resolved', { actor: 'p5', ability: 'eviltwin', effective: true });
assert.ok(history(s, 'p3', 'information').some(e => /双方互认/.test(e.body)));
assert.ok(history(s, 'p5', 'information').some(e => /双方互认/.test(e.body)));
assert.equal(history(s, 'p5', 'action').length, 0);

// Free questions and statements keep actual answers separate from storyteller truth annotations.
s.phase = 'day';
event(s, 'phase_changed', { to: 'day' });
event(s, 'information_delivered', { recipient: 'p3', ability: 'artist', question: '2号是不是恶魔？', truth: 'yes', answer: 'no', normalResult: false, abnormal: true });
info = history(s, 'p3', 'information')[0];
assert.equal(info.body, '问题：2号是不是恶魔？\n得到的回答：否');
assert.match(info.note, /真实答案：是/);
assert.match(info.note, /数学家异常/);
event(s, 'information_delivered', { recipient: 'p4', ability: 'savant', statements: [{ text: '第一条 <script> 文字', truth: true }, { text: '第二条文字', truth: false }] });
info = history(s, 'p4', 'information')[0];
assert.equal(info.body, '1. 第一条 <script> 文字\n2. 第二条文字');
assert.match(info.note, /第1条真，第2条假/);
event(s, 'juggle_declared', { actor: 'p4', guesses: [{ player: 'p2', role: 'fanggu' }], correct: 1 });
assert.ok(history(s, 'p4', 'action').some(e => /2号：方古/.test(e.body)));
assert.equal(history(s, 'p4', 'information').length, 1, 'Juggler declaration must not invent a night reply');

// Vote IDs can differ from nomination seq after a curse. Resolve the right target and ghost vote.
s = fixture(['witch', 'artist', 'fanggu']); s.phase = 'day';
event(s, 'phase_changed', { to: 'day' });
event(s, 'nomination_started', { actor: 'p1', target: 'p2' });
event(s, 'ability_triggered', { actor: 'p1', ability: 'witch', target: 'p1' });
event(s, 'player_died', { player: 'p1', cause: 'witch' });
const nominationId = s.seq;
event(s, 'vote_started', { nomination: nominationId });
event(s, 'vote_recorded', { nomination: nominationId, player: 'p1', yes: true });
actions = history(s, 'p1', 'action');
assert.match(actions[0].body, /对2号的提名：赞成\n消耗死亡票/);
event(s, 'vote_finished', { id: nominationId, actor: 'p1', target: 'p2', total: 1, threshold: 2 });
assert.ok(history(s, 'p2', 'state').some(e => /1票.*2票/.test(e.body)));

// Legacy Slayer resolves without actor; do not lose it or add a duplicate action.
event(s, 'ability_chosen', { actor: 'p2', ability: 'slayer', target: 'p3' });
event(s, 'ability_resolved', { ability: 'slayer', effective: false });
assert.equal(history(s, 'p2', 'action').filter(e => /猎手/.test(e.title)).length, 1);
assert.match(history(s, 'p2', 'action')[0].note, /未生效/);

// Storyteller death-effect decisions must not appear as actions chosen by the dead player.
event(s, 'ability_resolved', { actor: 'p1', ability: 'sweetheart', targets: [], choice: 'p2' });
event(s, 'ability_resolved', { actor: 'p1', ability: 'barber_swap', targets: ['p2', 'p3'] });
assert.ok(history(s, 'p1', 'state').some(e => /说书人选择醉酒者：2号/.test(e.body)));
assert.ok(history(s, 'p1', 'state').some(e => /恶魔选择交换：2号、3号/.test(e.body)));
assert.ok(!history(s, 'p1', 'action').some(e => /理发师|心上人/.test(e.title)));
before = JSON.stringify(s); history(s, 'p1'); history(s, 'p2'); history(s, 'missing');
assert.equal(JSON.stringify(s), before);
console.log('PASS player history: game/recipient/undo isolation, exact messages, action deduplication, role changes, twin recognition, private answers, nominations/ghost votes, passive decisions, missing Spy snapshots and read-only projection');

event(s, 'player_claimed', { speaker: 'p2', claimedRole: 'oracle' });
event(s, 'information_claimed', { speaker: 'p2', ability: 'oracle', aboutRound: 1, aboutPhase: 'night', value: '0', text: '公开说得到0' });
event(s, 'relationship_recorded', { from: 'p2', to: 'p3', stance: 'suspect' });
assert.equal(history(s, 'p2', 'discussion').length, 3);
assert.match(history(s, 'p3', 'discussion')[0].body, /2号明显怀疑3号/);
assert.equal(history(s, 'p1', 'discussion').length, 0);
console.log('PASS player history: public declarations and directed social observations appear only for involved players');
