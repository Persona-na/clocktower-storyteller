// A read-only projection of this game's committed events. Never changes S or saves to the API.
const HISTORY_CATEGORIES = { all: '全部', information: '收到的信息', action: '主动操作', state: '状态记录', discussion: '声明与关系' };
const HISTORY_SPECIAL_ABILITIES = { evilinfo: '邪恶初始信息', barber_swap: '理发师交换', sweetheart: '心上人醉酒裁定', vig_choice: '亡骨魔中毒裁定', minioninfo:'爪牙初始信息', demoninfo:'恶魔初始信息', lunatic_setup:'模拟恶魔开局', lunatic_attack:'模拟恶魔选择', as_lunatic_report:'疯子选择报告', as_pixie_gain:'小精灵继承裁定', as_pixie_anchor:'模拟死亡目标', as_doll:'创造新玩偶', pukka_delayed:'普卡延迟结算', paperboy_news:'送报童新闻', ward:'病房监控' };
const historyRoleName = id => R[id]?.[0] || HISTORY_SPECIAL_ABILITIES[id] || id || '能力';

function playerHistoryEvents(state) {
  const events = state?.events || [];
  const start = [...events].reverse().find(e => e.type === 'game_started')?.seq || state?.startedSeq || 0;
  const current = events.filter(e => e.seq >= start);
  const undone = current.filter(e => e.type === 'action_undone').map(e => e.payload);
  return current.filter(e => !undone.some(r => e.seq >= r.from && e.seq <= r.to));
}

