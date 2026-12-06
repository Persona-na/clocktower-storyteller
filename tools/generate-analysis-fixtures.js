// Synthetic games only: no database, network, or saved game is read or written.
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), assert = require('node:assert/strict');
const { create } = require('../public/analysis-engine.js');
const root = path.resolve(__dirname, '..');
function engine() {
  const nodes = new Map(), context = { console, structuredClone, setTimeout, URL, Blob, confirm: () => false, prompt: () => '', fetch: () => new Promise(() => {}), document: { getElementById(id) { if (!nodes.has(id)) nodes.set(id, {}); return nodes.get(id); } } };
  vm.createContext(context);
  for (const f of ['catalog.js', 'rules.js', 'sv-rules.js', 'sv-ui.js', 'app.js']) vm.runInContext(fs.readFileSync(path.join(root, 'public', f), 'utf8'), context);
  const run = code => vm.runInContext(code, context), state = () => JSON.parse(run('JSON.stringify(S)'));
  const meta = run('({roles:R,scripts:SCRIPTS})'), api = create(meta);
  const call = (method, args) => { context.args = args; return run(`${method}(...args)`); };
  return { context, run, state, meta, api, call };
}
const definitions = [
  { id: 'tb-cover', name: '灾祸 · 共情者与邪恶方伪装', script: 'tb', roles: ['empath', 'fortune', 'washerwoman', 'chef', 'undertaker', 'monk', 'soldier', 'poisoner', 'spy', 'imp'], trust: true, description: '投毒者连续选择共情者；邪恶玩家以未在场角色伪装。预演比较0、1、2与既有公开身份及信息是否冲突。关系记录保留供说书人参考，不参与逻辑求解。' },
  { id: 'tb-pressure', name: '灾祸 · 同样声明，关系反转对照', script: 'tb', roles: ['empath', 'fortune', 'washerwoman', 'chef', 'undertaker', 'monk', 'soldier', 'poisoner', 'spy', 'imp'], trust: false, description: '与“共情者与邪恶方伪装”使用相同角色、公开声明和能力信息，只改变明确支持与怀疑。两者的逻辑约束完全相同，用于验证关系不会凭空改变信息的真假相容性。' },
  { id: 'tb-drunk', name: '灾祸 · 酒鬼的重复信息', script: 'tb', roles: ['drunk', 'fortune', 'chef', 'washerwoman', 'monk', 'soldier', 'poisoner', 'imp'], trust: true, description: '8人合法配置，1号酒鬼认为自己是共情者。公开身份只记录共情者；反复声称同类信息不会被当成多个独立来源。' },
  { id: 'sv-vortox', name: '梦殒 · 假信息也可能暴露恶魔', script: 'sv', roles: ['dreamer', 'mathematician', 'clockmaker', 'oracle', 'flowergirl', 'towncrier', 'sage', 'witch', 'cerenovus', 'vortox'], trust: true, description: '涡流在场，筑梦师必须得到两个错误角色。某些合法假信息吻合恶魔的博学者伪装，另一些会使其声明受到质疑；真假不等同于对哪方有利。' },
  { id: 'sv-nodashii', name: '梦殒 · 诺达鲺邻座中毒', script: 'sv', roles: ['dreamer', 'mathematician', 'clockmaker', 'oracle', 'flowergirl', 'towncrier', 'sage', 'witch', 'cerenovus', 'nodashii'], trust: false, description: '诺达鲺使最近镇民筑梦师中毒。允许真、假选项均参与比较；公共模型不会读取后台中毒标记来替玩家下结论。' },
  { id: 'sv-free', name: '梦殒 · 哲学家与自由问答', script: 'sv', roles: ['dreamer', 'oracle', 'clockmaker', 'mathematician', 'seamstress', 'artist', 'philosopher', 'barber', 'sweetheart', 'witch', 'cerenovus', 'vortox'], trust: true, description: '12人合法配置，哲学家获得艺术家能力，原艺术家因此醉酒；原样公开与自由问答同时存在，未能结构化的陈述明确列为覆盖缺口。' }
];
function generate(def, options = {}) {
  const e = engine(), { api } = e;
  const initial = { script: def.script, revision: 0, startedSeq: 1, seq: 0, round: 1, phase: 'night', events: [], done: [], effects: [], pending: [], abnormal: [], nightCursor: 0, nominations: [], currentVote: null, result: null, red: 'p3', bluffs: def.script === 'tb' ? ['investigator', 'librarian', 'mayor'] : ['philosopher', 'artist', 'savant'], players: def.roles.map((r, i) => ({ id: 'p' + (i + 1), seat: i + 1, role: r, shown: r === 'drunk' ? 'empath' : r, alignment: /[md]/.test(e.meta.roles[r][1]) ? 'evil' : 'good', alive: true, vote: true, used: false, version: 0, firstDay: 1, enteredRound: 1 })) };
  e.context.initial = initial;
  e.run("S=structuredClone(initial);if(setupError(S.players,S.script))throw Error(setupError(S.players,S.script));event('game_started',{players:structuredClone(S.players),script:S.script,red:S.red,bluffs:S.bluffs,rules:'analysis-synthetic-v1'})");
  let focus = null, preview = null, checkedInformation = 0;
  const checkpoints = {};
  const emit = (type, payload) => e.call('event', [type, payload]);
  function night() {
    for (let count = 0; count < 160; count++) {
      const s = e.state(); if (s.phase === 'ended') return;
      const t = e.run('taskList()[0]'); if (!t) return;
      if (t.r === 'evilinfo') { for (const m of e.run('evilMessages()')) if (!e.run(`(S.initialDeliveries||[]).includes('${m.recipient}')`)) e.call('deliverEvil', [m.recipient]); continue; }
      if (t.r === 'notice') { emit('information_delivered', { recipient: t.p.id, content: t.pending.text }); e.context.task = t; e.run('S.pending=S.pending.filter(q=>q.id!==task.key);check()'); continue; }
      if (t.r === 'arbitrary') { e.context.task = t; e.run("S.pending=S.pending.filter(q=>q.id!==task.key);event('storyteller_decided',{ability:'pithag',arbitraryDeaths:[]});check()"); continue; }
      if (t.r === 'barber_swap' || (t.r === 'philosopher' && def.id !== 'sv-free')) { e.call('skipSVTask', [t]); continue; }
      if (t.r === 'klutz') { const target = s.players.find(p => p.alive && p.alignment === 'good'); e.call('resolveKlutz', [t.pending, target]); continue; }
      const demon = s.players.find(p => p.alive && e.meta.roles[p.role][1] === 'd');
      const need = e.call('needTargets', [t.r]); let ids = [];
      if (t.r === 'poisoner') ids = ['p1'];
      else if (t.r === 'fortune') ids = [demon.id, s.players.find(p => p.id !== demon.id && p.id !== 'p3').id];
      else if (t.r === 'dreamer') ids = [demon.id];
      else if (t.r === 'monk') ids = [s.players.find(p => p.id !== t.p.id && p.id === 'p2')?.id || s.players.find(p => p.id !== t.p.id).id];
      else if (e.meta.roles[t.r]?.[1] === 'd') ids = [s.players.find(p => p.alive && p.alignment === 'good' && !['p1', 'p2'].includes(p.id) && !['soldier', 'barber', 'sweetheart'].includes(p.role))?.id || s.players.find(p => p.alive && p.alignment === 'good')?.id || s.players.find(p => p.alive && p.id !== t.p.id).id];
      else if (t.r === 'witch') ids = [t.p.id];
      else if (t.r === 'cerenovus') ids = [s.players.find(p => p.role === 'oracle')?.id || 'p2'];
      else if (t.r === 'eviltwin') ids = [s.players.find(p => p.alignment !== t.p.alignment).id];
      else if (need) ids = s.players.filter(p => p.id !== t.p.id && p.alive).slice(0, need).map(p => p.id);
      const choices = e.call('informationOptions', [t, ids]);
      let choice = choices[0];
      if (t.r === 'philosopher') choice = choices.find(c => c.value === 'artist');
      if (t.r === 'cerenovus') choice = choices.find(c => c.value === s.players.find(p => p.id === ids[0]).role) || choice;
      if (t.r === 'empath') choice = choices.find(c => c.value === '0') || choice;
      if (t.r === 'dreamer') choice = choices.find(c => c.value === 'savant:fanggu') || choice;
      if (t.r === 'mathematician') choice = choices.find(c => c.value === '0') || choice;
      if (!focus && s.round === 2 && t.p.id === 'p1' && ['empath', 'dreamer'].includes(t.r)) {
        focus = clone(s); preview = { speaker: t.p.id, ability: t.r, targets: ids, choices: clone(choices), selected: choice?.value };
      }
      if (choice && api.infoRoles.includes(t.r)) { assert.ok(choices.some(c => c.value === choice.value)); checkedInformation++; }
      e.call('resolveNight', [t, ids, choice, '合成对局规则验证']);
    }
    throw Error('Synthetic night queue did not terminate');
  }
  function dawn() { e.run("S.phase='day';S.nominations=[];S.currentVote=null;S.executed=false;S.abnormal=[];for(const q of S.pending||[])if(q.kind==='klutz')q.knownDead=true;clearDawnEffects();event('phase_changed',{to:'day',deaths:S.players.filter(p=>p.diedNight===S.round).map(p=>p.id)})"); }
  function discussionDay() {
    const s = e.state(), bad = s.players.filter(p => p.alignment === 'evil');
    for (const p of s.players) {
      const r = p.alignment === 'good' ? p.shown : s.bluffs[bad.findIndex(q => q.id === p.id) % 3];
      emit('player_claimed', { speaker: p.id, claimedRole: r, audience: 'public' });
    }
    for (const c of api.delivered(e.state()).filter(c => c.aboutRound === s.round && s.players.find(p => p.id === c.speaker)?.alignment === 'good')) emit('information_claimed', { ...c, private: false, audience: 'public', sourceMessageSeq: c.seq });
    const evilD = s.players.find(p => e.meta.roles[p.role][1] === 'd').id;
    for (const from of ['p2', 'p3', 'p7'].filter(id => s.players.some(p => p.id === id && p.alignment === 'good'))) {
      emit('relationship_recorded', { from, to: evilD, stance: def.trust ? 'trust' : 'suspect', note: '合成的明确公开态度' });
      emit('relationship_recorded', { from, to: 'p1', stance: def.trust ? 'suspect' : 'trust', note: '合成的来源信任对照' });
    }
    if (s.script === 'tb') {
      const liar = bad[0];
      emit('information_claimed', { speaker: liar.id, ability: 'investigator', aboutRound: 1, aboutPhase: 'night', targets: ['p5', 'p6'], role: 'poisoner', value: 'poisoner:p5:p6', text: '模拟编造：与其调查员声明一致，没有真实送达消息', audience: 'public' });
      emit('relationship_recorded', { from: 'p2', to: 'p5', stance: 'suspect' });
      emit('relationship_recorded', { from: evilD, to: 'p5', stance: 'suspect' });
      emit('relationship_recorded', { from: 'p3', to: 'p5', stance: 'suspect' });
    }
    if (def.id === 'sv-free' && s.round === 1) {
      for (const id of ['p6', 'p7']) {
        const p = e.run(`S.players.find(p=>p.id==='${id}')`), answers = e.call('artistChoices', [p, 'no']);
        e.call('giveArtist', [p, '10号是不是恶魔？', 'no', answers.includes('yes') ? 'yes' : answers[0]]);
        const c = api.delivered(e.state()).at(-1); emit('information_claimed', { ...c, private: false, audience: 'public', sourceMessageSeq: c.seq });
      }
      emit('information_claimed', { speaker: 'p12', ability: 'savant', aboutRound: 1, aboutPhase: 'day', statements: ['今晚的钟声会带来转机', '这个小镇有人隐瞒了故事'], audience: 'public' });
    }
  }
  for (let round = 1; round <= 8; round++) {
    if (options.tutorial && round <= 2) checkpoints['night' + round] = e.state();
    night(); if (e.state().phase === 'ended') break;
    if (options.tutorial && round <= 2) checkpoints['nightComplete' + round] = e.state();
    dawn(); discussionDay();
    if (options.tutorial && round <= 2) checkpoints['day' + round] = e.state();
    const s = e.state(), goodTarget = s.players.find(p => p.alive && ['chef', 'clockmaker'].includes(p.role)) || s.players.find(p => p.alive && p.alignment === 'good' && p.id !== 'p1' && !['barber', 'sweetheart'].includes(p.role)) || s.players.find(p => p.alive && p.alignment === 'good') || s.players.find(p => p.alive && e.meta.roles[p.role][1] !== 'd');
    const target = round < 3 || def.trust ? goodTarget : s.players.find(p => p.alive && e.meta.roles[p.role][1] === 'd');
    const actor = s.players.find(p => p.alive && p.id === 'p1') || s.players.find(p => p.alive);
    e.call('nominate', [actor.id, target.id]);
    for (let i = 0; i < 20 && e.run('!!S.currentVote'); i++) e.call('recordVote', [true]);
    if (e.state().phase === 'ended') break;
    e.run('execute(S.players.find(p=>p.id===dayLeader().target));toNight()');
    if (e.state().phase === 'ended') break;
  }
  assert.ok(focus, def.id + ' must reach its preview checkpoint');
  const complete = e.state(); assert.equal(complete.phase, 'ended', 'synthetic game must finish legally');
  return { id: def.id, name: def.name, description: def.description, synthetic: true, state: focus, preview, completedState: complete, ...(options.tutorial ? { checkpoints } : {}), validation: { checkedInformation, events: complete.events.length, result: complete.result } };
}
const clone = x => JSON.parse(JSON.stringify(x));
function generateAll() { return definitions.map(generate); }
if (require.main === module) {
  const fixtures = generateAll();
  fs.writeFileSync(path.join(root, 'public/analysis-fixtures.json'), JSON.stringify(fixtures, null, 2) + '\n');
  console.log(JSON.stringify(fixtures.map(f => ({ id: f.id, choices: f.preview.choices.length, ...f.validation })), null, 2));
}
module.exports = { engine, generate, generateAll, definitions };
