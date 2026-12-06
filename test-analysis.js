const assert = require('node:assert/strict');
const { engine, generateAll } = require('./tools/generate-analysis-fixtures');
const logicModule = require('./public/conflict-engine');
const { api } = engine(), fixtures = generateAll();
const copy = x => JSON.parse(JSON.stringify(x));
assert.deepEqual(fixtures[0].state.events.filter(e => e.type !== 'relationship_recorded'), fixtures[1].state.events.filter(e => e.type !== 'relationship_recorded'), 'controlled pair has identical roles, information and public actions');
function add(s, type, payload, opts = {}) { const event = { seq: ++s.seq, round: s.round, phase: s.phase, type, payload, ...opts }; s.events.push(event); return event; }
function empty() {
  const s = copy(fixtures[0].state); s.events = [s.events[0]]; s.seq = 1; s.round = 1; s.phase = 'day';
  s.players = copy(s.events[0].payload.players); s.effects = []; s.done = [];
  add(s, 'phase_changed', { to: 'day', deaths: [] }); return s;
}
function message(s, speaker, ability, q = {}) { return add(s, 'information_claimed', { speaker, ability, aboutRound: 1, aboutPhase: 'night', targets: [], audience: 'public', ...q }); }

const setup = engine(), logic = logicModule.create({ ...setup.meta, discussion: api, counts: setup.run('COUNTS'), setupCounts: (...a) => setup.call('setupCounts', a) });

// No invented claims or omniscient knowledge. Changes to hidden truth cannot change public rows.
let s = copy(fixtures[0].state), before = JSON.stringify(s), a = api.project(s);
assert.equal(JSON.stringify(s), before);
const hidden = copy(s);
for (const p of hidden.players) { p.role = 'imp'; p.shown = 'imp'; p.alignment = 'evil'; }
for (const p of hidden.events[0].payload.players) { p.role = 'imp'; p.shown = 'imp'; p.alignment = 'evil'; }
hidden.effects = [{ kind: 'poison', source: 'p8', target: 'p10' }]; hidden.red = 'p10';
for (const e of hidden.events) if (e.type === 'information_delivered') Object.assign(e.payload, { normalResult: false, truth: 'no', abnormal: true, content: '秘密内容被替换', value: '999' });
assert.deepEqual(api.project(hidden), a, 'public projection must not depend on hidden roles, red herring, poison or private messages');
assert.equal(logic.analyse(empty()).groups.length, 0);

// A fabricated claim is valid input, even if no matching message or true ability exists.
s = empty();
const fake = api.validateClaim(s, { speaker: 'p8', ability: 'fortune', aboutRound: 1, aboutPhase: 'night', targets: ['p3', 'p5'], value: 'yes' });
message(s, 'p8', 'fortune', fake);
assert.equal(api.project(s).claims.length, 1);
assert.throws(() => api.validateClaim(s, { ...fake, targets: ['p3', 'p3'] }));
assert.throws(() => api.validateClaim(s, { ...fake, aboutRound: 9 }));
assert.throws(() => api.validateClaim(s, { ...fake, ability: 'dreamer' }));
assert.throws(() => api.validateClaim(s, { ...fake, ability: 'empath', targets: [], value: '3' }));

// Repetition and repeated source propagation must not manufacture independent evidence.

for (let i = 0; i < 5; i++) message(s, 'p8', 'fortune', fake);
assert.equal(api.project(s).claims.length, 1);

message(s, 'p8', 'fortune', { ...fake, aboutRound: 2 });
assert.equal(api.project(s).claims.length, 2, 'separate nights remain separate constraints');
const source = s.events.find(e => e.type === 'information_claimed');
message(s, 'p4', 'fortune', { ...fake, speaker: 'p4', sourceClaimSeq: source.seq });
assert.equal(api.project(s).claims.length, 2, 'quotations retain the original speaker');

// Directional relations do not become reciprocal or transitive. Opposing observations survive.
s = empty(); message(s, 'p3', 'fortune', { targets: ['p9', 'p10'], value: 'yes' });
const formulaBefore = logic.compile(s).formula.clauses;
add(s, 'relationship_recorded', { from: 'p1', to: 'p2', stance: 'trust' });
add(s, 'relationship_recorded', { from: 'p2', to: 'p3', stance: 'trust' });
assert.deepEqual(logic.compile(s).formula.clauses, formulaBefore);
add(s, 'relationship_recorded', { from: 'p1', to: 'p3', stance: 'trust' });
assert.deepEqual(logic.compile(s).formula.clauses, formulaBefore);
add(s, 'relationship_recorded', { from: 'p4', to: 'p3', stance: 'suspect' });
assert.equal(api.project(s).relations.filter(r => r.to === 'p3').length, 3);
add(s, 'relationship_recorded', { from: 'p1', to: 'p3', stance: 'clear' });
assert.equal(api.project(s).relations.some(r => r.from === 'p1' && r.to === 'p3'), false);
assert.equal(api.project(s).relations.some(r => r.from === 'p3' && r.to === 'p1'), false);