function buildPlayerHistory(state, playerId) {
  const events = playerHistoryEvents(state), entries = [];
  const initial = events.find(e => e.type === 'game_started')?.payload.players || [];
  const positions = new Map(initial.map(p => [p.id, { ...p }]));
  const seat = id => {
    const p = positions.get(id) || state.players.find(p => p.id === id);
    return p ? `${p.seat}号` : id || '未记录';
  };
  const seats = ids => (ids || []).map(seat).join('、');
  const add = (e, category, title, body, note = '') => {
    const entry = { seq: e.seq, round: e.round, phase: e.phase, category, title, body, note };
    entries.push(entry);
    return entry;
  };
  const votes = new Map(events.filter(e => e.type === 'vote_finished').map(e => [e.payload.id, e.payload]));
  if (state.currentVote) votes.set(state.currentVote.id, state.currentVote);
  let action = null, nomination = null;
  const choiceText = q => R[q.choice] ? `选择角色：${historyRoleName(q.choice)}` : q.choice === 'pass' ? '本次不使用能力' : '';
  const actionText = q => [q.targets?.length ? `目标：${seats(q.targets)}` : q.target ? `目标：${seat(q.target)}` : '', choiceText(q)].filter(Boolean).join('\n') || '已记录本次行动。';

  for (const e of events) {
    const q = e.payload || {};
    if (e.type === 'phase_changed') { action = null; nomination = null; }
    if (e.type === 'player_claimed' && q.speaker === playerId) add(e, 'discussion', '公开身份声明', `自称${historyRoleName(q.claimedRole)}`, '这是玩家的说法，不改变其实际角色。');
    if (e.type === 'information_claimed' && q.speaker === playerId) {
      const body = typeof discussion !== 'undefined' ? discussion.format(discussion.cleanClaim(q, e), state.players) : q.text || JSON.stringify(q);
      add(e, 'discussion', `${historyRoleName(q.ability)} · 公开信息声明`, body, `声称属于第${q.aboutRound}${q.aboutPhase === 'day' ? '天' : '夜'}；可能是原样公开、改述或编造。`);
    }
    if (e.type === 'relationship_recorded' && (q.from === playerId || q.to === playerId)) add(e, 'discussion', '明确态度观察', `${seat(q.from)}${q.stance === 'trust' ? '明确信任' : q.stance === 'suspect' ? '明显怀疑' : '撤回此前对'}${seat(q.to)}${q.stance === 'clear' ? '的态度' : ''}`, q.note || '单向关系，不自动推导相互或传递的信任。');
    if (['bard_declared','juggle_declared','snowman_guessed','news_published'].includes(e.type) && q.actor === playerId) add(e, 'action', {bard_declared:'游歌者公开选择',juggle_declared:'杂耍公开猜测',snowman_guessed:'雪人公开猜测',news_published:'公开宣读新闻'}[e.type], q.text || (q.guesses ? q.guesses.map(g=>seat(g.player)+'：'+historyRoleName(g.role)).join('、') : q.targets ? seats(q.targets)||'零名玩家' : seat(q.target)));
    if (e.type === 'game_started') {
      const p = positions.get(playerId);
      if (p) add(e, 'state', '开局身份', `${historyRoleName(p.role)} · ${p.alignment === 'evil' ? '邪恶' : '善良'}${['drunk','marionette','doll','lunatic','hermit'].includes(p.role) ? `\n认为自己是${historyRoleName(p.shown)}` : ''}`);
    }
    if (e.type === 'ability_chosen') {
      action = { ...q, round: e.round, phase: e.phase, entry: null, decision: null };
      // Passive information delivery is represented by its actual message, not an empty action.
      if (q.actor === playerId && q.ability !== 'eviltwin' && (q.targets?.length || q.target || R[q.choice] || q.choice === 'pass')) {
        action.entry = add(e, 'action', `${historyRoleName(q.ability)} · 选择`, actionText(q));
      }
    }
    if (e.type === 'storyteller_decided') {
      if (action?.ability === q.ability) action.decision = q;
      if (q.player === playerId && q.execution) add(e, 'state', '疯狂处决裁定', q.reason || '说书人裁定处决。');
      if (q.mayorBounce === playerId) add(e, 'state', '镇长转移死亡的目标', '说书人选择将镇长的死亡转移至此玩家；最终是否死亡见死亡记录。');
    }
    if (e.type === 'information_delivered') {
      const context = action?.actor === q.recipient && action.round === e.round && action.phase === e.phase ? action : null;
      const ability = q.ability || context?.ability;
      const twin = ability === 'eviltwin' ? positions.get(q.recipient)?.twin : null;
      if (q.recipient === playerId || twin === playerId) {
        let body = '', notes = [];
        if (q.question !== undefined) {
          const answer = v => ({ yes: '是', no: '否', unknown: '不知道' })[v] || v;
          body = `问题：${q.question}\n得到的回答：${answer(q.answer)}`;
          if (q.truth !== undefined) notes.push(`说书人核对的真实答案：${answer(q.truth)}`);
        } else if (q.statements) {
          body = q.statements.map((s, i) => `${i + 1}. ${s.text}`).join('\n');
          notes.push('说书人核对：' + q.statements.map((s, i) => `第${i + 1}条${s.truth ? '真' : '假'}`).join('，'));
        } else if (typeof q.content === 'string' || typeof q.content === 'number') body = String(q.content);
        else if (q.content && typeof q.content === 'object') {
          const c = q.content;
          body = [c.demon ? `恶魔：${seat(c.demon)}` : '', Array.isArray(c.minions) ? `爪牙：${seats(c.minions) || '无'}` : '', c.bluffs ? `伪装角色：${c.bluffs.map(historyRoleName).join('、')}` : ''].filter(Boolean).join('\n');
          if (!body) body = JSON.stringify(c);
        }
        if (context?.targets?.length && ability !== 'eviltwin') body = `目标：${seats(context.targets)}\n${body}`;
        if (q.value === 'grimoire') notes.push('旧日志仅记录已展示魔典，未保存当时的完整魔典快照。');
        if (q.normalResult === false) notes.push('本次信息不符合能力正常结果');
        if (q.abnormal) notes.push('已计入数学家异常');
        if (context?.decision?.note) notes.push(`裁定备注：${context.decision.note}`);
        add(e, 'information', ability ? `${historyRoleName(ability)} · 收到信息` : '收到信息 / 通知', body || '已确认提供信息，旧日志未保存内容。', notes.join('；'));
      }
    }
    if (e.type === 'ability_resolved') {
      const context = action?.ability === q.ability && (!q.actor || action.actor === q.actor) ? action : null;
      const actor = q.actor || context?.actor;
      if (actor === playerId) {
        const storytellerChoice = ['sweetheart', 'vig_choice', 'barber_swap'].includes(q.ability);
        const note = [q.effective === false ? '本次能力未生效。' : '', q.note ? `裁定备注：${q.note}` : ''].filter(Boolean).join('\n');
        if (context?.entry) {
          context.entry.title = `${historyRoleName(q.ability)} · 已结算`;
          context.entry.note = note;
        } else if (!context && q.ability !== 'evilinfo' && q.ability !== 'sage') {
          let body = actionText(q);
          if (q.ability === 'sweetheart' && q.choice) body = `说书人选择醉酒者：${seat(q.choice)}`;
          if (q.ability === 'vig_choice') body = `说书人选择中毒方向：${q.choice === 'none' ? '当前没有镇民' : q.choice === '0' ? '逆时针' : '顺时针'}`;
          if (q.ability === 'barber_swap') body = `恶魔选择交换：${seats(q.targets)}`;
          add(e, storytellerChoice ? 'state' : 'action', `${historyRoleName(q.ability)} · 已结算`, body, note);
        }
      }
      action = null;
    }
    if (e.type === 'ability_passed' && q.actor === playerId) {
      add(e, q.ability === 'barber_swap' ? 'state' : 'action', `${historyRoleName(q.ability)} · 未使用`, q.ability === 'barber_swap' ? '恶魔选择不交换角色。' : '本次选择不使用能力。');
    }
    if (e.type === 'juggle_declared' && q.actor === playerId) {
      add(e, 'action', '杂耍艺人 · 公开猜测', q.guesses.length ? q.guesses.map(g => `${seat(g.player)}：${historyRoleName(g.role)}`).join('\n') : '本次猜测0组。', '这是白天的公开猜测；夜间告知的数字单独记录在“收到的信息”。');
    }
    if (e.type === 'nomination_started') {
      nomination = q;
      if (q.actor === playerId) add(e, 'action', '发起提名', `提名${seat(q.target)}`);
      else if (q.target === playerId) add(e, 'state', '被提名', `由${seat(q.actor)}提名`);
    }
    if (e.type === 'vote_started' && nomination && !votes.has(q.nomination)) votes.set(q.nomination, nomination);
    if (e.type === 'vote_recorded' && q.player === playerId) {
      const target = votes.get(q.nomination)?.target;
      const deadVote = positions.get(playerId)?.alive === false && q.yes;
      add(e, 'action', '提名投票', `${target ? `对${seat(target)}的提名` : '本次提名'}：${q.yes ? '赞成' : '不赞成'}${deadVote ? '\n消耗死亡票' : ''}`);
    }
    if (e.type === 'vote_finished' && (q.actor === playerId || q.target === playerId)) {
      add(e, 'state', '提名计票结束', `${seat(q.target)}获得${q.total}票；本次门槛${q.threshold}票。`, '是否成为待处决者还取决于当天其他提名的票数。');
    }
    if (e.type === 'twins_paired') {
      if (positions.has(q.player)) positions.get(q.player).twin = q.twin;
      if (q.player === playerId || q.twin === playerId) add(e, 'state', '双子配对', `另一位双子：${seat(q.player === playerId ? q.twin : q.player)}`);
    }
    if (e.type === 'character_changed') {
      if (q.player === playerId) add(e, 'state', '角色变化', `${historyRoleName(q.from)} → ${historyRoleName(q.to)}${q.alignment ? `\n阵营：${q.alignment === 'evil' ? '邪恶' : '善良'}` : ''}`, '身份通知以“收到的信息”中的确认记录为准。');
      if (positions.has(q.player)) Object.assign(positions.get(q.player), { role: q.to, shown: q.to }, q.alignment ? { alignment: q.alignment } : {});
    }
    if (e.type === 'cannibal_meal_resolved' && q.player === playerId) add(e, 'state', '食人族继承裁定', `${historyRoleName(q.ability)}${q.poisoned ? ' · 中毒模拟' : ''}（仅说书人记录）`);
    if (e.type === 'ability_gained' && q.player === playerId) add(e, 'state', '获得能力', historyRoleName(q.ability));
    if (e.type === 'ability_state_changed' && q.player === playerId) {
      if (q.master) add(e, 'state', '管家主人', `选择${seat(q.master)}为主人。`);
      else if (q.used) add(e, 'state', '一次性能力已消耗', '已记录使用机会消耗；是否触发能力见相关结算。');
    }
    if (e.type === 'effect_created' && q.target === playerId) {
      const label = { poison: '中毒', snake_poison: '舞蛇人中毒', sweetheart_drunk: '心上人醉酒', protect: '僧侣保护', curse: '女巫诅咒', mad: '洗脑师疯狂' }[q.kind] || q.kind;
      add(e, 'state', `效果记录 · ${label}`, [q.source ? `来源：${seat(q.source)}` : '', q.role ? `指定角色：${historyRoleName(q.role)}` : ''].filter(Boolean).join('\n'), '这是当时建立的效果记录；当前是否生效以场面状态为准。');
    }
    if (e.type === 'ability_triggered' && (q.actor === playerId || q.target === playerId)) {
      add(e, 'state', `${historyRoleName(q.ability)} · 触发`, [q.actor ? `来源：${seat(q.actor)}` : '', q.target ? `目标：${seat(q.target)}` : ''].filter(Boolean).join('\n'));
    }
    if (e.type === 'demon_attack_prevented' && q.actor === playerId) add(e, 'state', '恶魔攻击被阻止', `目标：${seat(q.target)}`, q.source === 'house_rule_good_demon' ? '自定义规则：善良恶魔不进行夜间攻击。' : '麻脸巫婆创造恶魔当夜的说书人裁定。');
    if (e.type === 'ability_abnormal' && q.player === playerId) add(e, 'state', '能力异常记录', q.reason || '已记录能力异常。');
    if (e.type === 'player_executed' && q.player === playerId) add(e, 'state', '被处决', '已执行处决；是否死亡见死亡记录。');
    if (e.type === 'player_died') {
      if (q.player === playerId) add(e, 'state', '死亡', '死因：' + ({ execution: '处决', imp: '小恶魔攻击', imp_self: '小恶魔自杀', demon: '恶魔攻击', fanggu_jump: '方古转化', mayor_redirect: '镇长转移', slayer: '猎手开枪', witch: '女巫诅咒', pithag: '麻脸巫婆裁定' }[q.cause] || q.cause || '未记录'));
      if (positions.has(q.player)) positions.get(q.player).alive = false;
    }
  }
  return entries.sort((a, b) => b.seq - a.seq);
}

