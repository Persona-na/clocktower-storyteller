const assert = require('node:assert/strict');
const { engine } = require('./tools/generate-analysis-fixtures');
const Logic = require('./public/logic-solver'), { create } = require('./public/conflict-engine');
const e = engine(), api = create({ ...e.meta, discussion: e.api, counts: e.run('COUNTS'), setupCounts: (...a) => e.call('setupCounts', a) });
const copy = x => JSON.parse(JSON.stringify(x));
function add(s, type, payload) { const v = { seq: ++s.seq, round: s.round, phase: s.phase, type, payload }; s.events.push(v); return v; }
function state(script = 'tb', n = 10) {
  const s = { script, seq: 0, startedSeq: 1, round: 1, phase: 'day', players: Array.from({ length: n }, (_, i) => ({ id: 'p' + (i + 1), seat: i + 1, role: script === 'tb' ? 'soldier' : 'sage', alignment: 'good', alive: true, vote: true })), events: [], effects: [] };
  add(s, 'game_started', { script, players: copy(s.players) }); add(s, 'phase_changed', { to: 'day', deaths: [] }); return s;
}
function role(s, n, r) { return add(s, 'player_claimed', { speaker: 'p' + n, claimedRole: r, audience: 'public' }); }
function claim(s, n, ability, q) { return add(s, 'information_claimed', { speaker: 'p' + n, ability, targets: [], aboutRound: s.round, aboutPhase: 'night', audience: 'public', ...q }); }
function run(s, { relaxed = false, fixed = null, extra = [] } = {}) {
  const m = api.compile(s), ids = m.groups.map(g => g.id);
  if (!fixed && !extra.length) return { m, answer: m.query(ids, relaxed, { maxMs: 800, maxNodes: 100000 }) };
  const named = name => { const i = m.formula.names.indexOf(name); assert.ok(i > 0, name); return i; };
  const assumptions = [...m.groups.map(g => g.switch), (relaxed ? 1 : -1) * named('allow-rule-interference'), ...(fixed || []).map((r, i) => named(`p${i + 1}:${r}`)), ...extra.map(x => typeof x === 'string' ? named(x) : x)];
  return { m, answer: Logic.solve(m.formula, assumptions, { maxMs: 1000, maxNodes: 200000 }) };
}

// Check the SAT engine against exhaustive truth tables, including repeated-count literals.
let seed = 1234567; const random = n => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed % n; };
for (let k = 0; k < 150; k++) {
  const f = new Logic.Formula(), vars = Array.from({ length: 5 }, (_, i) => f.variable('x' + i));
  const clauses = Array.from({ length: 4 + random(14) }, () => Array.from({ length: 1 + random(4) }, () => (random(2) ? 1 : -1) * vars[random(5)]));
  clauses.forEach(c => f.add(...c));
  const expected = Array.from({ length: 32 }, (_, mask) => clauses.every(c => c.some(l => !!(mask & (1 << (Math.abs(l) - 2))) === (l > 0)))).some(Boolean);
  assert.equal(Logic.solve(f).status, expected ? 'sat' : 'unsat');
}
for (let mask = 0; mask < 8; mask++) for (let n = 0; n <= 4; n++) {
  const f = new Logic.Formula(), v = [0, 1, 2].map(i => f.variable('x' + i)), predicate = f.equalCount([v[0], v[0], v[1], v[2]], n);
  const assumptions = v.map((v, i) => (mask & (1 << i) ? 1 : -1) * v);
  assert.equal(Logic.solve(f, [...assumptions, predicate]).status, 2 * Number(!!(mask & 1)) + Number(!!(mask & 2)) + Number(!!(mask & 4)) === n ? 'sat' : 'unsat');
}
assert.equal(Logic.solve(new Logic.Formula(), [], { maxNodes: 0 }).status, 'unknown');

// A reported Dreamer pair is directly incompatible with a different claimed character,
// but Vortox or poisoning may rescue that public account.
let s = state('sv'); role(s, 5, 'savant'); claim(s, 1, 'dreamer', { targets: ['p5'], goodRole: 'oracle', evilRole: 'witch' });
assert.equal(run(s).answer.status, 'unsat');
assert.equal(run(s, { relaxed: true }).answer.status, 'sat');
let a = api.analyse(s); assert.equal(a.conflicts.length, 1); assert.equal(a.conflicts[0].members.length, 2); assert.equal(a.conflicts[0].status, 'explainable');
assert.ok(a.conflicts[0].alternative.explanations.length);