// Private delivery, truthful publication and withdrawal are distinct knowledge events.
s = empty();
add(s, 'ability_chosen', { actor: 'p2', ability: 'fortune', targets: ['p8', 'p10'] });
const delivered = add(s, 'information_delivered', { recipient: 'p2', content: '是', value: 'yes', normalResult: false });
assert.equal(api.project(s).claims.length, 0);
assert.equal(api.project(s, { viewer: 'p2' }).claims.length, 1);
assert.equal(api.project(s, { viewer: 'p3' }).claims.length, 0);
add(s, 'action_undone', { from: delivered.seq, to: delivered.seq });
assert.equal(api.project(s, { viewer: 'p2' }).claims.length, 1, 'undo cannot unsend a confirmed private message');
const shared = message(s, 'p2', 'fortune', { targets: ['p8', 'p10'], value: 'yes', sourceMessageSeq: delivered.seq });
assert.equal(api.project(s).claims.length, 1);
add(s, 'action_undone', { from: shared.seq, to: shared.seq });
assert.equal(api.project(s).claims.length, 0, 'undo of social data entry removes its projection');
assert.equal(api.project(s, { cutoff: shared.seq }).claims.length, 1, 'a later undo cannot change an earlier public knowledge prefix');

// Night deaths remain private until dawn; future events and other games cannot leak backwards.
s = empty(); s.round = 2; s.phase = 'night'; add(s, 'phase_changed', { to: 'night' });
const cutoff = s.seq;
add(s, 'player_died', { player: 'p3', cause: 'imp' });
assert.equal(api.project(s).players.find(p => p.id === 'p3').alive, true);
s.phase = 'day'; add(s, 'phase_changed', { to: 'day', deaths: ['p3'] });
assert.equal(api.project(s).players.find(p => p.id === 'p3').alive, false);
message(s, 'p1', 'empath', { value: '2' });
assert.equal(api.project(s, { cutoff }).claims.length, 0);
add(s, 'game_started', { players: copy(s.players), script: 'tb' });
assert.equal(api.project(s).claims.length, 0);

// Structured messages retain actual answers, not storyteller truth annotations.
s = copy(fixtures.find(f => f.id === 'sv-free').state);
const privateArtist = api.delivered(s).find(c => c.ability === 'artist');
assert.ok(privateArtist);
assert.equal(Object.hasOwn(privateArtist, 'truth'), false);
assert.match(api.format(privateArtist, s.players), /答：是/);
assert.ok(logic.compile(s).unsupported.length > 0, 'unparsed statements must remain an explicit gap');
const drunk = fixtures.find(f => f.id === 'tb-drunk').state;
assert.equal(api.project(drunk, { viewer: 'p1' }).roleClaims.p1.role, 'empath');
const juggleInput = { speaker: 'p1', ability: 'juggler', aboutRound: 1, value: '2', guesses: [{ player: 'p2', role: 'oracle' }, { player: 'p2', role: 'oracle' }] };
assert.equal(api.validateClaim(s, juggleInput).guesses.length, 2, 'repeated Juggler guesses are allowed');
assert.throws(() => api.validateClaim(s, { ...juggleInput, guesses: [{ player: 'p2', role: '' }] }));

s = empty();
add(s, 'player_claimed', { speaker: 'p5', claimedRole: 'undertaker' });
add(s, 'player_executed', { player: 'p8' });
s.round = 2; s.phase = 'night'; add(s, 'phase_changed', { to: 'night' });
const undertakerPreview = logic.preview(s, api.fromChoice('p5', 'undertaker', [], { value: 'poisoner', label: 'Poisoner' }, 2));
assert.equal(undertakerPreview.unsupported, false);
assert.equal(undertakerPreview.noSharingChange, true);

// Counterfactual comparison is read-only and inherits legality from the production rule engine.
const report = [];
for (const f of fixtures) {
  const e = engine(); e.context.saved = copy(f.state); e.run('S=structuredClone(saved)');
  const task = e.run('taskList()[0]');
  assert.equal(task.r, f.preview.ability);
  const legal = e.call('informationOptions', [task, f.preview.targets]);
  assert.deepEqual(Array.from(legal, c => c.value), Array.from(f.preview.choices, c => c.value));
  assert.equal(f.completedState.phase, 'ended');
  report.push({ id: f.id, choices: legal.length });
}
assert.deepEqual(logic.compile(fixtures[0].state).formula.clauses, logic.compile(fixtures[1].state).formula.clauses, 'social reversal cannot change logic');
assert.equal(report.reduce((n, r) => n + r.choices, 0), 383);
console.log('PASS analysis projection: public/private isolation; fabricated statements; temporal dedup; quoted sources; separate relations; undo and historical cutoffs; Drunk identity; free-text gaps; six complete synthetic games and 383 production-legal options.');
