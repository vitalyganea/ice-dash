// node static.js <repo> : checks that need no browser
const fs = require('fs'), path = require('path');
const REPO = process.argv[2];
const { rules } = require('./rules.json');
const style = rules.filter(r => r.kind === 'style');
const html = fs.readFileSync(path.join(REPO, 'index.html'), 'utf8');
const jsFiles = fs.readdirSync(path.join(REPO, 'js')).filter(f => f.endsWith('.js')).map(f => path.join(REPO, 'js', f));
const js = jsFiles.map(f => fs.readFileSync(f, 'utf8')).join('\n');
const code = html + '\n' + js;
const out = {};

function normSel(s) { return s.replace(/\s*([>+~,])\s*/g, '$1').replace(/\s+/g, ' ').trim(); }
function splitTop(s, ch) { const r = []; let d = 0, cur = '', q = null; for (const c of s) { if (q) { cur += c; if (c === q) q = null; continue; } if (c === '"' || c === "'") q = c; if (c === '(' || c === '[') d++; if (c === ')' || c === ']') d--; if (c === ch && d === 0) { r.push(cur); cur = ''; continue; } cur += c; } r.push(cur); return r.map(x => x.trim()).filter(Boolean); }

// 1. the same property twice in one rule
out.dupInRule = [];
for (const r of rules) {
  const list = r.kind === 'keyframes' ? r.frames.map(f => ({ sel: r.sel + ' ' + f.sel, decls: f.decls })) : [{ sel: r.sel, decls: r.decls }];
  for (const L of list) {
    const seen = {};
    for (const d of L.decls) {
      if (seen[d.prop]) {
        const a = seen[d.prop];
        const fallback = a.value !== d.value && /(min|max|clamp|env|var)\(|d?v[hw]|svh|lvh|dvh|-webkit-|fit-content|max-content|@supports/.test(d.value + ' ' + a.value);
        out.dupInRule.push({ file: r.file, line: d.line, sel: L.sel.slice(0, 90), prop: d.prop, first: a.value.slice(0, 70), second: d.value.slice(0, 70), same: a.value === d.value, fallback });
      }
      seen[d.prop] = d;
    }
  }
}

// 2. the same selector (and same @media) in more than one rule: a property set in both
const groups = {};
for (const r of style) for (const part of splitTop(r.sel, ',')) {
  const k = r.ctx.join(' && ') + ' || ' + normSel(part);
  (groups[k] = groups[k] || []).push(r);
}
out.sameSel = [];
for (const k in groups) {
  const g = groups[k]; if (g.length < 2) continue;
  for (let a = 0; a < g.length; a++) for (let b = a + 1; b < g.length; b++) {
    if (g[a] === g[b]) continue;
    for (const da of g[a].decls) for (const db of g[b].decls) {
      if (da.prop !== db.prop) continue;
      if (da.imp && !db.imp) continue;            // the earlier wins anyway
      out.sameSel.push({ sel: k.split(' || ')[1].slice(0, 90), ctx: k.split(' || ')[0], prop: da.prop, earlier: g[a].file + ':' + da.line, earlierVal: da.value.slice(0, 60), later: g[b].file + ':' + db.line, laterVal: db.value.slice(0, 60), same: da.value === db.value });
    }
  }
}
out.sameSelRules = Object.keys(groups).filter(k => groups[k].length > 1 && new Set(groups[k]).size > 1).length;

// 3. empty rules
out.empty = style.filter(r => !r.decls.length).map(r => r.file + ':' + r.line + ' ' + r.sel.slice(0, 80));

// 4. !important
out.important = [];
for (const r of style) for (const d of r.decls) if (d.imp) out.important.push(r.file + ':' + d.line + ' ' + r.sel.slice(0, 70) + ' { ' + d.prop + ' }');

// 5. keyframes defined / used
const kfDef = {};
rules.filter(r => r.kind === 'keyframes').forEach(r => { const nm = r.sel.replace(/^@(-webkit-)?keyframes\s+/i, '').trim(); (kfDef[nm] = kfDef[nm] || []).push(r.file + ':' + r.line); });
const kfUsed = {};
const kw = new Set(['none', 'infinite', 'alternate', 'alternate-reverse', 'reverse', 'normal', 'forwards', 'backwards', 'both', 'linear', 'ease', 'ease-in', 'ease-out', 'ease-in-out', 'step-start', 'step-end', 'running', 'paused', 'initial', 'inherit', 'unset', 'start', 'end', 'jump-start', 'jump-end', 'jump-none', 'jump-both']);
for (const r of style) for (const d of r.decls) if (d.prop === 'animation' || d.prop === 'animation-name' || d.prop === '-webkit-animation' || d.prop === '-webkit-animation-name') {
  for (const one of splitTop(d.value.replace(/cubic-bezier\([^)]*\)|steps\([^)]*\)|var\([^)]*\)/g, ''), ',')) for (const tok of one.split(/\s+/)) {
    if (!tok || kw.has(tok) || /^[\d.]+m?s$/.test(tok) || /^[\d.]+$/.test(tok)) continue;
    (kfUsed[tok] = kfUsed[tok] || []).push(r.file + ':' + d.line);
  }
}
// names used from js (el.style.animation = 'x ...')
out.kfUnused = Object.keys(kfDef).filter(k => !kfUsed[k] && code.indexOf(k) < 0).map(k => k + ' @ ' + kfDef[k].join(','));
out.kfUnusedButInJs = Object.keys(kfDef).filter(k => !kfUsed[k] && code.indexOf(k) >= 0).map(k => k + ' @ ' + kfDef[k].join(','));
out.kfMissing = Object.keys(kfUsed).filter(k => !kfDef[k]).map(k => k + ' used at ' + kfUsed[k].join(','));
out.kfDouble = Object.keys(kfDef).filter(k => kfDef[k].length > 1).map(k => k + ' @ ' + kfDef[k].join(','));