// Under a living Vortox, a Dreamer pair INCLUDING the target's claimed actual character
// is incompatible even if the Dreamer is drunk. The other pair can coexist with that claim.
const sv = ['dreamer', 'mathematician', 'clockmaker', 'philosopher', 'savant', 'towncrier', 'sage', 'witch', 'cerenovus', 'vortox'];
s = state('sv'); role(s, 5, 'savant'); claim(s, 1, 'dreamer', { targets: ['p5'], goodRole: 'savant', evilRole: 'fanggu' });
assert.equal(run(s, { relaxed: true, fixed: sv, extra: ['gain:3:dreamer', 'gain-night:3:1'] }).answer.status, 'unsat');
s.events.at(-1).payload.goodRole = 'oracle';
assert.equal(run(s, { relaxed: true, fixed: sv, extra: ['gain:3:dreamer', 'gain-night:3:1'] }).answer.status, 'sat');

// One shared Poisoner target per night: two independent wrong answers cannot each
// acquire their own invented poison. Moving the errors to separate nights can work.
const tb = ['empath', 'fortune', 'washerwoman', 'chef', 'undertaker', 'monk', 'soldier', 'poisoner', 'spy', 'imp'];
s = state(); claim(s, 1, 'empath', { value: '2' }); claim(s, 2, 'fortune', { targets: ['p4', 'p5'], value: 'yes' });
assert.equal(run(s, { relaxed: true, fixed: tb, extra: ['red-herring:2'] }).answer.status, 'unsat');
s.events.at(-1).payload.value = 'no';
assert.equal(run(s, { relaxed: true, fixed: tb, extra: ['red-herring:2'] }).answer.status, 'sat');
s.round = 2; s.events.at(-1).payload.value = 'yes'; s.events.at(-1).payload.aboutRound = 2;
assert.equal(run(s, { relaxed: true, fixed: tb, extra: ['red-herring:2'] }).answer.status, 'sat');

// Shared red herring across nights and a three-information chain, not merely pair checks.
s = state(); s.round = 3;
role(s, 2, 'mayor'); role(s, 3, 'soldier');
claim(s, 1, 'fortune', { aboutRound: 1, targets: ['p2', 'p3'], value: 'yes' });
claim(s, 1, 'fortune', { aboutRound: 2, targets: ['p2', 'p4'], value: 'no' });
claim(s, 1, 'fortune', { aboutRound: 3, targets: ['p3', 'p4'], value: 'no' });
let m = api.compile(s), ids = m.groups.map(g => g.id);
assert.equal(m.query(ids, false, { maxMs: 1000 }).status, 'unsat');
for (const id of ids) assert.equal(m.query(ids.filter(x => x !== id), false, { maxMs: 1000 }).status, 'sat', 'each part of the joint conflict is needed: ' + id);
a = api.analyse(s, { maxChecks: 150, maxMs: 1800 }); assert.ok(a.conflicts.some(c => c.members.length === 5 && c.minimal));

// Spy/Recluse registration must remain possible and vary by interaction.
s = state(); claim(s, 3, 'washerwoman', { targets: ['p9', 'p4'], role: 'mayor' });
assert.equal(run(s, { fixed: tb }).answer.status, 'sat');
assert.equal(run(s, { relaxed: true, fixed: tb, extra: ['poison:1:8'] }).answer.status, 'unsat');

// No Dashii only poisons nearest Townsfolk, not every claimant with a wrong result.
const nd = ['dreamer', 'mathematician', 'clockmaker', 'oracle', 'flowergirl', 'towncrier', 'sage', 'witch', 'cerenovus', 'nodashii'];
s = state('sv'); claim(s, 1, 'dreamer', { targets: ['p5'], goodRole: 'oracle', evilRole: 'witch' });
assert.equal(run(s, { relaxed: true, fixed: nd }).answer.status, 'sat');
claim(s, 3, 'clockmaker', { value: '2' });
assert.equal(run(s, { relaxed: true, fixed: nd }).answer.status, 'unsat');

// Mathematician constrains actual wrong information; a poisoned correct answer does
// not force an abnormality. Unrecorded actions are left unknown, not assumed normal.
s = state('sv'); claim(s, 1, 'dreamer', { targets: ['p5'], goodRole: 'oracle', evilRole: 'witch' }); claim(s, 2, 'mathematician', { value: '0' });
assert.equal(run(s, { relaxed: true, fixed: nd }).answer.status, 'unsat');
s.events.find(e => e.type === 'information_claimed').payload.goodRole = 'flowergirl';
assert.equal(run(s, { relaxed: true, fixed: nd }).answer.status, 'sat');

