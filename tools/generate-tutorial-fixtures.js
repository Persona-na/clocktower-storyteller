// Reproducible practice checkpoints, produced by the real game rules. No live database.
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const { generate, definitions } = require('./generate-analysis-fixtures');
const tb = generate(definitions[0], { tutorial: true });
const sv = generate({ ...definitions[4], id: 'tutorial-sv', roles: definitions[4].roles.map(r => r === 'towncrier' ? 'juggler' : r) }, { tutorial: true });
const states = { town: tb.checkpoints.day2, night: tb.checkpoints.night2, nightComplete: tb.checkpoints.nightComplete2, day: tb.checkpoints.day2, analysis: tb.state, svNight: sv.state, svDay: sv.checkpoints.day1 };
assert.equal(states.night.done.length, 0);
assert.equal(states.svDay.players.find(p => p.role === 'juggler').firstDay, 1);
fs.writeFileSync(path.join(__dirname, '../public/tutorial-fixtures.json'), JSON.stringify({ version: 1, synthetic: true, states }) + '\n');
console.log('Generated seven synthetic tutorial checkpoints through production rules.');
