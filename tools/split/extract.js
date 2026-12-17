// tools/split/extract.js — part of the engine's split into files (17 Dec 2026, SYSTEMS row 263).
// Move whole top-level statements [A..B] of game.js's closure into a file of their own:
//   node extract.js <repo> <A> <B> <newfile> <factory> <envName> <handle> <title-comment-file>
// The moved code keeps every line as it was, except names it shares with the rest
// that are ever reassigned: those it reads through <envName>.x (getters/setters on
// game.js's side); names the rest needs from it come back on <handle>.
const ts = (function () {   // the TypeScript parser, from node_modules (here or in the main checkout)
  const path = require('path');
  for (const d of [process.argv[2] || '.', path.join(__dirname, '..', '..'), process.env.TS_FROM || '']) {
    try { return require(require.resolve('typescript', { paths: [d] })); } catch (e) {}
  }
  console.error('needs typescript: npm i --no-save typescript, or TS_FROM=<a checkout with it>'); process.exit(2);
})();
const fs = require('fs');
const [REPO, A, B, NEWF, FACT, ENV, HND, HEAD] = [process.argv[2], +process.argv[3], +process.argv[4], process.argv[5], process.argv[6], process.argv[7], process.argv[8], process.argv[9]];
const SRCF = process.env.SRC || 'game.js', FILE = REPO + '/js/' + SRCF;
const src = fs.readFileSync(FILE, 'utf8');
const prog = ts.createProgram([FILE], { allowJs: true, noLib: true, noResolve: true, target: ts.ScriptTarget.ES5 });
const sf = prog.getSourceFile(FILE), ck = prog.getTypeChecker();
const line = p => sf.getLineAndCharacterOfPosition(p).line + 1;
let body = null;
ts.forEachChild(sf, n => { if (!body && ts.isVariableStatement(n)) { const d = n.declarationList.declarations[0]; if (d.name.text === 'Game') { let e = d.initializer; while (e && !ts.isCallExpression(e)) e = e.expression; let f = e.expression; while (ts.isParenthesizedExpression(f)) f = f.expression; body = f.body; } } });
// or the file's one top-level (function () { ... })() (ui.js)
if (!body) ts.forEachChild(sf, n => { if (!body && ts.isExpressionStatement(n)) { let e = n.expression; while (ts.isParenthesizedExpression(e)) e = e.expression; if (ts.isCallExpression(e)) { let f = e.expression; while (ts.isParenthesizedExpression(f)) f = f.expression; if (ts.isFunctionExpression(f)) body = f.body; } } });
// the statements of the range, whole
const stmts = body.statements.filter(s => line(s.getStart()) >= A && line(s.getEnd()) <= B);
const first = stmts[0], last = stmts[stmts.length - 1];
const before = body.statements.filter(s => line(s.getStart()) < A), after = body.statements.filter(s => line(s.getEnd()) > B);
if (before.length + stmts.length + after.length !== body.statements.length) throw new Error('the range cuts a statement');
if (line(first.getStart()) !== A || !after.length || line(after[0].getStart()) <= B) console.error('note: range starts at', line(first.getStart()), 'ends', line(last.getEnd()));
// leading comments of the first statement go with it
const CUTLINE = +process.argv[10] || 0;
const cutStart = CUTLINE ? sf.getPositionOfLineAndCharacter(CUTLINE - 1, 0) : first.getFullStart(), cutEnd = last.getEnd();
if (CUTLINE && (cutStart < first.getFullStart() || cutStart > first.getStart())) throw new Error('CUTLINE is not in the first statement\'s leading comments');
const inCut = p => p >= cutStart && p < cutEnd;
// closure-level symbols
const info = new Map();
function closureSym(s) {
  if (!s || !s.declarations || !s.declarations.length) return false;
  const d = s.declarations[0];
  if (ts.isFunctionDeclaration(d)) return d.parent === body;
  if (ts.isVariableDeclaration(d)) return d.parent.parent.parent === body;
  return false;
}
const refs = [];
function visit(n) {
  if (ts.isIdentifier(n)) {
    const s = ck.getSymbolAtLocation(n);
    if (closureSym(s)) {
      const d = s.declarations[0];
      if (!info.has(s)) info.set(s, { name: s.name, decl: d, isFn: ts.isFunctionDeclaration(d), declPos: d.getStart(), assigned: [], inCut: inCut(d.getStart()), hasInit: ts.isVariableDeclaration(d) && !!d.initializer });
      const I = info.get(s), par = n.parent;
      const isDeclName = par && par.name === n && (ts.isFunctionDeclaration(par) || ts.isVariableDeclaration(par));
      if (!isDeclName) {
        if (ts.isShorthandPropertyAssignment(par)) throw new Error('shorthand property at line ' + line(n.getStart()));
        const asg = (ts.isBinaryExpression(par) && par.left === n && par.operatorToken.kind >= ts.SyntaxKind.FirstAssignment && par.operatorToken.kind <= ts.SyntaxKind.LastAssignment) ||
          ((ts.isPrefixUnaryExpression(par) || ts.isPostfixUnaryExpression(par)) && (par.operator === ts.SyntaxKind.PlusPlusToken || par.operator === ts.SyntaxKind.MinusMinusToken));
        if (asg) I.assigned.push(n.getStart());
        // a use at the closure's own level (run while the closure is set up), not inside a function
        let p = n.parent, top = true; while (p && p !== body) { if (ts.isFunctionLike(p)) { top = false; break; } p = p.parent; }
        refs.push({ s, pos: n.getStart(), end: n.getEnd(), top });
      }
    }
  }
  ts.forEachChild(n, visit);
}
visit(body);
// sharing
const needs = new Map(), gives = new Map();
for (const r of refs) {
  const I = info.get(r.s);
  if (inCut(r.pos) && !I.inCut) needs.set(r.s, I);
  if (!inCut(r.pos) && I.inCut) gives.set(r.s, I);
}
const live = I => I.assigned.length > 0;   // reassigned somewhere after its declaration
// a need is passed by value only if it is a function or a variable set before the cut and never again
const byVal = I => !live(I) && (I.isFn || (I.hasInit && I.declPos < cutStart));
// checks: nothing the rest needs from the cut is used while the closure is set up, before the cut
for (const r of refs) { const I = info.get(r.s); if (I.inCut && !inCut(r.pos) && r.top && r.pos < cutStart) throw new Error('used at set-up before the cut: ' + I.name + ' line ' + line(r.pos)); }
for (const nm of [ENV, HND]) if (new RegExp('\\b' + nm + '\\b').test(src)) throw new Error('name taken: ' + nm);
// rewrites
const edits = [];
for (const r of refs) {
  const I = info.get(r.s);
  if (inCut(r.pos) && !I.inCut && !byVal(I)) edits.push([r.pos, r.end, ENV + '.' + I.name]);
  if (!inCut(r.pos) && I.inCut && live(I)) edits.push([r.pos, r.end, HND + '.' + I.name]);
}
edits.sort((a, b) => b[0] - a[0]);
let out = src;
for (const [p, e, t] of edits) out = out.slice(0, p) + t + out.slice(e);
// the cut, after the rewrites (its offsets moved by those inside it and after nothing before it... recompute)
const shiftBefore = p => edits.filter(x => x[1] <= p).reduce((s, x) => s + x[2].length - (x[1] - x[0]), 0);
const cS = cutStart + shiftBefore(cutStart), cE = cutEnd + shiftBefore(cutEnd);
const moved = out.slice(cS, cE);
const needV = [...needs.values()].filter(byVal).sort((a, b) => a.name < b.name ? -1 : 1);
const needL = [...needs.values()].filter(I => !byVal(I)).sort((a, b) => a.name < b.name ? -1 : 1);
const giveV = [...gives.values()].filter(I => !live(I)).sort((a, b) => a.name < b.name ? -1 : 1);
const giveL = [...gives.values()].filter(live).sort((a, b) => a.name < b.name ? -1 : 1);
const wrap = (arr, f, per) => { const r = []; for (let i = 0; i < arr.length; i += per) r.push(arr.slice(i, i + per).map(f).join(', ')); return r; };
let nf = fs.readFileSync(HEAD, 'utf8');
nf += 'function ' + FACT + '(' + ENV + ') {\n  \'use strict\';\n';
if (needV.length) nf += '  /* from ' + SRCF + ', as they are there */\n  var ' + wrap(needV, I => I.name + ' = ' + ENV + '.' + I.name, 4).join(',\n      ') + ';\n';
if (needL.length) nf += '  /* read through ' + ENV + ' when used, as ' + SRCF + ' has them then: ' + needL.map(I => I.name).join(', ') + ' */\n';
nf += moved + '\n';
nf += '  return {\n    ' + giveV.map(I => I.name + ': ' + I.name).concat(giveL.map(I => 'get ' + I.name + '() { return ' + I.name + '; }, set ' + I.name + '(v) { ' + I.name + ' = v; }')).join(',\n    ') + '\n  };\n}\n';
let call = '  /* ' + NEWF + ' (moved out of here, SYSTEMS 263): what it needs from here, and what comes back */\n';
call += '  var ' + HND + ' = ' + FACT + '({\n    ' + needV.map(I => I.name + ': ' + I.name).concat(needL.map(I => 'get ' + I.name + '() { return ' + I.name + '; }' + (I.assigned.some(p => inCut(p)) ? ', set ' + I.name + '(v) { ' + I.name + ' = v; }' : ''))).join(',\n    ') + '\n  });\n';
if (giveV.length) call += '  var ' + wrap(giveV, I => I.name + ' = ' + HND + '.' + I.name, 4).join(',\n      ') + ';\n';
const game = out.slice(0, cS) + '\n' + call + out.slice(cE);
fs.writeFileSync(REPO + '/js/' + NEWF, nf);
fs.writeFileSync(FILE, game);
console.log(JSON.stringify({ lines: [A, B], moved: moved.split('\n').length, needsByValue: needV.map(I => I.name), needsLive: needL.map(I => I.name + (I.assigned.some(p => inCut(p)) ? '(set too)' : '')), givesByValue: giveV.map(I => I.name), givesLive: giveL.map(I => I.name), rewrites: edits.length }, null, 1));