let historyPlayerId = null, historyFilter = 'all', historyGameStart = null;
function historyGameKey() { return S?.startedSeq || [...(S?.events || [])].reverse().find(e => e.type === 'game_started')?.seq || 0; }
function closePlayerHistory() {
  const oldId = historyPlayerId;
  historyPlayerId = null;
  document.getElementById('playerHistory').hidden = true;
  for (const button of document.querySelectorAll('[data-history-player]')) {
    button.setAttribute('aria-expanded', 'false');
    if (button.dataset.historyPlayer === oldId) button.focus({ preventScroll: true });
  }
}
function openPlayerHistory(id) {
  if (!S?.players.some(p => p.id === id)) return;
  const wasClosed = document.getElementById('playerHistory').hidden;
  if (wasClosed || historyPlayerId !== id) document.getElementById('playerQuest').open = false;
  historyPlayerId = id;
  historyFilter = 'all';
  historyGameStart = historyGameKey();
  document.getElementById('playerHistory').hidden = false;
  refreshPlayerHistory();
  document.getElementById('historyTimeline').scrollTop = 0;
  if (typeof renderPlayerClaimForm === 'function') renderPlayerClaimForm(id);
  document.querySelector('.player-record-scroll').scrollTop = 0;
  if (wasClosed) document.getElementById('historyClose').focus({ preventScroll: true });
}
function bindPlayerHistoryAvatars() {
  document.querySelectorAll('[data-history-player]').forEach(button => {
    button.setAttribute('aria-expanded', String(button.dataset.historyPlayer === historyPlayerId));
    button.onclick = () => openPlayerHistory(button.dataset.historyPlayer);
  });
}
function refreshPlayerHistory() {
  bindPlayerHistoryAvatars();
  if (!historyPlayerId) return;
  const p = S?.players.find(p => p.id === historyPlayerId);
  if (!p || historyGameStart !== historyGameKey()) return closePlayerHistory();
  const entries = buildPlayerHistory(S, p.id);
  const quest = document.getElementById('playerQuest');
  const assigned = S.script === 'sword' && (p.questId || p.voyagerText);
  quest.hidden = !assigned;
  if (assigned) {
    const preset = VOYAGER_QUESTS[p.questId];
    const title = preset?.[0] || '自定义任务';
    const saved = p.voyagerText || preset?.[1] || '此存档未记录任务全文。';
    const prefix = title + ' · ';
    quest.querySelector('summary').textContent = '穿越任务 · ' + title + (p.voyagerResolved ? '（已结算）' : '');
    quest.querySelector('p').textContent = saved.startsWith(prefix) ? saved.slice(prefix.length) : saved;
  }
  document.getElementById('historyTitle').textContent = `${p.seat}号 · 宣称角色与信息`;
  document.getElementById('historyIdentity').textContent = `${historyRoleName(p.role)} · ${p.alignment === 'evil' ? '邪恶' : '善良'} · ${p.alive ? '存活' : '死亡'}${['drunk','marionette','doll','lunatic','hermit'].includes(p.role) ? ` · 认为是${historyRoleName(p.shown)}` : ''}`;
  document.getElementById('historyPortrait').src = isV5() && p.role === 'lunatic' ? portraitForRole(p.role, 'hengxing') : portraitPath(p);
  document.getElementById('historyFilters').innerHTML = Object.entries(HISTORY_CATEGORIES).map(([key, label]) => `<button data-history-filter="${key}" aria-pressed="${historyFilter === key}">${label}<span>${entries.filter(e => key === 'all' || e.category === key).length}</span></button>`).join('');
  document.querySelectorAll('[data-history-filter]').forEach(button => button.onclick = () => { historyFilter = button.dataset.historyFilter; refreshPlayerHistory(); document.getElementById('historyTimeline').scrollTop = 0; });
  const visible = entries.filter(e => historyFilter === 'all' || e.category === historyFilter);
  let lastPhase = '';
  document.getElementById('historyTimeline').innerHTML = visible.length ? visible.map(e => {
    const phase = `${e.round}:${e.phase}`, label = e.phase === 'night' ? `第 ${e.round} 夜` : e.phase === 'day' ? `第 ${e.round} 天` : `第 ${e.round} 轮 · 对局结束`;
    const heading = phase === lastPhase ? '' : `<h3 class="history-phase">${label}</h3>`;
    lastPhase = phase;
    return `${heading}<article class="history-entry history-${e.category}"><div class="history-entry-meta"><span>${HISTORY_CATEGORIES[e.category]}</span><span>#${e.seq}</span></div><h4>${esc(e.title)}</h4><p>${esc(e.body)}</p>${e.note ? `<div class="history-note">${esc(e.note)}</div>` : ''}</article>`;
  }).join('') : `<div class="history-empty">${historyFilter === 'information' ? '本局尚无已确认送达的信息。' : '本局尚无此类记录。'}</div>`;
}
document.getElementById('historyClose').onclick = closePlayerHistory;
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && historyPlayerId && !document.querySelector('dialog[open]')) { e.preventDefault(); closePlayerHistory(); }
});
