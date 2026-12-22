/* Student exam setup: 5 steps (class, subject, chapters, question types, customise) */
(async function () {
  P.shell('student', 'student');
  const root = P.$('#wizard');
  const cat = await P.loadCatalog().catch((e) => { root.innerHTML = `<div class="notice bad">${P.T('ডেটা লোড করা যায়নি: ', 'Could not load data: ')}${P.esc(e.message)}<br>${P.T('ফাইল সরাসরি না খুলে GitHub Pages বা লোকাল সার্ভারে খুলুন (README দেখুন)।', 'Open the site through GitHub Pages or a local server, not by double-clicking (see README).')}</div>`; return null; });
  if (!cat) return;
  const S = { step: 1, classId: null, subjectId: null, data: null, units: [], chapters: [], counts: {}, marksEach: {}, diff: 'any', mix: { easy: 40, medium: 40, hard: 20 }, duration: 30, title: '', name: P.store.name(), usePattern: false };
  const STEPS = [P.T('শ্রেণি', 'Class'), P.T('বিষয়', 'Subject'), P.T('অধ্যায়', 'Chapters'), P.T('প্রশ্নের ধরন', 'Types'), P.T('কাস্টমাইজ', 'Customise')];
  const STEP_IC = ['school', 'book', 'list', 'shapes', 'sliders'];
  const STEP_C = ['#0EA5E9', '#2563EB', '#4F46E5', '#0891B2', '#0C3A66'];
  const stepsBar = () => `<div class="steps">${STEPS.map((s, i) => `<span style="--c:${STEP_C[i]}" class="${i + 1 === S.step ? 'on' : i + 1 < S.step ? 'done' : ''}"${i + 1 === S.step ? ' aria-current="step"' : ''}>${P.icon(i + 1 < S.step ? 'check' : STEP_IC[i])}<span class="lbl">${P.n(i + 1)}. ${s}</span></span>`).join('')}</div>`;
  const typeKeys = () => { const set = new Set(); P.filterUnits(S.units, { chapters: S.chapters }).forEach((u) => { if (!u.typeKey.startsWith('cq:')) set.add(u.typeKey); }); return Array.from(set); }; // creative questions always come in full
  const FIXED = P.FIXED_MARK_TYPES; // marks are fixed in the question bank, no marks box
  const order = (k) => (k === 'mcq' ? 0 : k === 'gyan' ? 0.1 : k === 'onudhabon' ? 0.2 : k === 'cq' ? 1 : k.startsWith('cq:') ? 2 : 3);

  // difficulty filter for a pool of units
  const pool = (type) => {
    const base = P.filterUnits(S.units, { chapters: S.chapters, types: [type], difficulties: ['easy', 'medium', 'hard'].includes(S.diff) ? [S.diff] : null });
    return base;
  };
  function plan() { // returns {groups:[{type, picked, shortage, want}], total, shortage}
    const used = new Set(); const groups = [];
    Object.keys(S.counts).filter((k) => S.counts[k] > 0).sort((a, b) => order(a) - order(b)).forEach((k) => {
      const mix = S.diff === 'mix' ? S.mix : null;
      const r = P.draw(S.diff === 'mix' ? P.filterUnits(S.units, { chapters: S.chapters, types: [k] }) : pool(k), S.counts[k], mix, used);
      r.picked.forEach((u) => used.add(u.q.id));
      groups.push({ type: k, want: S.counts[k], picked: r.picked, shortage: r.shortage });
    });
    let total = 0; groups.forEach((g) => g.picked.forEach((u) => (total += !FIXED.includes(g.type) && S.marksEach[g.type] ? +S.marksEach[g.type] : u.marks)));
    return { groups, total, shortage: groups.reduce((a, g) => a + g.shortage, 0) };
  }

  const CLASS_COLORS = ['#0284c7', '#0d9488', '#7c3aed', '#ea580c', '#db2777'];
  function render() {
    let h = stepsBar();
    if (S.step === 1) {
      h += `<div class="wiz-head"><h2>${P.T('১. শ্রেণি বাছাই করো', 'Step 1 — Choose your class')}</h2><p>${P.T('তোমার শ্রেণি বেছে নিয়ে পরীক্ষা শুরু করো।', 'Pick your class to get started.')}</p></div>`;
      h += `<div class="wiz-class-grid">${cat.classes.map((c, idx) => {
        const cnt = (c.subjects || []).length;
        const cc = CLASS_COLORS[idx % CLASS_COLORS.length];
        return `<button class="wiz-class-card ${S.classId == c.id ? 'on' : ''} ${cnt ? '' : 'empty'}" style="--cc:${cc}" data-class="${c.id}">
          <span class="wiz-class-num">${P.esc(c.badge || P.n(c.id))}</span>
          <b>${P.esc(c.name)}</b>
          <span class="wiz-class-meta">${cnt ? P.T(`${P.n(cnt)}টি বিষয়`, `${cnt} subjects`) : P.T('শীঘ্রই আসছে', 'Coming soon')}</span>
        </button>`;
      }).join('')}</div>`;
    } else if (S.step === 2) {
      const c = P.getClass(cat, S.classId);
      h += `<div class="wiz-head"><h2>${P.T('২. বিষয় বাছাই করো', 'Step 2 — Choose a subject')}</h2><p>${P.esc(c.name)} · ${P.T('যে বিষয়ে পরীক্ষা দিতে চাও সেটি বেছে নাও।', 'Choose the subject for your exam.')}</p></div>`;
      h += c.subjects.length ? `<div class="wiz-subj-grid">${c.subjects.map((s) => {
        const [em, sc] = P.subjectMeta(s.id);
        const chCnt = (s.chapters || []).length;
        return `<button class="wiz-subj-card ${S.subjectId === s.id ? 'on' : ''}" style="--sc:${sc}" data-subject="${s.id}">
          <span class="wiz-subj-em">${em}</span>
          <b>${P.esc(s.name)}${s.demo ? ' <span class="badge demo">DEMO</span>' : ''}</b>
          <span class="wiz-subj-meta">${chCnt ? P.T(`${P.n(chCnt)}টি অধ্যায়`, `${chCnt} chapters`) : ''}</span>
        </button>`;
      }).join('')}</div>` : `<div class="notice warn">${P.T('এই শ্রেণির কোনো বিষয় এখনো যোগ করা হয়নি।', 'No subjects have been added for this class yet.')}</div>`;
    } else if (S.step === 3) {
      const totalCh = S.data.subject.chapters.length;
      h += `<div class="wiz-head"><h2>${P.T('৩. অধ্যায় বাছাই করো', 'Step 3 — Choose chapters')}</h2><p>${P.esc(S.data.subject.name)} · ${P.T('যে অধ্যায়গুলো থেকে প্রশ্ন আসবে সেগুলোতে টিক দাও।', 'Check the chapters you want to include.')}</p></div>`;
      h += `<div class="ch-toolbar"><span class="ch-count-pill">✅ ${P.n(S.chapters.length)} / ${P.n(totalCh)} ${P.T('নির্বাচিত', 'selected')}</span><span class="spacer"></span><button class="ch-mini-btn" type="button" data-allch="1">${P.T('সব অধ্যায়', 'All chapters')}</button><button class="ch-mini-btn" type="button" data-allch="0">${P.T('সব বাদ দাও', 'Clear all')}</button></div>`;
      h += P.chapterPickerHTML(S.data.subject.chapters, (ch) => {
        const n = S.units.filter((u) => u.chapter === ch.id && u.part === null).length;
        const on = S.chapters.includes(ch.id);
        return `<label class="ch-card ${on ? 'on' : ''}"><input type="checkbox" data-ch="${ch.id}" ${on ? 'checked' : ''}><span class="ch-name">${P.esc(ch.name)}</span><span class="ch-n">${P.n(n)}</span></label>`;
      });
      if (S.data.problems.length) h += `<div class="notice warn">${S.data.problems.map(P.esc).join('<br>')}</div>`;
    } else if (S.step === 4) {
      const keys = typeKeys().sort((a, b) => order(a) - order(b));
      h += `<h2>${P.T('৪. প্রশ্নের ধরন ও সংখ্যা', 'Step 4 — Question types and numbers')}</h2>`;
      if (S.data.pattern) h += `<div class="notice">${P.T('এই বিষয়ের নিজস্ব প্যাটার্ন আছে: ', 'This subject has an exam pattern: ')}<b>${P.esc(S.data.pattern.title || '')}</b> <button class="btn sm" data-pattern="1" style="margin-left:6px">${P.T('প্যাটার্ন অনুযায়ী সাজাও', 'Use the pattern')}</button></div>`;
      if (!keys.length) h += `<div class="notice warn">${P.T('বাছাই করা অধ্যায়ে কোনো প্রশ্ন নেই।', 'The chosen chapters have no questions.')}</div>`;
      h += `<table class="t"><thead><tr><th>${P.T('ধরন', 'Type')}</th><th>${P.T('আছে', 'Available')}</th><th>${P.T('কয়টি', 'How many')}</th><th>${P.T('প্রতি প্রশ্নে নম্বর', 'Marks each')}</th></tr></thead><tbody>${keys.map((k) => { const avail = new Set(P.filterUnits(S.units, { chapters: S.chapters, types: [k] }).map((u) => u.q.id)).size; return `<tr><td>${P.esc(P.partLabel(S.data.subject, k))}</td><td>${P.n(avail)}</td><td><input class="mini" type="number" min="0" data-cnt="${k}" value="${S.counts[k] || 0}"></td><td>${FIXED.includes(k) || k === 'cq' ? '<span class="muted small">' + P.T('নির্ধারিত', 'fixed') + '</span>' : `<input class="mini" type="number" min="0" step="0.5" data-mk="${k}" placeholder="${P.T('ব্যাংকের', 'bank')}" value="${S.marksEach[k] || ''}">`}</td></tr>`; }).join('')}</tbody></table>`;
    } else {
      const p = plan(); const nq = p.groups.reduce((a, g) => a + g.picked.length, 0);
      h += `<h2>${P.T('৫. পরীক্ষা কাস্টমাইজ করো', 'Step 5 — Customise the exam')}</h2><div class="grid2"><div><label class="f">${P.T('পরীক্ষার নাম', 'Exam name')}</label><input type="text" id="title" value="${P.esc(S.title)}" placeholder="${P.T('যেমন: অধ্যায় অনুশীলন', 'e.g. Chapter practice')}"><label class="f">${P.T('তোমার নাম (ঐচ্ছিক)', 'Your name (optional)')}</label><input type="text" id="sname" value="${P.esc(S.name)}"><label class="f">${P.T('সময় (মিনিট)', 'Duration (minutes)')}</label><input type="number" id="dur" min="1" value="${S.duration}"></div><div><label class="f">${P.T('কঠিনতার স্তর', 'Difficulty')}</label><select id="diff">${[['any', P.T('সব (অনির্ধারিতসহ)', 'Any (including unrated)')], ['easy', P.diffLabel('easy')], ['medium', P.diffLabel('medium')], ['hard', P.diffLabel('hard')], ['mix', P.T('মিশ্র (শতাংশ দাও)', 'Mixed (set percentages)')]].map((o) => `<option value="${o[0]}" ${S.diff === o[0] ? 'selected' : ''}>${o[1]}</option>`).join('')}</select>${S.diff === 'mix' ? `<div class="row" style="margin-top:8px">${['easy', 'medium', 'hard'].map((l) => `<span>${P.diffLabel(l)} <input class="mini" type="number" min="0" data-mix="${l}" value="${S.mix[l]}">%</span>`).join('')}</div><p class="muted small">${P.T('শুধু কঠিনতা নির্ধারিত প্রশ্ন থেকে বাছাই হবে।', 'Only questions that have a difficulty level are used.')}</p>` : ''}</div></div>`;
      h += `<div class="card" style="background:var(--bg)"><b>${P.T('সারসংক্ষেপ', 'Summary')}</b><br>${P.T('মোট প্রশ্ন', 'Questions')}: <b>${P.n(nq)}</b> · ${P.T('মোট নম্বর', 'Total marks')}: <b>${P.fmt(p.total)}</b> · ${P.T('সময়', 'Time')}: <b>${P.n(S.duration)} ${P.T('মিনিট', 'min')}</b>${p.groups.map((g) => `<div class="small">${P.esc(P.partLabel(S.data.subject, g.type))}: ${P.n(g.picked.length)}/${P.n(g.want)}</div>`).join('')}</div>`;
      if (p.shortage) h += `<div class="notice warn">${P.T(`প্রশ্নব্যাংকে যথেষ্ট প্রশ্ন নেই — ${P.n(p.shortage)}টি কম পড়ছে। আগের ধাপে সংখ্যা কমাও, আরও অধ্যায় যোগ করো বা কঠিনতার শর্ত বদলাও। চাইলে কম প্রশ্ন নিয়েও শুরু করতে পারো।`, `Not enough questions in the bank — ${p.shortage} short. Lower the numbers, add chapters or change difficulty. You can also start with fewer.`)}</div>`;
      if (!nq) h += `<div class="notice bad">${P.T('কোনো প্রশ্ন পাওয়া যায়নি।', 'No questions available for these settings.')}</div>`;
    }
    h += `<div class="row" style="margin-top:18px">${S.step > 1 ? `<button class="btn ghost" data-nav="-1">${P.T('← পেছনে', '← Back')}</button>` : ''}<span class="spacer"></span>${S.step < 5 ? `<button class="btn" data-nav="1" ${canNext() ? '' : 'disabled'}>${P.T('পরের ধাপ →', 'Next →')}</button>` : `<button class="btn" id="start" ${startable() ? '' : 'disabled'}>${P.T('পরীক্ষা শুরু করো', 'Start exam')}</button>`}</div>`;
    root.innerHTML = h;
  }
  const canNext = () => (S.step === 1 ? !!S.classId : S.step === 2 ? !!S.subjectId : S.step === 3 ? S.chapters.length > 0 : S.step === 4 ? Object.values(S.counts).some((v) => v > 0) : true);
  const startable = () => plan().groups.some((g) => g.picked.length) && S.duration > 0;

  root.addEventListener('click', async (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.class) { S.classId = +b.dataset.class || b.dataset.class; S.subjectId = null; S.step = 2; render(); }
    else if (b.dataset.subject) { S.subjectId = b.dataset.subject; root.innerHTML = '<p>…</p>'; try { S.data = await P.loadSubject(S.classId, S.subjectId); } catch (err) { root.innerHTML = `<div class="notice bad">${P.esc(err.message)}</div>`; return; } S.units = P.makeUnits(S.data.questions); S.chapters = S.data.subject.chapters.map((c) => c.id); S.counts = {}; S.marksEach = {}; S.step = 3; if (S.data.subject.demo) P.demoBanner(); render(); }
    else if (b.dataset.allch) { S.chapters = P.applyAllch(S.chapters, S.data.subject.chapters, b.dataset.allch, b.dataset.grp || ''); render(); }
    else if (b.dataset.pattern) { S.counts = {}; S.marksEach = {}; S.data.pattern.sections.forEach((s) => { S.counts[s.questionType] = (S.counts[s.questionType] || 0) + (s.attempt || s.count || 0); }); if (S.data.pattern.durationMinutes) S.duration = S.data.pattern.durationMinutes; S.usePattern = true; S.title = S.title || S.data.pattern.title || ''; render(); }
    else if (b.dataset.nav) { S.step += +b.dataset.nav; render(); }
    else if (b.id === 'start') start();
  });
  root.addEventListener('change', (e) => {
    const t = e.target;
    if (t.dataset.ch) { const id = t.dataset.ch; S.chapters = t.checked ? S.chapters.concat(id) : S.chapters.filter((x) => x !== id); render(); }
    else if (t.dataset.cnt) { S.counts[t.dataset.cnt] = Math.max(0, +t.value || 0); render(); }
    else if (t.dataset.mk) { S.marksEach[t.dataset.mk] = t.value === '' ? '' : Math.max(0, +t.value); render(); }
    else if (t.id === 'title') S.title = t.value;
    else if (t.id === 'sname') S.name = t.value;
    else if (t.id === 'dur') { S.duration = Math.max(1, +t.value || 1); render(); }
    else if (t.id === 'diff') { S.diff = t.value; render(); }
    else if (t.dataset.mix) { S.mix[t.dataset.mix] = Math.max(0, +t.value || 0); render(); }
  });
  async function start() {
    const p = plan(); const entries = [];
    p.groups.forEach((g) => g.picked.forEach((u) => { const e = P.unitEntry(u); if (!FIXED.includes(g.type) && S.marksEach[g.type]) e.marks = +S.marksEach[g.type]; entries.push({ e, sec: P.partLabel(S.data.subject, g.type) }); }));
    if (!entries.length) return;
    P.shuffleKaKha(entries.filter((x) => x.sec === P.partLabel(S.data.subject, 'cq')).map((x) => x.e), S.data);
    P.store.setName(S.name);
    const chNames = S.chapters.map((id) => S.data.chapterName[id]);
    P.startExam({ title: S.title || P.T('অনুশীলন পরীক্ষা', 'Practice exam'), data: S.data, entries, durationMin: S.duration, mode: 'self', chapters: chNames, studentName: S.name });
    location.href = 'exam.html';
  }
  const old = P.store.session();
  if (old) root.insertAdjacentHTML('beforebegin', `<div class="notice warn">${P.T('একটি চলমান পরীক্ষা আছে। ', 'You have an exam in progress. ')}<a href="exam.html">${P.T('সেটি চালিয়ে যাও', 'Continue it')}</a></div>`);
  render();
})();
