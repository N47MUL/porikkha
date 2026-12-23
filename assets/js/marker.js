/* Marks objective questions; summarises results. Written/creative answers are NOT auto-marked. */
(function (P) {
  P.markExam = function (session, data) {
    const items = session.items.map((it) => {
      const r = P.resolve(it.e, data); const uid = P.uid(it.e);
      const ans = session.answers[uid];
      if (!r) return { uid, e: it.e, kind: 'missing', marks: 0, status: 'missing', got: 0, sec: it.sec };
      const base = { uid, e: it.e, kind: r.kind === 'mcq' ? 'mcq' : 'written', marks: r.marks, sec: it.sec };
      if (r.kind === 'mcq') {
        // no answer key: never counted right or wrong, and left out of the total
        if (!r.q.answer) return Object.assign(base, { marks: 0, given: ans, status: 'nokey', got: 0 });
        if (!ans) return Object.assign(base, { status: 'unanswered', got: 0 });
        return Object.assign(base, { given: ans, status: ans === r.q.answer ? 'correct' : 'wrong', got: ans === r.q.answer ? r.marks : 0 });
      }
      return Object.assign(base, { given: ans || '', status: ans && ans.trim() ? 'written' : 'unanswered', got: 0 });
    });
    const total = items.reduce((a, i) => a + i.marks, 0);
    const finished = Date.now();
    return {
      id: session.id, v: 1, finishedAt: finished, startedAt: session.startedAt, timeUsedSec: Math.min(Math.round((finished - session.startedAt) / 1000), session.durationMin * 60),
      title: session.title, classId: session.classId, className: session.className, subjectId: session.subjectId, subjectName: session.subjectName,
      chapters: session.chapters, mode: session.mode, studentName: session.studentName || '', durationMin: session.durationMin, total, items, selfMarks: {}, auto: !!session.autoSubmitted,
    };
  };
  // numbers shown on the result page
  P.summarize = function (r) {
    const mcq = r.items.filter((i) => i.kind === 'mcq');
    const wr = r.items.filter((i) => i.kind === 'written');
    const correct = mcq.filter((i) => i.status === 'correct').length, wrong = mcq.filter((i) => i.status === 'wrong').length;
    const unanswered = r.items.filter((i) => i.status === 'unanswered').length;
    const mcqGot = mcq.reduce((a, i) => a + i.got, 0), mcqTotal = mcq.reduce((a, i) => a + i.marks, 0);
    const marked = wr.filter((i) => r.selfMarks[i.uid] != null);
    const selfGot = marked.reduce((a, i) => a + Math.min(+r.selfMarks[i.uid] || 0, i.marks), 0);
    const pendingMarks = wr.filter((i) => r.selfMarks[i.uid] == null).reduce((a, i) => a + i.marks, 0);
    const obtained = mcqGot + selfGot;
    return { correct, wrong, unanswered, mcqGot, mcqTotal, selfGot, pendingMarks, obtained, total: r.total, percent: r.total ? (obtained / r.total) * 100 : 0, writtenCount: wr.length, markedCount: marked.length, mcqCount: mcq.length };
  };
})(window.P);
