// Requires isolated synthetic server :8788 and a temporary Chrome CDP profile :9223.
// Uses real pointer clicks through masks; never writes to the real game API.
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
(async () => {
  const pages = await (await fetch('http://127.0.0.1:9223/json/list')).json();
  const ws = new WebSocket(pages.find(p => p.type === 'page').webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });
  let serial = 0; const pending = new Map(), errors = [], requests = [];
  ws.onmessage = ({ data }) => { const m = JSON.parse(data); if (m.id) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.reject(Error(JSON.stringify(m.error))) : p.resolve(m.result); } else if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text); else if (m.method === 'Network.requestWillBeSent') requests.push(m.params.request); else if (m.method === 'Page.javascriptDialogOpening') send('Page.handleJavaScriptDialog', { accept: true }); };
  const send = (method, params = {}) => new Promise((resolve, reject) => { const id = ++serial; pending.set(id, { resolve, reject }); ws.send(JSON.stringify({ id, method, params })); });
  const evaluate = async expression => { const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
  const inside = expression => evaluate(`document.getElementById('tutorialFrame').contentWindow.eval(${JSON.stringify(expression)})`);
  const wait = async (fn, description) => { for (let i = 0; i < 300; i++) { if (await fn()) return; await new Promise(r => setTimeout(r, 40)); } throw Error('Timeout: ' + description + '\n' + errors.join('\n')); };
  const click = async (selector, child = true) => {
    await (child ? inside('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))') : evaluate('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))'));
    const expression = `(()=>{const e=document.querySelector(${JSON.stringify(selector)});if(!e)throw Error('Missing '+${JSON.stringify(selector)});const r=e.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2,hit=document.elementFromPoint(x,y);if(!hit||!(hit===e||e.contains(hit)))throw Error('Blocked '+${JSON.stringify(selector)}+' by '+hit?.outerHTML.slice(0,180));return {x,y}})()`;
    let p, blocked;
    for(let attempt=0;attempt<60;attempt++){try{p=await(child?inside(expression):evaluate(expression));break;}catch(e){blocked=e;await new Promise(r=>setTimeout(r,40));}}
    if(!p)throw blocked;
    if (child) { const f = await evaluate("(()=>{const r=document.getElementById('tutorialFrame').getBoundingClientRect();return{x:r.left,y:r.top}})()"); p.x += f.x; p.y += f.y; }
    await send('Input.dispatchMouseEvent', { type: 'mousePressed', button: 'left', clickCount: 1, ...p }); await send('Input.dispatchMouseEvent', { type: 'mouseReleased', button: 'left', clickCount: 1, ...p });
  };
  const set = (id, value) => inside(`(()=>{const e=document.getElementById(${JSON.stringify(id)});e.value=${JSON.stringify(value)};e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));})()`);
  const shot = async name => fs.writeFileSync(path.resolve(__dirname, '../../' + name), Buffer.from((await send('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
  await send('Runtime.enable'); await send('Network.enable'); await send('Page.enable');
  await send('Page.addScriptToEvaluateOnNewDocument', { source: "if(window===top)localStorage.removeItem('clocktower.tutorial.v2')" });
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1100, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: 'http://127.0.0.1:8788/' });
  await wait(() => evaluate("typeof S!=='undefined'&&!!S&&!!document.getElementById('tutorialOpen')"), 'parent app');
  assert.equal(await evaluate("S.events[0].payload.rules"), 'analysis-synthetic-v1');
  await evaluate("document.getElementById('note').value='教程结束后保留这份草稿';document.getElementById('infoChoice').value='1';localStorage.removeItem('clocktower.tutorial.v2')");
  const original = await evaluate('JSON.stringify(S)');
  for (const mobile of [false, true]) {
    if (mobile) await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
    await evaluate("document.getElementById('tutorialOpen').scrollIntoView({block:'center'})");
    await click('#tutorialOpen', false);
    await wait(() => inside("typeof ClocktowerTour!=='undefined'&&ClocktowerTour.status.lesson==='quick'&&ClocktowerTour.status.total===8&&!!document.getElementById('tourNext')"), 'quick tour opens directly');
    assert.equal(await evaluate("document.getElementById('tutorialMenu')===null"), true, 'no chapter selection');
    let guard = 0, backChecked = mobile;
    while (++guard < 18) {
      const status = await inside('ClocktowerTour.status'); if (status.finished) break;
      const { index, target, kind } = status;
      assert.ok(await inside("document.querySelector('.tour-card p').textContent.length<=45"), 'one short instruction per step');
      if (index === 2 && !backChecked) {
        assert.equal(await inside("S.effects.some(e=>e.kind==='poison'&&e.target==='p1')"), true);
        await click('#tourPrevious'); await wait(() => inside('ClocktowerTour.status.index===1'), 'back before execution');
        assert.equal(await inside("S.effects.some(e=>e.kind==='poison'&&e.target==='p1')"), false);
        assert.equal(await inside("document.getElementById('seatInput').value"), '1'); backChecked = true; continue;
      }
      if (index === 0) {
        await set('seatInput', '1'); await wait(() => inside("!document.getElementById('tourNext').disabled"), 'target entered');
        await shot(mobile ? 'clocktower-tutorial-quick-mobile.png' : 'clocktower-tutorial-quick.png');
      }
      if (kind === 'input' || kind === 'read') await click('#tourNext');
      else await click(target === '.board-vote' ? '#boardVoteYes' : target);
      await wait(() => inside(`ClocktowerTour.status.finished||ClocktowerTour.status.index!==${index}`), `quick step ${index} ${target}`);
    }
    assert.equal(await inside('ClocktowerTour.status.finished'), true);
    assert.equal(await inside('S.currentVote.votes.length'), 1, 'practice stops after one vote, not a whole round');
    assert.equal(await inside('document.documentElement.scrollWidth<=innerWidth+1'), true);
    assert.equal(await evaluate('JSON.stringify(S)'), original);
    await click('#tourContinue'); await wait(() => evaluate("!document.getElementById('tutorialDialog').open"), 'returned to game');
    assert.equal(await evaluate("document.getElementById('note').value"), '教程结束后保留这份草稿');
    assert.equal(await evaluate("document.getElementById('infoChoice').value"), '1');
    console.log('PASS eight-step tutorial:', mobile ? 'mobile' : 'desktop');
  }
  assert.deepEqual(await evaluate("JSON.parse(localStorage.getItem('clocktower.tutorial.v2'))"), ['quick']);
  // Escape from an unfinished tour must preserve the same original game and drafts.
  await click('#tutorialOpen', false); await wait(() => inside("typeof ClocktowerTour!=='undefined'&&ClocktowerTour.status.index===0"), 'early exit');
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
  await wait(() => evaluate("!document.getElementById('tutorialDialog').open"), 'Escape closes tour');
  assert.equal(await evaluate('JSON.stringify(S)'), original);
  assert.equal(requests.filter(r => r.method === 'POST').length, 0, 'no practice writes reach the network');
  assert.equal(requests.filter(r => new URL(r.url).pathname === '/api/game').length, 1, 'only parent reads the game');
  assert.deepEqual(errors, []);
  console.log('PASS quick tutorial: direct start, eight concise steps, one-ballot practice, Back, completion, Escape, desktop/mobile, unchanged real-page state/drafts, no practice API access.');
  ws.close();
})().catch(e => { console.error(e); process.exitCode = 1; setTimeout(() => process.exit(1), 100); });
