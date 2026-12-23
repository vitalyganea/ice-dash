// node definitive.js : declarations that can never take effect, whatever the screen or state:
// a later rule with the very same selector, whose @media holds whenever this one's does,
// sets the same property (or a shorthand over it).
const fs = require('fs'), path = require('path');
const { rules } = require('./rules.json');
const style = rules.filter(r => r.kind === 'style');
function normSel(s) { return s.replace(/\s*([>+~,])\s*/g, '$1').replace(/\s+/g, ' ').replace(/::?(before|after)\b/g, '::$1').trim(); }
function splitTop(s, ch) { const r = []; let d = 0, cur = '', q = null; for (const c of s) { if (q) { cur += c; if (c === q) q = null; continue; } if (c === '"' || c === "'") q = c; if (c === '(' || c === '[') d++; if (c === ')' || c === ']') d--; if (c === ch && d === 0) { r.push(cur); cur = ''; continue; } cur += c; } r.push(cur); return r.map(x => x.trim()).filter(Boolean); }
function normCtx(c) { return c.replace(/\s+/g, '').toLowerCase(); }
// does condition b hold whenever a holds? (single features: max-/min- width/height, or identical)
function implies(a, b) {
  if (a === b) return true;
  const ma = a.match(/^@media\((max|min)-(width|height):(\d+)px\)$/), mb = b.match(/^@media\((max|min)-(width|height):(\d+)px\)$/);
  if (ma && mb && ma[1] === mb[1] && ma[2] === mb[2]) return ma[1] === 'max' ? +ma[3] <= +mb[3] : +ma[3] >= +mb[3];
  return false;
}
// every condition of later holds whenever all of earlier's hold
function ctxCovered(earlier, later) { const E = earlier.map(normCtx), L = later.map(normCtx); return L.every(l => E.some(e => implies(e, l))); }
const FAM = { border: p => /^border-(top|right|bottom|left|width|color|style|image)/.test(p) && !/radius/.test(p),
  'border-width': p => /^border-(top|right|bottom|left)-width$/.test(p), 'border-color': p => /^border-(top|right|bottom|left)-color$/.test(p), 'border-style': p => /^border-(top|right|bottom|left)-style$/.test(p),
  'border-top': p => /^border-top-(width|color|style)$/.test(p), 'border-bottom': p => /^border-bottom-(width|color|style)$/.test(p), 'border-left': p => /^border-left-(width|color|style)$/.test(p), 'border-right': p => /^border-right-(width|color|style)$/.test(p),
  background: p => /^background-/.test(p), margin: p => /^margin-/.test(p), padding: p => /^padding-/.test(p), gap: p => p === 'row-gap' || p === 'column-gap' || p === 'grid-gap',
  flex: p => /^flex-(grow|shrink|basis)$/.test(p), inset: p => /^(top|right|bottom|left)$/.test(p), overflow: p => /^overflow-[xy]$/.test(p), 'border-radius': p => /^border-.*-radius$/.test(p),
  font: p => /^(font-(size|family|weight|style|variant|stretch)|line-height)$/.test(p), animation: p => /^animation-/.test(p), transition: p => /^transition-/.test(p),
  'grid-template': p => /^grid-template-/.test(p), 'place-items': p => p === 'align-items' || p === 'justify-items', 'place-content': p => p === 'align-content' || p === 'justify-content',
  mask: p => /^mask-/.test(p), '-webkit-mask': p => /^-webkit-mask-/.test(p), outline: p => /^outline-/.test(p), 'text-decoration': p => /^text-decoration-/.test(p) };
const covers = (p2, p1) => p2 === p1 || (FAM[p2] && FAM[p2](p1));
// index: normalized selector part -> [{rule, ctx}]
const idx = {};
style.forEach(r => splitTop(r.sel, ',').forEach(p => (idx[normSel(p)] = idx[normSel(p)] || []).push(r)));
const dead = [];
for (const r of style) {
  const parts = splitTop(r.sel, ',').map(normSel);
  r.decls.forEach((d, di) => {
    if (d.prop.startsWith('--') && false) return;
    let killers = [];
    const allParts = parts.every(p => {
      // same rule, later in the body
      const inRule = r.decls.slice(di + 1).find(d2 => covers(d2.prop, d.prop) && !(d.imp && !d2.imp));
      if (inRule) { killers.push('same rule, line ' + inRule.line + ' (' + inRule.prop + ': ' + inRule.value.slice(0, 50) + ')'); return true; }
      const later = (idx[p] || []).filter(r2 => r2.order > r.order && ctxCovered(r.ctx, r2.ctx));
      for (const r2 of later) { const d2 = r2.decls.find(x => covers(x.prop, d.prop) && !(d.imp && !x.imp)); if (d2) { killers.push(r2.file.replace('css/', '') + ':' + d2.line + ' ' + r2.sel.slice(0, 70) + (r2.ctx.length ? ' [' + r2.ctx.join(' ') + ']' : '') + ' (' + d2.prop + ': ' + d2.value.slice(0, 50) + ')'); return true; } }
      return false;
    });
    if (allParts) dead.push({ at: r.file.replace('css/', '') + ':' + d.line, sel: r.sel.slice(0, 80), ctx: r.ctx.join(' '), prop: d.prop, val: d.value.slice(0, 60), by: killers[0], same: false });
  });
}
fs.writeFileSync(path.join(__dirname, 'definitive.json'), JSON.stringify(dead, null, 1));
console.log('declarations that can never take effect:', dead.length);
dead.forEach(x => console.log(x.at.padEnd(15) + (x.sel + (x.ctx ? ' [' + x.ctx + ']' : '') + ' { ' + x.prop + ': ' + x.val.slice(0, 40) + ' }').slice(0, 120).padEnd(121) + '⟵ ' + x.by.slice(0, 140)));
