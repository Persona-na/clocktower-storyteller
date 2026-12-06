/* Interactive practice tour. The real page hosts an isolated iframe and keeps its drafts. */
(function () {
  'use strict';
  const LESSONS = [
    ['quick', '快速上手', '夜间操作 → 玩家记录 → 投票 → 信息分析', '8步']
  ];
  const KEY = 'clocktower.tutorial.v2', training = window.ClocktowerTraining;
  const notify = (type, extra = {}) => parent !== window && parent.postMessage({ source: 'clocktower-tutorial', type, ...extra }, location.origin);
  if (!training) {
    const entry = document.createElement('button'); entry.id = 'tutorialOpen'; entry.textContent = '使用教程';
    document.querySelector('header').insertBefore(entry, $('export'));
    const dialog = document.createElement('dialog'); dialog.id = 'tutorialDialog'; dialog.setAttribute('aria-labelledby', 'tutorialTitle');
    dialog.innerHTML = '<div class="tutorial-shell-header"><div><small>8步 · 独立练习，不影响当前对局</small><h2 id="tutorialTitle">快速上手</h2></div><button id="tutorialMenuBack">重来</button><button id="tutorialClose">关闭教程</button></div><p id="tutorialLoading" hidden>正在准备练习对局…</p><iframe id="tutorialFrame" title="钟楼说书人交互教程" hidden></iframe>';
    document.body.append(dialog);
    let completed = []; try { completed = JSON.parse(localStorage.getItem(KEY) || '[]'); if (!Array.isArray(completed)) completed = []; } catch (_) {}
    const remember = id => { if (!LESSONS.some(x => x[0] === id)) return; completed = [...new Set([...completed, id])]; try { localStorage.setItem(KEY, JSON.stringify(completed)); } catch (_) {} };
    const harvest = () => { try { const status = $('tutorialFrame').contentWindow?.ClocktowerTour?.status; if (status?.finished) remember(status.lesson); } catch (_) {} };
    const start = id => {
      const lesson = LESSONS.find(x => x[0] === id); if (!lesson) return;
      harvest();
      $('tutorialTitle').textContent = lesson[1]; $('tutorialLoading').hidden = false; $('tutorialFrame').hidden = false;
      $('tutorialFrame').src = (location.pathname === '/host' ? '/host' : '/') + '?tutorial=1&lesson=' + encodeURIComponent(id);
      $('tutorialFrame').onload = () => { $('tutorialLoading').hidden = true; };
    };
    entry.onclick = () => { dialog.showModal(); start('quick'); };
    $('tutorialClose').onclick = () => dialog.close(); $('tutorialMenuBack').onclick = () => start('quick');
    dialog.addEventListener('close', () => { harvest(); $('tutorialFrame').removeAttribute('src'); entry.focus({ preventScroll: true }); });
    window.addEventListener('message', e => {
      if (e.origin !== location.origin || e.source !== $('tutorialFrame').contentWindow || e.data?.source !== 'clocktower-tutorial') return;
      if (e.data.type === 'exit') dialog.close();
      if (e.data.type === 'menu') start('quick');
      if (e.data.type === 'start') start(e.data.lesson);
      if (e.data.type === 'complete') remember(e.data.lesson);
    });
    return;
  }

  document.body.classList.add('tutorial-training');
  const overlay = document.createElement('div'); overlay.id = 'tourOverlay'; overlay.setAttribute('popover', 'manual');
  overlay.innerHTML = '<div class="tour-mask"></div><div class="tour-mask"></div><div class="tour-mask"></div><div class="tour-mask"></div><div class="tour-focus"></div><div class="tour-card" role="dialog" aria-modal="false" aria-labelledby="tourTitle" tabindex="-1"><div id="tourContent"></div></div>';
  document.body.append(overlay);
  const card = overlay.querySelector('.tour-card'), masks = [...overlay.querySelectorAll('.tour-mask')], focus = overlay.querySelector('.tour-focus');
  const select = selector => document.querySelector(selector), val = id => $(id)?.value;
  const has = (type, test = () => true) => S.events.some(e => e.seq > stepStartSeq && e.type === type && test(e.payload));
  const clicked = (target, title, text, done, before) => ({ target, title, text, kind: 'click', done, before });
  const read = (target, title, text, before) => ({ target, title, text, kind: 'read', before });
  const input = (target, title, text, done, before) => ({ target, title, text, kind: 'input', done, before });
  let lessonId, steps = [], index = 0, stepStartSeq = 0, interaction = false, snapshots = [], frame = 0, finished = false, entering = false;
  function closePanels() { document.querySelectorAll('dialog[open]').forEach(d => d.close()); if (typeof closePlayerHistory === 'function') closePlayerHistory(); }
  function useState(key) {
    closePanels(); S = structuredClone(training.states[key]); S.revision = 0; S.undo = null; selected = null; targets = []; busy = false; pendingResult = null;
    analysisSource = 'live'; analysisCutoff = Infinity; analysisViewer = 'public'; training.replace(S); render();
    document.querySelector('header>div:first-child small').textContent = '练习对局 · 不会保存到真实对局';
  }
  function prepareLessons() {
    return { quick: [
      input('#seatInput', '夜间：填目标', '按右侧队列操作。试着输入 1，选择投毒目标。', () => val('seatInput')?.trim() === '1', () => useState('night')),
      clicked('#resolve', '确认执行', '点击确认，1号会进入中毒状态，队列自动继续。', () => has('effect_created', p => p.kind === 'poison' && p.target === 'p1')),
      clicked('[data-history-player="p1"]', '头像：打开玩家记录', '1号已显示中毒。点击头像，查看公开说法与历史。', () => !$('playerHistory').hidden),
      read('#recordRole', '记录他怎么说', '这里选宣称身份，下方填对应信息；完整历史也在这个面板里。'),
      clicked('#nominate', '白天：开始提名', '练习已选好提名双方，点击“开始提名”。', () => !!S.currentVote && $('resultDialog').open, () => { useState('day'); $('nom').value = 'p1'; $('target').value = 'p8'; }),
      clicked('.board-vote', '沿圆桌记票', '试记一票即可。实际对局依次记完，已用死亡票会自动跳过。', () => has('vote_recorded'), () => $('resultDialog').close()),
      clicked('#analysisOpen', '检查公开信息', '点“控场辅助”，查看公开身份与信息的矛盾。', () => $('analysisDialog').open),
      read('.conflict-card', '看冲突，也看解释', '冲突不等于说谎。夜间发信息前，还可用“裁定预演”比较选项。')
    ] };
  }
  function snapshot() {
    return { state: structuredClone(S), selected, targets: [...targets], history: typeof historyPlayerId === 'undefined' ? null : historyPlayerId, open: [...document.querySelectorAll('dialog[open]')].map(d => d.id), fields: [...document.querySelectorAll('input[id],select[id],textarea[id]')].map(e => [e.id, e.value, e.checked]), details: [...document.querySelectorAll('details[id][open]')].map(e => e.id), setup: structuredClone(setupDraft), seats: $('seats').innerHTML, analysis: { source: analysisSource, tab: analysisTab, viewer: analysisViewer, cutoff: analysisCutoff, rows: structuredClone(analysisPreviewRows), context: structuredClone(analysisPreviewContext), html: $('analysisPreviewResults')?.innerHTML }, result: { title: $('resultTitle').textContent, body: $('resultBody').textContent, copy: $('resultCopy').hidden ? null : $('resultCopy').playerText } };
  }
  function restore(snap) {
    closePanels(); S = structuredClone(snap.state); selected = snap.selected; targets = [...snap.targets]; training.replace(S); busy = false; pendingResult = null; render();
    if (lessonId === 'sv' && $('juggleSave')) { const d = $('juggleSave').closest('details'); d.id = 'tutorialJuggleDetails'; d.querySelector('summary').id = 'tutorialJuggleHeading'; }
    if (snap.history) openPlayerHistory(snap.history);
    const a = snap.analysis; analysisSource = a.source; analysisTab = a.tab; analysisViewer = a.viewer; analysisCutoff = a.cutoff;
    if (snap.open.includes('sceneRelationsDialog')) openSceneRelations();
    if (snap.open.includes('analysisDialog')) { $('analysisDialog').showModal(); renderAnalysisShell(); if (a.html && a.rows.length) { analysisPreviewRows = structuredClone(a.rows); analysisPreviewContext = structuredClone(a.context); $('analysisPreviewResults').innerHTML = a.html; $('analysisPreviewSort').onchange = renderAnalysisPreviewCards; renderAnalysisPreviewCards(); } }
    if (snap.open.includes('setup')) { setupDraft = structuredClone(snap.setup); draft = setupDraft?.players || []; $('seats').innerHTML = snap.seats; $('setup').showModal(); }
    for (const [id, value, checked] of snap.fields) { const el = $(id); if (!el) continue; el.value = value; el.checked = checked; if (id === 'seatInput') el.oninput?.(); else if (['recordRole', 'recordPhiloAbility', 'claimZero', 'infoChoice', 'analysisPreviewSort'].includes(id)) el.onchange?.(); }
    for (const id of snap.details) if ($(id)) $(id).open = true;
    if (snap.open.includes('resultDialog')) showResult(snap.result.title, snap.result.body, snap.result.copy);
  }
  function mount() {
    const modal = select(steps[index]?.target)?.closest('dialog[open]') || [...document.querySelectorAll('dialog[open]')].at(-1);
    const host = modal || document.body;
    if (overlay.parentElement !== host) { if (overlay.matches(':popover-open')) overlay.hidePopover(); host.append(overlay); }
    if (!overlay.matches(':popover-open')) overlay.showPopover();
  }
  function content() {
    const step = steps[index], lesson = LESSONS.find(x => x[0] === lessonId), ready = step.kind === 'read' || (step.kind === 'input' && step.done());
    $('tourContent').innerHTML = `<small>${esc(lesson[1])} · ${index + 1} / ${steps.length}</small><h2 id="tourTitle">${esc(step.title)}</h2><p>${esc(step.text)}</p><div class="tour-task" id="tourTask" role="status">${step.kind === 'click' ? '点击高亮按钮' : step.kind === 'input' ? '填好后继续' : '看完后继续'}</div><div class="tour-actions"><button id="tourPrevious" ${index === 0 ? 'disabled' : ''}>上一步</button><button id="tourNext" class="primary" ${ready ? '' : 'disabled'}>${index === steps.length - 1 ? '完成' : '下一步 →'}</button></div><div class="tour-meta"><button id="tourRestart">重来</button><button id="tourMenu">退出</button><span>Esc 也可退出</span></div><div class="tour-meter"><i style="width:${100 * (index + 1) / steps.length}%"></i></div>`;
    $('tourNext').onclick = () => readyNext(); $('tourPrevious').onclick = () => enter(index - 1, true); $('tourRestart').onclick = () => start(lessonId); $('tourMenu').onclick = () => notify('exit');
  }
  function enter(next, back = false) {
    if (busy || entering) return;
    if (next >= steps.length) return complete();
    entering = true; index = next; interaction = false; finished = false;
    try { if (back && snapshots[index]) restore(snapshots[index]); else { steps[index].before?.(); snapshots[index] = snapshot(); snapshots.length = index + 1; } stepStartSeq = S.seq; mount(); content(); }
    finally { entering = false; }
    const target = select(steps[index].target); if (target?.tagName !== 'SUMMARY') { let d = target?.closest('details'); while (d) { d.open = true; d = d.parentElement?.closest('details'); } } target?.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' });
    requestAnimationFrame(() => { place(); const el = target?.matches('input,select,textarea,button,summary') ? target : $('tourNext'); el?.focus({ preventScroll: true }); });
  }
  function readyNext() { const s = steps[index]; if (!busy && (s.kind === 'read' || (s.kind === 'input' && s.done()))) enter(index + 1); }
  function complete() {
    finished = true; closePanels(); mount(); notify('complete', { lesson: lessonId });
    card.classList.add('tour-complete');
    $('tourContent').innerHTML = '<small>8 / 8</small><h2 id="tourTitle">上手完成</h2><p>接下来按右侧指引操作。误操作可用顶部“撤销”。</p><div class="tour-actions"><button id="tourMenu">再练一次</button><button id="tourContinue" class="primary">返回对局</button></div>';
    $('tourMenu').onclick = () => start('quick'); $('tourContinue').onclick = () => notify('exit'); place(); $('tourContinue').focus();
  }
  function rect(el) { const r = el.getBoundingClientRect(); return { left: Math.max(5, r.left - 5), top: Math.max(5, r.top - 5), right: Math.min(innerWidth - 5, r.right + 5), bottom: Math.min(innerHeight - 5, r.bottom + 5) }; }
  function box(el, l, t, w, h) { Object.assign(el.style, { left: l + 'px', top: t + 'px', width: Math.max(0, w) + 'px', height: Math.max(0, h) + 'px' }); }
  function place() {
    frame = 0; mount();
    const el = finished ? null : select(steps[index]?.target), r = el && rect(el), width = card.offsetWidth, height = card.offsetHeight, gap = 14;
    if (!r || r.right <= r.left || r.bottom <= r.top) {
      box(masks[0], 0, 0, innerWidth, innerHeight); masks.slice(1).forEach(e => box(e, 0, 0, 0, 0)); focus.style.display = 'none';
      Object.assign(card.style, { left: Math.max(12, (innerWidth - width) / 2) + 'px', top: Math.max(12, (innerHeight - height) / 2) + 'px' }); return;
    }
    focus.style.display = 'block'; box(focus, r.left, r.top, r.right - r.left, r.bottom - r.top);
    box(masks[0], 0, 0, innerWidth, r.top); box(masks[1], 0, r.bottom, innerWidth, innerHeight - r.bottom); box(masks[2], 0, r.top, r.left, r.bottom - r.top); box(masks[3], r.right, r.top, innerWidth - r.right, r.bottom - r.top);
    const clampY = y => Math.max(10, Math.min(y, innerHeight - height - 10));
    const candidates = [[r.right + gap, clampY((r.top + r.bottom - height) / 2)], [r.left - width - gap, clampY((r.top + r.bottom - height) / 2)], [Math.max(10, Math.min(r.left, innerWidth - width - 10)), r.bottom + gap], [Math.max(10, Math.min(r.left, innerWidth - width - 10)), r.top - height - gap]];
    const pos = candidates.find(([x, y]) => x >= 8 && y >= 8 && x + width <= innerWidth - 8 && y + height <= innerHeight - 8) || [Math.max(10, (innerWidth - width) / 2), Math.max(10, innerHeight - height - 10)];
    Object.assign(card.style, { left: pos[0] + 'px', top: pos[1] + 'px' });
  }
  function schedule() { if (!frame) frame = requestAnimationFrame(place); }
  function start(id) {
    lessonId = LESSONS.some(x => x[0] === id) ? id : 'quick'; steps = prepareLessons()[lessonId];
    snapshots = []; finished = false; card.classList.remove('tour-complete'); enter(0);
  }
  document.addEventListener('click', e => { if (finished || overlay.contains(e.target)) return; const target = select(steps[index]?.target); if (target && (e.target === target || target.contains(e.target))) interaction = true; }, true);
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); notify('exit'); return; }
    if (e.key !== 'Tab') return;
    const target = finished ? null : select(steps[index]?.target), focusable = 'button:not(:disabled),input:not([type=hidden]),select,textarea,summary,[tabindex="0"]';
    const nodes = [...(target?.matches(focusable) ? [target] : []), ...(target ? target.querySelectorAll(focusable) : []), ...card.querySelectorAll(focusable)].filter(e => e.getClientRects().length);
    if (!nodes.length) return; const i = nodes.indexOf(document.activeElement), next = (i + (e.shiftKey ? -1 : 1) + nodes.length) % nodes.length; e.preventDefault(); nodes[next].focus({ preventScroll: true });
  }, true);
  window.addEventListener('resize', schedule); document.addEventListener('scroll', schedule, true);
  new MutationObserver(ms => { if (ms.some(m => !overlay.contains(m.target))) schedule(); }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['open', 'hidden'] });
  const poll = setInterval(() => {
    if (!steps.length || finished || entering || busy) return;
    const step = steps[index];
    if (step.kind === 'click' && interaction && step.done()) { enter(index + 1); return; }
    if (step.kind === 'input' && $('tourNext')) { const ready = !!step.done(); $('tourNext').disabled = !ready; $('tourTask').textContent = ready ? '已填好，继续' : '填好后继续'; }
    schedule();
  }, 140);
  window.addEventListener('pagehide', () => { clearInterval(poll); if (frame) cancelAnimationFrame(frame); });
  window.ClocktowerTour = { start, get status() { return { lesson: lessonId, index, total: steps.length, finished, target: steps[index]?.target, kind: steps[index]?.kind }; } };
  training.ready.then(async () => {
    if (training.error) { overlay.showPopover(); $('tourContent').innerHTML = `<h2 id="tourTitle">练习暂未加载</h2><p>${esc(training.error)}</p><button id="tourMenu">重试</button>`; $('tourMenu').onclick = () => notify('menu'); finished = true; place(); return; }
    for (let i = 0; !S && i < 100; i++) await new Promise(r => setTimeout(r, 30));
    start(new URLSearchParams(location.search).get('lesson') || 'quick'); notify('ready');
  });
})();
