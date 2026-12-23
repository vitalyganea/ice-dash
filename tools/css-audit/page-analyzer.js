// Injected into the game's page. window.__CA.setup(RULES) once per load, then __CA.analyze(tag) per state.
(function () {
  var CA = window.__CA = {};
  var DYN = /:(hover|active|focus-visible|focus-within|focus)(?![\w-])/g;
  var PE = /(::?(before|after|first-line|first-letter)|::[\w-]+(\([^)]*\))?)$/;
  function splitTop(s, ch) { var r = [], d = 0, cur = '', q = null; for (var i = 0; i < s.length; i++) { var c = s[i]; if (q) { cur += c; if (c === q) q = null; continue; } if (c === '"' || c === "'") q = c; if (c === '(' || c === '[') d++; if (c === ')' || c === ']') d--; if (c === ch && d === 0) { r.push(cur); cur = ''; continue; } cur += c; } r.push(cur); return r.map(function (x) { return x.trim(); }).filter(Boolean); }
  // specificity of one complex selector: [ids, classes, types]
  function spec(sel) {
    var a = 0, b = 0, c = 0, s = sel;
    // functional pseudo-classes first
    s = s.replace(/:(not|is|has|matches|-webkit-any)\(((?:[^()]|\([^()]*\))*)\)/g, function (m, fn, inner) {
      var best = [0, 0, 0]; splitTop(inner, ',').forEach(function (p) { var x = spec(p); if (x[0] * 1e6 + x[1] * 1e3 + x[2] > best[0] * 1e6 + best[1] * 1e3 + best[2]) best = x; });
      a += best[0]; b += best[1]; c += best[2]; return ' ';
    });
    s = s.replace(/:where\((?:[^()]|\([^()]*\))*\)/g, ' ');
    s = s.replace(/:nth-[\w-]+\([^)]*\)/g, function () { b++; return ' '; });
    s = s.replace(/\[[^\]]*\]/g, function () { b++; return ' '; });
    s = s.replace(/::[\w-]+(\([^)]*\))?/g, function () { c++; return ' '; });
    s = s.replace(/:(before|after|first-line|first-letter)(?![\w-])/g, function () { c++; return ' '; });
    s = s.replace(/#[\w-]+/g, function () { a++; return ' '; });
    s = s.replace(/\.[\w-]+/g, function () { b++; return ' '; });
    s = s.replace(/:[\w-]+(\([^)]*\))?/g, function () { b++; return ' '; });
    s.replace(/(^|[\s>+~(])([a-zA-Z][\w-]*)/g, function () { c++; return ''; });
    return [a, b, c];
  }
  CA.spec = spec;
  CA.setup = function (RULES) {
    CA.rules = RULES; CA.decls = []; CA.invalid = []; CA.badSel = []; CA.acc = {};
    var tmp = document.createElement('div');
    RULES.forEach(function (r, ri) {
      r.lh = [];
      r.decls.forEach(function (d, di) {
        tmp.removeAttribute('style');
        tmp.style.cssText = d.prop + ':' + d.value + (d.imp ? ' !important' : '');
        if (!tmp.style.length) { CA.invalid.push({ at: r.file + ':' + d.line, sel: r.sel.slice(0, 80), prop: d.prop, value: d.value.slice(0, 90) }); return; }
        for (var k = 0; k < tmp.style.length; k++) {
          var name = tmp.style[k];
          var id = CA.decls.length;
          CA.decls.push({ r: ri, d: di, lh: name, v: tmp.style.getPropertyValue(name), imp: d.imp, line: d.line, prop: d.prop });
          r.lh.push(id);
        }
      });
      r.parts = splitTop(r.sel, ',').map(function (p) {
        var pe = '', m = p.match(PE); var q = p;
        if (m) { pe = m[0].replace(/^:+/, '::'); q = p.slice(0, m.index); }
        var st = []; // dynamic pseudo-classes outside parentheses
        var depth = 0, out = '', i = 0;
        while (i < q.length) {
          var ch = q[i];
          if (ch === '(') depth++; if (ch === ')') depth--;
          if (depth === 0 && ch === ':' && q[i + 1] !== ':') {
            var mm = q.slice(i).match(/^:(hover|active|focus-visible|focus-within|focus)(?![\w-])/);
            if (mm) { st.push(mm[1]); i += mm[0].length; continue; }
          }
          out += ch; i++;
        }
        out = out.trim(); if (!out || /[\s>+~]$/.test(out)) out = out + '*';
        var ok = true; try { document.querySelector(out); } catch (e) { ok = false; CA.badSel.push({ at: r.file + ':' + r.line, sel: p.slice(0, 100), tried: out.slice(0, 100) }); }
        var sp = spec(p);
        return { q: out, pe: pe, st: st.sort().join(','), sp: sp[0] * 1e6 + sp[1] * 1e3 + sp[2], ok: ok };
      });
    });
    return { decls: CA.decls.length, invalid: CA.invalid.length, badSel: CA.badSel.length };
  };
  function applies(r) {
    for (var i = 0; i < r.ctx.length; i++) {
      var c = r.ctx[i];
      if (/^@media/i.test(c)) { if (!matchMedia(c.replace(/^@media\s*/i, '')).matches) return false; }
      else if (/^@supports/i.test(c)) { try { if (!CSS.supports(c.replace(/^@supports\s*/i, ''))) return false; } catch (e) { return false; } }
    }
    return true;
  }
  function A(id) { return CA.acc[id] || (CA.acc[id] = { m: 0, w: 0, lost: {}, same: 0, diff: 0, states: {} }); }
  CA.analyze = function (tag) {
    var t0 = performance.now();
    var els = new Map(), RULES = CA.rules, skipped = 0;
    RULES.forEach(function (r, ri) {
      if (!applies(r)) { skipped++; return; }
      r.parts.forEach(function (p) {
        if (!p.ok) return;
        var list; try { list = document.querySelectorAll(p.q); } catch (e) { return; }
        for (var i = 0; i < list.length; i++) {
          var el = list[i], a = els.get(el); if (!a) els.set(el, a = []);
          a.push({ r: ri, sp: p.sp, st: p.st, pe: p.pe });
        }
      });
    });
    var nEl = 0;
    els.forEach(function (ms, el) {
      nEl++;
      // inline style
      var inl = el.getAttribute && el.getAttribute('style');
      var groups = {};
      ms.forEach(function (m) { (groups[m.pe] = groups[m.pe] || []).push(m); });
      for (var pe in groups) {
        var g = groups[pe];
        var sets = {}; g.forEach(function (m) { sets[m.st] = 1; }); sets[''] = 1;
        for (var S in sets) {
          var Sset = S ? S.split(',') : [];
          var win = {};   // longhand -> {id, imp, sp, ord}
          var cand = [];
          g.forEach(function (m) {
            if (m.st && !m.st.split(',').every(function (x) { return Sset.indexOf(x) >= 0; })) return;
            var r = RULES[m.r];
            r.lh.forEach(function (id) {
              var D = CA.decls[id];
              var key = D.lh, c = { id: id, imp: D.imp ? 1 : 0, sp: m.sp, ord: r.order * 1000 + D.d };
              cand.push(c);
              var w = win[key];
              if (!w || c.imp > w.imp || (c.imp === w.imp && (c.sp > w.sp || (c.sp === w.sp && c.ord > w.ord)))) win[key] = c;
            });
          });
          // inline style beats every non-important declaration
          if (inl && pe === '') {
            for (var k = 0; k < el.style.length; k++) { var nm = el.style[k]; var w0 = win[nm]; if (w0 && !w0.imp && el.style.getPropertyPriority(nm) !== 'important') win[nm] = { id: -1, inline: el.style.getPropertyValue(nm) }; }
          }
          cand.forEach(function (c) {
            var D = CA.decls[c.id], a = A(c.id); a.m++;
            var w = win[D.lh];
            if (w.id === c.id) { a.w++; a.states[S || 'base'] = 1; }
            else {
              var wk = w.id === -1 ? 'inline' : w.id; a.lost[wk] = (a.lost[wk] || 0) + 1;
              var wv = w.id === -1 ? w.inline : CA.decls[w.id].v;
              if (wv === D.v && D.v !== '') a.same++; else a.diff++;
            }
          });
        }
      }
    });
    CA.lastTag = tag;
    return { tag: tag, els: nEl, skippedRules: skipped, ms: Math.round(performance.now() - t0) };
  };
  CA.dump = function () { return { acc: CA.acc, decls: CA.decls.map(function (D) { return [D.r, D.lh, D.v.slice(0, 60), D.imp ? 1 : 0, D.line, D.prop]; }), invalid: CA.invalid, badSel: CA.badSel }; };
})();
