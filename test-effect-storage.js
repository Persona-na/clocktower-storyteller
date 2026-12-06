const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { once } = require('node:events');
const { mkdtempSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { DatabaseSync } = require('node:sqlite');

(async () => {
  const temp = mkdtempSync(join(tmpdir(), 'clocktower-effects-'));
  const file = join(temp, 'game.sqlite');
  const server = spawn(process.execPath, [join(__dirname, 'server.js')], {
    env: { ...process.env, GAME_DB_FILE: file, PORT: '0' },
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  const exited = once(server, 'exit');
  try {
    const [host] = await Promise.race([
      once(server.stdout, 'data'),
      exited.then(args => { throw Error('Test server exited before opening: ' + args); }),
    ]);
    const endpoint = host.toString().trim() + '/api/game';
    const effects = [
      { kind: 'as_xaan', source: 'p1', expiresAtDusk: 2 },
      { kind: 'as_martyr', source: 'p2', expiresAtDusk: 2 },
      { kind: 'as_pukka', source: 'p3', target: 'p2' },
    ];
    const events = effects.map((effect,i) => ({ seq:i+1, type:'effect_created', payload:effect }));
    const state = { script:'asylum', players:[], effects, events };
    const result = await fetch(endpoint, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ state, events, expectedRevision:0 }),
    });
    assert.equal(result.status, 200, await result.clone().text());
    const restored = await (await fetch(endpoint)).json();
    assert.equal(restored.revision, 1);
    assert.deepEqual(restored.effects, effects);
    const db = new DatabaseSync(file, { readOnly:true });
    try {
      assert.deepEqual(
        db.prepare('SELECT target_player_id AS target FROM effects ORDER BY id').all().map(row => row.target),
        [null, null, 'p2'],
      );
      assert.equal(db.prepare('SELECT COUNT(*) AS count FROM events').get().count, 3);
    } finally {
      db.close();
    }
    console.log('PASS targetless Xaan and Martyra effects, targeted Pukka effect, events and reload through SQLite');
  } finally {
    server.kill();
    await exited;
    rmSync(temp, { recursive:true, force:true });
  }
})().catch(err => { console.error(err); process.exitCode = 1; });
