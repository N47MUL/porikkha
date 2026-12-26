/* Teacher paper builder, two steps: choose class/subject -> ready paper (swap, remove, print) */
(async function () {
  P.shell('teacher', 'teacher');
  const root = P.$('#builder');
  const cat = await P.loadCatalog().catch((e) => { root.innerHTML = `<div class="notice bad">${P.T('ডেটা লোড করা যায়নি: ', 'Could not load data: ')}${P.esc(e.message)}</div>`; return null; });
  if (!cat) return;
  const T = { stage: 'setup', classId: null, subjectId: null, data: null, units: [], chapters: [], paper: null, active: 0, counts: {}, chOpen: false, optOpen: false, open: null, f: { chapter: '', text: '' }, limit: 30 };
  const save = () => { if (T.paper) P.store.savePaper({ classId: T.classId, subjectId: T.subjectId, chapters: T.chapters, paper: T.paper, active: T.active }); };
  const blankPaper = () => ({ title: '', institution: '', duration: '', fullMarks: '', instructions: '', digits: 'bn', sections: [P.emptySection(1)] });
  const typeOf = (r) => (r.part ? 'cq:' + r.part.label : r.kind === 'cq' ? 'cq' : r.q.type);
  const label = (k) => P.partLabel(T.data.subject, k);
  const typeKeys = () => Array.from(new Set(T.units.map((u) => u.typeKey))).sort((a, b) => (a === 'mcq' ? 0 : a === 'cq' ? 1 : a.startsWith('cq:') ? 3 : 2) - (b === 'mcq' ? 0 : b === 'cq' ? 1 : b.startsWith('cq:') ? 3 : 2));
  const mainTypes = () => typeKeys().filter((k) => !k.startsWith('cq:'));
  const DEFAULT_COUNT = { mcq: 25, cq: 8 };
  const countFor = (k) => (T.counts[k] != null ? T.counts[k] : Math.min(DEFAULT_COUNT[k] || 0, T.units.filter((u) => u.typeKey === k && T.chapters.includes(u.chapter)).length));

  async function loadSubject(cid, sid) {
    T.data = await P.loadSubject(cid, sid); T.units = P.makeUnits(T.data.questions); T.counts = {};
    if (T.data.subject.demo) P.demoBanner();
  }
  async function openDraft() {
    const d = P.store.paper();
    T.classId = d.classId; T.subjectId = d.subjectId; await loadSubject(d.classId, d.subjectId);
    T.chapters = d.chapters; T.paper = Object.assign(blankPaper(), d.paper); T.active = Math.min(d.active || 0, T.paper.sections.length - 1); T.stage = 'paper'; renderPaper();
  }

  // ---------- choosing questions ----------
  // questions that fit a section: its type, the chosen chapters and, if the pattern says so, one chapter group
  function pool(s) {
    let list = P.filterUnits(T.units, { chapters: T.chapters, types: s.questionType ? [s.questionType] : null });
    if (s.filterGroup) { const ids = new Set(T.data.subject.chapters.filter((c) => c.group === s.filterGroup).map((c) => c.id)); list = list.filter((u) => ids.has(u.chapter)); }
    return list;
  }
  const usedIds = () => new Set(P.paperEntries(T.paper).map((e) => e.q));
  const entryFor = (s, u) => { const e = P.unitEntry(u); if (s.marksEach && u.kind !== 'cq' && !P.FIXED_MARK_TYPES.includes(u.q.type)) e.marks = s.marksEach; return e; };

  function makePaper() {
    const pat = T.data.pattern;
    T.paper = blankPaper();
    if (pat) Object.assign(T.paper, P.paperFromPattern(pat));
    else {
      const secs = mainTypes().filter((k) => countFor(k) > 0).map((k, i) => Object.assign(P.emptySection(i + 1), { heading: label(k), questionType: k, count: countFor(k) }));
      if (secs.length) T.paper.sections = secs;
    }
    let short = 0; const used = new Set();
    T.paper.sections.forEach((s) => {
      if (!s.questionType || !s.count) return;
      const r = P.draw(pool(s), s.count, null, used);
      r.picked.forEach((u) => { used.add(u.q.id); s.entries.push(entryFor(s, u)); });
      short += r.shortage;
    });
    T.active = 0; T.stage = 'paper'; T.open = null; T.optOpen = false; save(); renderPaper(); window.scrollTo(0, 0);
    if (short) P.toast(P.T(`প্রশ্নব্যাংকে ${P.n(short)}টি প্রশ্ন কম পড়ল`, `${short} questions short in the bank`));
  }
  function swap(ei) {
    const s = T.paper.sections[T.active], old = P.resolve(s.entries[ei], T.data);
    const type = s.questionType || (old && typeOf(old));
    const r = P.draw(pool(Object.assign({}, s, { questionType: type })), 1, null, usedIds());
    if (!r.picked.length) { P.toast(P.T('এই ধরনের আর কোনো প্রশ্ন নেই', 'No other question of this type')); return; }
    s.entries[ei] = entryFor(s, r.picked[0]); save(); renderPaper();
  }

  // ---------- STEP 1 ----------
  function renderSetup() {
    const c = T.classId ? P.getClass(cat, T.classId) : null, subs = c ? c.subjects : [];
    const d = P.store.paper();
    let h = d && d.paper ? `<div class="notice">${P.T('আগের একটি প্রশ্নপত্র আছে।', 'You have a saved paper.')} <button class="btn sm" id="resume">${P.T('সেটা খোলো', 'Open it')}</button></div>` : '';
    h += `<div class="card t-setup"><div class="t-pick"><div><label class="f" for="cls">${P.T('শ্রেণি', 'Class')}</label><select id="cls"><option value="">${P.T('বেছে নাও', 'Choose')}</option>${cat.classes.map((x) => `<option value="${x.id}" ${T.classId == x.id ? 'selected' : ''}>${P.esc(x.name)}</option>`).join('')}</select></div><div><label class="f" for="sub">${P.T('বিষয়', 'Subject')}</label><select id="sub" ${subs.length ? '' : 'disabled'}><option value="">${P.T('বেছে নাও', 'Choose')}</option>${subs.map((s) => `<option value="${s.id}" ${T.subjectId === s.id ? 'selected' : ''}>${P.esc(s.name)}${s.demo ? ' (DEMO)' : ''}</option>`).join('')}</select></div></div>`;
    if (c && !subs.length) h += `<div class="notice warn">${P.T('এই শ্রেণির কোনো বিষয় এখনো যোগ করা হয়নি।', 'No subjects added for this class yet.')}</div>`;
    if (T.data) {
      const all = T.data.subject.chapters;
      h += `<details class="t-more" id="chBox" ${T.chOpen ? 'open' : ''}><summary>${P.T('অধ্যায়', 'Chapters')}: <b>${T.chapters.length === all.length ? P.T('সব', 'All') : P.T(`${P.n(T.chapters.length)}টি`, String(T.chapters.length))}</b></summary><div class="ch-toolbar"><span class="spacer"></span><button class="ch-mini-btn" type="button" data-allch="1">${P.T('সব', 'All')}</button><button class="ch-mini-btn" type="button" data-allch="0">${P.T('বাদ দাও', 'None')}</button></div>${P.chapterPickerHTML(all, (ch) => { const on = T.chapters.includes(ch.id); return `<label class="ch-card ${on ? 'on' : ''}"><input type="checkbox" data-ch="${ch.id}" ${on ? 'checked' : ''}><span class="ch-name">${P.esc(ch.name)}</span></label>`; })}</details>`;
      if (!T.data.pattern) h += `<div class="t-counts">${mainTypes().map((k) => `<label>${P.esc(label(k))}<input type="number" min="0" inputmode="numeric" data-count="${P.esc(k)}" value="${countFor(k)}"></label>`).join('')}</div>`;
    }
    h += `<button class="btn t-go" id="make" ${T.data && T.chapters.length ? '' : 'disabled'}>${P.T('প্রশ্নপত্র বানাও', 'Make the paper')}</button></div>`;
    root.innerHTML = h;
  }

  // ---------- STEP 2 ----------
  const excerpt = (r) => { const t = r.kind === 'cq' ? (r.part ? r.part.text : (r.q.stimulus && r.q.stimulus.text) || '') : r.q.text; const p = P.plain(t || ''); return p.length > 140 ? p.slice(0, 140) + '…' : p; };
  const chipName = (s, i) => (s.questionType === 'mcq' ? 'MCQ' : s.filterGroup || (s.heading || (s.questionType ? label(s.questionType) : P.T('বিভাগ ' + P.n(i + 1), 'Section ' + (i + 1)))).replace(/^\s*[\d০-৯]+[.)।]\s*/, ''));
  function previewHTML(r) {
    if (r.kind === 'cq') { const stim = `<div class="stim small">${P.blockHTML(r.q.stimulus)}</div>`; return r.part ? `${stim}<b>${P.esc(r.part.label)}.</b> ${P.blockHTML(r.part)}` : `${stim}${r.q.parts.map((p) => `<div><b>${P.esc(p.label)}.</b> <span class="badge">${P.fmt(p.marks)}</span>${P.blockHTML(p)}</div>`).join('')}`; }
    if (r.kind === 'mcq') return `${P.blockHTML(r.q)}<div class="small muted">${P.optionKeys(r.q).map((k) => `(${P.esc(k)}) ${P.math(r.q.options[k])}`).join(' &nbsp; ')}${r.q.answer ? ' &nbsp; <b>✔ ' + P.esc(r.q.answer) + '</b>' : ''}</div>`;
    return P.blockHTML(r.q);
  }
  function renderPaper() {
    const D = T.data, paper = T.paper, s = paper.sections[T.active];
    const n = P.paperEntries(paper).length, keep = window.scrollY;
    let h = `<div class="row t-head"><button class="btn ghost sm" id="back">${P.T('← নতুন করে', '← Start again')}</button><span class="spacer"></span><span><b>${P.n(n)}</b>${P.T('টি প্রশ্ন', ' questions')} · <b>${P.fmt(P.paperMarks(paper, D))}</b> ${P.T('নম্বর', 'marks')}</span></div>`;
    h += `<div class="t-cols"><div class="card"><div class="t-tabs">${paper.sections.map((x, i) => `<button type="button" class="chip ${i === T.active ? 'on' : ''}" data-tab="${i}">${P.esc(chipName(x, i))} <b>${P.n(x.entries.length)}</b></button>`).join('')}</div>`;
    if (s.count && s.entries.length < s.count) h += `<p class="small t-short">${P.T(`এই বিভাগে ${P.n(s.count)}টি লাগে, আছে ${P.n(s.entries.length)}টি।`, `This section needs ${s.count}, has ${s.entries.length}.`)}</p>`;
    h += s.entries.map((e, ei) => {
      const r = P.resolve(e, D);
      if (!r) return `<div class="t-q"><p class="muted">${P.T('প্রশ্নটি আর নেই', 'Question missing')}</p><div class="t-acts"><button type="button" class="t-del" data-rm="${ei}">${P.T('বাদ', 'Remove')}</button></div></div>`;
      const open = T.open === r.uid;
      return `<div class="t-q"><div class="t-text" data-open="${P.esc(r.uid)}" role="button" tabindex="0" aria-expanded="${open}"><b>${P.n(ei + 1)}.</b> ${open ? previewHTML(r) : P.esc(excerpt(r))}</div>${open ? `<div class="t-edit"><label>${P.T('নম্বর', 'Marks')} <input class="mini" type="number" min="0" step="0.5" data-mk="${ei}" value="${r.marks}"></label><button type="button" class="btn sm ghost" data-up="${ei}" ${ei ? '' : 'disabled'}>↑ ${P.T('উপরে', 'Up')}</button></div>` : ''}<div class="t-acts"><button type="button" data-swap="${ei}">${P.T('বদলাও', 'Change')}</button><button type="button" class="t-del" data-rm="${ei}">${P.T('বাদ', 'Remove')}</button></div></div>`;
    }).join('');
    if (!s.entries.length) h += `<p class="muted">${P.T('এই বিভাগে এখনো প্রশ্ন নেই।', 'No questions in this section yet.')}</p>`;
    h += `<button type="button" class="btn ghost t-add" id="pick">${P.T('+ নিজে প্রশ্ন বেছে যোগ করো', '+ Pick questions yourself')}</button></div>`;
    h += `<div class="t-side"><div class="t-bar"><button class="btn" data-go="print" ${n ? '' : 'disabled'}>${P.T('প্রিন্ট / PDF', 'Print / PDF')}</button><div class="t-links"><button type="button" data-go="online" ${n ? '' : 'disabled'}>${P.T('অনলাইন পরীক্ষা', 'Online exam')}</button><button type="button" data-go="key" ${n ? '' : 'disabled'}>${P.T('উত্তরমালা', 'Answer key')}</button></div></div>`;
    const inp = (k, bn, en, type) => `<label class="f">${P.T(bn, en)}</label><input type="${type || 'text'}" ${type === 'number' ? 'min="0"' : ''} data-p="${k}" value="${P.esc(paper[k])}">`;
    h += `<details class="card t-more" id="optBox" ${T.optOpen ? 'open' : ''}><summary>${P.T('পরীক্ষার নাম, সময় ও অন্যান্য', 'Exam name, time and more')}</summary>${inp('title', 'পরীক্ষার নাম', 'Paper title')}${inp('institution', 'প্রতিষ্ঠান', 'Institution')}${inp('duration', 'সময় (মিনিট)', 'Time (min)', 'number')}${inp('fullMarks', 'পূর্ণমান', 'Full marks', 'number')}<label class="f">${P.T('সংখ্যা', 'Digits')}</label><select data-p="digits"><option value="bn" ${paper.digits !== 'en' ? 'selected' : ''}>১২৩</option><option value="en" ${paper.digits === 'en' ? 'selected' : ''}>123</option></select><label class="f">${P.T('সাধারণ নির্দেশনা', 'General instructions')}</label><textarea data-p="instructions" style="min-height:60px">${P.esc(paper.instructions)}</textarea><h3 class="t-h">${P.T('এই বিভাগ', 'This section')}</h3><label class="f">${P.T('শিরোনাম', 'Heading')}</label><input type="text" data-sec="heading" value="${P.esc(s.heading)}"><label class="f">${P.T('নির্দেশনা', 'Instructions')}</label><input type="text" data-sec="instructions" value="${P.esc(s.instructions)}"><label class="f">${P.T('কয়টির উত্তর দিতে হবে', 'How many to answer')}</label><input type="number" min="0" data-sec="attempt" value="${s.attempt || ''}">${paper.sections.length > 1 ? `<button type="button" class="btn sm danger" id="delSec">${P.T('এই বিভাগ মুছো', 'Remove this section')}</button>` : ''}<label class="f">${P.T('নতুন বিভাগ যোগ করো', 'Add a section')}</label><select id="addSec"><option value="">${P.T('ধরন বেছে নাও', 'Choose a type')}</option>${typeKeys().map((k) => `<option value="${P.esc(k)}">${P.esc(label(k))}</option>`).join('')}</select></details></div></div>`;
    root.innerHTML = h; window.scrollTo(0, keep);
  }

  // ---------- picking by hand ----------
  function renderPick() {
    const D = T.data, s = T.paper.sections[T.active], keep = window.scrollY;
    const inPaper = new Set(P.paperEntries(T.paper).map(P.uid));
    const all = pool(s), chIds = new Set(all.map((u) => u.chapter));
    const list = P.filterUnits(all, { chapters: T.f.chapter ? [T.f.chapter] : null, text: T.f.text });
    let h = `<div class="card t-picker"><h2>${P.T('টিক দিলেই যোগ হবে', 'Tick to add')}</h2><p class="muted small">${P.esc(chipName(s, T.active))}</p><div class="t-pick"><div><label class="f">${P.T('অধ্যায়', 'Chapter')}</label><select data-f="chapter"><option value="">${P.T('সব', 'All')}</option>${T.chapters.filter((id) => chIds.has(id)).map((id) => `<option value="${id}" ${T.f.chapter === id ? 'selected' : ''}>${P.esc(D.chapterName[id])}</option>`).join('')}</select></div><div><label class="f">${P.T('খুঁজুন', 'Search')}</label><input type="text" data-f="text" value="${P.esc(T.f.text)}"></div></div>`;
    h += list.slice(0, T.limit).map((u) => { const on = inPaper.has(u.uid); return `<label class="t-opt ${on ? 'on' : ''}"><input type="checkbox" data-tick="${P.esc(u.uid)}" ${on ? 'checked' : ''}><div>${previewHTML(P.resolve(P.unitEntry(u), D))}</div></label>`; }).join('');
    if (!list.length) h += `<p class="muted">${P.T('কোনো প্রশ্ন পাওয়া যায়নি।', 'No questions found.')}</p>`;
    if (list.length > T.limit) h += `<button type="button" class="btn ghost" id="more">${P.T('আরও দেখাও', 'Show more')}</button>`;
    h += `</div><div class="t-bar t-bar-pick"><span>${P.T('বাছাই হয়েছে', 'Selected')} <b>${P.n(s.entries.length)}${s.count ? ' / ' + P.n(s.count) : ''}</b></span><button type="button" class="btn" id="done">${P.T('হয়ে গেছে', 'Done')}</button></div>`;
    root.innerHTML = h; window.scrollTo(0, keep);
  }
  function tick(uid, on) {
    const s = T.paper.sections[T.active], u = T.units.find((x) => x.uid === uid); if (!u) return;
    if (on) s.entries.push(entryFor(s, u));
    else T.paper.sections.forEach((x) => (x.entries = x.entries.filter((e) => P.uid(e) !== uid)));
    save(); renderPick();
  }

  // ---------- events ----------
  const toggle = (uid) => { T.open = T.open === uid ? null : uid; renderPaper(); };
  root.addEventListener('click', async (e) => {
    const b = e.target.closest('button');
    if (!b) { const t = e.target.closest('[data-open]'); if (t) toggle(t.dataset.open); return; }
    const d = b.dataset, s = T.paper && T.paper.sections[T.active];
    if (d.allch) { T.chapters = P.applyAllch(T.chapters, T.data.subject.chapters, d.allch, d.grp || ''); renderSetup(); }
    else if (b.id === 'make') {
      const old = P.store.paper();
      if (old && old.paper && P.paperEntries(old.paper).length && !(await P.confirm(P.T('নতুন প্রশ্নপত্র বানাবে?', 'Make a new paper?'), P.T('আগের প্রশ্নপত্রটি মুছে যাবে।', 'The saved paper will be replaced.'), P.T('বানাও', 'Make'), P.T('না', 'Cancel')))) return;
      makePaper();
    }
    else if (b.id === 'resume') await openDraft();
    else if (b.id === 'back') { T.stage = 'setup'; renderSetup(); window.scrollTo(0, 0); }
    else if (d.tab) { T.active = +d.tab; T.open = null; save(); renderPaper(); }
    else if (d.swap) swap(+d.swap);
    else if (d.rm) { s.entries.splice(+d.rm, 1); save(); renderPaper(); }
    else if (d.up) { const i = +d.up, a = s.entries; [a[i - 1], a[i]] = [a[i], a[i - 1]]; save(); renderPaper(); }
    else if (b.id === 'pick') { T.stage = 'pick'; T.f = { chapter: '', text: '' }; T.limit = 30; renderPick(); window.scrollTo(0, 0); }
    else if (b.id === 'more') { T.limit += 30; renderPick(); }
    else if (b.id === 'done') { T.stage = 'paper'; renderPaper(); window.scrollTo(0, 0); }
    else if (d.go) { save(); location.href = 'preview.html?do=' + d.go; }
    else if (b.id === 'delSec') { if (s.entries.length && !(await P.confirm(P.T('বিভাগ মুছবে?', 'Remove section?'), P.T('এই বিভাগের সব প্রশ্ন প্রশ্নপত্র থেকে সরে যাবে।', 'Its questions leave the paper.'), P.T('মুছো', 'Remove'), P.T('না', 'Cancel')))) return; T.paper.sections.splice(T.active, 1); T.active = 0; save(); renderPaper(); }
  });
  root.addEventListener('keydown', (e) => { const t = e.target.closest('[data-open]'); if (t && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); toggle(t.dataset.open); } });
  root.addEventListener('toggle', (e) => { if (e.target.id === 'chBox') T.chOpen = e.target.open; else if (e.target.id === 'optBox') T.optOpen = e.target.open; }, true);
  root.addEventListener('change', async (e) => {
    const t = e.target, d = t.dataset;
    if (t.id === 'cls') { T.classId = t.value ? (isNaN(+t.value) ? t.value : +t.value) : null; T.subjectId = null; T.data = null; T.chapters = []; renderSetup(); }
    else if (t.id === 'sub') { T.subjectId = t.value || null; T.data = null; T.chOpen = false; if (T.subjectId) { await loadSubject(T.classId, T.subjectId); T.chapters = T.data.subject.chapters.map((c) => c.id); } renderSetup(); }
    else if (d.ch) { T.chapters = t.checked ? T.chapters.concat(d.ch) : T.chapters.filter((x) => x !== d.ch); renderSetup(); }
    else if (d.count) T.counts[d.count] = Math.max(0, Math.floor(+t.value || 0));
    else if (d.tick) tick(d.tick, t.checked);
    else if (d.f) { T.f[d.f] = t.value; T.limit = 30; renderPick(); }
    else if (d.p) { T.paper[d.p] = t.value; save(); if (d.p === 'fullMarks' || d.p === 'digits') renderPaper(); }
    else if (d.sec) { const s = T.paper.sections[T.active]; s[d.sec] = d.sec === 'attempt' ? +t.value || null : t.value; save(); if (d.sec !== 'instructions') renderPaper(); }
    else if (d.mk) { T.paper.sections[T.active].entries[+d.mk].marks = t.value === '' ? null : Math.max(0, +t.value); save(); renderPaper(); }
    else if (t.id === 'addSec' && t.value) { T.paper.sections.push(Object.assign(P.emptySection(T.paper.sections.length + 1), { heading: label(t.value), questionType: t.value })); T.active = T.paper.sections.length - 1; T.optOpen = false; save(); renderPaper(); window.scrollTo(0, 0); }
  });
  const dr0 = P.store.paper();
  if (new URLSearchParams(location.search).get('resume') && dr0 && dr0.paper) await openDraft();
  else renderSetup();
})();