// 6. custom properties
const cpDef = {}, cpUse = {};
for (const r of rules) {
  const ds = r.kind === 'keyframes' ? [].concat(...r.frames.map(f => f.decls)) : r.decls;
  for (const d of ds) {
    if (d.prop.startsWith('--')) (cpDef[d.prop] = cpDef[d.prop] || []).push(r.file + ':' + d.line);
    const re = /var\(\s*(--[\w-]+)\s*(,)?/g; let m;
    while ((m = re.exec(d.value))) (cpUse[m[1]] = cpUse[m[1]] || []).push({ at: r.file + ':' + d.line, fb: !!m[2] });
  }
}
const cpInCode = name => { const re = new RegExp(name.replace(/[-]/g, '\\-') + '(?![\\w-])'); return re.test(code); };
out.cpUsedUndefined = Object.keys(cpUse).filter(k => !cpDef[k]).map(k => ({ name: k, setInHtmlOrJs: cpInCode(k), noFallback: cpUse[k].filter(u => !u.fb).map(u => u.at).slice(0, 6), withFallback: cpUse[k].filter(u => u.fb).length }));
out.cpDefinedUnused = Object.keys(cpDef).filter(k => !cpUse[k] && !/var\(\s*/.test('') ).filter(k => !cpInCode(k) || true).map(k => ({ name: k, at: cpDef[k].slice(0, 4), inCode: cpInCode(k) })).filter(x => !x.inCode || true);

// 7. classes and ids in selectors that nothing in index.html or js names
const tokens = {};
for (const r of style) {
  const s = r.sel.replace(/\[[^\]]*\]/g, '').replace(/url\([^)]*\)/g, '');
  const re = /([.#])(-?[_a-zA-Z][\w-]*)/g; let m;
  while ((m = re.exec(s))) { const k = m[1] + m[2]; (tokens[k] = tokens[k] || new Set()).add(r.file + ':' + r.line); }
}
out.deadTokens = [];
for (const k in tokens) {
  const name = k.slice(1);
  const re = new RegExp('(^|[^\\w-])' + name.replace(/-/g, '\\-') + '(?![\\w-])');
  if (!re.test(code)) {
    // maybe built as a prefix + something: 'btn-' + x
    const pre = name.replace(/[-_][^-_]*$/, '-');
    const dyn = pre !== name && pre.length > 2 && new RegExp("['\"]" + pre.replace(/-/g, '\\-') + "['\"]\\s*\\+|['\"][^'\"]*\\s" + pre.replace(/-/g, '\\-') + "['\"]\\s*\\+").test(code);
    out.deadTokens.push({ tok: k, rules: [...tokens[k]].slice(0, 5), maybeBuilt: dyn });
  }
}

// 8. filters (the owner's rule: none on menus)
out.filters = [];
for (const r of style) for (const d of r.decls) if (/^(-webkit-)?(filter|backdrop-filter)$/.test(d.prop) && d.value !== 'none' || /drop-shadow|blur\(/.test(d.value) && !/^--/.test(d.prop))
  out.filters.push(r.file + ':' + d.line + ' ' + r.sel.slice(0, 70) + ' { ' + d.prop + ':' + d.value.slice(0, 60) + ' }');

// 9. z-index
out.z = {};
for (const r of style) for (const d of r.decls) if (d.prop === 'z-index') (out.z[d.value] = out.z[d.value] || []).push(r.file + ':' + d.line + ' ' + r.sel.slice(0, 50));

// 10. vendor prefixes: a prefixed property with no standard one beside it, and the other way
out.prefixOnly = [];
for (const r of style) {
  const props = new Set(r.decls.map(d => d.prop));
  for (const p of props) if (/^-webkit-/.test(p)) {
    const std = p.replace(/^-webkit-/, '');
    const knownStd = ['user-select', 'backdrop-filter', 'mask', 'mask-image', 'mask-size', 'mask-repeat', 'mask-position', 'appearance', 'background-clip', 'text-size-adjust', 'box-decoration-break', 'text-stroke', 'line-clamp'];
    if (knownStd.indexOf(std) >= 0 && !props.has(std) && std !== 'text-stroke') out.prefixOnly.push(r.file + ':' + r.line + ' ' + r.sel.slice(0, 60) + ' has ' + p + ' without ' + std);
  }
  for (const p of props) {
    const need = { 'user-select': '-webkit-user-select', 'backdrop-filter': '-webkit-backdrop-filter', 'mask-image': '-webkit-mask-image', 'mask': '-webkit-mask', 'text-size-adjust': '-webkit-text-size-adjust' }[p];
    if (need && !props.has(need)) out.prefixOnly.push(r.file + ':' + r.line + ' ' + r.sel.slice(0, 60) + ' has ' + p + ' without ' + need + ' (Safari)');
  }
}

// 11. units that are often slips
out.slips = [];
for (const r of style) for (const d of r.decls) {
  if (/\b0(px|em|rem|%)\b/.test(d.value) && false) {}
  if (/[^\d.]\.\d+\.\d+/.test(d.value)) out.slips.push(r.file + ':' + d.line + ' number with two dots: ' + d.prop + ':' + d.value.slice(0, 60));
  if (/\d\s+(px|em|rem|vh|vw|s|ms|deg)\b/.test(d.value.replace(/"[^"]*"/g, ''))) out.slips.push(r.file + ':' + d.line + ' space before a unit: ' + d.prop + ':' + d.value.slice(0, 60));
  if (/;\s*;/.test(d.value)) out.slips.push(r.file + ':' + d.line + ' ;; ');
  if (/\bcalc\([^)]*[\d)][+-][\d(]/.test(d.value)) out.slips.push(r.file + ':' + d.line + ' calc without spaces round + or -: ' + d.prop + ':' + d.value.slice(0, 80));
}

fs.writeFileSync(path.join(__dirname, 'static.json'), JSON.stringify(out, null, 1));
console.log('dupInRule', out.dupInRule.length, '(same value', out.dupInRule.filter(x => x.same).length, ', fallback', out.dupInRule.filter(x => x.fallback).length, ')');
console.log('sameSel overrides', out.sameSel.length, 'same value', out.sameSel.filter(x => x.same).length, 'in', out.sameSelRules, 'selectors');
console.log('empty', out.empty.length, 'important', out.important.length);
console.log('kfUnused', out.kfUnused, 'kfUnusedButInJs', out.kfUnusedButInJs.length, 'kfMissing', out.kfMissing, 'kfDouble', out.kfDouble);
console.log('cpUsedUndefined', JSON.stringify(out.cpUsedUndefined));
console.log('cpDefinedUnused', out.cpDefinedUnused.filter(x => !x.inCode).map(x => x.name + '@' + x.at[0]).join(' '));
console.log('deadTokens', out.deadTokens.length, out.deadTokens.filter(x => !x.maybeBuilt).map(x => x.tok + '@' + x.rules[0].replace('css/', '')).join(' '));
console.log('maybeBuilt', out.deadTokens.filter(x => x.maybeBuilt).map(x => x.tok).join(' '));
console.log('filters', out.filters.length); out.filters.forEach(f => console.log('  ' + f));
console.log('prefixOnly', out.prefixOnly.length); out.prefixOnly.slice(0, 30).forEach(f => console.log('  ' + f));
console.log('slips', out.slips.length); out.slips.slice(0, 30).forEach(f => console.log('  ' + f));
