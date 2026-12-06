/* Public-claim consistency, not suspicion scoring. All conclusions are conditional on
 * fixed characters/alignments over the selected information period. Hidden game state
 * is used only AFTER reasoning, to label which affected declarations belong to evil. */
(function (root) {
  'use strict';
  const Logic = typeof module !== 'undefined' && module.exports ? require('./logic-solver.js') : root.ClocktowerLogic;
  function create({ roles, scripts, counts, setupCounts, discussion }) {
    const clone = x => JSON.parse(JSON.stringify(x)), roleName = r => roles[r]?.[0] || r, type = r => roles[r]?.[1];
    const uniq = a => [...new Set(a)], key = ids => [...ids].sort().join('|');
    function compile(state, { cutoff = Infinity, viewer = 'public' } = {}) {
      const p = discussion.project(state, { cutoff, viewer }), es = discussion.eventsAt(state, cutoff).effective;
      const f = new Logic.Formula(), yes = f.yes, no = -yes, pool = scripts[p.script].roles, ps = p.players, n = ps.length;
      const slot = id => ps.findIndex(p => p.id === id), seat = id => `${ps[slot(id)]?.seat || id}号`, cats = ['t', 'o', 'm', 'd'];
      const ch = ps.map(p => Object.fromEntries(pool.map(r => [r, f.variable(`${p.id}:${r}`, true)])));
      const role = (i, r) => ch[i]?.[r] || no, cat = ps.map((_, i) => Object.fromEntries(cats.map(t => [t, f.or(pool.filter(r => type(r) === t).map(r => role(i, r)))])));
      const evil = cat.map(c => f.or([c.m, c.d])), present = r => f.or(ps.map((_, i) => role(i, r)));
      for (const row of ch) f.oneOf(Object.values(row));
      for (const r of pool) f.atMostOne(ps.map((_, i) => role(i, r)));
      if (counts[n]) {
        for (const d of pool.filter(r => type(r) === 'd')) for (const baron of pool.includes('baron') ? [false, true] : [false]) {
          const scenario = f.and([present(d), ...(pool.includes('baron') ? [baron ? present('baron') : -present('baron')] : [])]);
          const expected = setupCounts(n, d, baron, p.script);
          cats.forEach((t, j) => f.add(-scenario, f.equalCount(cat.map(c => c[t]), expected[j])));
        }
        f.add(f.equalCount(cat.map(c => c.d), 1));
      }
      const relaxed = f.variable('allow-rule-interference'), groups = [], unsupported = [], partial = [], info = [];
      const deathAt = (id, round, phase = 'night') => p.deaths.find(d => d.player === id && (d.round < round || (d.round === round && (d.phase === 'night' || phase === 'day'))));
      const alive = (i, c) => !deathAt(ps[i].id, c.aboutRound, c.aboutPhase);
      const time = c => `${c.aboutRound}:${c.aboutPhase}`, maxRound = Math.max(1, p.round, ...p.claims.map(c => c.aboutRound));
      const token = ps.map((_, i) => {
        if (!pool.includes('drunk')) return {};
        const out = Object.fromEntries(pool.filter(r => type(r) === 't').map(r => [r, f.variable(`drunk-token:${i}:${r}`)]));
        f.oneOf(Object.values(out));
        for (const [r, v] of Object.entries(out)) f.add(-role(i, 'drunk'), -v, -present(r));
        return out;
      });
      const puppetToken=ps.map((_,i)=>{
        if(!pool.includes('marionette'))return {};
        const out=Object.fromEntries(pool.filter(r=>['t','o'].includes(type(r))&&r!=='drunk').map(r=>[r,f.variable(`puppet-token:${i}:${r}`)]));f.oneOf(Object.values(out));
        f.add(-role(i,'marionette'),f.or([cat[(i+1)%n].d,cat[(i+n-1)%n].d]));
        for(const [r,v]of Object.entries(out)){
          f.add(-role(i,'marionette'),-v,-present(r));
          for(let j=0;j<n;j++)if(token[j]?.[r])f.add(-role(i,'marionette'),-v,-role(j,'drunk'),-token[j][r]);
        }return out;
      });
      const gain = ps.map((_, i) => {
        if (p.script !== 'sv') return {};
        const out = Object.fromEntries(pool.filter(r => ['t', 'o'].includes(type(r)) && r !== 'philosopher').map(r => [r, f.variable(`gain:${i}:${r}`)]));
        f.atMostOne(Object.values(out)); return out;
      });
      const gainNight = ps.map((_, i) => { if (p.script !== 'sv') return []; const a = Array.from({ length: maxRound }, (_, r) => f.variable(`gain-night:${i}:${r + 1}`)); f.oneOf(a); return a; });
      const gained = (i, r, c) => f.and([role(i, 'philosopher'), gain[i]?.[r] || no, f.or(gainNight[i].slice(0, c.aboutRound))]);
      const native = (i, r, c) => f.or([role(i, r), gained(i, r, c)]);
      const apparent = (i, r, c) => f.or([native(i, r, c), f.and([role(i, 'drunk'), token[i]?.[r] || no]),f.and([role(i,'marionette'),puppetToken[i]?.[r]||no])]);
      const poisonTargets = new Map(), basicMemo = new Map(), impMemo = new Map(), effectFacts = [];
      const sweetheartTarget = ps.map((_, i) => f.variable('sweetheart-target:' + i)); f.atMostOne(sweetheartTarget);
      // The selected target persists after the death. Activation is conservative when the
      // Sweetheart's sobriety at the moment of death cannot be reconstructed publicly.
      const sweetheartTriggered = ps.map((_, i) => f.variable('sweetheart-triggered:' + i));
      for (let i = 0; i < n; i++) f.add(-sweetheartTriggered[i], role(i, 'sweetheart'));
      const poisonTarget = round => {
        if (!poisonTargets.has(round)) { const a = ps.map((_, i) => f.variable(`poison:${round}:${i}`)); f.atMostOne(a); poisonTargets.set(round, a); }
        return poisonTargets.get(round);
      };
      const nearest = (source, target, direction) => {
        if (source === target) return no;
        const between = [];
        for (let k = 1; k < n; k++) { const i = (source + direction * k + n * 2) % n; if (i === target) return f.and([cat[target].t, ...between.map(i => -cat[i].t)]); between.push(i); }
        return no;
      };
      const retained = ps.map((q, i) => {
        const d = p.deaths.find(d => d.player === q.id && d.phase === 'night' && d.round > 1);
        if (!d) return { bit: no, sides: [no, no], death: null };
        const bit = f.variable('vigor-retained:' + i), sides = [f.variable('vigor-side0:' + i), f.variable('vigor-side1:' + i)];
        f.add(-bit, cat[i].m); f.atMostOne(sides); f.add(-bit, ...sides);
        return { bit, sides, death: d };
      });
      for (const round of uniq(retained.filter(r => r.death).map(r => r.death.round))) f.atMostOne(retained.filter(r => r.death?.round === round).map(r => r.bit));
      function basic(i, c) {
        const k = `${i}:${time(c)}`; if (basicMemo.has(k)) return basicMemo.get(k);
        const sources = [];
        if (p.script !== 'sv') {
          sources.push(role(i, 'drunk'),role(i,'marionette'));
          const poisoned = f.and([f.or(ps.map((_, j) => alive(j, c) ? role(j, 'poisoner') : no)), poisonTarget(c.aboutRound)[i]]);
          sources.push(poisoned); effectFacts.push({ lit: poisoned, player: ps[i].id, round: c.aboutRound, phase: c.aboutPhase, reason: '投毒者本轮选择了此玩家（同轮共用一个目标）' });
        } else {
          const sweet = f.and([sweetheartTarget[i], f.or(ps.map((_, j) => deathAt(ps[j].id, c.aboutRound, c.aboutPhase) ? sweetheartTriggered[j] : no))]);
          sources.push(sweet); effectFacts.push({ lit: sweet, player: ps[i].id, round: c.aboutRound, phase: c.aboutPhase, reason: '已死亡心上人造成的持续醉酒' });
          // A target marker alone is not drunkenness before the Sweetheart dies.
          const nodashii = f.or(ps.map((_, j) => {
            if (!alive(j, c)) return no;
            const demonDrunk = f.and([sweetheartTarget[j], f.or(ps.map((_, k) => deathAt(ps[k].id, c.aboutRound, c.aboutPhase) ? sweetheartTriggered[k] : no))]);
            return f.and([role(j, 'nodashii'), -demonDrunk, f.or([nearest(j, i, -1), nearest(j, i, 1)])]);
          }));
          sources.push(nodashii); effectFacts.push({ lit: nodashii, player: ps[i].id, round: c.aboutRound, phase: c.aboutPhase, reason: '诺达鲺的最近镇民中毒（跳过外来者和邪恶角色，包含死者）' });
          const vig = f.and([f.or(ps.map((_, j) => alive(j, c) ? f.and([role(j, 'vigormortis'), -f.and([sweetheartTarget[j], f.or(ps.map((_, k) => deathAt(ps[k].id, c.aboutRound, c.aboutPhase) ? sweetheartTriggered[k] : no))])]) : no)), f.or(retained.map((r, j) => r.death && deathAt(ps[j].id, c.aboutRound, c.aboutPhase) ? f.and([r.bit, f.or([f.and([r.sides[0], nearest(j, i, -1)]), f.and([r.sides[1], nearest(j, i, 1)])])]) : no))]);
          sources.push(vig); effectFacts.push({ lit: vig, player: ps[i].id, round: c.aboutRound, phase: c.aboutPhase, reason: '亡骨魔保留死亡爪牙的一侧最近镇民中毒' });
        }
        const v = f.or(sources); basicMemo.set(k, v); return v;
      }
      function impaired(i, c) {
        const k = `${i}:${time(c)}`; if (impMemo.has(k)) return impMemo.get(k);
        const phil = p.script === 'sv' ? f.or(ps.map((_, j) => j !== i && alive(j, c) ? f.and([role(j, 'philosopher'), -basic(j, c), f.or(pool.filter(r => ['t', 'o'].includes(type(r)) && r !== 'philosopher').map(r => f.and([role(i, r), gained(j, r, c)])))]) : no)) : no;
        if (p.script === 'sv') effectFacts.push({ lit: phil, player: ps[i].id, round: c.aboutRound, phase: c.aboutPhase, reason: '存活且未醉毒的哲学家获得其能力，使原角色醉酒' });
        const v = f.or([basic(i, c), phil]); impMemo.set(k, v); return v;
      }
      const vortox = c => f.or(ps.map((_, i) => alive(i, c) ? f.and([role(i, 'vortox'), -basic(i, c)]) : no));
      const regRole = (i, r, c) => f.or([role(i, r), f.and([-impaired(i, c), f.or([['t', 'o'].includes(type(r)) ? role(i, 'spy') : no, ['m', 'd'].includes(type(r)) ? role(i, 'recluse') : no])])]);
      const registered = new Map();
      function regEvil(i, c) {
        const k = `${c.seq}:${i}`; if (registered.has(k)) return registered.get(k);
        const optional = f.variable('registration:' + k);
        const spy = f.and([role(i, 'spy'), -impaired(i, c), optional]), recluse = f.and([role(i, 'recluse'), -impaired(i, c), optional]);
        const v = f.or([f.and([evil[i], -spy]), recluse]); registered.set(k, v); return v;
      }
      const red = ps.map((_, i) => f.variable('red-herring:' + i)); f.oneOf(red); red.forEach((v, i) => f.add(-v, -evil[i]));
      const abnormal = new Map();
      const ab = round => { if (!abnormal.has(round)) abnormal.set(round, ps.map((_, i) => f.variable(`abnormal:${round}:${i}`))); return abnormal.get(round); };
      const cleanText = s => String(s || '').replace(/[\s，,。？?！!]/g, '').replace(/是不是|是否是|是否为/g, '是');
      function proposition(text, c) {
        let s = cleanText(text), m = s.match(/^(\d+)号(不是|是)(.+)$/);
        if (m) {
          const i = ps.findIndex(p => p.seat === Number(m[1])); if (i < 0) return null;
          const name = m[3], r = pool.find(r => roleName(r) === name);
          let pred = ['善良', '善良阵营', '好人'].includes(name) ? -evil[i] : ['邪恶', '邪恶阵营', '坏人'].includes(name) ? evil[i] : name === '恶魔' ? cat[i].d : name === '爪牙' ? cat[i].m : name === '镇民' ? cat[i].t : name === '外来者' ? cat[i].o : r ? role(i, r) : null;
          return pred === null ? null : m[2] === '不是' ? -pred : pred;
        }
        m = s.match(/^(\d+)号(?:与|和|、)(\d+)号(不同|同)阵营$/);
        if (m) { const a = ps.findIndex(p => p.seat === +m[1]), b = ps.findIndex(p => p.seat === +m[2]); if (a >= 0 && b >= 0) return (m[3] === '同' ? -1 : 1) * f.xor(evil[a], evil[b]); }
        if (/^(1[+＋]1[=＝]2|一加一等于二)$/.test(s)) return yes;
        return null;
      }
      function predicate(c) {
        const i = slot(c.speaker), ids = c.targets.map(slot), r = c.ability, number = Number(c.value);
        // Do not turn unmodelled inheritance into a false contradiction.
        if(pool.includes('cannibal')&&(p.roleClaims[c.speaker]?.role==='cannibal'||es.some(e=>e.type==='player_executed'&&(e.round<c.aboutRound||(e.round===c.aboutRound&&c.aboutPhase==='day')))))return null;
        if(r==='noble'&&ids.length===3)return f.equalCount(ids.map(j=>regEvil(j,c)),1);
        if(r==='chambermaid'&&ids.length===2){
          const order=scripts[p.script][c.aboutRound===1?'first':'other'];
          const awake=j=>f.or(order.filter(x=>pool.includes(x)&&!['sage','raven','marionette'].includes(x)).map(x=>apparent(j,x,c)));
          return ids.every(j=>alive(j,c))?f.equalCount(ids.map(awake),number):no;
        }
        if (i < 0 || ids.some(i => i < 0)) return null;
        if (['washerwoman', 'librarian', 'investigator'].includes(r)) {
          if (r === 'librarian' && c.value === 'zero') return -f.or(ps.map((_, j) => f.and([cat[j].o, -f.and([role(j, 'recluse'), -impaired(j, c)])])));
          return f.or(ids.map(j => regRole(j, c.role, c)));
        }
        if (['undertaker', 'raven'].includes(r) && ids.length === 1) return regRole(ids[0], c.role, c);
        if (r === 'dreamer' && ids.length === 1) return f.or([role(ids[0], c.goodRole), role(ids[0], c.evilRole)]);
        if (r === 'fortune' && ids.length === 2) {
          const result = f.or(ids.map(j => f.or([cat[j].d, red[j], f.and([role(j, 'recluse'), -impaired(j, c), f.variable(`fortune-recluse:${c.seq}:${j}`)])])));
          return c.value === 'yes' ? result : -result;
        }
        if (r === 'empath') {
          const ns = [-1, 1].map(dir => { for (let k = 1; k < n; k++) { const j = (i + dir * k + n * 2) % n; if (alive(j, c)) return j; } return -1; }).filter(j => j >= 0);
          if (ns.length !== 2) return null;
          return f.equalCount(ns.map(j => regEvil(j, c)), number);
        }
        if (r === 'chef') return f.equalCount(ps.map((_, j) => f.and([regEvil(j, c), regEvil((j + 1) % n, c)])), number);
        if (r === 'clockmaker') {
          const at = [], below = [];
          for (let j = 0; j < n; j++) for (let k = 0; k < n; k++) if (j !== k) { const d = Math.min(Math.abs(j - k), n - Math.abs(j - k)), pair = f.and([cat[j].d, cat[k].m]); if (d === number) at.push(pair); if (d < number) below.push(pair); }
          return f.and([f.or(at), -f.or(below)]);
        }
        if (r === 'seamstress' && ids.length === 2) return (c.value === 'yes' ? -1 : 1) * f.xor(evil[ids[0]], evil[ids[1]]);
        if (r === 'oracle') return f.equalCount(ps.filter((_, j) => !alive(j, c)).map(q => evil[slot(q.id)]), number);
        if (r === 'flowergirl' || r === 'towncrier') {
          const events = es.filter(e => e.round === c.aboutRound - 1 && e.phase === 'day');
          const people = r === 'towncrier' ? events.filter(e => e.type === 'nomination_started').map(e => e.payload.actor) : events.filter(e => e.type === 'vote_recorded' && e.payload.yes).map(e => e.payload.player).concat(events.filter(e => e.type === 'vote_finished').flatMap(e => (e.payload.votes || []).filter(v => v.yes).map(v => v.player)));
          if (!events.some(e => e.type === 'phase_changed')) return null;
          const result = f.or(uniq(people).map(slot).filter(j => j >= 0).map(j => cat[j][r === 'flowergirl' ? 'd' : 'm']));
          return c.value === 'yes' ? result : -result;
        }
        if (r === 'sage') return f.or(ids.map(j => cat[j].d));
        if (r === 'juggler') {
          let guesses = c.guesses;
          if (!guesses.length) guesses = [...es].reverse().find(e => e.type === 'juggle_declared' && e.payload.actor === c.speaker && e.round === c.aboutRound - 1)?.payload.guesses;
          if (!guesses) return null;
          return f.equalCount(guesses.map(g => role(slot(g.player), g.role)), number);
        }
        if (r === 'mathematician') { partial.push({ seq: c.seq, reason: '数学家用已声明的错误结果建立异常下界；未记录的能力异常仍可存在，不把醉毒直接算成异常。' }); return f.equalCount(ab(c.aboutRound).filter((_, j) => j !== i), number); }
        if (r === 'artist' && ['yes', 'no'].includes(c.value)) { const a = proposition(c.question, c); return a === null ? null : c.value === 'yes' ? a : -a; }
        if (r === 'savant') {
          const props = c.statements.map(s => proposition(s, c));
          if (props.length !== 2 || props.some(v => v === null)) return null;
          return { normal: f.xor(props[0], props[1]), falseInfo: f.and(props.map(v => -v)) };
        }
        return null;
      }
      function addGroup(g, condition) { g.switch = f.variable(g.id); f.add(-g.switch, condition); groups.push(g); return g; }
      for (const [id, c] of Object.entries(p.roleClaims)) {
        const i = slot(id); if (i < 0 || !pool.includes(c.role)) continue;
        const condition = f.or([role(i, c.role), f.and([role(i, 'drunk'), token[i]?.[c.role] || no]),f.and([role(i,'marionette'),puppetToken[i]?.[c.role]||no])]);
        addGroup({ id: 'R' + c.seq + ':' + id, kind: 'identity', speaker: id, seq: c.seq, role: c.role, subjects: [id], label: `${seat(id)}宣称${roleName(c.role)}` }, condition);
      }
      for (const c of p.claims) {
        const pred = predicate(c), label = `${seat(c.speaker)} · ${roleName(c.ability)} · 第${c.aboutRound}${c.aboutPhase === 'day' ? '天' : '夜'}：${discussion.format(c, ps)}`;
        if (pred === null) { unsupported.push({ seq: c.seq, speaker: c.speaker, label, reason: pool.includes('cannibal') ? '食人族的继承与后续识别尚未纳入动态求解；处决后的信息保留记录、待人工复核，不据此报告矛盾。' : c.ability === 'juggler' ? '缺少对应的具体猜测，未建立正确组数约束。' : ['flowergirl', 'towncrier'].includes(c.ability) ? '缺少前一日完整阶段记录，不能把未记录的投票或提名当作没有发生。' : '行动或自由文本尚未转换为可验证命题，不参与排除。' }); continue; }
        const i = slot(c.speaker), normal = typeof pred === 'object' ? pred.normal : pred, falseInfo = typeof pred === 'object' ? pred.falseInfo : -pred, imp = impaired(i, c), vortex = vortox(c);
        const strict = f.and([native(i, c.ability, c), -imp, -vortex, normal]);
        const rules = f.and([apparent(i, c.ability, c), f.or([-vortex, falseInfo]), f.or([vortex, imp, normal])]);
        const g = addGroup({ id: 'I' + c.seq, kind: 'information', speaker: c.speaker, seq: c.seq, round: c.aboutRound, phase: c.aboutPhase, ability: c.ability, subjects: uniq([c.speaker, ...c.targets]), label, claim: c }, f.or([f.and([-relaxed, strict]), f.and([relaxed, rules])]));
        info.push({ group: g, normal, imp, vortex, i });
        if (p.script === 'sv' && c.ability !== 'mathematician') f.add(-g.switch, normal, ab(c.aboutPhase === 'day' ? c.aboutRound + 1 : c.aboutRound)[i]);
      }
      // Receiving two different answers to separate one-use actions or two target selections
      // in one wake cannot be explained solely by poisoning; it also needs a changed account.
      for (let a = 0; a < info.length; a++) for (let b = a + 1; b < info.length; b++) {
        const x = info[a].group, y = info[b].group;
        if (x.speaker !== y.speaker || x.ability !== y.ability) continue;
        if (['artist', 'seamstress', 'washerwoman', 'librarian', 'investigator', 'chef', 'clockmaker', 'noble', 'sage', 'raven'].includes(x.ability) || (x.round === y.round && x.phase === y.phase)) f.add(-x.switch, -y.switch);
      }
      const groupById = new Map(groups.map(g => [g.id, g])), cache = new Map(), satWitnesses = [];
      function query(ids, allowInterference = false, limit = {}) {
        const k = (allowInterference ? 'R:' : 'N:') + key(ids); if (cache.has(k)) return cache.get(k);
        const active = new Set(ids), assumptions = [allowInterference ? relaxed : -relaxed, ...groups.map(g => active.has(g.id) ? g.switch : -g.switch)];
        // Dropping a claim cannot invalidate a witness to a larger consistent set.
        // Recheck every clause after disabling selectors, so certificate reuse is explicit.
        for (const prior of satWitnesses) if (prior.allowInterference === allowInterference && ids.every(id => prior.active.has(id))) {
          const values = [...prior.answer.values];
          for (const g of groups) values[g.switch] = active.has(g.id) ? 1 : -1;
          if (f.clauses.every(c => c.some(l => values[Math.abs(l)] * Math.sign(l) > 0))) {
            const answer = { status: 'sat', nodes: 0, values }; cache.set(k, answer); return answer;
          }
        }
        const answer = Logic.solve(f, assumptions, limit);
        if (answer.status !== 'unknown') cache.set(k, answer);
        if (answer.status === 'sat') satWitnesses.push({ active, allowInterference, answer });
        return answer;
      }
      function witness(answer, ids) {
        if (answer.status !== 'sat') return null;
        const on = l => answer.values[Math.abs(l)] * Math.sign(l) > 0, active = new Set(ids), explanations = [];
        for (const x of info.filter(x => active.has(x.group.id))) {
          const c = x.group.claim;
          if (on(x.vortex)) explanations.push(`${seat(c.speaker)}第${c.aboutRound}${c.aboutPhase === 'day' ? '天' : '夜'}的信息按涡流解释，命题必须为假。`);
          else if(on(role(x.i,'marionette')))explanations.push(`${seat(c.speaker)}可能是自认${roleName(c.ability)}的提线木偶；相邻座位必须有恶魔。`);
          else if (on(role(x.i, 'drunk'))) explanations.push(`${seat(c.speaker)}实际为酒鬼、看到${roleName(c.ability)}，其消息可真可假。`);
          for (const e of effectFacts.filter(e => e.player === c.speaker && e.round === c.aboutRound && e.phase === c.aboutPhase && on(e.lit))) explanations.push(`${seat(e.player)}第${e.round}${e.phase === 'day' ? '天' : '夜'}：${e.reason}。`);
        }
        return { players: ps.map((p, i) => ({ id: p.id, seat: p.seat, role: pool.find(r => on(role(i, r))) })), explanations: uniq(explanations), hypothetical: true };
      }
      return { projection: p, groups, groupById, query, witness, unsupported, partial, formula: f };
    }
    function searchConflicts(model, { required = null, maxCores = 8, maxChecks = 100, maxMs = 1200 } = {}) {
      const all = model.groups.map(g => g.id), deadline = Date.now() + maxMs, cores = [], seenCores = new Set(), visited = new Set();
      let checks = 0, unknown = 0, truncated = false;
      const ask = (ids, relax = false) => {
        if (++checks > maxChecks || Date.now() >= deadline) { truncated = true; return { status: 'unknown' }; }
        const r = model.query(ids, relax, { maxMs: Math.max(1, Math.min(65, deadline - Date.now())), maxNodes: 18000 });
        if (r.status === 'unknown') unknown++; return r;
      };
      const subset = (a, b) => a.every(id => b.includes(id));
      function minimise(ids) {
        let current = [...ids], minimal = true;
        for (const id of ids) {
          if (id === required || !current.includes(id)) continue;
          const next = current.filter(x => x !== id), r = ask(next);
          if (r.status === 'unsat') current = next; else if (r.status === 'unknown') minimal = false;
        }
        return { ids: current, minimal };
      }
      function record(core) {
        const signature = key(core.ids); if (seenCores.has(signature)) return;
        seenCores.add(signature);
        if (required) {
          const before = ask(core.ids.filter(id => id !== required));
          if (before.status !== 'sat') return;
        }
        const relaxed = ask(core.ids, true), members = core.ids.map(id => model.groupById.get(id));
        cores.push({ id: signature, members, minimal: core.minimal, status: relaxed.status === 'sat' ? 'explainable' : relaxed.status === 'unsat' ? 'incompatible' : 'unknown', alternative: model.witness(relaxed, core.ids), newConflict: !!required });
      }
      // Targeted checks first: make direct contradictions visible even when the full town's
      // identity claims already exceed the number of good characters.
      if (required) {
        const newGroup = model.groupById.get(required);
        const others = model.groups.filter(g => g.id !== required).sort((a, b) => Number(b.subjects.some(s => newGroup.subjects.includes(s))) - Number(a.subjects.some(s => newGroup.subjects.includes(s))));
        for (const g of others.slice(0, 18)) {
          const ids = [required, g.id]; if (ask(ids).status === 'unsat') record(minimise(ids));
          if (cores.length >= maxCores || truncated) break;
        }
      } else {
        const pairs = [];
        for (let a = 0; a < model.groups.length; a++) for (let b = a + 1; b < model.groups.length; b++) {
          const x = model.groups[a], y = model.groups[b];
          if ((x.kind === 'information' || y.kind === 'information') && x.subjects.some(s => y.subjects.includes(s))) pairs.push([x.id, y.id]);
        }
        for (const ids of pairs.slice(0, 24)) {
          if (ask(ids).status === 'unsat') record(minimise(ids));
          if (cores.length >= maxCores || truncated) break;
        }
      }
      const queue = [all];
      let fullStatus = 'unknown';
      while (queue.length && cores.length < maxCores && !truncated) {
        const ids = queue.shift(), signature = key(ids); if (visited.has(signature)) continue; visited.add(signature);
        const old = cores.find(c => subset(c.members.map(g => g.id), ids));
        if (old) { for (const g of old.members) if (g.id !== required) queue.push(ids.filter(id => id !== g.id)); continue; }
        const answer = ask(ids); if (ids.length === all.length) fullStatus = answer.status;
        if (answer.status !== 'unsat') continue;
        const core = minimise(ids); record(core);
        for (const id of core.ids) if (id !== required) queue.push(ids.filter(x => x !== id));
      }
      if (queue.length || checks > maxChecks || unknown) truncated = true;
      cores.sort((a, b) => a.members.length - b.members.length);
      return { cores, fullStatus, checks, unknown, truncated, exhaustive: !truncated };
    }
    function analyse(state, options = {}) {
      const model = compile(state, options), result = searchConflicts(model, options);
      return { model: 'public-conflicts-v2', projection: model.projection, groups: model.groups.map(({ switch: _, ...g }) => g), conflicts: result.cores, search: { status: result.fullStatus, checks: result.checks, unknown: result.unknown, truncated: result.truncated }, unsupported: model.unsupported, partial: model.partial,
        assumptions: ['只检验列出的公开说法能否同时成立，不预设全场诚实，也不由冲突认定某一人说谎。', '当前求解按所涉及时段内角色与阵营未变化、标准开局配置处理；角色变化需要另行解释。', '正常解释要求消息真实转述且能力正常；再尝试共享的酒鬼、投毒、错误识别、干扰项及梦殒信息干扰。', '梦殒的心上人触发、亡骨魔杀爪牙与数学家未知行动采用保守约束；找到的解释是示例，尚非完整对局历史证明。'],
        caveats: ['Pies Baking 的食人族继承未纳入动态求解；处决后暂只核对身份与首夜信息，后续信息保留待复核。', '未展开小恶魔传位、猩红女郎继任、舞蛇人、方古跳转、麻脸巫婆和理发师的动态角色/阵营历史；相应情况下不能把静态冲突当作绝对矛盾。', '猎人、贞洁者、女巫等行动结果与死亡原因尚未建立完整约束；信息相容不代表完整行动历史可行。', '未记录的私聊和无法结构化的自由信息不参与排除。搜索达到上限时只报告已证明的冲突。'] };
    }
    function preview(state, claim, options = {}) {
      const s = clone(state); claim = discussion.cleanClaim(claim);
      let seq = Math.max(s.seq || 0, ...(s.events || []).map(e => e.seq)), warnings = [];
      if (s.phase === 'night') {
        const deaths = discussion.eventsAt(s).effective.filter(e => e.round === s.round && e.phase === 'night' && e.type === 'player_died').map(e => e.payload.player);
        s.phase = 'day'; s.events.push({ seq: ++seq, round: s.round, phase: 'day', type: 'phase_changed', payload: { to: 'day', deaths } });
        warnings.push('按黎明后原样公开比较，计入已发生的死亡，假设本夜此后没有额外死亡。');
      }
      if (claim.ability === 'undertaker' && !claim.targets.length) {
        const e = [...discussion.eventsAt(s).effective].reverse().find(e => e.type === 'player_executed' && e.round === s.round - 1); if (e) claim.targets = [e.payload.player];
      }
      const oldRole = discussion.project(s).roleClaims[claim.speaker]?.role;
      if (oldRole && oldRole !== claim.ability && oldRole !== 'philosopher') warnings.push('接收者此前宣称的身份与该能力不同；预演保留原身份，检查原样公开后是否冲突。');
      const baseline = compile(s);
      const added = { seq: ++seq, round: s.round, phase: s.phase, type: 'information_claimed', payload: { ...claim, audience: 'public' } }; s.events.push(added); s.seq = seq;
      const model = compile(s), required = 'I' + added.seq;
      if (!model.groupById.has(required)) return { conflicts: [], affectedEvil: [], unsupported: true, warnings: [...warnings, '这条信息尚未转换为逻辑约束，不能判断是否打破既有说法。'], search: { truncated: true }, noSharingChange: true };
      const search = searchConflicts(model, { required, maxCores: 4, maxChecks: 65, maxMs: 240, ...options });
      // A new minimal core can merely repeat a previous night's contradiction. Prove
      // that equivalence where possible; an exhausted novelty search is not "new".
      const priorDeadline = Date.now() + 120;
      let priorChecks = 0;
      const priorAsk = ids => ++priorChecks > 30 || Date.now() >= priorDeadline ? { status: 'unknown' } : baseline.query(ids, false, { maxMs: Math.max(1, Math.min(30, priorDeadline - Date.now())), maxNodes: 10000 });
      const priorAll = search.cores.length ? priorAsk(baseline.groups.map(g => g.id)) : { status: 'unknown' };
      for (const c of search.cores) {
        c.novelty = priorAll.status === 'sat' ? 'new' : 'unconfirmed';
        c.newConflict = c.novelty === 'new';
        if (c.newConflict) continue;
        const others = c.members.filter(g => g.id !== required), ids = others.map(g => g.id);
        if (!ids.length || ids.some(id => !baseline.groupById.has(id))) continue;
        const candidates = baseline.groups.filter(g => !ids.includes(g.id)).sort((a, b) => Number(b.speaker === claim.speaker && b.ability === claim.ability) - Number(a.speaker === claim.speaker && a.ability === claim.ability));
        for (const g of candidates) {
          const previous = [...ids, g.id];
          if (priorAsk(previous).status !== 'unsat') continue;
          // Every shared member must be essential. An unrelated pre-existing false
          // statement cannot make this new conflict appear to be a repetition.
          if (previous.every(id => priorAsk(previous.filter(x => x !== id)).status === 'sat')) {
            c.novelty = 'repeated'; c.priorMembers = previous.map(id => baseline.groupById.get(id)); break;
          }
        }
      }
      const actual = discussion.snapshot(state), affectedEvil = uniq(search.cores.flatMap(c => c.members.filter(g => g.id !== required).map(g => g.speaker))).filter(id => actual.players.some(p => p.id === id && p.alignment === 'evil')).map(id => ({ id, seat: actual.players.find(p => p.id === id).seat }));
      return { conflicts: search.cores, affectedEvil, unsupported: false, warnings, search: { truncated: search.truncated, unknown: search.unknown, checks: search.checks, priorChecks }, noSharingChange: true };
    }
    return { compile, searchConflicts, analyse, preview };
  }
  const api = { create };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.ClocktowerConflicts = api;
})(globalThis);
