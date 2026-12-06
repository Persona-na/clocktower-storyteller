const discussion = ClocktowerAnalysis.create({ roles: R, scripts: SCRIPTS });
const publicLogic = ClocktowerConflicts.create({ roles: R, scripts: SCRIPTS, counts: COUNTS, setupCounts, discussion });
let analysisSource = 'live', analysisTab = 'overview', analysisViewer = 'public', analysisCutoff = Infinity;
let analysisFixtureCache = [], analysisPreviewRows = [], analysisPreviewContext = null, analysisPreviewEpoch = 0;
function analysisFixture() { return analysisFixtureCache.find(f => analysisSource === 'fixture:' + f.id || analysisSource === 'simulation:' + f.id); }

function analysisState() {
  if (analysisSource === 'live') return S;
  if (analysisSource.startsWith('fixture:')) return analysisFixtureCache.find(f => f.id === analysisSource.slice(8))?.state;
  if (analysisSource.startsWith('simulation:')) return analysisFixture()?.completedState;
  const game = discussion.games(S).find(g => g.start === Number(analysisSource.slice(8)));
  return game ? { ...discussion.snapshot({ events: game.events }, Infinity), events: game.events } : S;
}
function analysisAt() { const s = analysisState(); return analysisCutoff === Infinity ? s : { ...discussion.snapshot(s, analysisCutoff), events: s.events.filter(e => e.seq <= analysisCutoff) }; }
function analysisSeat(s, id) { return (s.players.find(p => p.id === id)?.seat || id) + '号'; }
function analysisRoleOptions(script, category = null, selected = '') {
  return '<option value="">请选择公开声明</option>' + SCRIPTS[script || 'tb'].roles.filter(r => !category || (category === 'good' ? ['t', 'o'].includes(R[r][1]) : category === 'evil' ? ['m', 'd'].includes(R[r][1]) : R[r][1] === category)).map(r => `<option value="${r}" ${r === selected ? 'selected' : ''}>${esc(R[r][0])}</option>`).join('');
}
function analysisPlayerOptions(s, selected = '') { return s.players.map(p => `<option value="${esc(p.id)}" ${p.id === selected ? 'selected' : ''}>${p.seat}号</option>`).join(''); }
function analysisMessage(text, kind = '') { return `<div class="analysis-notice ${kind}">${esc(text)}</div>`; }