// Structured free statements are Boolean propositions; unparsed language stays unknown.
s = state('sv'); claim(s, 5, 'savant', { aboutPhase: 'day', statements: ['1号是善良阵营', '1号是邪恶阵营'] });
assert.equal(run(s, { relaxed: true, fixed: sv }).answer.status, 'unsat', 'Vortox cannot make mutually complementary statements both false');
s.events.at(-1).payload.statements = ['钟声将会带来转机', '1号是邪恶阵营'];
assert.equal(api.compile(s).unsupported.length, 1);

// Public reasoning must be invariant to hidden roles, state markers, private truth and relations.
s = state('sv'); role(s, 5, 'savant'); claim(s, 1, 'dreamer', { targets: ['p5'], goodRole: 'oracle', evilRole: 'witch' });
const hidden = copy(s); hidden.players.forEach(p => { p.role = 'vortox'; p.alignment = 'evil'; }); hidden.events[0].payload.players.forEach(p => { p.role = 'vortox'; p.alignment = 'evil'; }); hidden.effects = [{ kind: 'poison', target: 'p1' }];
add(hidden, 'relationship_recorded', { from: 'p2', to: 'p5', stance: 'trust' });
assert.deepEqual(api.compile(hidden).formula.clauses, api.compile(s).formula.clauses);
const original = JSON.stringify(s); a = api.analyse(s); assert.equal(JSON.stringify(s), original);
for (const c of a.conflicts) {
  m = api.compile(s); const core = c.members.map(g => g.id); assert.equal(m.query(core).status, 'unsat');
  if (c.minimal) for (const id of core) assert.equal(m.query(core.filter(x => x !== id), false, { maxMs: 1000 }).status, 'sat');
}

// A preview must not relabel yesterday's same contradiction as a new break in a bluff.
s = state('sv'); role(s, 5, 'savant');
let q = { speaker: 'p1', ability: 'dreamer', aboutRound: 1, targets: ['p5'], goodRole: 'oracle', evilRole: 'witch' };
let preview = api.preview(s, q, { maxMs: 800 });
assert.equal(preview.conflicts[0].novelty, 'new');
claim(s, 1, 'dreamer', q); s.round = 2; s.phase = 'night'; add(s, 'phase_changed', { to: 'night' });
q = { ...q, aboutRound: 2 };
preview = api.preview(s, q, { maxMs: 800 });
assert.ok(preview.conflicts.some(c => c.novelty === 'repeated' && c.priorMembers.length === 2));
assert.ok(preview.conflicts.every(c => !c.newConflict));
assert.equal(preview.noSharingChange, true);
// An unrelated impossible statement cannot certify the previous version of this conflict.
s = state('sv'); role(s, 5, 'savant'); claim(s, 3, 'clockmaker', { value: '0' });
preview = api.preview(s, q, { maxMs: 800 });
assert.ok(preview.conflicts.some(c => c.members.some(g => g.speaker === 'p5')));
assert.ok(preview.conflicts.every(c => c.novelty !== 'repeated'));

// Missing vote history is unknown, rather than an assertion that nobody voted.
s = state('sv'); s.round = 2; claim(s, 1, 'flowergirl', { value: 'yes' });
s.events = s.events.filter(e => e.type !== 'phase_changed');
assert.equal(api.compile(s).unsupported.length, 1);
assert.equal(api.compile(s).groups.length, 0);

// The hypothetical new message is necessary in every preview core; old independent
// conflicts are not smuggled into the answer and private evil labels do not change proof.
s = state('sv'); role(s, 5, 'savant'); claim(s, 3, 'clockmaker', { value: '0' });
const prior = JSON.stringify(s);
preview = api.preview(s, { ...q, aboutRound: 1 }, { maxMs: 800 });
assert.equal(JSON.stringify(s), prior);
for (const c of preview.conflicts) assert.ok(c.members.some(g => g.seq === s.seq + 1));

console.log('PASS conflicts: brute-force SAT oracle; joint minimal cores; fixed red herring; shared poison budget; Spy registration; Dreamer/Vortox/No Dashii; Philosopher drunkenness; Mathematician; structured Savant; private-state isolation; new versus repeated conflicts; missing vote history; read-only previews.');
module.exports = { api, state, add, role, claim, run };
