const assert = require('node:assert/strict'), fs = require('node:fs'), vm = require('node:vm');
const source = fs.readFileSync(__dirname + '/public/tutorial-sandbox.js', 'utf8');
function sandbox(search, fail = false) {
  const calls = [], location = { search, href: 'http://127.0.0.1:8788/' + search };
  const fetch = async (input, init) => { calls.push({ input, init }); return new Response(JSON.stringify({ version: 1, synthetic: true, states: { town: { revision: 0, seq: 1, players: [], events: [] } } }), { status: fail ? 404 : 200 }); };
  const window = { fetch }, context = { window, location, URL, URLSearchParams, Request, Response, structuredClone, console };
  vm.runInNewContext(source, context); return { window, calls, originalFetch: fetch };
}
(async () => {
  const normal = sandbox(''); assert.equal(normal.window.fetch, normal.originalFetch); assert.equal(normal.calls.length, 0);
  const s = sandbox('?tutorial=1&lesson=night'); await s.window.ClocktowerTraining.ready;
  const before = await (await s.window.fetch('/api/game')).json(); assert.equal(before.revision, 0);
  const state = { ...before, seq: 2, events: [{ type: 'practice_only' }] };
  const saved = await (await s.window.fetch(new Request('http://127.0.0.1:8788/api/game', { method: 'POST', body: JSON.stringify({ state, expectedRevision: 0 }) }))).json();
  assert.equal(saved.revision, 1); assert.equal(saved.seq, 2);
  assert.equal((await s.window.fetch('/api/game', { method: 'POST', body: JSON.stringify({ state, expectedRevision: 0 }) })).status, 409);
  assert.equal((await s.window.fetch('http://127.0.0.1:8787/api/game')).status, 200, 'even an absolute game URL stays in practice memory');
  assert.equal((await s.window.fetch('/api/events')).status, 200);
  assert.equal((await s.window.fetch('/anything', { method: 'DELETE' })).status, 403);
  assert.equal((await s.window.fetch('/anything', { method: 'POST', body: 'x' })).status, 403);
  assert.equal(s.calls.length, 1, 'only the synthetic fixture download reaches the network');
  s.window.ClocktowerTraining.replace(before);
  assert.equal((await (await s.window.fetch('/api/game')).json()).seq, 1, 'back/restart can reset only practice memory');
  const failed = sandbox('?tutorial=1', true); await failed.window.ClocktowerTraining.ready;
  assert.equal((await failed.window.fetch('/api/game')).status, 503); assert.equal(failed.calls.length, 1, 'failure must never fall back to the real game');
  const fixtures = JSON.parse(fs.readFileSync(__dirname + '/public/tutorial-fixtures.json', 'utf8'));
  assert.equal(fixtures.synthetic, true); assert.equal(Object.keys(fixtures.states).length, 7);
  assert.equal(fixtures.states.night.round, 2); assert.equal(fixtures.states.night.phase, 'night'); assert.equal(fixtures.states.day.phase, 'day');
  assert.equal(fixtures.states.svDay.players.find(p => p.role === 'juggler').firstDay, 1);
  console.log('PASS tutorial sandbox: normal app fetch untouched; string/Request/absolute game APIs stay in memory; revision conflicts; network writes blocked; failed fixture loading fails closed; seven synthetic practice scenes.');
})().catch(e => { console.error(e); process.exitCode = 1; });
