/* Timer + saved answers. The timer counts from a fixed end time, so it stays right if the phone sleeps. */
(function (P) {
  P.newId = () => 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  // opts: {title, data, entries:[{e, sec}], durationMin, mode:'self'|'paper', chapters:[names], studentName, paper:{...}}
  P.startExam = function (o) {
    const now = Date.now();
    const s = {
      id: P.newId(), title: o.title, classId: o.data.classId, className: o.data.cls.name, subjectId: o.data.subject.id, subjectName: o.data.subject.name,
      chapters: o.chapters, mode: o.mode || 'self', studentName: o.studentName || '', durationMin: +o.durationMin, startedAt: now, endAt: now + o.durationMin * 60000,
      items: o.entries, answers: {}, current: 0, institution: o.institution || '', demo: !!o.data.subject.demo,
    };
    P.store.saveSession(s); return s;
  };
  P.remainingMs = (s) => Math.max(0, s.endAt - Date.now());
  P.clock = function (ms) { const t = Math.ceil(ms / 1000), h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), sec = t % 60; const p = (x) => String(x).padStart(2, '0'); return P.n((h ? h + ':' : '') + p(m) + ':' + p(sec)); };
  P.setAnswer = function (s, uid, val) { if (val === '' || val == null) delete s.answers[uid]; else s.answers[uid] = val; P.store.saveSession(s); };
  P.finishExam = function (s, data, auto) {
    s.autoSubmitted = !!auto;
    const r = P.markExam(s, data);
    P.store.saveResult(r); P.store.clearSession(); return r;
  };
})(window.P);
