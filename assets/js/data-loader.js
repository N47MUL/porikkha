/* Loads catalog, patterns and chapter question files. Nothing is hard-coded here. */
(function (P) {
  P.base = ''; // site root (pages sit in the root folder)
  let catalog = null;
  P.fetchJSON = async function (path) {
    const r = await fetch(P.base + path, { cache: 'no-cache' });
    if (!r.ok) throw new Error(path + ' (' + r.status + ')');
    return r.json();
  };
  P.loadCatalog = async function () {
    if (!catalog) catalog = await P.fetchJSON('data/catalog.json');
    return catalog;
  };
  P.getClass = (cat, id) => cat.classes.find((c) => String(c.id) === String(id));
  P.getSubject = (cat, cid, sid) => { const c = P.getClass(cat, cid); return c && c.subjects.find((s) => s.id === sid); };
  // Load everything for one subject: pattern + all chapter files
  P.loadSubject = async function (cid, sid) {
    const cat = await P.loadCatalog();
    const subject = P.getSubject(cat, cid, sid);
    if (!subject) throw new Error('Subject not found: ' + cid + '/' + sid);
    const problems = [];
    let pattern = null;
    if (subject.pattern) { try { pattern = await P.fetchJSON(subject.pattern); } catch (e) { problems.push('Pattern: ' + e.message); } }
    const questions = [];
    await Promise.all(subject.chapters.map(async (ch) => {
      try {
        const d = await P.fetchJSON(ch.file);
        (d.questions || []).forEach((q) => { q.chapter = q.chapter || ch.id; questions.push(q); });
      } catch (e) { problems.push('Chapter ' + ch.id + ': ' + e.message); }
    }));
    const order = {}; subject.chapters.forEach((c, i) => (order[c.id] = i));
    questions.sort((a, b) => (order[a.chapter] - order[b.chapter]) || a.id.localeCompare(b.id));
    const byId = {}; questions.forEach((q) => (byId[q.id] = q));
    const chapterName = {}; subject.chapters.forEach((c) => (chapterName[c.id] = c.name));
    return { classId: cid, cls: P.getClass(cat, cid), subject, pattern, questions, byId, chapterName, problems };
  };
  P.typeLabel = (subject, type) => (subject.questionTypes && subject.questionTypes[type]) || type;
  P.partLabel = (subject, key) => { // key like "cq:ক" or "mcq"
    if (key.startsWith('cq:')) return P.T('সৃজনশীল — ' + key.slice(3) + ' অংশ', 'Creative — part ' + key.slice(3));
    return P.typeLabel(subject, key);
  };
})(window.P);
