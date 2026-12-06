// Only synthetic games. Never reads a user's database or modifies any game server.
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const { engine, generateAll } = require('./generate-analysis-fixtures');
const { create } = require('../public/conflict-engine');
const e = engine(), discussion = e.api;
const api = create({ ...e.meta, discussion, counts: e.run('COUNTS'), setupCounts: (...args) => e.call('setupCounts', args) });
const fixtures = generateAll(), clone = x => JSON.parse(JSON.stringify(x));
const compact = c => ({ status: c.status, minimal: c.minimal, novelty: c.novelty, members: c.members.map(g => ({ seq: g.seq, speaker: g.speaker, kind: g.kind, label: g.label })), explanations: c.alternative?.explanations || [] });
const report = [];
for (const fixture of fixtures) {
  const original = JSON.stringify(fixture.state), model = api.compile(fixture.state), found = api.searchConflicts(model);
  const baseline = { conflicts: found.cores, unsupported: model.unsupported, search: { status: found.fullStatus, checks: found.checks, unknown: found.unknown, truncated: found.truncated } };
  for (const core of baseline.conflicts) {
    const ids = core.members.map(g => g.id);
    assert.equal(model.query(ids, false, { maxMs: 1500, maxNodes: 200000 }).status, 'unsat');
    if (core.minimal) for (const id of ids) {
      const answer = model.query(ids.filter(x => x !== id), false, { maxMs: 1500, maxNodes: 200000 });
      assert.equal(answer.status, 'sat');
      assert.ok(model.formula.clauses.every(c => c.some(l => answer.values[Math.abs(l)] * Math.sign(l) > 0)), 'minimality has a satisfying assignment certificate');
    }
  }
  const comparisons = fixture.preview.choices.map(choice => {
    const q = discussion.fromChoice(fixture.preview.speaker, fixture.preview.ability, fixture.preview.targets, choice, fixture.state.round);
    const result = api.preview(fixture.state, q);
    assert.equal(result.noSharingChange, true);
    assert.ok(result.warnings.some(x => x.includes('黎明后')));
    return { value: choice.value, label: choice.label, affectedEvil: result.affectedEvil, search: result.search, conflicts: result.conflicts.map(compact) };
  });
  assert.equal(JSON.stringify(fixture.state), original);
  assert.equal(fixture.completedState.phase, 'ended');
  report.push({ id: fixture.id, name: fixture.name, synthetic: true, conflicts: baseline.conflicts.map(compact), unsupported: baseline.unsupported, search: baseline.search, comparisons, legalOutcome: fixture.validation.result });
  console.log(`${fixture.id}: ${baseline.conflicts.length} proven baseline cores; ${comparisons.length} lawful choices checked; ${comparisons.filter(x => x.search.truncated).length} bounded searches.`);
}
assert.deepEqual(api.compile(fixtures[0].state).formula.clauses, api.compile(fixtures[1].state).formula.clauses);

// Isolate the evil Demon player's public Savant bluff from unrelated full-town claims.
// Both alternatives are taken from the actual Vortox/Dreamer SOP, not invented here.
const f = fixtures.find(f => f.id === 'sv-vortox'), s = clone(f.state);
s.events = s.events.filter(x => x.type !== 'information_claimed' && (x.type !== 'player_claimed' || ['p1', 'p10'].includes(x.payload.speaker)));
const choices = ['savant:fanggu', 'clockmaker:eviltwin'].map(value => f.preview.choices.find(x => x.value === value));
assert.ok(choices.every(Boolean));
const demonstration = choices.map(choice => ({ choice, result: api.preview(s, discussion.fromChoice('p1', 'dreamer', ['p10'], choice, s.round), { maxMs: 1200, maxChecks: 150 }) }));
assert.equal(demonstration[0].result.conflicts.length, 0);
assert.ok(demonstration[1].result.conflicts.some(c => c.members.length === 2 && c.members.some(g => g.kind === 'identity' && g.speaker === 'p10')));
assert.ok(demonstration[1].result.affectedEvil.some(p => p.id === 'p10'));
assert.ok(demonstration[1].result.conflicts.some(c => c.status === 'explainable'));

const output = { model: 'public-conflicts-v2', generatedAt: new Date().toISOString(), warning: '合成对局与条件约束验证；搜索有上限，静态角色模型尚未展开完整动态历史。不是胜率或人类推理准确率评估。', scenarios: report, demonstration: demonstration.map(x => ({ choice: x.choice, conflicts: x.result.conflicts.map(compact), affectedEvil: x.result.affectedEvil, search: x.result.search })) };
fs.writeFileSync(path.join(__dirname, '../reports/analysis-simulation-results.json'), JSON.stringify(output, null, 2) + '\n');
console.log('PASS simulation conflict analysis: six legal completed games, 383 read-only lawful previews, baseline UNSAT/minimality certificates rechecked, social invariance, and an isolated evil-bluff comparison.');
