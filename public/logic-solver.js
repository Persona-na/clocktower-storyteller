/* Small dependency-free propositional solver. SAT/UNSAT/UNKNOWN are distinct.
 * A search limit never establishes a contradiction or eliminates a possibility. */
(function (root) {
  'use strict';
  class Formula {
    constructor() { this.names = ['']; this.clauses = []; this.memo = new Map(); this.primary = []; this.yes = this.variable('true'); this.add(this.yes); }
    variable(name, primary = false) { const id = this.names.length; this.names.push(name); if (primary) this.primary.push(id); return id; }
    add(...lits) {
      const c = [...new Set(lits)];
      if (c.some(l => c.includes(-l))) return;
      this.clauses.push(c);
    }
    and(lits) {
      const a = [...new Set(lits.filter(l => l !== this.yes))].sort((a, b) => a - b);
      if (a.includes(-this.yes) || a.some(l => a.includes(-l))) return -this.yes;
      if (!a.length) return this.yes;
      if (a.length === 1) return a[0];
      const key = a.join(','), prior = this.memo.get(key); if (prior) return prior;
      const v = this.variable('and'); this.memo.set(key, v);
      for (const l of a) this.add(-v, l);
      this.add(v, ...a.map(l => -l)); return v;
    }
    or(lits) { return -this.and(lits.map(l => -l)); }
    xor(a, b) { return this.and([this.or([a, b]), -this.and([a, b])]); }
    oneOf(lits) { this.add(...lits); this.atMostOne(lits); }
    atMostOne(lits) { for (let i = 0; i < lits.length; i++) for (let j = i + 1; j < lits.length; j++) this.add(-lits[i], -lits[j]); }
    equalCount(lits, n) {
      if (!Number.isInteger(n) || n < 0 || n > lits.length) return -this.yes;
      if (!lits.length) return n === 0 ? this.yes : -this.yes;
      // at[j] means at least j successes. Repeated literals deliberately count repeatedly.
      let at = [this.yes];
      for (const l of lits) {
        const next = [this.yes];
        for (let j = 1; j <= Math.min(at.length, n + 1); j++) next[j] = this.or([at[j] || -this.yes, this.and([l, at[j - 1]])]);
        at = next;
      }
      return this.and([at[n] || -this.yes, -(at[n + 1] || -this.yes)]);
    }
  }
  function solve(f, assumptions = [], { maxNodes = 25000, maxMs = 100 } = {}) {
    const size = f.names.length, values = new Int8Array(size), trail = [], watchers = Array.from({ length: size * 2 }, () => []);
    const watches = f.clauses.map(c => [0, c.length > 1 ? 1 : 0]);
    const index = l => Math.abs(l) * 2 + (l < 0 ? 1 : 0), val = l => values[Math.abs(l)] * Math.sign(l);
    let cursor = 0, nodes = 0, operations = 0, limited = false; const deadline = Date.now() + maxMs;
    const enqueue = l => { const v = val(l); if (v) return v > 0; values[Math.abs(l)] = Math.sign(l); trail.push(l); return true; };
    for (let i = 0; i < f.clauses.length; i++) {
      const c = f.clauses[i]; if (!c.length) return { status: 'unsat', nodes };
      watchers[index(c[0])].push(i);
      if (c.length > 1) watchers[index(c[1])].push(i);
      else if (!enqueue(c[0])) return { status: 'unsat', nodes };
    }
    for (const l of assumptions) if (!enqueue(l)) return { status: 'unsat', nodes };
    function propagate() {
      while (cursor < trail.length) {
        const falseLit = -trail[cursor++], list = watchers[index(falseLit)];
        for (let i = 0; i < list.length;) {
          if ((++operations & 2047) === 0 && Date.now() > deadline) { limited = true; return false; }
          const ci = list[i], c = f.clauses[ci], w = watches[ci];
          const side = c[w[0]] === falseLit ? 0 : 1, other = c[w[1 - side]];
          if (val(other) > 0) { i++; continue; }
          let found = -1;
          for (let k = 0; k < c.length; k++) if (k !== w[1 - side] && val(c[k]) >= 0) { found = k; break; }
          if (found >= 0) { w[side] = found; list[i] = list.at(-1); list.pop(); watchers[index(c[found])].push(ci); }
          else { if (!enqueue(other)) return false; i++; }
        }
      }
      return true;
    }
    function search() {
      if (++nodes > maxNodes || Date.now() > deadline) { limited = true; return false; }
      if (!propagate()) return false;
      let variable = 0;
      // Character choices first; their one-hot constraints propagate whole rows and columns.
      for (const v of f.primary) if (!values[v]) { variable = v; break; }
      if (!variable) for (const c of f.clauses) {
        if (c.some(l => val(l) > 0)) continue;
        variable = c.find(l => !val(l)) || 0; if (variable) break;
      }
      if (!variable) return true;
      const start = trail.length;
      for (const l of [variable, -variable]) {
        if (enqueue(l) && search()) return true;
        while (trail.length > start) values[Math.abs(trail.pop())] = 0;
        cursor = start;
        if (limited) return false;
      }
      return false;
    }
    const sat = search();
    return { status: sat ? 'sat' : limited ? 'unknown' : 'unsat', nodes, ...(sat ? { values: Array.from(values) } : {}) };
  }
  const api = { Formula, solve };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.ClocktowerLogic = api;
})(globalThis);
