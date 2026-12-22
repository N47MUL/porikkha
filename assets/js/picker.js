/* Question units, filters, random drawing, shortage warnings */
(function (P) {
  P.FIXED_MARK_TYPES = ['mcq', 'gyan', 'onudhabon', 'short']; // marks come from the question bank, never overridden
  // ---- shared subject emoji & accent palette for consistent cards across Home, Student, Teacher ----
  const SUBJ_META = {
    'bangla-1':  ['📖', '#0284c7'],
    'bangla-2':  ['✍️', '#0ea5e9'],
    'english-1': ['🔤', '#7c3aed'],
    'english-2': ['📘', '#6366f1'],
    'math':      ['📐', '#ea580c'],
    'science':   ['🔬', '#16a34a'],
    'bgs':       ['🌍', '#0d9488'],
    'islam':     ['🕌', '#15803d'],
    'ict':       ['💻', '#2563eb'],
    'hindu':     ['🪔', '#d97706'],
  };
  P.subjectMeta = (id) => SUBJ_META[id] || ['📚', '#0284c7'];

  // ---- chapter selection split by genre (গদ্য / পদ্য / আনন্দপাঠ); one clean grid if the subject has no genres
  const GENRES = {
    goddo:      ['গদ্য', 'Prose', '📚'],
    poddo:      ['পদ্য', 'Poetry', '🎵'],
    anondopath: ['আনন্দপাঠ', 'Ananda path', '📖'],
  };
  P.chapterGroups = function (chapters) {
    if (!chapters.some((c) => GENRES[c.genre])) return [{ key: '', title: null, icon: '📑', list: chapters }];
    const groups = [];
    Object.keys(GENRES).forEach((k) => { const list = chapters.filter((c) => c.genre === k); if (list.length) groups.push({ key: k, title: P.T(GENRES[k][0], GENRES[k][1]), icon: GENRES[k][2], list }); });
    const rest = chapters.filter((c) => !GENRES[c.genre]); if (rest.length) groups.push({ key: '_other', title: P.T('অন্যান্য', 'Other'), icon: '📑', list: rest });
    return groups;
  };
  P.chapterPickerHTML = function (chapters, chip) {
    return P.chapterGroups(chapters).map((g) => (g.title === null ? `<div class="ch-grid">${g.list.map(chip).join('')}</div>`
      : `<div class="chgrp"><div class="chgrp-head"><span class="chgrp-title">${g.icon} ${P.esc(g.title)}</span><span class="badge">${P.n(g.list.length)}</span><div class="chgrp-actions"><button class="ch-mini-btn" type="button" data-allch="1" data-grp="${g.key}">${P.T('সব', 'All')}</button><button class="ch-mini-btn" type="button" data-allch="0" data-grp="${g.key}">${P.T('বাদ দাও', 'None')}</button></div></div><div class="ch-grid">${g.list.map(chip).join('')}</div></div>`)).join('');
  };
  // all / none, for the whole subject or for one group (grp)
  P.applyAllch = function (selected, chapters, allch, grp) {
    const ids = (grp ? P.chapterGroups(chapters).filter((g) => g.key === grp).flatMap((g) => g.list) : chapters).map((c) => c.id);
    return allch === '1' ? Array.from(new Set(selected.concat(ids))) : selected.filter((id) => !ids.includes(id));
  };
  P.kindOf = (q) => (q.parts ? 'cq' : q.options ? 'mcq' : 'written');
  P.uid = (e) => e.q + (e.part ? '#' + e.part : '');
  P.cqMarks = (q) => q.parts.reduce((s, p) => s + (+p.marks || 0), 0);

  P.mixParts = function (q, m, data) {
    const parts = q.parts.map((p) => { const o = m[p.label] && m[p.label] !== q.id ? data.byId[m[p.label]] : null; const bp = o && o.parts ? o.parts.find((x) => x.label === p.label) : null; return bp || p; });
    return Object.assign({}, q, { parts });
  };
  // Shuffle ক and খ among the creative questions of the same chapter; গ and ঘ never move. entries: [{q, part, ...}] (whole creative questions only)
  P.shuffleKaKha = function (entries, data) {
    const by = {};
    entries.forEach((e) => { const q = data.byId[e.q]; if (q && q.parts && !e.part) (by[q.chapter] = by[q.chapter] || []).push(e); });
    const shuf = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    Object.values(by).forEach((g) => {
      if (g.length < 2) return;
      ['ক', 'খ'].forEach((lab) => { const ids = shuf(g.map((e) => e.q)); g.forEach((e, i) => { (e.m = e.m || {})[lab] = ids[i]; }); });
    });
  };
  // Resolve an entry {q, part, marks} into everything a screen needs
  P.resolve = function (e, data) {
    let q = data.byId[e.q]; if (!q) return null;
    const kind = P.kindOf(q);
    if (e.m && q.parts) q = P.mixParts(q, e.m, data); // ক/খ borrowed from other creative questions (গ/ঘ stay with their own stimulus)
    const part = e.part ? (q.parts || []).find((p) => p.label === e.part) : null;
    let marks = e.marks != null ? +e.marks : part ? +part.marks || 0 : kind === 'cq' ? P.cqMarks(q) : +q.marks || 0;
    return { uid: P.uid(e), e, q, kind, part, marks, difficulty: part ? part.difficulty : P.unitDifficulty(q) };
  };
  P.unitDifficulty = function (q) {
    if (q.parts) { const ds = Array.from(new Set(q.parts.map((p) => p.difficulty || 'unrated'))); return ds.length === 1 ? ds[0] : 'mixed'; }
    return q.difficulty || 'unrated';
  };

  // Every selectable unit: normal questions, whole creative questions, and each creative part.
  P.makeUnits = function (questions) {
    const out = [];
    questions.forEach((q) => {
      const kind = P.kindOf(q);
      if (kind === 'cq') {
        out.push({ q, part: null, typeKey: 'cq', kind, marks: P.cqMarks(q), difficulty: P.unitDifficulty(q), chapter: q.chapter });
        q.parts.forEach((p) => out.push({ q, part: p, typeKey: 'cq:' + p.label, kind: 'cq', marks: +p.marks || 0, difficulty: p.difficulty || 'unrated', chapter: q.chapter }));
      } else out.push({ q, part: null, typeKey: q.type, kind, marks: +q.marks || 0, difficulty: q.difficulty || 'unrated', chapter: q.chapter });
    });
    out.forEach((u) => (u.uid = u.q.id + (u.part ? '#' + u.part.label : '')));
    return out;
  };
  P.unitEntry = (u) => ({ q: u.q.id, part: u.part ? u.part.label : null, marks: null });

  // f: {chapters:[], types:[], difficulties:[], minMarks, maxMarks, source:'', text:''}
  P.filterUnits = function (units, f) {
    f = f || {};
    return units.filter((u) => {
      if (f.chapters && f.chapters.length && !f.chapters.includes(u.chapter)) return false;
      if (f.types && f.types.length && !f.types.includes(u.typeKey)) return false;
      if (f.difficulties && f.difficulties.length && !f.difficulties.includes(u.difficulty)) return false;
      if (f.minMarks != null && f.minMarks !== '' && u.marks < +f.minMarks) return false;
      if (f.maxMarks != null && f.maxMarks !== '' && u.marks > +f.maxMarks) return false;
      if (f.source && !String(u.q.source || '').toLowerCase().includes(f.source.toLowerCase())) return false;
      if (f.text) { const s = (u.q.text || '') + ' ' + ((u.q.stimulus && u.q.stimulus.text) || '') + ' ' + (u.part ? u.part.text : ''); if (!s.toLowerCase().includes(f.text.toLowerCase())) return false; }
      return true;
    });
  };
  P.shuffle = function (a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  // Draw n units. mix = null (any) or {easy,medium,hard} percentages. exclude = set of question ids already used.
  // Returns {picked, shortage}. Never uses the same question twice (a whole CQ and its parts count as the same question).
  P.draw = function (units, n, mix, exclude) {
    const used = new Set(exclude || []); const picked = [];
    const take = (pool, k) => { let c = 0; for (const u of P.shuffle(pool)) { if (c >= k) break; if (used.has(u.q.id)) continue; used.add(u.q.id); picked.push(u); c++; } return c; };
    if (!mix) { take(units, n); return { picked, shortage: Math.max(0, n - picked.length) }; }
    const levels = ['easy', 'medium', 'hard'];
    const tot = levels.reduce((s, l) => s + (+mix[l] || 0), 0) || 1;
    let want = levels.map((l) => Math.floor((n * (+mix[l] || 0)) / tot));
    let rest = n - want.reduce((a, b) => a + b, 0);
    levels.map((l, i) => i).sort((a, b) => (mix[levels[b]] || 0) - (mix[levels[a]] || 0)).forEach((i) => { if (rest > 0 && (mix[levels[i]] || 0) > 0) { want[i]++; rest--; } });
    levels.forEach((l, i) => take(units.filter((u) => u.difficulty === l), want[i]));
    // fill any gap from rated questions of other levels (never from unrated)
    if (picked.length < n) take(units.filter((u) => levels.includes(u.difficulty)), n - picked.length);
    return { picked, shortage: Math.max(0, n - picked.length) };
  };
  P.countBy = (list, key) => list.reduce((m, x) => ((m[x[key]] = (m[x[key]] || 0) + 1), m), {});
  P.diffLabel = (d) => ({ easy: P.T('সহজ', 'Easy'), medium: P.T('মাঝারি', 'Medium'), hard: P.T('কঠিন', 'Hard'), unrated: P.T('অনির্ধারিত', 'Unrated'), mixed: P.T('মিশ্র', 'Mixed') }[d] || d);
  P.diffBadge = (d) => `<span class="badge ${d}">${P.diffLabel(d)}</span>`;
})(window.P);
