/* Public discussion projection, input schemas and private-message separation.
 * Public projection deliberately drops hidden roles, impairments, truth flags and private targets.
 * Shared by the browser, simulations and Node regression tests. */
(function (root) {
  'use strict';
  function create({ roles, scripts }) {
    const roleName = r => roles[r]?.[0] || r || '未声明';
    const type = r => roles[r]?.[1];
    const clone = v => JSON.parse(JSON.stringify(v));
    const unique = xs => [...new Set(xs)];
    const numeric = ['chambermaid', 'chef', 'empath', 'clockmaker', 'mathematician', 'oracle', 'juggler'];
    const infoRoles = ['chambermaid', 'noble', 'washerwoman', 'librarian', 'investigator', 'chef', 'empath', 'fortune', 'undertaker', 'raven', 'clockmaker', 'dreamer', 'mathematician', 'flowergirl', 'towncrier', 'oracle', 'seamstress', 'savant', 'artist', 'juggler', 'sage'];
    function games(state) {
      const out = [];
      for (const e of state.events || []) {
        if (e.type === 'game_started') out.push({ start: e.seq, script: e.payload.script || 'tb', events: [] });
        if (out.length) out[out.length - 1].events.push(e);
      }
      return out;
    }
    function eventsAt(state, cutoff = Infinity) {
      const es = (state.events || []).filter(e => e.seq <= cutoff);
      const start = [...es].reverse().find(e => e.type === 'game_started')?.seq || state.startedSeq || 0;
      const raw = es.filter(e => e.seq >= start);
      const undo = raw.filter(e => e.type === 'action_undone').map(e => e.payload);
      const reverted = e => undo.some(u => e.seq >= u.from && e.seq <= u.to);
      return { raw, effective: raw.filter(e => !reverted(e)), reverted };
    }
    function snapshot(state, cutoff = Infinity) {
      const es = eventsAt(state, cutoff).effective, start = es.find(e => e.type === 'game_started');
      const players = clone(start?.payload.players || state.players || []);
      let phase = start?.phase || 'night', round = start?.round || 1, result = null;
      for (const e of es) {
        phase = e.phase || phase; round = e.round || round;
        const q = e.payload || {}, p = players.find(p => p.id === (q.player || q.actor));
        if (e.type === 'player_died' && p) p.alive = false;
        if (e.type === 'character_changed' && p) { p.role = q.to; p.shown = q.to; p.gained = null; if (q.alignment) p.alignment = q.alignment; }
        if (e.type === 'ability_gained' && p) p.gained = q.ability;
        if (e.type === 'vote_recorded' && p && !p.alive && q.yes) p.vote = false;
        if (e.type === 'game_ended') result = q;
      }
      return { players, events: es, seq: es.at(-1)?.seq || 0, startedSeq: start?.seq || 0, script: start?.payload.script || state.script || 'tb', round, phase, result };
    }
    function schema(ability) {
      if (['washerwoman', 'librarian', 'investigator'].includes(ability)) return { kind: 'pairRole', targets: 2, category: { washerwoman: 't', librarian: 'o', investigator: 'm' }[ability] };
      if (ability === 'noble') return { kind: 'triple', targets: 3 };
      if (numeric.includes(ability)) return { kind: 'number', targets: ability === 'chambermaid' ? 2 : 0 };
      if (['fortune', 'seamstress', 'flowergirl', 'towncrier'].includes(ability)) return { kind: 'boolean', targets: ['fortune', 'seamstress'].includes(ability) ? 2 : 0 };
      if (['undertaker', 'raven', 'eviltwin'].includes(ability)) return { kind: 'targetRole', targets: 1 };
      if (ability === 'dreamer') return { kind: 'dreamer', targets: 1 };
      if (ability === 'sage') return { kind: 'pair', targets: 2 };
      if (ability === 'savant') return { kind: 'statements', targets: 0 };
      if (ability === 'artist') return { kind: 'question', targets: 0 };
      if (ability === 'philosopher') return { kind: 'role', targets: 0, category: 'good' };
      if (['cerenovus', 'pithag'].includes(ability)) return { kind: 'targetRole', targets: 1, category: ability === 'cerenovus' ? 'good' : null };
      if (['monk', 'butler', 'snakecharmer', 'slayer', 'poisoner', 'witch', 'imp', 'fanggu', 'vigormortis', 'nodashii', 'vortox', 'klutz'].includes(ability)) return { kind: 'action', targets: 1 };
      return { kind: 'text', targets: 0 };
    }
    // Only retain the content of a declaration. No truth, role-at-vote, effect or ST note fields.
    function cleanClaim(q, e = {}) {
      return { speaker: q.speaker || q.recipient, ability: q.ability, aboutRound: Number(q.aboutRound || e.round || 1), aboutPhase: q.aboutPhase || 'night', targets: [...(q.targets || [])], value: String(q.value ?? ''), role: q.role || '', goodRole: q.goodRole || '', evilRole: q.evilRole || '', question: q.question || '', text: q.text || '', statements: (q.statements || []).map(s => typeof s === 'string' ? s : s.text), guesses: (q.guesses || []).map(g => ({ player: g.player, role: g.role })), audience: q.audience || 'public', sourceMessageSeq: q.sourceMessageSeq || null, sourceClaimSeq: q.sourceClaimSeq || null, seq: e.seq, round: e.round, phase: e.phase, private: !!q.private, replaces: q.replaces || null };
    }
    function fromChoice(speaker, ability, ids, choice, round, phase = 'night') {
      const q = cleanClaim({ speaker, ability, targets: ids, value: choice.value, text: choice.label, aboutRound: round, aboutPhase: phase });
      const parts = String(choice.value).split(':');
      if (schema(ability).kind === 'pairRole' && choice.value !== 'zero') { q.role = parts[0]; q.targets = parts.slice(1); }
      if (schema(ability).kind === 'targetRole' || ability === 'philosopher') q.role = String(choice.value);
      if (ability === 'dreamer') [q.goodRole, q.evilRole] = parts;
      if (['sage','noble'].includes(ability)) q.targets = parts;
      return q;
    }
    function delivered(state, cutoff = Infinity) {
      const { raw, reverted } = eventsAt(state, cutoff), out = [];
      let action = null;
      for (const e of raw) {
        const q = e.payload || {};
        if (e.type === 'phase_changed') action = null;
        if (e.type === 'ability_chosen') action = { ...q, round: e.round, phase: e.phase };
        if (e.type === 'information_delivered') {
          const a = action?.actor === q.recipient && action.round === e.round && action.phase === e.phase ? action : null;
          const ability = q.ability || a?.ability;
          if (!infoRoles.includes(ability)) continue;
          const c = fromChoice(q.recipient, ability, a?.targets || (a?.target ? [a.target] : []), { value: q.value ?? q.answer ?? '', label: typeof q.content === 'string' ? q.content : '' }, e.round, e.phase);
          Object.assign(c, { seq: e.seq, round: e.round, phase: e.phase, private: true, audience: [q.recipient], question: q.question || '', statements: (q.statements || []).map(s => s.text), undone: reverted(e) });
          if (ability === 'undertaker' && !c.targets.length) {
            const executed = [...raw].reverse().find(x => x.seq < e.seq && x.type === 'player_executed');
            if (executed) c.targets = [executed.payload.player];
          }
          if (ability === 'juggler') {
            const juggle = [...raw].reverse().find(x => x.seq < e.seq && x.type === 'juggle_declared' && x.payload.actor === q.recipient && x.round === e.round - 1);
            if (juggle) c.guesses = (juggle.payload.guesses || []).map(g => ({ player: g.player, role: g.role }));
          }
          out.push(c);
        }
        if (e.type === 'ability_resolved') action = null;
      }
      return out;
    }
    function validateClaim(state, input) {
      const q = cleanClaim(input), pool = scripts[state.script || 'tb'].roles;
      if (!state.players.some(p => p.id === q.speaker)) throw Error('请选择声明玩家');
      if (!pool.includes(q.ability)) throw Error('请选择其宣称的身份或能力');
      if (!Number.isInteger(q.aboutRound) || q.aboutRound < 1 || q.aboutRound > state.round) throw Error('信息所属日夜不能在未来');
      if (!['night', 'day'].includes(q.aboutPhase)) throw Error('请选择信息所属阶段');
      if (q.aboutRound === state.round && q.aboutPhase === 'day' && state.phase === 'night') throw Error('本日白天尚未开始');
      if (q.text.length > 3000 || q.question.length > 1000 || q.statements.some(s => s.length > 1500)) throw Error('记录过长，请精简');
      const spec = schema(q.ability), zero = q.ability === 'librarian' && q.value === 'zero';
      if (!zero && (q.targets.length !== spec.targets || unique(q.targets).length !== q.targets.length || q.targets.some(id => !state.players.some(p => p.id === id)))) throw Error(`请记录${spec.targets}名不同的目标玩家`);
      if (zero) q.targets = [];
      if (spec.kind === 'number' && (!/^\d+$/.test(q.value) || Number(q.value) > (['empath','chambermaid'].includes(q.ability) ? 2 : q.ability === 'juggler' ? 5 : q.ability === 'clockmaker' ? Math.floor(state.players.length / 2) : state.players.length))) throw Error('数字超出该能力的记录范围');
      if (['boolean', 'question'].includes(spec.kind) && !(spec.kind === 'question' ? ['yes', 'no', 'unknown'] : ['yes', 'no']).includes(q.value)) throw Error('请选择声明的答案');
      const allowed = r => pool.includes(r) && (!spec.category || (spec.category === 'good' ? ['t', 'o'].includes(type(r)) : type(r) === spec.category));
      if (['pairRole', 'targetRole', 'role'].includes(spec.kind) && !zero && !allowed(q.role)) throw Error('请选择符合该能力格式的角色');
      if (spec.kind === 'dreamer' && (!pool.includes(q.goodRole) || !pool.includes(q.evilRole) || !['t', 'o'].includes(type(q.goodRole)) || !['m', 'd'].includes(type(q.evilRole)))) throw Error('筑梦师需要一个善良角色和一个邪恶角色');
      if (spec.kind === 'statements' && (q.statements.length !== 2 || q.statements.some(s => !s.trim()))) throw Error('请填写两条声称得到的信息');
      if (spec.kind === 'question' && !q.question.trim()) throw Error('请填写玩家声称提出的问题');
      if (spec.kind === 'text' && !q.text.trim()) throw Error('请填写公开说法');
      if (q.guesses.length > 5 || q.guesses.some(g => !state.players.some(p => p.id === g.player) || !pool.includes(g.role))) throw Error('杂耍猜测需要最多五组有效的玩家与角色');
      return q;
    }
    function format(c, players) {
      const seat = id => `${players.find(p => p.id === id)?.seat || id}号`, ns = c.targets.map(seat).join('、'), spec = schema(c.ability);
      if (c.value === 'zero' && c.ability === 'librarian') return '没有外来者';
      if (spec.kind === 'pairRole') return `${c.targets.map(seat).join('或')}是${roleName(c.role)}`;
      if (spec.kind === 'targetRole') return `${ns}：${roleName(c.role)}`;
      if (spec.kind === 'dreamer') return `${ns}：${roleName(c.goodRole)}或${roleName(c.evilRole)}`;
      if (spec.kind === 'pair') return `${ns}之中有杀死我的恶魔`;
      if (spec.kind === 'triple') return `${ns}中恰好一人邪恶`;
      if (c.ability === 'chambermaid') return `${ns}中有${c.value}人因自己的能力醒来`;
      if (spec.kind === 'number') return `得到数字 ${c.value}${c.guesses?.length ? '\n对应猜测：' + c.guesses.map(g => `${seat(g.player)}为${roleName(g.role)}`).join('；') : ''}`;
      if (spec.kind === 'boolean') return `${ns ? `目标${ns}，` : ''}答案：${c.value === 'yes' ? '是' : '否'}`;
      if (spec.kind === 'question') return `问：${c.question}\n答：${{ yes: '是', no: '否', unknown: '不知道' }[c.value]}`;
      if (spec.kind === 'statements') return c.statements.map((s, i) => `${i + 1}. ${s}`).join('\n');
      if (spec.kind === 'role') return `选择${roleName(c.role)}的能力`;
      if (spec.kind === 'action') return `选择${ns}${c.text ? `；${c.text}` : ''}`;
      return c.text;
    }
    function project(state, { cutoff = Infinity, viewer = 'public' } = {}) {
      const { effective: es, raw } = eventsAt(state, cutoff), start = es.find(e => e.type === 'game_started');
      const players = (start?.payload.players || state.players || []).map(p => ({ id: p.id, seat: p.seat, alive: p.alive !== false }));
      const claims = [], roleClaims = {}, relations = new Map(), votes = [], nominations = [], deaths = [];
      const visible = q => !q.audience || q.audience === 'public' || (viewer !== 'public' && (q.speaker === viewer || q.audience.includes(viewer)));
      const end = es.at(-1), round = end?.round || state.round || 1, phase = end?.phase || state.phase || 'night';
      for (const e of es) {
        const q = e.payload || {};
        if (e.type === 'phase_changed' && q.to === 'day') for (const id of q.deaths || []) deaths.push({ player: id, round: e.round, phase: 'night', seq: e.seq });
        if (e.type === 'player_died' && e.phase !== 'night') deaths.push({ player: q.player, round: e.round, phase: e.phase, seq: e.seq });
        if (e.type === 'player_claimed' && visible(q)) roleClaims[q.speaker] = { role: q.claimedRole, seq: e.seq, round: e.round };
        if (e.type === 'information_claimed' && visible(q)) claims.push(cleanClaim(q, e));
        if (e.type === 'relationship_recorded') relations.set(`${q.from}:${q.to}`, { from: q.from, to: q.to, stance: q.stance, note: q.note || '', round: e.round, seq: e.seq });
        if (e.type === 'nomination_started') nominations.push({ actor: q.actor, target: q.target, seq: e.seq, round: e.round });
        if (e.type === 'vote_finished') votes.push({ target: q.target, actor: q.actor, total: q.total, threshold: q.threshold, round: e.round, seq: e.seq });
      }
      for (const p of players) p.alive = !deaths.some(d => d.player === p.id);
      if (viewer !== 'public') {
        const own = start?.payload.players.find(p => p.id === viewer);
        if (own) roleClaims[viewer] = { role: ['drunk','marionette'].includes(own.role) ? own.shown : own.role, seq: start.seq, private: true };
        // Identity notices are private facts; hidden character_changed records are not.
        for (const e of es.filter(e => e.type === 'information_delivered' && e.payload.recipient === viewer)) {
          const text = typeof e.payload.content === 'string' ? e.payload.content : '';
          const newRole = Object.keys(roles).find(r => text.includes(`你现在的角色是${roleName(r)}，`) || text.includes(`你的角色是${roleName(r)}。`));
          if (newRole) roleClaims[viewer] = { role: newRole, seq: e.seq, private: true };
        }
        claims.push(...delivered(state, cutoff).filter(c => c.speaker === viewer));
      }
      const superseded = new Set(claims.map(c => c.replaces).filter(Boolean)), dedup = new Map();
      const visibleBySeq = new Map(claims.map(c => [c.seq, c]));
      for (let c of claims) {
        if (superseded.has(c.seq)) continue;
        // Only collapse an unchanged quotation of a visible declaration. A reference cannot
        // expose a private source, and a changed quotation must remain visible as another claim.
        const seen = new Set([c.seq]);
        while (c.sourceClaimSeq && !seen.has(c.sourceClaimSeq)) {
          const original = visibleBySeq.get(c.sourceClaimSeq);
          if (!original || original.ability !== c.ability || original.aboutRound !== c.aboutRound || original.aboutPhase !== c.aboutPhase || format(original, players) !== format(c, players)) break;
          seen.add(original.seq); c = original;
        }
        // A repeated statement is not another independent witness. Current version of a report wins.
        const key = `${c.speaker}:${c.ability}:${c.aboutRound}:${c.aboutPhase}:${[...c.targets].sort().join(',')}`;
        const prior = dedup.get(key);
        if (!prior || (c.private && !prior.private) || (c.private === prior.private && c.seq >= prior.seq)) dedup.set(key, c);
      }
      const activeRelations = [...relations.values()].filter(r => r.stance !== 'clear' && players.some(p => p.id === r.from) && players.some(p => p.id === r.to));
      return { script: start?.payload.script || state.script || 'tb', players, roleClaims, claims: [...dedup.values()], allClaims: claims, relations: activeRelations, votes, nominations, deaths, round, phase, viewer, seq: end?.seq || 0, events: es.map(e => ({ seq: e.seq, round: e.round, phase: e.phase, type: e.type })), undoneMessages: raw.filter(e => e.type === 'information_delivered' && !es.includes(e)).length };
    }
    return { games, eventsAt, snapshot, schema, cleanClaim, fromChoice, delivered, validateClaim, format, project, roleName, infoRoles };
  }
  const api = { create };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.ClocktowerAnalysis = api;
})(globalThis);
