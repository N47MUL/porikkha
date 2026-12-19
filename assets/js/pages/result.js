/* Result page: score, per-question review, self-marking of written answers, sharing */
(async function () {
  P.shell('student', 'student');
  const root = P.$('#result');
  const id = new URLSearchParams(location.search).get('id');
  const r = id ? P.store.getResult(id) : P.store.history()[0];
  if (!r) { root.innerHTML = `<div class="card"><div class="notice warn">${P.T('ফলাফল পাওয়া যায়নি। হয়তো ব্রাউজারের ডেটা মুছে গেছে।', 'Result not found. Browser data may have been cleared.')}</div><a class="btn" href="student.html">${P.T('নতুন পরীক্ষা', 'New exam')}</a></div>`; return; }
  let data = null;
  try { data = await P.loadSubject(r.classId, r.subjectId); } catch (e) { /* review is limited without data */ }
  if (data && data.subject.demo) P.demoBanner();
  let filter = 'all';

  const draw = () => {
    const s = P.summarize(r);
    let h = `<div class="card"><h1>${P.esc(r.title)}</h1><p class="muted">${P.esc(r.className)} · ${P.esc(r.subjectName)}${r.chapters && r.chapters.length ? ' · ' + r.chapters.map(P.esc).join(', ') : ''}<br>${P.dateStr(r.finishedAt)}${r.studentName ? ' · ' + P.esc(r.studentName) : ''}${r.auto ? ' · <b>' + P.T('সময় শেষ হওয়ায় নিজে থেকে জমা হয়েছে', 'auto-submitted when time ended') + '</b>' : ''}</p>
    <div class="score"><div><b>${P.fmt(s.obtained)} / ${P.fmt(s.total)}</b>${P.T('প্রাপ্ত নম্বর', 'Marks')}</div><div><b>${P.fmt(s.percent)}%</b>${P.T('শতকরা', 'Percentage')}</div><div><b>${P.n(s.correct)}</b>${P.T('সঠিক', 'Correct')}</div><div><b>${P.n(s.wrong)}</b>${P.T('ভুল', 'Wrong')}</div><div><b>${P.n(s.unanswered)}</b>${P.T('উত্তরহীন', 'Unanswered')}</div><div><b>${P.fmt(s.mcqGot)} / ${P.fmt(s.mcqTotal)}</b>${P.T('বহুনির্বাচনি', 'MCQ marks')}</div><div><b>${P.fmt(s.selfGot)}</b>${P.T('লিখিত (নিজে দেওয়া)', 'Written (self-marked)')}</div><div><b>${P.n(Math.round(r.timeUsedSec / 60))} ${P.T('মিনিট', 'min')}</b>${P.T('সময় লেগেছে', 'Time used')}</div></div>
    ${s.pendingMarks > 0 ? `<div class="notice warn">${P.T(`লিখিত প্রশ্নের ${P.fmt(s.pendingMarks)} নম্বর এখনো যোগ হয়নি। নিচে আদর্শ উত্তর দেখে নিজে (বা শিক্ষকের সাহায্যে) নম্বর বসাও — মোট নম্বর নিজে থেকে হালনাগাদ হবে। সৃজনশীল ও লিখিত প্রশ্ন স্বয়ংক্রিয়ভাবে মূল্যায়ন করা হয় না।`, `${P.fmt(s.pendingMarks)} marks of written questions are not counted yet. Compare with the model answers below and enter marks yourself (or with a teacher); the total updates automatically. Creative and written questions are not auto-marked.`)}</div>` : ''}</div>`;
    h += `<div class="card"><h2>${P.T('শিক্ষককে ফলাফল পাঠাও', 'Share with your teacher')}</h2><div class="row"><button class="btn" id="shShare">${P.T('শেয়ার করো', 'Share')}</button><button class="btn ghost" id="shCopy">${P.T('লেখা কপি', 'Copy text')}</button><button class="btn ghost" id="shCard">${P.T('ফলাফল কার্ড (ছবি)', 'Result card (image)')}</button><button class="btn ghost" id="shCode">${P.T('ফলাফল কোড কপি', 'Copy result code')}</button></div><div class="notice" style="margin-top:12px">${P.T('<b>মনে রাখো:</b> এই ফলাফল শুধু তোমার ডিভাইসে তৈরি হয়েছে এবং কোনো সার্ভারে জমা হয়নি। কোনো স্থায়ী অনলাইন লিংক নেই। কোড/ছবি/লেখা শিক্ষককে পাঠালে তিনি তা দেখতে পারবেন, তবে এগুলো যাচাইকৃত নয় (নিজ-প্রতিবেদিত)। ব্রাউজারের ডেটা মুছলে ইতিহাস হারিয়ে যেতে পারে।', '<b>Remember:</b> this result was created on your device only and is not stored on any server. There is no permanent online link. A teacher can read the code, image or text you send, but they are self-reported and not verified. Clearing browser data can erase your history.')}</div></div>`;
    h += `<div class="card"><h2>${P.T('প্রশ্নভিত্তিক পর্যালোচনা', 'Question-wise review')}</h2><div class="chips" style="margin-bottom:8px">${[['all', P.T('সব', 'All')], ['wrong', P.T('ভুল', 'Wrong')], ['unanswered', P.T('উত্তরহীন', 'Unanswered')], ['written', P.T('লিখিত', 'Written')]].map((f) => `<button class="chip ${filter === f[0] ? 'on' : ''}" data-f="${f[0]}">${f[1]}</button>`).join('')}</div>${data ? review() : `<div class="notice warn">${P.T('প্রশ্নব্যাংক লোড করা যায়নি, তাই বিস্তারিত পর্যালোচনা দেখানো যাচ্ছে না।', 'The question bank could not be loaded, so the detailed review is unavailable.')}</div>`}</div>`;
    h += `<div class="row"><a class="btn" href="student.html">${P.T('নতুন পরীক্ষা', 'New exam')}</a><a class="btn ghost" href="history.html">${P.T('ইতিহাস', 'History')}</a></div>`;
    root.innerHTML = h;
  };

  function review() {
    const list = r.items.map((it, i) => ({ it, i })).filter(({ it }) => filter === 'all' || (filter === 'wrong' && it.status === 'wrong') || (filter === 'unanswered' && it.status === 'unanswered') || (filter === 'written' && it.kind === 'written'));
    if (!list.length) return `<p class="muted">${P.T('কিছু নেই।', 'Nothing here.')}</p>`;
    return list.map(({ it, i }) => {
      const x = P.resolve(it.e, data); if (!x) return `<div class="qline"><div class="body muted">${P.T('প্রশ্নটি প্রশ্নব্যাংকে নেই', 'Question missing from the bank')}</div></div>`;
      const q = x.q; const st = { correct: ['good', P.T('সঠিক', 'Correct')], wrong: ['bad', P.T('ভুল', 'Wrong')], unanswered: ['warn', P.T('উত্তরহীন', 'Unanswered')], written: ['', P.T('লিখিত', 'Written')] }[it.status] || ['', ''];
      let h = `<div class="qline" style="display:block"><div class="row"><b>${P.n(i + 1)}.</b><span class="badge">${P.fmt(it.marks)} ${P.T('নম্বর', 'marks')}</span>${P.diffBadge(x.difficulty)}${P.reviewBadge(q)}<span class="notice ${st[0]}" style="padding:1px 10px;margin:0">${st[1]}</span></div>`;
      if (x.kind === 'mcq') {
        h += `<div style="margin:6px 0">${P.blockHTML(q)}</div>` + P.optionKeys(q).map((k) => `<div class="opt ${k === q.answer ? 'right' : k === it.given ? 'wrong' : ''}" style="cursor:default"><span class="k">(${P.esc(k)})</span><span>${P.math(q.options[k])}${k === it.given ? ' <i>' + P.T('(তোমার উত্তর)', '(your answer)') + '</i>' : ''}${k === q.answer ? ' ✔' : ''}</span></div>`).join('');
        if (!q.answer) h += `<div class="notice warn">${P.T('এই প্রশ্নের সঠিক উত্তর ডেটায় দেওয়া নেই।', 'No correct answer is provided for this question.')}</div>`;
        if (q.explanation) h += `<div class="notice good"><b>${P.T('ব্যাখ্যা', 'Explanation')}:</b> ${P.math(q.explanation)}</div>`;
      } else {
        if (x.kind === 'cq') { h += `<div class="stim">${P.blockHTML(q.stimulus)}</div>`; (x.part ? [x.part] : q.parts).forEach((p) => (h += `<div style="margin:6px 0"><b>${P.esc(p.label)}.</b> ${P.blockHTML(p)} <span class="badge">${P.fmt(p.marks)}</span>${ans(p)}</div>`)); }
        else h += `<div style="margin:6px 0">${P.blockHTML(q)}</div>${ans(q)}`;
        h += `<div class="notice"><b>${P.T('তোমার উত্তর', 'Your answer')}:</b> ${it.given ? P.math(it.given) : '<i>' + P.T('লেখা হয়নি', 'not written') + '</i>'}</div>`;
        h += `<div class="row"><label class="f" style="margin:0">${P.T('নিজে নম্বর দাও', 'Your marks')} (0–${P.fmt(it.marks)}):</label><input class="mini" type="number" min="0" max="${it.marks}" step="0.5" data-self="${P.esc(it.uid)}" value="${r.selfMarks[it.uid] != null ? r.selfMarks[it.uid] : ''}"></div>`;
      }
      return h + '</div>';
    }).join('');
  }
  const ans = (o) => (o.modelAnswer ? `<div class="notice good"><b>${P.T('আদর্শ উত্তর', 'Model answer')}:</b> ${P.math(o.modelAnswer)}${o.rubric ? `<br><b>${P.T('নম্বর-নির্দেশনা', 'Marking guide')}:</b> ${P.math(o.rubric)}` : ''}</div>` : `<div class="notice warn">${P.T('আদর্শ উত্তর দেওয়া নেই।', 'No model answer provided.')}</div>`);

  root.addEventListener('click', async (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.f) { filter = b.dataset.f; draw(); }
    else if (b.id === 'shCopy') P.copy(P.summaryText(r));
    else if (b.id === 'shCode') P.copy(P.resultCode(r));
    else if (b.id === 'shShare') { const ok = await P.nativeShare({ title: 'পরীক্ষা', text: P.summaryText(r) + '\n' + P.T('ফলাফল কোড: ', 'Result code: ') + P.resultCode(r) }); if (!ok) { P.copy(P.summaryText(r) + '\n' + P.resultCode(r)); P.toast(P.T('শেয়ার মেনু নেই — লেখা কপি হয়েছে', 'No share menu — text copied')); } }
    else if (b.id === 'shCard') { const blob = await P.resultCard(r); const file = new File([blob], 'porikkha-result.png', { type: 'image/png' }); if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file] }); return; } catch (err) { if (err.name === 'AbortError') return; } } P.downloadBlob('porikkha-result.png', blob); }
  });
  root.addEventListener('change', (e) => {
    const u = e.target.dataset && e.target.dataset.self; if (!u) return;
    const it = r.items.find((x) => x.uid === u); let v = e.target.value === '' ? null : Math.max(0, Math.min(it.marks, +e.target.value));
    if (v == null) delete r.selfMarks[u]; else r.selfMarks[u] = v;
    P.store.saveResult(r); const y = window.scrollY; draw(); window.scrollTo(0, y);
  });
  draw();
})();
