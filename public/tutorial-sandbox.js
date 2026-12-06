/* Loaded before the app. Practice windows never read or write the real game API. */
(function () {
  'use strict';
  if (new URLSearchParams(location.search).get('tutorial') !== '1') return;
  const networkFetch = window.fetch.bind(window);
  let memory = null;
  const training = window.ClocktowerTraining = { states: null, saves: 0, error: null };
  training.ready = networkFetch('/tutorial-fixtures.json').then(async r => {
    if (!r.ok) throw Error('练习数据加载失败，请重试。');
    const data = await r.json();
    if (!data.synthetic || data.version !== 1 || !data.states?.town) throw Error('练习数据版本不匹配。');
    training.states = data.states; memory = structuredClone(data.states.town); return memory;
  }).catch(e => { training.error = e.message; return null; });
  const json = (value, status = 200) => new Response(JSON.stringify(value), { status, headers: { 'Content-Type': 'application/json' } });
  training.replace = state => { memory = structuredClone(state); };
  window.fetch = async (input, init = {}) => {
    const url = new URL(typeof input === 'string' || input instanceof URL ? input : input.url, location.href);
    const method = (init.method || input.method || 'GET').toUpperCase();
    if (url.pathname === '/api/game' || url.pathname === '/api/events') {
      await training.ready;
      if (training.error) return json({ error: training.error }, 503);
      if (url.pathname === '/api/events') return json(memory?.events || []);
      if (method === 'GET') return json(memory);
      if (method === 'POST') {
        const body = JSON.parse(init.body ?? await input.text());
        if (body.expectedRevision !== (memory?.revision || 0)) return json({ error: '练习状态已更新，请重试。' }, 409);
        memory = structuredClone(body.state); memory.revision = body.expectedRevision + 1; training.saves++;
        return json(memory);
      }
      return json({ error: '练习模式不支持此操作。' }, 405);
    }
    if (!['GET', 'HEAD'].includes(method)) return json({ error: '练习模式禁止网络写入。' }, 403);
    return networkFetch(input, init);
  };
})();
