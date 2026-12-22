/* Teacher paper builder: details -> choose questions -> arrange -> preview */
(async function () {
  P.shell('teacher', 'teacher');
  const root = P.$('#builder');
  const cat = await P.loadCatalog().catch((e) => { root.innerHTML = `<div class="notice bad">${P.T('ডেটা লোড করা যায়নি: ', 'Could not load data: ')}${P.esc(e.message)}</div>`; return null; });
  if (!cat) return;
  const T = { stage: 'setup', classId: null, subjectId: null, data: null, units: [], chapters: [], paper: null, active: 0, f: { chapter: '', type: '', diff: '', min: '', max: '', source: '', text: '' }, limit: 30, replacing: null, mix: { easy: 40, medium: 40, hard: 20 }, usePattern: true };
  const save = () => { if (T.paper) P.store.savePaper({ classId: T.classId, subjectId: T.subjectId, chapters: T.chapters, paper: T.paper, active: T.active }); };
  const blankPaper = () => ({ title: '', institution: '', duration: '', fullMarks: '', instructions: '', digits: 'bn', sections: [P.emptySection(1)] });

  async function loadSubject(cid, sid) {
    T.data = await P.loadSubject(cid, sid); T.units = P.makeUnits(T.data.questions);
    if (T.data.subject.demo) P.demoBanner();
  }
  const typeKeys = () => Array.from(new Set(T.units.map((u) => u.typeKey))).sort((a, b) => (a === 'mcq' ? 0 : a === 'cq' ? 1 : a.startsWith('cq:') ? 2 : 3) - (b === 'mcq' ? 0 : b === 'cq' ? 1 : b.startsWith('cq:') ? 2 : 3));

  // ---------- SETUP ----------
  function renderSetup() {
    const c = T.classId ? P.getClass(cat, T.classId) : null, subs = c ? c.subjects : [];
    let h = `<div class="card"><h2>${P.T('১. পরীক্ষার তথ্য', 'Step 1 — Exam details')}</h2><div class="grid2"><div><label class="f">${P.T('শ্রেণি', 'Class')}</label><select id="cls"><option value="">—</option>${cat.classes.map((x) => `<option value="${x.id}" ${T.classId == x.id ? 'selected' : ''}>${P.esc(x.name)}</option>`).join('')}</select>
      <label class="f">${P.T('বিষয়', 'Subject')}</label><select id="sub"><option value="">—</option>${subs.map((s) => `<option value="${s.id}" ${T.subjectId === s.id ? 'selected' : ''}>${P.esc(s.name)}${s.demo ? ' (DEMO)' : ''}</option>`).join('')}</select>${c && !subs.length ? `<div class="notice warn">${P.T('এই শ্রেণির কোনো বিষয় এখনো যোগ করা হয়নি।', 'No subjects added for this class yet.')}</div>` : ''}</div>`;
    h += `<div>${T.data ? `<div class="ch-toolbar" style="margin-top:12px"><span class="ch-count-pill">✅ ${P.n(T.chapters.length)} / ${P.n(T.data.subject.chapters.length)} ${P.T('অধ্যায়', 'chapters')}</span><span class="spacer"></span><button class="ch-mini-btn" type="button" data-allch="1">${P.T('সব', 'All')}</button><button class="ch-mini-btn" type="button" data-allch="0">${P.T('বাদ দাও', 'None')}</button></div>${P.chapterPickerHTML(T.data.subject.chapters, (ch) => { const on = T.chapters.includes(ch.id); return `<label class="ch-card ${on ? 'on' : ''}"><input type="checkbox" data-ch="${ch.id}" ${on ? 'checked' : ''}><span class="ch-name">${P.esc(ch.name)}</span></label>`; })}` : `<p class="muted">${P.T('আগে শ্রেণি ও বিষয় বাছাই করো।', 'Choose class and subject first.')}</p>`}</div></div></div>`;
    if (T.data) {
      const pp = T.data.pattern;
      h += `<div class="card"><h2>${P.T('২. প্রশ্নপত্রের কাঠামো', 'Step 2 — Paper structure')}</h2>`;
      h += pp ? `<label class="chip ${T.usePattern ? 'on' : ''}"><input type="radio" name="pat" value="1" ${T.usePattern ? 'checked' : ''}> ${P.T('বিষয়ের প্যাটার্ন ব্যবহার করো: ', 'Use the subject pattern: ')}<b>${P.esc(pp.title || '')}</b></label> <label class="chip ${!T.usePattern ? 'on' : ''}"><input type="radio" name="pat" value="0" ${!T.usePattern ? 'checked' : ''}> ${P.T('নিজে সাজাব (খালি)', 'Build my own (blank)')}</label><p class="muted small">${P.T('প্যাটার্ন বাছলেও পরে সবকিছু বদলাতে পারবে।', 'Even with a pattern you can change everything later.')}</p>` : `<p class="muted">${P.T('এই বিষয়ের কোনো প্যাটার্ন ফাইল নেই — খালি কাঠামো থেকে শুরু হবে।', 'This subject has no pattern file — you start from a blank structure.')}</p>`;
      h += `<button class="btn" id="startBuild" ${T.chapters.length ? '' : 'disabled'}>${P.T('প্রশ্ন বাছাই শুরু করো →', 'Start choosing questions →')}</button></div>`;
    }
    const d = P.store.paper();
    if (d && d.paper) h = `<div class="notice">${P.T('আগের একটি খসড়া আছে।', 'You have a saved draft.')} <button class="btn sm" id="resume">${P.T('খসড়া চালু করো', 'Continue draft')}</button> <button class="btn sm ghost" id="dropdraft">${P.T('খসড়া মুছো', 'Discard draft')}</button></div>` + h;
    root.innerHTML = h;
  }

  // ---------- BUILD ----------
  const secName = (s, i) => s.heading || P.T('বিভাগ ' + P.n(i + 1), 'Section ' + (i + 1));
  const excerpt = (r) => { const t = r.kind === 'cq' ? (r.part ? r.part.text : (r.q.stimulus && r.q.stimulus.text) || '') : r.q.text; const p = P.plain(t || ''); return p.length > 90 ? p.slice(0, 90) + '…' : p; };
  const flt = () => ({ chapters: T.f.chapter ? [T.f.chapter] : T.chapters, types: T.f.type ? [T.f.type] : null, difficulties: T.f.diff ? [T.f.diff] : null, minMarks: T.f.min, maxMarks: T.f.max, source: T.f.source, text: T.f.text });

  function renderBuild() {
    const D = T.data, paper = T.paper, total = P.paperMarks(paper, D), warns = P.checkPaper(paper, D);
    const inPaper = new Set(P.paperEntries(paper).map(P.uid));
    const list = P.filterUnits(T.units, flt());
    const dc = P.countBy(P.paperEntries(paper).map((e) => ({ d: (P.resolve(e, D) || {}).difficulty || 'unrated' })), 'd'); const nTot = Object.values(dc).reduce((a, b) => a + b, 0) || 1;
    let h = `<div class="row" style="margin-bottom:10px"><button class="btn ghost sm" id="backSetup">${P.T('← তথ্য বদলাও', '← Change details')}</button><span class="spacer"></span><button class="btn" id="toPreview">${P.T('প্রিভিউ ও ডাউনলোড →', 'Preview & download →')}</button></div>`;
    h += `<div class="card"><div class="grid2"><div><label class="f">${P.T('প্রতিষ্ঠান / পরীক্ষার নাম (ঐচ্ছিক)', 'Institution (optional)')}</label><input type="text" data-p="institution" value="${P.esc(paper.institution)}"><label class="f">${P.T('প্রশ্নপত্রের শিরোনাম', 'Paper title')}</label><input type="text" data-p="title" value="${P.esc(paper.title)}" placeholder="${P.T('যেমন: মাসিক পরীক্ষা', 'e.g. Monthly test')}"></div><div class="row" style="align-items:flex-start"><div style="flex:1;min-width:120px"><label class="f">${P.T('সময় (মিনিট)', 'Time (min)')}</label><input type="number" min="0" data-p="duration" value="${P.esc(paper.duration)}"></div><div style="flex:1;min-width:120px"><label class="f">${P.T('পূর্ণমান (ঐচ্ছিক)', 'Full marks (optional)')}</label><input type="number" min="0" data-p="fullMarks" value="${P.esc(paper.fullMarks)}"></div><div style="flex:1;min-width:120px"><label class="f">${P.T('সংখ্যা', 'Digits')}</label><select data-p="digits"><option value="bn" ${paper.digits !== 'en' ? 'selected' : ''}>১২৩</option><option value="en" ${paper.digits === 'en' ? 'selected' : ''}>123</option></select></div></div></div><label class="f">${P.T('সাধারণ নির্দেশনা (ঐচ্ছিক)', 'General instructions (optional)')}</label><textarea data-p="instructions" style="min-height:60px">${P.esc(paper.instructions)}</textarea></div>`;
    h += `<div class="builder"><div><div class="card"><h2>${P.T('প্রশ্নব্যাংক', 'Question bank')}</h2>`;
    if (T.replacing) h += `<div class="notice warn">${P.T('প্রতিস্থাপন মোড: নতুন প্রশ্ন বেছে নাও।', 'Replace mode: pick the new question.')} <button class="btn sm ghost" id="cancelRep">${P.T('বাতিল', 'Cancel')}</button></div>`;
    h += `<div class="filters"><div><label class="f">${P.T('অধ্যায়', 'Chapter')}</label><select data-f="chapter"><option value="">${P.T('সব', 'All')}</option>${T.chapters.map((id) => `<option value="${id}" ${T.f.chapter === id ? 'selected' : ''}>${P.esc(D.chapterName[id])}</option>`).join('')}</select></div><div><label class="f">${P.T('ধরন', 'Type')}</label><select data-f="type"><option value="">${P.T('সব', 'All')}</option>${typeKeys().map((k) => `<option value="${P.esc(k)}" ${T.f.type === k ? 'selected' : ''}>${P.esc(P.partLabel(D.subject, k))}</option>`).join('')}</select></div><div><label class="f">${P.T('কঠিনতা', 'Difficulty')}</label><select data-f="diff"><option value="">${P.T('সব', 'All')}</option>${['easy', 'medium', 'hard', 'unrated'].map((d) => `<option value="${d}" ${T.f.diff === d ? 'selected' : ''}>${P.diffLabel(d)}</option>`).join('')}</select></div><div><label class="f">${P.T('নম্বর (ন্যূনতম–সর্বোচ্চ)', 'Marks (min–max)')}</label><div class="row" style="flex-wrap:nowrap"><input type="number" data-f="min" value="${P.esc(T.f.min)}" style="width:50%"><input type="number" data-f="max" value="${P.esc(T.f.max)}" style="width:50%"></div></div><div><label class="f">${P.T('উৎস', 'Source')}</label><input type="text" data-f="source" value="${P.esc(T.f.source)}"></div><div><label class="f">${P.T('শব্দ খোঁজো', 'Search text')}</label><input type="text" data-f="text" value="${P.esc(T.f.text)}"></div></div><p class="muted small">${P.T(`${P.n(list.length)}টি পাওয়া গেছে`, `${list.length} found`)}${list.length > T.limit ? P.T(` (প্রথম ${P.n(T.limit)}টি দেখানো হচ্ছে)`, ` (showing first ${T.limit})`) : ''}</p>`;
    h += list.slice(0, T.limit).map((u) => {
      const r = P.resolve(P.unitEntry(u), D); const picked = inPaper.has(u.uid);
      return `<div class="qline ${picked ? 'picked' : ''}"><div class="body"><div class="row" style="gap:4px"><span class="badge">${P.esc(P.partLabel(D.subject, u.typeKey))}</span><span class="badge">${P.esc(D.chapterName[u.chapter] || u.chapter)}</span><span class="badge">${P.fmt(u.marks)} ${P.T('নম্বর', 'marks')}</span>${P.diffBadge(u.difficulty)}${P.reviewBadge(u.q)}${u.q.source ? `<span class="badge">${P.esc(u.q.source)}</span>` : ''}</div><div style="margin-top:4px">${previewHTML(r)}</div></div><button class="btn sm ${picked && !T.replacing ? 'ghost' : ''}" data-add="${P.esc(u.uid)}" ${picked && !T.replacing ? 'disabled' : ''}>${T.replacing ? P.T('এটি দিয়ে বদলাও', 'Use this') : picked ? P.T('যোগ হয়েছে', 'Added') : P.T('+ যোগ', '+ Add')}</button></div>`;
    }).join('');
    if (list.length > T.limit) h += `<button class="btn ghost" id="more">${P.T('আরও দেখাও', 'Show more')}</button>`;
    h += `</div></div><div><div class="card"><h2>${P.T('তোমার প্রশ্নপত্র', 'Your paper')}</h2><div class="row"><span>${P.T('মোট প্রশ্ন', 'Questions')}: <b>${P.n(P.paperEntries(paper).length)}</b></span><span>${P.T('মোট নম্বর', 'Total marks')}: <b>${P.fmt(total)}</b></span></div><div class="bar" title="${P.T('কঠিনতা', 'Difficulty')}">${[['easy', 'e'], ['medium', 'm'], ['hard', 'h'], ['unrated', 'u'], ['mixed', 'u']].map((x) => (dc[x[0]] ? `<i class="${x[1]}" style="width:${(dc[x[0]] / nTot) * 100}%"></i>` : '')).join('')}</div><div class="small muted">${['easy', 'medium', 'hard', 'unrated'].map((d) => `${P.diffLabel(d)}: ${P.n(dc[d] || 0)}`).join(' · ')}</div>${warns.map((w) => `<div class="notice warn">${P.esc(w)}</div>`).join('')}</div>`;
    h += `<div class="card"><b>${P.T('র‍্যান্ডম ভরাও — কঠিনতার অনুপাত', 'Auto-fill — difficulty mix')}</b><div class="row" style="margin-top:6px">${['easy', 'medium', 'hard'].map((l) => `<span>${P.diffLabel(l)} <input class="mini" type="number" min="0" data-mix="${l}" value="${T.mix[l]}">%</span>`).join('')}</div><p class="muted small">${P.T('বিভাগে ধরন ও সংখ্যা ঠিক করা থাকলে "ভরাও" চাপো। শুধু কঠিনতা নির্ধারিত প্রশ্ন থেকে নেওয়া হবে; পরে হাতে বদলাতে পারবে।', 'If a section has a type and number, press Fill. Only rated questions are used; you can change them by hand afterwards.')}</p></div>`;
    paper.sections.forEach((s, si) => {
      const active = si === T.active, marks = P.sectionMarks(s, D);
      h += `<div class="sec-box" style="${active ? 'border-style:solid;background:#faf8ff' : ''}"><div class="row"><label class="chip ${active ? 'on' : ''}"><input type="radio" name="act" data-act="${si}" ${active ? 'checked' : ''}> ${P.T('এখানে যোগ হবে', 'Add here')}</label><span class="spacer"></span><span class="muted small">${P.fmt(marks)} ${P.T('নম্বর', 'marks')}</span><button class="btn sm ghost" data-delsec="${si}">${P.T('বিভাগ মুছো', 'Remove section')}</button></div>
      <label class="f">${P.T('বিভাগের শিরোনাম', 'Section heading')}</label><input type="text" data-sh="${si}" value="${P.esc(s.heading)}"><label class="f">${P.T('বিভাগের নির্দেশনা', 'Section instructions')}</label><input type="text" data-si="${si}" value="${P.esc(s.instructions)}">
      <div class="row" style="margin-top:6px"><span class="small">${P.T('ধরন', 'Type')}: <select data-st="${si}" style="width:auto"><option value="">—</option>${typeKeys().map((k) => `<option value="${P.esc(k)}" ${s.questionType === k ? 'selected' : ''}>${P.esc(P.partLabel(D.subject, k))}</option>`).join('')}</select></span><span class="small">${P.T('সংখ্যা', 'Count')}: <input class="mini" type="number" min="0" data-sc="${si}" value="${s.count || ''}"></span><span class="small">${P.T('উত্তর দিতে হবে', 'Attempt')}: <input class="mini" type="number" min="0" data-sa="${si}" value="${s.attempt || ''}"></span><button class="btn sm" data-fill="${si}" ${s.questionType && s.count ? '' : 'disabled'}>${P.T('ভরাও', 'Fill')}</button></div>`;
      h += s.entries.map((e, ei) => { const r = P.resolve(e, D); if (!r) return `<div class="qline"><div class="body muted">${P.T('প্রশ্ন নেই', 'missing')}</div><button class="btn sm danger" data-rm="${si}:${ei}">✕</button></div>`; return `<div class="qline"><div class="body"><b>${P.n(ei + 1)}.</b> ${P.esc(excerpt(r))}<div>${P.diffBadge(r.difficulty)}<span class="badge">${P.esc(P.partLabel(D.subject, r.part ? 'cq:' + r.part.label : r.kind === 'cq' ? 'cq' : r.q.type))}</span> ${P.T('নম্বর', 'Marks')}: <input class="mini" type="number" min="0" step="0.5" data-mk="${si}:${ei}" value="${r.marks}"></div></div><div class="row" style="flex-direction:column;gap:4px"><button class="btn sm ghost" data-up="${si}:${ei}" ${ei === 0 ? 'disabled' : ''} aria-label="up">↑</button><button class="btn sm ghost" data-down="${si}:${ei}" ${ei === s.entries.length - 1 ? 'disabled' : ''} aria-label="down">↓</button></div><div class="row" style="flex-direction:column;gap:4px"><button class="btn sm ghost" data-rep="${si}:${ei}">${P.T('বদলাও', 'Replace')}</button><button class="btn sm danger" data-rm="${si}:${ei}">${P.T('মুছো', 'Remove')}</button></div></div>`; }).join('');
      if (!s.entries.length) h += `<p class="muted small">${P.T('এই বিভাগে এখনো প্রশ্ন নেই।', 'No questions in this section yet.')}</p>`;
      h += '</div>';
    });
    h += `<button class="btn ghost" id="addSec">${P.T('+ নতুন বিভাগ', '+ New section')}</button></div></div>`;
    const keep = window.scrollY; root.innerHTML = h; window.scrollTo(0, keep);
  }
  function previewHTML(r) {
    if (r.kind === 'mcq') return `${P.math(r.q.text)}<div class="small muted">${P.optionKeys(r.q).map((k) => `(${P.esc(k)}) ${P.math(r.q.options[k])}`).join(' &nbsp; ')}${r.q.answer ? ' &nbsp; <b>✔ ' + P.esc(r.q.answer) + '</b>' : ''}</div>`;
    if (r.kind === 'cq') return r.part ? `<div class="stim small">${P.math(r.q.stimulus.text)}</div><b>${P.esc(r.part.label)}.</b> ${P.math(r.part.text)}` : `<div class="stim small">${P.math(r.q.stimulus.text)}</div>${r.q.parts.map((p) => `<div><b>${P.esc(p.label)}.</b> ${P.math(p.text)} <span class="badge">${P.fmt(p.marks)}</span></div>`).join('')}`;
    return P.math(r.q.text);
  }

  function addUnit(uid) {
    const u = T.units.find((x) => x.uid === uid); if (!u) return; const e = P.unitEntry(u);
    if (T.replacing) { const { si, ei } = T.replacing; e.marks = null; T.paper.sections[si].entries[ei] = e; T.replacing = null; T.f.type = ''; }
    else { const sec = T.paper.sections[T.active]; if (sec.marksEach && u.kind !== 'cq' && !P.FIXED_MARK_TYPES.includes(u.q.type)) e.marks = sec.marksEach; sec.entries.push(e); }
    save(); renderBuild();
  }
  function fill(si) {
    const s = T.paper.sections[si]; const used = new Set(P.paperEntries(T.paper).map((e) => e.q)); s.entries.forEach((e) => used.delete(e.q)); s.entries = [];
    const pool = P.filterUnits(T.units, { chapters: T.chapters, types: [s.questionType] });
    const r = P.draw(pool, s.count, T.mix, used);
    r.picked.forEach((u) => { const e = P.unitEntry(u); if (s.marksEach && !P.FIXED_MARK_TYPES.includes(u.q.type)) e.marks = s.marksEach; s.entries.push(e); });
    if (r.shortage) P.toast(P.T(`প্রশ্নব্যাংকে ${P.n(r.shortage)}টি প্রশ্ন কম পড়ল (কঠিনতা নির্ধারিত প্রশ্ন থেকে)`, `${r.shortage} short in the bank (rated questions only)`));
    save(); renderBuild();
  }
  const pos = (v) => v.split(':').map(Number);

  root.addEventListener('click', async (e) => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.allch) { T.chapters = P.applyAllch(T.chapters, T.data.subject.chapters, d.allch, d.grp || ''); renderSetup(); }
    else if (b.id === 'startBuild') { T.paper = T.usePattern && T.data.pattern ? Object.assign(blankPaper(), P.paperFromPattern(T.data.pattern)) : blankPaper(); T.active = 0; T.stage = 'build'; save(); renderBuild(); window.scrollTo(0, 0); }
    else if (b.id === 'resume') { const dr = P.store.paper(); T.classId = dr.classId; T.subjectId = dr.subjectId; await loadSubject(dr.classId, dr.subjectId); T.chapters = dr.chapters; T.paper = Object.assign(blankPaper(), dr.paper); T.active = dr.active || 0; T.stage = 'build'; renderBuild(); }
    else if (b.id === 'dropdraft') { P.store.clearPaper(); renderSetup(); }
    else if (b.id === 'backSetup') { T.stage = 'setup'; renderSetup(); }
    else if (b.id === 'toPreview') { save(); location.href = 'preview.html'; }
    else if (b.id === 'more') { T.limit += 30; renderBuild(); }
    else if (b.id === 'cancelRep') { T.replacing = null; T.f.type = ''; renderBuild(); }
    else if (b.id === 'addSec') { T.paper.sections.push(P.emptySection(T.paper.sections.length + 1)); T.active = T.paper.sections.length - 1; save(); renderBuild(); }
    else if (d.add) addUnit(d.add);
    else if (d.fill) { const s = T.paper.sections[+d.fill]; if (!s.entries.length || await P.confirm(P.T('আবার ভরাবে?', 'Fill again?'), P.T('এই বিভাগের বর্তমান প্রশ্নগুলো বদলে যাবে।', 'The current questions in this section will be replaced.'), P.T('ভরাও', 'Fill'), P.T('না', 'Cancel'))) fill(+d.fill); }
    else if (d.delsec) { const si = +d.delsec; const s = T.paper.sections[si]; if (s.entries.length && !(await P.confirm(P.T('বিভাগ মুছবে?', 'Remove section?'), P.T('এই বিভাগের সব প্রশ্ন প্রশ্নপত্র থেকে সরে যাবে (প্রশ্নব্যাংক অক্ষত থাকবে)।', 'Its questions leave the paper (the bank is unchanged).'), P.T('মুছো', 'Remove'), P.T('না', 'Cancel')))) return; T.paper.sections.splice(si, 1); if (!T.paper.sections.length) T.paper.sections.push(P.emptySection(1)); T.active = Math.min(T.active, T.paper.sections.length - 1); save(); renderBuild(); }
    else if (d.rm) { const [si, ei] = pos(d.rm); T.paper.sections[si].entries.splice(ei, 1); save(); renderBuild(); }
    else if (d.up || d.down) { const [si, ei] = pos(d.up || d.down), a = T.paper.sections[si].entries, j = d.up ? ei - 1 : ei + 1; [a[ei], a[j]] = [a[j], a[ei]]; save(); renderBuild(); }
    else if (d.rep) { const [si, ei] = pos(d.rep); const en = T.paper.sections[si].entries[ei]; const r = P.resolve(en, T.data); T.replacing = { si, ei }; T.f.type = r ? (r.part ? 'cq:' + r.part.label : r.kind === 'cq' ? 'cq' : r.q.type) : ''; renderBuild(); window.scrollTo(0, 0); }
  });
  root.addEventListener('change', async (e) => {
    const t = e.target, d = t.dataset;
    if (t.id === 'cls') { T.classId = t.value ? (isNaN(+t.value) ? t.value : +t.value) : null; T.subjectId = null; T.data = null; T.chapters = []; renderSetup(); }
    else if (t.id === 'sub') { T.subjectId = t.value || null; if (T.subjectId) { await loadSubject(T.classId, T.subjectId); T.chapters = T.data.subject.chapters.map((c) => c.id); } else T.data = null; renderSetup(); }
    else if (d.ch) { T.chapters = t.checked ? T.chapters.concat(d.ch) : T.chapters.filter((x) => x !== d.ch); renderSetup(); }
    else if (t.name === 'pat') { T.usePattern = t.value === '1'; renderSetup(); }
    else if (d.p) { T.paper[d.p] = t.value; save(); if (d.p === 'duration' || d.p === 'fullMarks' || d.p === 'digits') renderBuild(); }
    else if (d.f) { T.f[d.f] = t.value; T.limit = 30; renderBuild(); }
    else if (d.mix) { T.mix[d.mix] = Math.max(0, +t.value || 0); }
    else if (d.act != null && t.checked) { T.active = +d.act; save(); renderBuild(); }
    else if (d.sh != null) { T.paper.sections[+d.sh].heading = t.value; save(); renderBuild(); }
    else if (d.si != null) { T.paper.sections[+d.si].instructions = t.value; save(); }
    else if (d.st != null) { T.paper.sections[+d.st].questionType = t.value; save(); renderBuild(); }
    else if (d.sc != null) { T.paper.sections[+d.sc].count = +t.value || null; save(); renderBuild(); }
    else if (d.sa != null) { T.paper.sections[+d.sa].attempt = +t.value || null; save(); renderBuild(); }
    else if (d.mk) { const [si, ei] = pos(d.mk); T.paper.sections[si].entries[ei].marks = t.value === '' ? null : Math.max(0, +t.value); save(); renderBuild(); }
  });
  const dr0 = P.store.paper();
  if (new URLSearchParams(location.search).get('resume') && dr0 && dr0.paper) {
    T.classId = dr0.classId; T.subjectId = dr0.subjectId; await loadSubject(dr0.classId, dr0.subjectId); T.chapters = dr0.chapters; T.paper = Object.assign(blankPaper(), dr0.paper); T.active = dr0.active || 0; T.stage = 'build'; renderBuild();
  } else renderSetup();
})();
