// node parse.js <css files...> > rules.json : a tolerant CSS parser with line numbers
// Rules: {file, line, kind:'style'|'at', sel, ctx:[preludes], decls:[{prop,value,imp,line}]}
const fs = require('fs');
function parseFile(file, order0) {
  const src = fs.readFileSync(file, 'utf8');
  const out = [], problems = [];
  let i = 0, line = 1, order = order0;
  const n = src.length;
  function adv(k) { for (let j = 0; j < k; j++) { if (src[i] === '\n') line++; i++; } }
  // read until one of stop chars at depth 0 (outside strings/comments/parens); returns text (comments removed)
  function readUntil(stops) {
    let t = '', depthP = 0, startLine = line;
    while (i < n) {
      const c = src[i];
      if (c === '/' && src[i + 1] === '*') {
        const e = src.indexOf('*/', i + 2);
        if (e < 0) { problems.push({ file, line, msg: 'comment never closed' }); adv(n - i); break; }
        adv(e + 2 - i); t += ' '; continue;
      }
      if (c === '"' || c === "'") {
        let j = i + 1;
        while (j < n && src[j] !== c) { if (src[j] === '\\') j++; if (src[j] === '\n') { problems.push({ file, line, msg: 'newline inside a string' }); break; } j++; }
        t += src.slice(i, j + 1); adv(j + 1 - i); continue;
      }
      if (c === '(') depthP++;
      if (c === ')') depthP = Math.max(0, depthP - 1);
      if (depthP === 0 && stops.indexOf(c) >= 0) return { t, stop: c, startLine };
      if (c === '\\') { t += src.slice(i, i + 2); adv(2); continue; }
      t += c; adv(1);
    }
    return { t, stop: null, startLine };
  }
  function parseDecls(body, bodyLine, rule) {
    // body is comment-free text; split by ; at depth 0
    let depth = 0, cur = '', curLine = bodyLine, ln = bodyLine, q = null;
    const parts = [];
    for (let k = 0; k < body.length; k++) {
      const c = body[k];
      if (q) { cur += c; if (c === '\\') { cur += body[++k]; continue; } if (c === q) q = null; continue; }
      if (c === '"' || c === "'") { q = c; cur += c; continue; }
      if (c === '(') depth++;
      if (c === ')') depth--;
      if (c === '\n') ln++;
      if (c === ';' && depth === 0) { parts.push({ s: cur, line: curLine }); cur = ''; curLine = ln; continue; }
      if (cur.trim() === '' && c !== '\n' && /\S/.test(c)) curLine = ln;
      cur += c;
    }
    if (cur.trim()) parts.push({ s: cur, line: curLine });
    for (const p of parts) {
      const s = p.s.trim(); if (!s) continue;
      const ci = s.indexOf(':');
      if (ci < 0) { problems.push({ file, line: p.line, msg: 'declaration without a colon: ' + s.slice(0, 80) }); continue; }
      const prop = s.slice(0, ci).trim();
      let value = s.slice(ci + 1).trim(), imp = false;
      const m = value.match(/!\s*important\s*$/i);
      if (m) { imp = true; value = value.slice(0, m.index).trim(); }
      if (!/^(--[\w-]+|-?[a-zA-Z][\w-]*)$/.test(prop)) problems.push({ file, line: p.line, msg: 'odd property name: ' + prop.slice(0, 60) });
      if (value === '') problems.push({ file, line: p.line, msg: 'empty value for ' + prop });
      rule.decls.push({ prop: prop.startsWith('--') ? prop : prop.toLowerCase(), value, imp, line: p.line });
    }
  }
  function block(ctx, depth) {
    while (i < n) {
      // skip whitespace
      while (i < n && /\s/.test(src[i])) adv(1);
      if (i >= n) return;
      if (src[i] === '}') { if (depth === 0) { problems.push({ file, line, msg: 'stray }' }); adv(1); continue; } adv(1); return; }
      const r = readUntil('{;}');
      const prelude = r.t.trim().replace(/\s+/g, ' ');
      if (r.stop === ';') { adv(1); if (prelude.startsWith('@')) out.push({ file, line: r.startLine, kind: 'at-stmt', sel: prelude, ctx: ctx.slice(), decls: [], order: order++ }); else if (prelude) problems.push({ file, line: r.startLine, msg: 'text outside a rule: ' + prelude.slice(0, 80) }); continue; }
      if (r.stop === '}') { if (prelude) problems.push({ file, line: r.startLine, msg: 'text before } with no {: ' + prelude.slice(0, 80) }); continue; }
      if (r.stop === null) { if (prelude) problems.push({ file, line: r.startLine, msg: 'unterminated: ' + prelude.slice(0, 80) }); return; }
      // '{'
      const preLine = lineOfFirstNonSpace(r);
      adv(1);
      if (/^@(media|supports|layer|container|document)\b/i.test(prelude)) {
        block(ctx.concat([prelude]), depth + 1);
      } else if (/^@(-webkit-)?keyframes\b/i.test(prelude)) {
        const kf = { file, line: preLine, kind: 'keyframes', sel: prelude, ctx: ctx.slice(), decls: [], frames: [], order: order++ };
        // read frames
        while (i < n) {
          while (i < n && /\s/.test(src[i])) adv(1);
          if (src[i] === '}') { adv(1); break; }
          const f = readUntil('{}');
          if (f.stop !== '{') { problems.push({ file, line, msg: 'bad keyframes body in ' + prelude }); break; }
          adv(1);
          const b = readUntil('}'); adv(1);
          const fr = { sel: f.t.trim(), decls: [] }; parseDecls(b.t, b.startLine, fr); kf.frames.push(fr);
        }
        out.push(kf);
      } else {
        const b = readUntil('}');
        // nested block inside a style rule? (CSS nesting) — detect '{' inside
        if (b.stop !== '}') { problems.push({ file, line: preLine, msg: 'rule never closed: ' + prelude.slice(0, 80) }); return; }
        adv(1);
        const rule = { file, line: preLine, kind: prelude.startsWith('@') ? 'at' : 'style', sel: prelude, ctx: ctx.slice(), decls: [], order: order++ };
        if (b.t.indexOf('{') >= 0) problems.push({ file, line: preLine, msg: 'a { inside a rule body (nesting or a missing }): ' + prelude.slice(0, 80) });
        parseDecls(b.t, b.startLine, rule);
        out.push(rule);
      }
    }
  }
  function lineOfFirstNonSpace(r) {
    // r.startLine is where reading started (after whitespace skip), good enough
    return r.startLine;
  }
  block([], 0);
  return { rules: out, problems, order };
}
const files = process.argv.slice(2);
let all = [], probs = [], ord = 0;
for (const f of files) { const r = parseFile(f, ord); all = all.concat(r.rules); probs = probs.concat(r.problems); ord = r.order; }
process.stdout.write(JSON.stringify({ rules: all, problems: probs }));