async function openAnalysis(tab = 'overview') {
  if (!S) return toast('请先建立对局');
  if(isAsylum()||isV5()||scriptId()==='sword')return toast('此剧本暂不启用控场分析');
  analysisTab = tab;
  if (!$('analysisDialog').open) $('analysisDialog').showModal();
  renderAnalysisShell();
  if (!analysisFixtureCache.length) {
    try { const r = await fetch('/analysis-fixtures.json'); if (r.ok) { analysisFixtureCache = await r.json(); if ($('analysisDialog').open) fillAnalysisSources(); } } catch (_) { /* Live analysis works without demo fixtures. */ }
  }
}
function fillAnalysisSources() {
  const history = discussion.games(S).filter(g => g.start !== S.startedSeq).reverse();
  $('analysisSource').innerHTML = '<option value="live">当前对局</option>' + (analysisFixtureCache.length ? '<optgroup label="独立模拟场面（只读）">' + analysisFixtureCache.map(f => `<option value="fixture:${esc(f.id)}">${esc(f.name)} · 预演节点</option><option value="simulation:${esc(f.id)}">${esc(f.name)} · 完整记录</option>`).join('') + '</optgroup>' : '') + '<optgroup label="历史对局（只读）">' + history.map(g => `<option value="history:${g.start}">${SCRIPTS[g.script].name} · 开局 #${g.start}</option>`).join('') + '</optgroup>';
  $('analysisSource').value = analysisSource;
}
function renderAnalysisShell() {
  const state = analysisState(); if (!state) return;
  fillAnalysisSources();
  $('analysisView').innerHTML = '<option value="public">公共讨论视角</option>' + state.players.map(p => `<option value="${esc(p.id)}">${p.seat}号个人视角</option>`).join('');
  if (!state.players.some(p => p.id === analysisViewer)) analysisViewer = 'public';
  $('analysisView').value = analysisViewer;
  const events = discussion.eventsAt(state).raw;
  $('analysisTime').max = Math.max(0, events.length - 1);
  $('analysisTime').value = analysisCutoff === Infinity ? events.length - 1 : Math.max(0, events.findIndex(e => e.seq === analysisCutoff));
  $('analysisTime').disabled = analysisTab === 'preview';
  const last = events[Number($('analysisTime').value)];
  $('analysisTimeLabel').textContent = last ? `第${last.round}${last.phase === 'night' ? '夜' : last.phase === 'day' ? '天' : '轮 · 结束'} · 记录 #${last.seq}${analysisCutoff === Infinity ? '（最新）' : ''}` : '尚无记录';
  document.querySelectorAll('[data-analysis-tab]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.analysisTab === analysisTab)));
  $('analysisFreshness').hidden = true;
  if (analysisTab === 'preview') renderAnalysisPreviewStart();
  else renderAnalysisOverview();
}
function conflictCard(c, actual) {
  const status = c.status === 'explainable' ? '可由异常解释' : c.status === 'incompatible' ? '已覆盖的异常解释也不相容' : '异常分支尚未判定';
  const evil = [...new Set(c.members.filter(g => actual.players.some(p => p.id === g.speaker && p.alignment === 'evil')).map(g => g.speaker))];
  const novelty = c.novelty === 'new' ? '<p class="conflict-new">新增冲突：此前纳入的公开说法有共同的正常解释，加入本条后不再相容。</p>' : c.novelty === 'repeated' ? `<p class="analysis-muted">复核已有矛盾：此前 #${c.priorMembers.map(g => g.seq).join('、#')} 已形成同样的冲突关系，本条再次提供依据。</p>` : c.novelty === 'unconfirmed' ? '<p class="analysis-muted">本条参与以下冲突；此前已存在其他矛盾，尚未证明这是全新的冲突。</p>' : '';
  return `<article class="conflict-card conflict-${c.status}"><div class="conflict-heading"><h3>${c.members.length === 1 ? '这条说法不符合正常信息解释' : `${c.members.length}条说法不能同时按正常信息接受`}</h3><span>${status}</span></div>${novelty}<ol>${c.members.map(g => `<li><span>${esc(g.label)}</span><small>#${g.seq}</small></li>`).join('')}</ol>${evil.length ? `<p class="conflict-evil">说书人核对：涉及${evil.map(id => analysisSeat(actual, id)).join('、')}的邪恶方声明。这不代表这些具体发言必然为假。</p>` : ''}<p class="analysis-muted">${c.minimal ? '这组冲突已验证：移除其中任意一条，组内其余说法就有正常解释。' : '已证明这组说法冲突，但尚未完成逐条最小化。'}</p>${c.status === 'explainable' ? `<div class="conflict-explanation"><b>仍能保留这些说法的候选解释</b>${c.alternative.explanations.map(x => `<p>${esc(x)}</p>`).join('') || '<p>可通过已覆盖的状态干扰解释。</p>'}<details><summary>查看求解出的假设配板</summary><p>${c.alternative.players.map(p => `${p.seat}号 ${esc(discussion.roleName(p.role))}`).join('；')}</p><p class="analysis-muted">这是仅依据公开说法构造的候选解释，不是后台真实身份，也不代表已验证完整行动历史。</p></details></div>` : c.status === 'incompatible' ? '<p>若要保留其中的说法，需要撤回或改述其他声明，或补充本模型尚未展开的角色 / 阵营变化等解释。</p>' : '<p>已确认正常解释下冲突；醉毒等分支搜索未完成，不能断言这些解释也不成立。</p>'}</article>`;
}
function renderAnalysisOverview() {
  const state = analysisState(), result = publicLogic.analyse(state, { cutoff: analysisCutoff, viewer: analysisViewer }), actual = discussion.snapshot(state, analysisCutoff), p = result.projection, fixture = analysisFixture();
  const title = !result.groups.length ? '尚未记录可检验的公开身份和信息' : result.conflicts.length ? `已找到${result.conflicts.length}组需要解释的冲突` : result.search.status === 'sat' ? '这些说法在当前正常解释下可以并存' : '暂未找到已证明的冲突，部分搜索仍未完成';
  $('analysisBody').innerHTML = `${fixture ? analysisMessage('独立模拟：' + fixture.description, 'demo') : ''}<div class="analysis-metrics"><article><strong>${Object.keys(p.roleClaims).length}</strong><span>身份声明</span></article><article><strong>${p.claims.length}</strong><span>当前视角的信息</span></article><article><strong>${result.conflicts.length}</strong><span>已证明的冲突组</span></article><article><strong>${result.unsupported.length}</strong><span>尚未转成逻辑的信息</span></article></div><div class="analysis-verdict"><small>公开信息 · 联合约束检查</small><h3>${title}</h3><p>检验的是“哪组说法不能同时成立”。支持、怀疑和票数不再加减逻辑分数。</p></div><div class="analysis-notice">先检查信息均正常、角色与阵营未变化的解释；发现冲突后再尝试共享的醉毒、错误识别、固定干扰项和涡流等条件。每组结论都只针对列出的声明，不预设全场诚实。</div>${result.search.truncated ? analysisMessage('当前展示已证明的冲突，搜索未穷尽全部组合；未列出某条声明不代表它已经被证实。') : ''}${result.conflicts.map(c => conflictCard(c, actual)).join('')}${!result.groups.length ? analysisMessage('点击头像记录玩家宣称角色及信息。只有支持 / 怀疑关系时，无法判断信息是否互斥。') : ''}<details class="analysis-ledger"><summary>查看参与分析的公开身份与信息</summary><div class="claim-identity-grid">${p.players.map(q => `<div><b>${q.seat}号</b><span>${esc(discussion.roleName(p.roleClaims[q.id]?.role))}</span></div>`).join('')}</div>${p.claims.map(c => `<article class="analysis-claim"><small>${analysisSeat(state, c.speaker)} · ${esc(discussion.roleName(c.ability))} · 第${c.aboutRound}${c.aboutPhase === 'day' ? '天' : '夜'} · ${c.private ? '私下实际收到' : '公开声称'} #${c.seq}</small><p>${esc(discussion.format(c, p.players))}</p>${analysisSource === 'live' && analysisCutoff === Infinity && c.private ? `<button data-share-message="${c.seq}">填入公开声明草稿</button>` : ''}</article>`).join('')}</details><details class="analysis-method"><summary>检查范围、假设和未判定内容</summary>${result.assumptions.concat(result.caveats).map(x => `<p>${esc(x)}</p>`).join('')}${result.unsupported.concat(result.partial).map(x => `<p>#${x.seq}：${esc(x.reason)}</p>`).join('')}<p>当前不预测胜率，也不根据人物关系判断哪条信息是真的。候选解释中的醉毒原因受共同角色、目标和时点约束；它们仍属于静态模型，角色变化和完整行动时序未全部展开。</p></details>`;
  document.querySelectorAll('[data-share-message]').forEach(b => b.onclick = () => { const c = discussion.delivered(S).find(c => c.seq === Number(b.dataset.shareMessage)); $('analysisDialog').close(); openPlayerHistory(c.speaker); fillClaimDraft(c); });
}

function renderPlayerClaimForm(id) {
  if (!S?.players.some(p => p.id === id)) return;
  const projection = discussion.project(S);
  $('playerClaimForm').innerHTML = `<input id="recordSpeaker" type="hidden" value="${esc(id)}"><label>他宣称的角色<select id="recordRole">${analysisRoleOptions(S.script, null, projection.roleClaims[id]?.role)}</select></label><button id="recordIdentity" class="claim-role-only">只保存角色</button><label id="recordPhiloLabel" hidden>声称获得的能力<select id="recordPhiloAbility">${analysisRoleOptions(S.script, 'good')}</select></label><div id="recordInfoFields"></div><details id="claimNotes"><summary>补充原话（可选）</summary><textarea id="recordText" maxlength="3000" placeholder="按玩家实际说法填写"></textarea></details><button id="recordInfo" class="primary">保存这条信息</button><p id="recordStatus" role="status"></p><div id="playerClaimSummary"></div><details id="claimActualShortcuts"><summary>从实际收到的信息填入</summary><div id="recordActualMessages"></div></details>`;
  $('recordRole').onchange = renderClaimFields;
  $('recordPhiloAbility').onchange = renderClaimFields;
  $('playerClaimForm').oninput = $('playerClaimForm').onchange = () => { $('recordStatus').textContent = ''; };
  $('recordIdentity').onclick = () => saveDiscussionRecords(() => {
    const speaker = $('recordSpeaker').value, claimedRole = $('recordRole').value;
    if (!SCRIPTS[S.script || 'tb'].roles.includes(claimedRole)) throw Error('请选择他宣称的角色');
    const prev = discussion.project(S).roleClaims[speaker];
    if (prev?.role === claimedRole) throw Error('已记录这个宣称角色');
    event('player_claimed', { speaker, claimedRole, audience: 'public', replaces: prev?.seq || null });
  });
  $('recordInfo').onclick = () => saveDiscussionRecords(() => {
    const q = readClaimDraft(), claimedRole = $('recordRole').value;
    const prev = discussion.project(S).roleClaims[q.speaker];
    if (prev?.role !== claimedRole) event('player_claimed', { speaker: q.speaker, claimedRole, audience: 'public', replaces: prev?.seq || null });
    event('information_claimed', q);
  });
  if (['philosopher','cannibal'].includes(projection.roleClaims[id]?.role)) $('recordPhiloAbility').value = projection.claims.filter(c => c.speaker === id && !['philosopher','cannibal'].includes(c.ability)).at(-1)?.ability || '';
  renderClaimFields();
  refreshPlayerClaimSummary();
}
function refreshPlayerClaimSummary() {
  if (!$('recordSpeaker')) return;
  const claims = discussion.project(S).claims.filter(c => c.speaker === $('recordSpeaker').value).slice(-3).reverse();
  $('playerClaimSummary').innerHTML = claims.length ? '<h3>最近记录</h3>' + claims.map(c => `<p><small>第${c.aboutRound}${c.aboutPhase === 'day' ? '天' : '夜'} · ${esc(discussion.roleName(c.ability))}</small><span>${esc(discussion.format(c, S.players))}</span></p>`).join('') : '';
}
function renderClaimShortcuts(ability) {
  const messages = discussion.delivered(S).filter(c => c.speaker === $('recordSpeaker').value && c.ability === ability).reverse();
  $('claimActualShortcuts').hidden = !messages.length;
  $('recordActualMessages').innerHTML = messages.map(c => `<button class="analysis-message-shortcut" data-actual-draft="${c.seq}">第${c.aboutRound}${c.aboutPhase === 'day' ? '天' : '夜'}：${esc(discussion.format(c, S.players))}</button>`).join('');
  $('recordActualMessages').querySelectorAll('[data-actual-draft]').forEach(b => b.onclick = () => fillClaimDraft(messages.find(c => c.seq === Number(b.dataset.actualDraft))));
}
function openSceneRelations() {
  if (!S) return toast('请先建立对局');
  $('sceneRelationsBody').innerHTML = `<div class="scene-relation-inputs"><label>谁<select id="relationFrom">${analysisPlayerOptions(S)}</select></label><label>态度<select id="relationStance"><option value="suspect">怀疑</option><option value="trust">支持 / 相信</option><option value="clear">撤回态度</option></select></label><label>对谁<select id="relationTo">${analysisPlayerOptions(S, S.players[1]?.id)}</select></label></div><details><summary>补充依据（可选）</summary><input id="relationNote" maxlength="500" placeholder="例如：公开说愿意跟随其投票"></details><button id="recordRelation" class="primary">记录关系</button><p id="sceneRelationStatus" role="status"></p><div id="sceneRelationList"></div>`;
  $('recordRelation').onclick = () => saveDiscussionRecords(() => {
    const from = $('relationFrom').value, to = $('relationTo').value, stance = $('relationStance').value;
    if (from === to) throw Error('请选择两名不同的玩家');
    if (!['trust', 'suspect', 'clear'].includes(stance)) throw Error('请选择态度');
    event('relationship_recorded', { from, to, stance, note: $('relationNote').value.trim() });
  }, 'sceneRelationStatus');
  $('sceneRelationsBody').oninput = $('sceneRelationsBody').onchange = () => { $('sceneRelationStatus').textContent = ''; };
  renderSceneRelationList();
  $('sceneRelationsDialog').showModal();
}
function renderSceneRelationList() {
  if (!$('sceneRelationList')) return;
  const relations = discussion.project(S).relations;
  $('sceneRelationList').innerHTML = '<h3>已记录的场面关系</h3>' + (relations.length ? relations.map(r => `<div class="scene-relation-row"><p><b>${analysisSeat(S, r.from)}</b> <span class="relation-${r.stance}">${r.stance === 'trust' ? '支持' : '怀疑'}</span> <b>${analysisSeat(S, r.to)}</b><small>第${r.round}轮${r.note ? ' · ' + esc(r.note) : ''}</small></p><button data-relation-edit="${esc(r.from)}:${esc(r.to)}">修改</button></div>`).join('') : '<p class="analysis-muted">尚未记录。只记录明确表达的态度即可。</p>');
  $('sceneRelationList').querySelectorAll('[data-relation-edit]').forEach(b => b.onclick = () => {
    const [from, to] = b.dataset.relationEdit.split(':'), r = relations.find(r => r.from === from && r.to === to);
    $('relationFrom').value = from; $('relationTo').value = to; $('relationStance').value = r.stance; $('relationNote').value = r.note;
    $('sceneRelationStatus').textContent = '';
    $('sceneRelationsDialog').scrollTop = 0;
  });
}
function renderClaimFields() {
  const claimed = $('recordRole').value;
  $('recordPhiloLabel').hidden = !['philosopher','cannibal'].includes(claimed);
  const ability = ['philosopher','cannibal'].includes(claimed) && $('recordPhiloAbility').value ? $('recordPhiloAbility').value : claimed;
  const spec = discussion.schema(ability), defaultRound = S.phase === 'night' && S.round > 1 ? S.round - 1 : S.round;
  $('recordInfo').disabled = !ability;
  $('recordIdentity').disabled = !claimed;
  $('claimNotes').hidden = !ability;
  $('claimNotes').open = spec.kind === 'text';
  $('claimNotes').querySelector('summary').textContent = spec.kind === 'text' ? '宣称的信息或行动' : '补充原话（可选）';
  renderClaimShortcuts(ability);
  if (!ability) { $('recordInfoFields').innerHTML = '<p class="analysis-muted">选择角色后，填写该角色宣称得到的信息。</p>'; return; }
  const ps = analysisPlayerOptions(S), roleOpts = analysisRoleOptions(S.script, spec.category);
  let fields = `<div class="analysis-inline"><label>信息所属轮次<input id="claimRound" type="number" min="1" max="${S.round}" value="${defaultRound}"></label><label>阶段<select id="claimPhase"><option value="night">夜间</option><option value="day">白天</option></select></label></div>`;
  if (ability === 'librarian') fields += '<label>信息格式<select id="claimZero"><option value="pair">两人之一是某外来者</option><option value="zero">没有外来者</option></select></label>';
  for (let i = 0; i < spec.targets; i++) fields += `<label>目标${spec.targets > 1 ? i + 1 : ''}<select id="claimTarget${i}">${ps}</select></label>`;
  if (spec.kind === 'number') fields += '<label>声称得到的数字<input id="claimValue" type="number" min="0" step="1" value="0"></label>';
  if (ability === 'juggler') fields += '<details><summary>对应的公开猜测（可选，最多五组）</summary>' + Array.from({ length: 5 }, (_, i) => `<div class="analysis-inline"><label>第${i + 1}组玩家<select id="claimGuessPlayer${i}"><option value="">未记录</option>${ps}</select></label><label>角色<select id="claimGuessRole${i}">${analysisRoleOptions(S.script)}</select></label></div>`).join('') + '</details>';
  if (spec.kind === 'boolean' || spec.kind === 'question') fields += `<label>声称得到的答案<select id="claimValue"><option value="yes">是</option><option value="no">否</option>${spec.kind === 'question' ? '<option value="unknown">不知道</option>' : ''}</select></label>`;
  if (['pairRole', 'targetRole', 'role'].includes(spec.kind)) fields += `<label>声称得到 / 选择的角色<select id="claimReportedRole">${roleOpts}</select></label>`;
  if (spec.kind === 'dreamer') fields += `<label>善良选项<select id="claimGoodRole">${analysisRoleOptions(S.script, 'good')}</select></label><label>邪恶选项<select id="claimEvilRole">${analysisRoleOptions(S.script, 'evil')}</select></label>`;
  if (spec.kind === 'statements') fields += '<label>第一条<textarea id="claimStatement0" maxlength="1500"></textarea></label><label>第二条<textarea id="claimStatement1" maxlength="1500"></textarea></label>';
  if (spec.kind === 'question') fields += '<label>声称提出的问题<textarea id="claimQuestion" maxlength="1000" placeholder="例如：4号是不是恶魔？"></textarea></label>';
  if (spec.kind === 'action' || spec.kind === 'text') fields += '<p class="analysis-muted">记录其声称的行动或说法，详细结果可填入备注。</p>';
  fields += '<input type="hidden" id="claimSource" value="">';
  $('recordInfoFields').innerHTML = fields;
  for(let i=1;i<spec.targets;i++)$('claimTarget'+i).selectedIndex=i;
  if ($('claimZero')) $('claimZero').onchange = () => { for (const el of $('recordInfoFields').querySelectorAll('[id^="claimTarget"],#claimReportedRole')) el.disabled = $('claimZero').value === 'zero'; };
}
function readClaimDraft() {
  const role = $('recordRole').value, ability = ['philosopher','cannibal'].includes(role) && $('recordPhiloAbility').value ? $('recordPhiloAbility').value : role, spec = discussion.schema(ability);
  const q = { speaker: $('recordSpeaker').value, ability, aboutRound: Number($('claimRound').value), aboutPhase: $('claimPhase').value, targets: Array.from({ length: spec.targets }, (_, i) => $('claimTarget' + i).value), value: $('claimValue')?.value || '', role: $('claimReportedRole')?.value || '', goodRole: $('claimGoodRole')?.value || '', evilRole: $('claimEvilRole')?.value || '', question: $('claimQuestion')?.value || '', statements: spec.kind === 'statements' ? [$('claimStatement0').value, $('claimStatement1').value] : [], text: $('recordText').value.trim(), sourceMessageSeq: Number($('claimSource').value) || null, audience: 'public' };
  if ($('claimZero')?.value === 'zero') { q.value = 'zero'; q.targets = []; }
  if (ability === 'juggler') q.guesses = Array.from({ length: 5 }, (_, i) => ({ player: $('claimGuessPlayer' + i).value, role: $('claimGuessRole' + i).value })).filter(g => g.player || g.role);
  if (q.sourceMessageSeq && !discussion.delivered(S).some(c => c.seq === q.sourceMessageSeq && c.speaker === q.speaker)) throw Error('关联消息已变化，请重新选择');
  return discussion.validateClaim(S, q);
}
function fillClaimDraft(c) {
  if (!c) return;
  if (!$('recordSpeaker') || $('recordSpeaker').value !== c.speaker) openPlayerHistory(c.speaker);
  const claimed = $('recordRole').value || discussion.project(S).roleClaims[c.speaker]?.role;
  $('recordRole').value = ['philosopher','cannibal'].includes(claimed) ? claimed : c.ability;
  if (['philosopher','cannibal'].includes(claimed)) $('recordPhiloAbility').value = ['philosopher','cannibal'].includes(c.ability) ? '' : c.ability;
  renderClaimFields();
  $('claimRound').value = c.aboutRound; $('claimPhase').value = c.aboutPhase;
  c.targets.forEach((id, i) => { if ($('claimTarget' + i)) $('claimTarget' + i).value = id; });
  if ($('claimValue')) $('claimValue').value = c.value;
  if ($('claimReportedRole')) $('claimReportedRole').value = c.role;
  if ($('claimGoodRole')) $('claimGoodRole').value = c.goodRole;
  if ($('claimEvilRole')) $('claimEvilRole').value = c.evilRole;
  if ($('claimQuestion')) $('claimQuestion').value = c.question;
  c.statements.forEach((s, i) => { if ($('claimStatement' + i)) $('claimStatement' + i).value = s; });
  (c.guesses || []).forEach((g, i) => { if ($('claimGuessPlayer' + i)) { $('claimGuessPlayer' + i).value = g.player; $('claimGuessRole' + i).value = g.role; } });
  if ($('claimZero') && c.value === 'zero') { $('claimZero').value = 'zero'; $('claimZero').onchange(); }
  $('claimSource').value = c.seq || '';
  $('recordStatus').textContent = '已填入草稿；确认玩家确实这样公开后再保存。';
}

// Discussion records use the same event transaction and undo, but preserve the SOP's unsent draft.
async function saveDiscussionRecords(fn, statusId = 'recordStatus') {
  if (busy) return toast('请等待当前操作保存完成');
  if ($(statusId)) $(statusId).textContent = '';
  const fields = [...$('panel').querySelectorAll('input[id],select[id],textarea[id]')].map(el => ({ id: el.id, value: el.value, checked: el.checked }));
  const oldTargets = [...targets], oldSelected = selected, before = S.seq;
  await act(fn, { preserveTargets: true });
  targets = oldTargets; selected = oldSelected;
  const seat = fields.find(f => f.id === 'seatInput');
  if (seat && $('seatInput')) { $('seatInput').value = seat.value; $('seatInput').oninput?.(); }
  for (const f of fields) { const el = $(f.id); if (el && $('panel').contains(el)) { el.value = f.value; if (el.type === 'checkbox') el.checked = f.checked; } }
  $('infoChoice')?.onchange?.();
  if (S.seq > before && $(statusId)) $(statusId).textContent = '已保存';
  refreshPlayerClaimSummary();
  renderSceneRelationList();
}

function currentAnalysisPreview() {
  if (analysisSource !== 'live') {
    const fixture = analysisFixtureCache.find(f => analysisSource === 'fixture:' + f.id);
    return fixture?.preview ? { ...fixture.preview, state: fixture.state, fixture: true } : null;
  }
  const t = S.phase === 'night' ? taskList()[0] : null;
  if (!t?.p || !discussion.infoRoles.includes(t.r)) return null;
  const need = needTargets(t.r), ids = need ? parseSeats($('seatInput')?.value || '', S.players, need, t.p, ['monk', 'butler', 'dreamer', 'seamstress'].includes(t.r)) : [];
  const choices = informationOptions(t, ids);
  if (!choices.length) return null;
  return { state: S, speaker: t.p.id, ability: t.r, targets: ids, choices, taskKey: t.key, seq: S.seq, selected: $('infoChoice')?.value, fixture: false };
}
function renderAnalysisPreviewStart() {
  analysisPreviewEpoch++; analysisPreviewRows = []; analysisPreviewContext = null;
  let context; try { context = currentAnalysisPreview(); } catch (e) { $('analysisBody').innerHTML = analysisMessage('先在夜间 SOP 中填好合法目标，再比较：' + e.message); return; }
  if (!context) { $('analysisBody').innerHTML = analysisMessage('当前没有可比较的夜间信息步骤。进入信息角色的 SOP、填好目标后即可比较；也可选择带有预演的模拟场面。博学者、艺术家的自由文本先通过声明记录参与场面分析。'); return; }
  analysisPreviewContext = context;
  $('analysisBody').innerHTML = `<h3>${analysisSeat(context.state, context.speaker)} · ${esc(R[context.ability][0])} · ${context.choices.length}个合法信息选项</h3><p>合法选项来自当前规则引擎。对照公开身份与信息检查冲突，不发消息、不结算能力。</p><div class="analysis-notice">假设玩家原样公开，检查本条信息与哪些既有说法互斥。每组都验证过：移除本条消息后，组内其余说法仍能成立。重复印证的矛盾单独标记；未公开时，公共声明集合保持不变。</div><button id="runAnalysisPreview" class="primary">检查所有合法选项</button><p id="analysisPreviewProgress" role="status"></p><div id="analysisPreviewResults"></div>`;
  $('runAnalysisPreview').onclick = runAnalysisPreview;
}
async function runAnalysisPreview() {
  const ctx = analysisPreviewContext, epoch = ++analysisPreviewEpoch;
  $('runAnalysisPreview').disabled = true;
  const data = structuredClone(ctx.state), output = [];
  for (let i = 0; i < ctx.choices.length; i++) {
    if (epoch !== analysisPreviewEpoch || !$('analysisDialog').open) return;
    const choice = ctx.choices[i], q = discussion.fromChoice(ctx.speaker, ctx.ability, ctx.targets, choice, data.round, data.phase);
    const result = publicLogic.preview(data, q);
    output.push({ choice, result });
    $('analysisPreviewProgress').textContent = `已比较 ${i + 1}/${ctx.choices.length} 项`; await new Promise(r => setTimeout(r, 0));
  }
  if (epoch !== analysisPreviewEpoch) return;
  analysisPreviewRows = output;
  $('analysisPreviewProgress').textContent = `已完成 ${output.length} 项。仅列已证明的冲突；未穷尽的选项保留未知。`;
  $('runAnalysisPreview').disabled = false;
  $('analysisPreviewResults').innerHTML = `<label>筛选排序<select id="analysisPreviewSort"><option value="original">原选项顺序</option><option value="bluff">牵涉邪恶方声明优先</option><option value="fewer">已发现冲突较少优先</option></select></label><div id="analysisPreviewCards"></div>`;
  $('analysisPreviewSort').onchange = renderAnalysisPreviewCards;
  renderAnalysisPreviewCards();
}
function renderAnalysisPreviewCards() {
  const ctx = analysisPreviewContext, mode = $('analysisPreviewSort').value, indexed = analysisPreviewRows.map((x, i) => ({ ...x, i })), actual = discussion.snapshot(ctx.state);
  if (mode === 'bluff') indexed.sort((a, b) => b.result.affectedEvil.length - a.result.affectedEvil.length || b.result.conflicts.length - a.result.conflicts.length);
  if (mode === 'fewer') indexed.sort((a, b) => a.result.conflicts.length - b.result.conflicts.length);
  const selectedIndex = indexed.findIndex(x => x.choice.value === ctx.selected);
  if (mode === 'original' && selectedIndex > 0) indexed.unshift(indexed.splice(selectedIndex, 1)[0]);
  const limit = 30, shown = indexed.slice(0, limit);
  $('analysisPreviewCards').innerHTML = `${indexed.length > limit ? analysisMessage(`已检查${indexed.length}项，展示排序前${limit}项。可切换排序或导出完整结果。`) : ''}<button id="exportAnalysisPreview">导出全部比较 JSON</button>` + shown.map(({ choice, result: r, i }) => `<article class="analysis-preview-card"><div class="analysis-preview-top"><h3>${esc(choice.label)}</h3><span>${choice.value === ctx.selected ? 'SOP当前选项' : ''}</span></div><p><b>${r.unsupported ? '这条信息尚不能进行逻辑检验' : r.conflicts.length ? `发现${r.conflicts.length}组与本条信息相关的冲突` : '暂未发现本条信息导致的冲突'}</b></p>${r.affectedEvil.length ? `<p class="conflict-evil">牵涉邪恶方声明：${r.affectedEvil.map(p => `${p.seat}号`).join('、')}。请查看具体冲突及可用解释。</p>` : ''}${r.conflicts.map(c => conflictCard(c, actual)).join('')}${r.search.truncated ? '<p class="analysis-muted">该选项的搜索未穷尽，未发现冲突不等于已证明完全相容。</p>' : ''}${r.warnings.map(t => `<p class="analysis-muted">${esc(t)}</p>`).join('')}${!ctx.fixture ? `<button data-use-preview="${i}">带回 SOP 选项（不执行）</button>` : ''}</article>`).join('');
  $('exportAnalysisPreview').onclick = () => downloadAnalysisJson(analysisPreviewRows.map(({ choice, result }) => ({ choice, ...result })), 'clocktower-information-conflicts.json');
  document.querySelectorAll('[data-use-preview]').forEach(button => button.onclick = () => {
    const value = analysisPreviewRows[Number(button.dataset.usePreview)].choice.value;
    let current; try { current = currentAnalysisPreview(); } catch (e) { return toast(e.message); }
    if (!current || current.seq !== ctx.seq || current.taskKey !== ctx.taskKey || JSON.stringify(current.targets) !== JSON.stringify(ctx.targets) || !current.choices.some(c => c.value === value)) return toast('场面或目标已变化，请重新比较');
    $('infoChoice').value = value; $('infoChoice').onchange?.(); $('analysisDialog').close(); toast('已选择信息，尚未执行或发出');
  });
}
function downloadAnalysisJson(value, filename) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(value, null, 2)], { type: 'application/json' })); a.download = filename; a.click(); URL.revokeObjectURL(a.href); }
function refreshDiscussionAnalysis() {
  $('analysisOpen').hidden=!!S&&(isAsylum()||isV5()||scriptId()==='sword');
  if(S&&(isAsylum()||isV5()||scriptId()==='sword')){$('compareNightInformation')?.remove();if($('analysisDialog')?.open)$('analysisDialog').close();if(historyPlayerId)refreshPlayerClaimSummary();return;}
  if ($('analysisDialog')?.open && analysisSource === 'live') $('analysisFreshness').hidden = false;
  if (historyPlayerId) refreshPlayerClaimSummary();
  if ($('sceneRelationsDialog')?.open) renderSceneRelationList();
  if (S?.phase === 'night' && taskList()[0]?.p && discussion.infoRoles.includes(taskList()[0].r) && !$('compareNightInformation')) {
    const button = document.createElement('button'); button.id = 'compareNightInformation'; button.textContent = '控场辅助 · 检查信息冲突'; button.onclick = () => { analysisSource = 'live'; analysisCutoff = Infinity; openAnalysis('preview'); };
    $('resolve')?.insertAdjacentElement('afterend', button);
  }
}
$('analysisOpen').onclick = () => {if(S&&(isAsylum()||isV5()||scriptId()==='sword'))return toast('此剧本暂不启用控场分析');openAnalysis();};
$('analysisClose').onclick = () => $('analysisDialog').close();
$('analysisDialog').addEventListener('close', () => analysisPreviewEpoch++);
$('analysisSource').onchange = () => { analysisSource = $('analysisSource').value; analysisCutoff = Infinity; analysisViewer = 'public'; renderAnalysisShell(); };
$('analysisView').onchange = () => { analysisViewer = $('analysisView').value; if (analysisTab === 'overview') renderAnalysisOverview(); };
$('analysisTime').oninput = () => { const es = discussion.eventsAt(analysisState()).raw, i = Number($('analysisTime').value); analysisCutoff = i === es.length - 1 ? Infinity : es[i]?.seq; renderAnalysisShell(); };
$('analysisRefresh').onclick = renderAnalysisShell;
$('analysisExport').onclick = () => { const state = analysisState(), analysis = publicLogic.analyse(state, { cutoff: analysisCutoff, viewer: analysisViewer }); downloadAnalysisJson({ source: analysisSource, analysis }, 'clocktower-public-conflicts.json'); };
document.querySelectorAll('[data-analysis-tab]').forEach(b => b.onclick = () => { analysisTab = b.dataset.analysisTab; analysisPreviewEpoch++; if (analysisTab !== 'overview') analysisCutoff = Infinity; renderAnalysisShell(); });
$('sceneRelationsOpen').onclick = openSceneRelations;
$('sceneRelationsClose').onclick = () => $('sceneRelationsDialog').close();
