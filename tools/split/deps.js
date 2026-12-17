// tools/split/deps.js — part of the engine's split into files (17 Dec 2026, SYSTEMS row 263).
// Who uses what inside game.js's closure: for a line range, the closure names it
// needs from outside (and whether they are ever reassigned), and its names used outside.
const ts = (function () {   // the TypeScript parser, from node_modules (here or in the main checkout)
  const path = require('path');
  for (const d of [process.argv[2] || '.', path.join(__dirname, '..', '..'), process.env.TS_FROM || '']) {
    try { return require(require.resolve('typescript', { paths: [d] })); } catch (e) {}
  }
  console.error('needs typescript: npm i --no-save typescript, or TS_FROM=<a checkout with it>'); process.exit(2);
})();
const fs = require('fs');
const FILE = process.argv[2], A = +process.argv[3], B = +process.argv[4];
const src = fs.readFileSync(FILE, 'utf8');
const prog = ts.createProgram([FILE], { allowJs: true, noLib: true, noResolve: true, target: ts.ScriptTarget.ES5 });
const sf = prog.getSourceFile(FILE), ck = prog.getTypeChecker();
const line = p => sf.getLineAndCharacterOfPosition(p).line + 1;
// the IIFE body
let body = null;
ts.forEachChild(sf, n => { if (!body && ts.isVariableStatement(n)) { const d = n.declarationList.declarations[0]; if (d.name.text === 'Game') { let e = d.initializer; while (e && !ts.isCallExpression(e)) e = e.expression; let f = e.expression; while (ts.isParenthesizedExpression(f)) f = f.expression; body = f.body; } } });
if (!body) ts.forEachChild(sf, n => { if (!body && ts.isExpressionStatement(n)) { let e = n.expression; while (ts.isParenthesizedExpression(e)) e = e.expression; if (ts.isCallExpression(e)) { let f = e.expression; while (ts.isParenthesizedExpression(f)) f = f.expression; if (ts.isFunctionExpression(f)) body = f.body; } } });
const inner = new Map();   // symbol -> {name, line, assigned:Set of lines}
const uses = [];           // {sym, line}
function visit(n) {
  if (ts.isIdentifier(n)) {
    const s = ck.getSymbolAtLocation(n);
    if (s && s.declarations && s.declarations.length) {
      const d = s.declarations[0];
      // only names declared directly in the IIFE body (closure level)
      let p = d; while (p && p !== body && !ts.isFunctionLike(p)) p = p.parent;
      const closureLevel = p === body || (ts.isFunctionDeclaration(d) && d.parent === body);
      if (closureLevel) {
        const ln = line(d.getStart());
        if (!inner.has(s)) inner.set(s, { name: s.name, line: ln, assigned: new Set() });
        const par = n.parent;
        if (par && ts.isBinaryExpression(par) && par.left === n && par.operatorToken.kind >= ts.SyntaxKind.FirstAssignment && par.operatorToken.kind <= ts.SyntaxKind.LastAssignment) inner.get(s).assigned.add(line(n.getStart()));
        if (par && (ts.isPrefixUnaryExpression(par) || ts.isPostfixUnaryExpression(par)) && (par.operator === ts.SyntaxKind.PlusPlusToken || par.operator === ts.SyntaxKind.MinusMinusToken)) inner.get(s).assigned.add(line(n.getStart()));
        if (!(par && par.name === n && (ts.isFunctionDeclaration(par) || ts.isVariableDeclaration(par)))) uses.push({ s, line: line(n.getStart()) });
      }
    }
  }
  ts.forEachChild(n, visit);
}
visit(body);
const inR = l => l >= A && l <= B;
const need = new Map(), give = new Map();
for (const u of uses) {
  const I = inner.get(u.s);
  if (inR(u.line) && !inR(I.line)) need.set(I.name, I);
  if (!inR(u.line) && inR(I.line)) { give.set(I.name, (give.get(I.name) || 0) + 1); }
}
const mut = [...need.values()].filter(I => [...I.assigned].some(l => true));
console.log('range', A, B, '| needs', need.size, 'names from the rest; of them reassigned somewhere:', mut.length);
console.log('MUTABLE:', mut.map(I => I.name + '@' + I.line + '[' + [...I.assigned].slice(0, 4).join(',') + ']').join(' '));
console.log('CONST/FUNCS:', [...need.values()].filter(I => !mut.includes(I)).map(I => I.name).join(' '));
console.log('GIVES', give.size, 'names used by the rest:', [...give.keys()].join(' '));
