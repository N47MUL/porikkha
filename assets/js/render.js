/* Turns question data into safe HTML: text, maths ($...$), tables, images */
(function (P) {
  P.math = function (src) {
    let s = P.esc(src == null ? '' : src);
    const render = (tex, disp) => {
      tex = tex.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
      try { return window.katex ? katex.renderToString(tex, { displayMode: disp, throwOnError: false }) : P.esc(tex); } catch (e) { return P.esc(tex); }
    };
    // KaTeX output (matrix brackets are SVG paths) contains newlines, so keep it aside while turning text newlines into <br>
    const done = [];
    const hold = (html) => '\u0000' + (done.push(html) - 1) + '\u0000';
    // one left-to-right pass, so that "$a$$b$" reads as two inline formulas, not as a display block
    s = s.replace(/\$\$([\s\S]+?)\$\$|\$([^$\n]+?)\$/g, (m, d, t) => hold(d != null ? render(d, true) : render(t, false)));
    // [[img:path]] puts a figure at that exact place inside a question or answer
    s = s.replace(/\[\[img:(data\/media\/[\w./-]+)\]\]/g, (m, src) => `<img class="q-img" src="${(P.base || '') + src}" alt="${P.T('চিত্র', 'figure')}">`);
    return s.replace(/\n/g, '<br>').replace(/\u0000(\d+)\u0000/g, (m, i) => done[i]);
  };
  P.tableHTML = (t) => `<table class="q-table"><thead><tr>${(t.head || []).map((h) => `<th>${P.math(h)}</th>`).join('')}</tr></thead><tbody>${(t.rows || []).map((r) => `<tr>${r.map((c) => `<td>${P.math(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  P.answerTablesHTML = (o) => (o.answerTables || []).map(P.tableHTML).join(''); // shown only with answers
  P.imgHTML = (list) => (list || []).map((src) => `<img class="q-img" src="${P.esc(P.base + src)}" alt="${P.T('চিত্র', 'figure')}">`).join('');
  // Gap-filling paragraphs start on the instruction line: only the instruction sentences are bold, not the passage
  P.splitHead = (t) => {
    const blank = /-{3,}|_{3,}/;
    if (!blank.test(t)) return [t, ''];
    const s = t.split(/(?<=[.:?])\s+/);
    let n = 0;
    while (n < s.length && !blank.test(s[n]) && (n === 0 || /^(?:Fill|Some|Put|Complete|Use|You|Write|Make)\b/.test(s[n]))) n++;
    return [s.slice(0, n).join(' '), s.slice(n).join(' ')];
  };
  // HSC English 2nd: line 1 is the instruction (bold); lines with " | " are the word box; the rest is plain text
  P.isEn2 = (o) => !!o && o.class === 'hsc' && o.subject === 'english-2';
  P.en2HTML = (o) => {
    const lines = String(o.text || '').split('\n');
    let out = `<div class="q-head-line">${P.math(lines.shift())}</div>`;
    let rows = [];
    const flush = () => {
      if (!rows.length) return;
      const n = Math.max(...rows.map((r) => r.length));
      out += `<table class="q-table en-box"><tbody>${rows.map((r) => `<tr>${Array.from({ length: n }, (_, i) => `<td>${P.math(r[i] || '')}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
      rows = [];
    };
    lines.forEach((l) => {
      if (l.includes(' | ')) rows.push(l.split(' | ').map((c) => c.trim()));
      else { flush(); out += `<div class="q-body-line">${P.math(l)}</div>`; }
    });
    flush();
    return out + P.imgHTML(o.images);
  };
  // HSC English 1st: instruction lines ("1(A). …", "4. …") become headers, the seen passage gets a box,
  // MCQ stems with their indented options become cards, " | " lines are the word box
  P.isEn1 = (o) => !!o && o.class === 'hsc' && o.subject === 'english-1';
  P.en1HTML = (o) => {
    const lines = String(o.text || '').split('\n');
    let out = '', passage = [], inPassage = false, card = null;
    const line = (l) => `<div class="q-body-line">${P.math(l)}</div>`;
    const flushCard = () => {
      if (!card) return;
      out += `<div class="en-mcq-card"><div class="en-mcq-stem"><span class="en-mcq-no">${P.esc(card.no)}</span> ${P.math(card.stem)}</div><div class="en-mcq-grid">${card.opts.map((x) => `<span class="en-mcq-opt">${P.math(x)}</span>`).join('')}</div></div>`;
      card = null;
    };
    const flushPassage = () => {
      if (passage.length) out += `<div class="stim q-passage">${passage.join('\n').trim().split(/\n\n+/).map((p) => `<p>${P.math(p)}</p>`).join('')}</div>`;
      passage = []; inPassage = false;
    };
    lines.forEach((l, i) => {
      if (card && /^ {4}/.test(l)) { card.opts.push(l.trim()); return; }
      flushCard();
      if (/^(1\([AB]\)\.|Read the following passage and answer questions 1\(A\)|(?:[2-9]|1[01])\. )/.test(l) && (i === 0 || /^1\([AB]\)\./.test(l))) {
        flushPassage();
        out += `<div class="q-head-line">${P.math(l)}</div>`;
        inPassage = /^Read the following passage/.test(l);
        return;
      }
      if (inPassage) { passage.push(l); return; }
      const stem = l.match(/^\(([a-z])\) (.*)$/);
      if (stem && /^ {4}/.test(lines[i + 1] || '')) { card = { no: stem[1], stem: stem[2], opts: [] }; return; }
      if (l.includes('  |  ')) out += `<div class="en-words">${l.split('|').map((w) => `<span>${P.math(w.trim())}</span>`).join('')}</div>`;
      else out += l.trim() ? line(l) : '<div class="q-gap"></div>';
    });
    flushCard(); flushPassage();
    return `<div class="en1">${out}</div>` + P.imgHTML(o.images);
  };
  // block of text + tables + images
  P.blockHTML = (o) => (P.isEn1(o) ? P.en1HTML(o) : P.isEn2(o) ? P.en2HTML(o) : o ? `<div>${P.math(o.text)}</div>${(o.tables || []).map(P.tableHTML).join('')}${P.imgHTML(o.images)}` : '');
  P.reviewBadge = (q) => (q.review && q.review.status === 'needs-review' ? `<span class="badge review" title="${P.esc(q.review.note || '')}">${P.T('যাচাই দরকার', 'Needs review')}</span>` : '');
  P.optionKeys = (q) => Object.keys(q.options || {});

  /* LaTeX -> plain Unicode text (used for DOCX and short previews) */
  const SUP = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '+': '⁺', '-': '⁻', 'n': 'ⁿ', 'x': 'ˣ' };
  const SUB = { '0': '₀', '1': '₁', '2': '₂', '3': '₃', '4': '₄', '5': '₅', '6': '₆', '7': '₇', '8': '₈', '9': '₉', '+': '₊', '-': '₋' };
  const SYM = { alpha: 'α', beta: 'β', gamma: 'γ', delta: 'δ', theta: 'θ', lambda: 'λ', mu: 'μ', pi: 'π', sigma: 'σ', omega: 'ω', Delta: 'Δ', Omega: 'Ω', phi: 'φ', rho: 'ρ', times: '×', div: '÷', pm: '±', leq: '≤', le: '≤', geq: '≥', ge: '≥', neq: '≠', ne: '≠', approx: '≈', cdot: '·', circ: '°', degree: '°', angle: '∠', triangle: '△', infty: '∞', therefore: '∴', because: '∵', rightarrow: '→', to: '→', parallel: '∥', perp: '⊥', sqrt: '√', ldots: '…', cdots: '⋯', in: '∈', cup: '∪', cap: '∩', subset: '⊂', emptyset: '∅', degree2: '°' };
  const mapChars = (s, m) => (s.split('').every((c) => m[c]) ? s.split('').map((c) => m[c]).join('') : null);
  const group = (s, i) => { // read {...} or one char starting at i; returns [text, nextIndex]
    if (s[i] === '{') { let d = 0, j = i; for (; j < s.length; j++) { if (s[j] === '{') d++; else if (s[j] === '}' && --d === 0) break; } return [s.slice(i + 1, j), j + 1]; }
    if (s[i] === '\\') { const m = /^\\[a-zA-Z]+/.exec(s.slice(i)); return m ? [m[0], i + m[0].length] : [s[i + 1] || '', i + 2]; }
    return [s[i] || '', i + 1];
  };
  // matrices become [a, b; c, d] (or |a, b; c, d| inside determinant bars) for DOCX and previews
  const MATRIX = /\\begin\{([bp]?)matrix\}([\s\S]*?)\\end\{\1matrix\}/g;
  const flat = (s) => s.replace(MATRIX, (m, kind, body) => {
    const rows = body.split('\\\\').map((r) => r.split('&').map((c) => c.trim()).join(', ')).filter((r) => r);
    const t = rows.join('; ');
    return kind === 'b' ? '[' + t + ']' : kind === 'p' ? '(' + t + ')' : t;
  });
  P.texToText = function tex(s) {
    s = flat(s);
    let out = '';
    for (let i = 0; i < s.length;) {
      const c = s[i];
      if (c === '\\') {
        const m = /^\\([a-zA-Z]+)/.exec(s.slice(i));
        if (m) {
          const name = m[1]; i += m[0].length;
          if (name === 'frac' || name === 'dfrac') { const [a, i1] = group(s, i); const [b, i2] = group(s, i1); i = i2; const A = tex(a), B = tex(b); out += (A.length > 1 ? '(' + A + ')' : A) + '/' + (B.length > 1 ? '(' + B + ')' : B); }
          else if (name === 'sqrt') { const [a, i1] = group(s, i); i = i1; const A = tex(a); out += '√' + (A.length > 1 ? '(' + A + ')' : A); }
          else if (name === 'text' || name === 'mathrm' || name === 'mathbf') { const [a, i1] = group(s, i); i = i1; out += tex(a); }
          else out += SYM[name] != null ? SYM[name] : '';
          if (/^[a-zA-Z]/.test(s[i] || '') && SYM[name] != null && !'×÷±'.includes(SYM[name])) { /* keep following letters */ }
        } else { out += s[i + 1] || ''; i += 2; }
      } else if (c === '^' || c === '_') {
        const [a, i1] = group(s, i + 1); i = i1; const A = tex(a); const r = mapChars(A, c === '^' ? SUP : SUB);
        out += r != null ? r : (c === '^' ? '^' : '_') + (A.length > 1 ? '(' + A + ')' : A);
      } else if (c === '{' || c === '}') i++;
      else { out += c; i++; }
    }
    return out;
  };
  P.plain = (t) => String(t == null ? '' : t).replace(/\[\[img:[^\]]+\]\]/g, P.T('[চিত্র]', '[figure]')).replace(/\$\$([\s\S]+?)\$\$/g, (m, x) => P.texToText(x)).replace(/\$([^$\n]+?)\$/g, (m, x) => P.texToText(x));

})(window.P);
