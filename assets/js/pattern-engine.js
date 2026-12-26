/* Turns a subject's pattern file into paper sections, and totals marks. */
(function (P) {
  // paper = {title, institution, duration, fullMarks, instructions, sections:[{key,heading,instructions,questionType,count,attempt,marksEach,entries:[{q,part,marks}]}]}
  P.emptySection = (n) => ({ key: 'sec' + n, heading: '', instructions: '', questionType: '', count: null, attempt: null, marksEach: null, entries: [] });
  P.paperFromPattern = function (pattern) {
    return {
      title: pattern.title || '', duration: pattern.durationMinutes || '', fullMarks: pattern.fullMarks || '',
      sections: pattern.sections.map((s) => ({ key: s.key, heading: s.heading || '', instructions: s.instructions || '', questionType: s.questionType || '', count: s.count || null, attempt: s.attempt || null, marksEach: s.marksEach || null, filterGroup: s.filterGroup || '', entries: [] })),
    };
  };
  P.sectionMarks = function (sec, data) {
    const rs = sec.entries.map((e) => P.resolve(e, data)).filter(Boolean);
    const sum = rs.reduce((a, r) => a + r.marks, 0);
    if (sec.attempt && sec.attempt < rs.length && rs.length) return (sum / rs.length) * sec.attempt; // "answer any N of M"
    return sum;
  };
  P.paperMarks = (paper, data) => paper.sections.reduce((a, s) => a + P.sectionMarks(s, data), 0);
  P.paperEntries = (paper) => paper.sections.reduce((a, s) => a.concat(s.entries), []);
  // human-readable problems with the paper; shown as warnings (never block)
  P.checkPaper = function (paper, data) {
    const w = []; const seen = {}; let n = 0;
    paper.sections.forEach((s, i) => {
      const name = s.heading || P.T('বিভাগ ' + P.n(i + 1), 'Section ' + (i + 1));
      if (s.count && s.entries.length !== s.count) w.push(P.T(`${name}: প্যাটার্ন অনুযায়ী ${P.n(s.count)}টি প্রশ্ন দরকার, আছে ${P.n(s.entries.length)}টি।`, `${name}: pattern needs ${s.count} questions, has ${s.entries.length}.`));
      s.entries.forEach((e) => { n++; const u = P.uid(e); if (seen[u]) w.push(P.T('একই প্রশ্ন দুইবার আছে।', 'The same question appears twice.')); seen[u] = 1; if (!data.byId[e.q]) w.push(P.T('একটি প্রশ্ন আর প্রশ্নব্যাংকে পাওয়া যাচ্ছে না।', 'A question is no longer in the bank.')); });
      if (s.entries.some((e) => { const r = P.resolve(e, data); return r && r.marks <= 0; })) w.push(P.T(`${name}: কিছু প্রশ্নের নম্বর ০।`, `${name}: some questions have 0 marks.`));
    });
    if (!n) w.push(P.T('কোনো প্রশ্ন বাছাই করা হয়নি।', 'No questions selected.'));
    const total = P.paperMarks(paper, data);
    if (paper.fullMarks && Math.abs(+paper.fullMarks - total) > 1e-9) w.push(P.T(`পূর্ণমান ${P.fmt(paper.fullMarks)} দেওয়া আছে, কিন্তু প্রশ্নের নম্বর যোগ করলে ${P.fmt(total)} হয়।`, `Full marks is ${paper.fullMarks} but the questions add up to ${P.fmt(total)}.`));
    return w;
  };
  P.autoInstruction = (sec) => (sec.attempt && sec.entries.length > sec.attempt ? P.T(`যেকোনো ${P.bnDigits(sec.attempt)}টি প্রশ্নের উত্তর দাও।`, `Answer any ${sec.attempt}.`) : '');
})(window.P);
