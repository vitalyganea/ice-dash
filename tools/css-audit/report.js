// node report.js : cascade.json -> the findings
const fs = require('fs'), path = require('path');
const C = require('./cascade.json');
const RULES = require('./rules.json').rules.filter(r => r.kind === 'style');
const res = C.results;
const decls = res[0].dump.decls;              // [r, lh, v, imp, line, prop]
const agg = decls.map(() => ({ m: 0, w: 0, lost: {}, same: 0, diff: 0, states: {} }));
for (const R of res) for (const id in R.dump.acc) {
  const a = R.dump.acc[id], g = agg[id];
  g.m += a.m; g.w += a.w; g.same += a.same; g.diff += a.diff;
  for (const k in a.lost) g.lost[k] = (g.lost[k] || 0) + a.lost[k];
  for (const k in a.states) g.states[k] = 1;
}
const where = id => { const D = decls[id]; const r = RULES[D[0]]; return r.file.replace('css/', '') + ':' + D[4]; };
const selOf = id => RULES[decls[id][0]].sel;
// source declarations: (rule, line, prop) -> longhand ids
const src = {};
decls.forEach((D, id) => { const k = D[0] + '|' + D[4] + '|' + D[5]; (src[k] = src[k] || []).push(id); });
const out = { neverMatchedRules: [], deadConflict: [], deadSame: [], stateDead: [], invalid: res[0].dump.invalid, badSel: res[0].dump.badSel };
// rules never matched anywhere
const ruleIds = {}; decls.forEach((D, id) => (ruleIds[D[0]] = ruleIds[D[0]] || []).push(id));
for (const ri in ruleIds) if (ruleIds[ri].every(id => agg[id].m === 0)) out.neverMatchedRules.push(RULES[ri].file.replace('css/', '') + ':' + RULES[ri].line + '  ' + RULES[ri].sel.slice(0, 110) + (RULES[ri].ctx.length ? '   [' + RULES[ri].ctx.join(' ') + ']' : ''));
for (const k in src) {
  const ids = src[k];
  if (!ids.every(id => agg[id].m > 0 && agg[id].w === 0)) continue;
  const D = decls[ids[0]];
  const lost = {}; ids.forEach(id => { for (const w in agg[id].lost) lost[w] = (lost[w] || 0) + agg[id].lost[w]; });
  const top = Object.keys(lost).sort((a, b) => lost[b] - lost[a])[0];
  const same = ids.every(id => agg[id].diff === 0);
  const sel = selOf(ids[0]);
  const item = { at: where(ids[0]), sel: sel.slice(0, 90), prop: D[5], val: D[2], by: top === 'inline' ? 'inline style (js)' : where(+top) + '  ' + selOf(+top).slice(0, 80) + '  {' + decls[+top][1] + ':' + decls[+top][2] + '}' };
  if (/:(hover|active|focus)/.test(sel)) out.stateDead.push(item);
  else if (same) out.deadSame.push(item); else out.deadConflict.push(item);
}
fs.writeFileSync(path.join(__dirname, 'report.json'), JSON.stringify(out, null, 1));
console.log('runs', res.map(r => r.save + '/' + r.vp).join(' '));
console.log('invalid declarations', out.invalid.length); out.invalid.forEach(x => console.log('  ' + x.at + '  ' + x.sel + '  { ' + x.prop + ': ' + x.value + ' }'));
console.log('bad selectors', out.badSel.length); out.badSel.forEach(x => console.log('  ' + x.at + '  ' + x.sel));
console.log('rules that matched nothing', out.neverMatchedRules.length);
console.log('state (hover/active/focus) declarations that never show', out.stateDead.length); out.stateDead.forEach(x => console.log('  ' + x.at + '  ' + x.sel + ' { ' + x.prop + ': ' + x.val + ' }\n      beaten by ' + x.by));
console.log('declarations always beaten, with another value', out.deadConflict.length);
console.log('declarations always beaten, by the same value', out.deadSame.length);
console.log('page errors', C.errors.length); C.errors.slice(0, 20).forEach(e => console.log('  ' + e));
