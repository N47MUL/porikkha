/* Shared by preview (HTML/print) and DOCX: numbering model + paper/answer-key HTML */
(function (P) {
  const dg = (paper, x) => (paper.digits === 'en' ? String(x) : P.bnDigits(x));
  P.dg = dg;
  // Numbered model: [{sec, items:[{no, r}]}]; question numbers run through the whole paper.
  P.paperModel = function (paper, data) {
    let no = 0;
    return paper.sections.map((sec) => ({ sec, items: sec.entries.map((e) => P.resolve(e, data)).filter(Boolean).map((r) => ({ no: ++no, r })) })).filter((m) => m.items.length || m.sec.heading);
  };
  function marksTxt(paper, m) { return `[${dg(paper, +(+m).toFixed(2))}]`; }
  function qHTML(paper, it, key) {
    const r = it.r, q = r.q, no = dg(paper, it.no) + (paper.digits === 'en' ? '.' : '।');
    let h = `<div class="p-q"><div class="qrow"><span class="qno">${no}</span><span class="qtxt">`;
    if (r.kind === 'cq') {
      h += P.blockHTML(q.stimulus);
      h += '</span></div>';
      const parts = r.part ? [r.part] : q.parts;
      parts.forEach((p) => {
        h += `<div class="p-part"><span>${P.esc(p.label)}.</span><span class="ptxt">${P.blockHTML(p)}</span><span class="qmk">${marksTxt(paper, r.part && r.e.marks != null ? r.marks : p.marks)}</span></div>`;
        if (key) h += keyBlock(p);
      });
      return h + '</div>';
    }
    h += P.blockHTML(q) + `</span><span class="qmk">${marksTxt(paper, r.marks)}</span></div>`;
    if (r.kind === 'mcq') {
      const keys = P.optionKeys(q), long = keys.some((k) => String(q.options[k]).length > 30);
      h += `<div class="p-opts ${long ? 'one' : ''}">${keys.map((k) => `<div>(${P.esc(k)}) ${P.math(q.options[k])}</div>`).join('')}</div>`;
      if (key) h += `<div class="p-ans"><b>${P.T('উত্তর', 'Answer')}:</b> ${q.answer ? `(${P.esc(q.answer)})` : P.T('উত্তর নেই', 'No answer')}${q.explanation ? ' — ' + P.math(q.explanation) : ''}</div>`;
    } else if (key) h += keyBlock(q);
    return h + '</div>';
  }
  function keyBlock(o) {
    const has = o.modelAnswer || o.rubric || o.explanation || o.answerTables;
    if (!has) return `<div class="p-ans muted">${P.T('(উত্তর দেওয়া নেই)', '(no answer provided)')}</div>`;
    return `<div class="p-ans">${o.modelAnswer ? `<div><b>${P.T('আদর্শ উত্তর', 'Model answer')}:</b> ${P.math(o.modelAnswer)}</div>` : ''}${P.answerTablesHTML(o)}${o.rubric ? `<div><b>${P.T('নম্বর-নির্দেশনা', 'Marking guide')}:</b> ${P.math(o.rubric)}</div>` : ''}${o.explanation ? `<div><b>${P.T('ব্যাখ্যা', 'Explanation')}:</b> ${P.math(o.explanation)}</div>` : ''}</div>`;
  }
  P.paperHTML = function (paper, data, opts) {
    opts = opts || {}; const key = !!opts.key, model = P.paperModel(paper, data), total = P.paperMarks(paper, data);
    const subj = data.subject.name;
    let h = `<div class="paper">`;
    if (paper.institution) h += `<h1>${P.esc(paper.institution)}</h1>`;
    h += `<p class="p-sub"><b>${P.esc(paper.title || '')}</b></p><p class="p-sub">${P.esc(data.cls.name)} · ${P.esc(subj)}${key ? ' — ' + P.T('উত্তরমালা', 'Answer key') : ''}</p>`;
    h += `<div class="p-meta"><span>${P.T('সময়', 'Time')}: ${paper.duration ? dg(paper, paper.duration) + ' ' + P.T('মিনিট', 'minutes') : '—'}</span><span>${P.T('পূর্ণমান', 'Full marks')}: ${dg(paper, +(+total).toFixed(2))}</span></div>`;
    if (paper.instructions && !key) h += `<div class="p-ins">${P.math(paper.instructions)}</div>`;
    const isEng = data.subject && (data.subject.id === 'english-1' || data.subject.id === 'english-2');
    model.forEach((m) => {
      if (m.sec.heading) h += `<h2 class="p-sec">${P.esc(m.sec.heading)}</h2>`;
      const ins = m.sec.instructions || P.autoInstruction(m.sec);
      if (ins && !key) h += `<div class="p-ins">${P.math(ins)}</div>`;
      const isMcqSec = m.items.length > 0 && m.items.every((it) => it.r.kind === 'mcq');
      const use2Col = !isEng && !key && m.items.length >= 2;
      if (use2Col) h += `<div class="${isMcqSec ? 'p-cols p-cols-mcq' : 'p-cols'}">`;
      m.items.forEach((it) => (h += qHTML(paper, it, key)));
      if (use2Col) h += `</div>`;
    });
    return h + '</div>';
  };
  P.paperIsEmpty = (paper) => !P.paperEntries(paper).length;
})(window.P);
