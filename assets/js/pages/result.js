/* Result page: clean header (no chapter list, no student name), 12h date ("21st December 2026 · 10:38 PM"),
   SVG Donut + horizontal Bar Chart dashboard, per-question review, self-marking & sharing */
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

  function niceDateTime(ts) {
    const d = new Date(ts);
    const day = d.getDate();
    const ord = (day % 10 === 1 && day !== 11) ? 'st' : (day % 10 === 2 && day !== 12) ? 'nd' : (day % 10 === 3 && day !== 13) ? 'rd' : 'th';
    const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    let h = d.getHours();
    const ampm = h >= 12 ? 'PM' : 'AM';
    h = h % 12 || 12;
    const m = String(d.getMinutes()).padStart(2, '0');
    return `${day}${ord} ${months[d.getMonth()]} ${d.getFullYear()} · ${h}:${m} ${ampm}`;
  }

  function gradeMeta(pct) {
    if (pct >= 80) return { e: '🏆', t: P.T('অসাধারণ! দারুণ ফলাফল!', 'Outstanding result!'), c: '#16a34a', bg: '#dcfce7' };
    if (pct >= 60) return { e: '🌟', t: P.T('খুব ভালো করেছো!', 'Great job!'), c: '#0284c7', bg: '#e0f2fe' };
    if (pct >= 40) return { e: '💪', t: P.T('ভালো চেষ্টা, আরও এগিয়ে যাও!', 'Good effort, keep going!'), c: '#d97706', bg: '#fef3c7' };
    return { e: '📚', t: P.T('আরেকটু অনুশীলন করলেই ভালো হবে!', 'Keep practicing, you got this!'), c: '#dc2626', bg: '#fee2e2' };
  }

  function donutSVG(correct, wrong, unanswered, pct) {
    const total = Math.max(1, correct + wrong + unanswered);
    const R = 54, C = 2 * Math.PI * R;
    const lOk = (correct / total) * C;
    const lBad = (wrong / total) * C;
    const lUn = (unanswered / total) * C;
    return `<svg class="res-donut" viewBox="0 0 140 140" aria-hidden="true">
      <circle cx="70" cy="70" r="${R}" fill="none" stroke="#e2e8f0" stroke-width="16"/>
      ${correct > 0 ? `<circle cx="70" cy="70" r="${R}" fill="none" stroke="#16a34a" stroke-width="16" stroke-dasharray="${lOk.toFixed(2)} ${C.toFixed(2)}" stroke-dashoffset="0" transform="rotate(-90 70 70)"/>` : ''}
      ${wrong > 0 ? `<circle cx="70" cy="70" r="${R}" fill="none" stroke="#dc2626" stroke-width="16" stroke-dasharray="${lBad.toFixed(2)} ${C.toFixed(2)}" stroke-dashoffset="${(-lOk).toFixed(2)}" transform="rotate(-90 70 70)"/>` : ''}
      ${unanswered > 0 ? `<circle cx="70" cy="70" r="${R}" fill="none" stroke="#f59e0b" stroke-width="16" stroke-dasharray="${lUn.toFixed(2)} ${C.toFixed(2)}" stroke-dashoffset="${(-(lOk + lBad)).toFixed(2)}" transform="rotate(-90 70 70)"/>` : ''}
      <text x="70" y="67" text-anchor="middle" font-size="22" font-weight="700" fill="#132036">${P.fmt(pct)}%</text>
      <text x="70" y="86" text-anchor="middle" font-size="11" font-weight="700" fill="#64748b">${P.T('স্কোর', 'SCORE')}</text>
    </svg>`;
  }

  const draw = () => {
    const s = P.summarize(r);
    const gm = gradeMeta(s.percent);
    const qTot = Math.max(1, s.correct + s.wrong + s.unanswered);
    const wOk = Math.round((s.correct / qTot) * 100);
    const wBad = Math.round((s.wrong / qTot) * 100);
    const wUn = Math.round((s.unanswered / qTot) * 100);
    const wTot = s.total > 0 ? Math.min(100, Math.round((s.obtained / s.total) * 100)) : 0;

    let h = `<div class="card res-hero">
      <div class="res-top">
        <div>
          <span class="res-grade-pill" style="background:${gm.bg};color:${gm.c};border-color:${gm.c}">${gm.e} ${gm.t}</span>
          <h1 style="margin:.45rem 0 .2rem">${P.esc(r.title)}</h1>
          <div class="muted small"><b>${P.esc(r.className)} · ${P.esc(r.subjectName)}</b><br>${niceDateTime(r.finishedAt)}${r.auto ? ' · <b>' + P.T('সময় শেষ হওয়ায় জমা হয়েছে', 'auto-submitted') + '</b>' : ''}</div>
        </div>
        <div class="res-total-box">
          <span>${P.T('প্রাপ্ত নম্বর', 'Marks')}</span>
          <b>${P.fmt(s.obtained)} <small>/ ${P.fmt(s.total)}</small></b>
        </div>
      </div>

      <div class="res-chart-grid">
        <div class="res-donut-wrap">${donutSVG(s.correct, s.wrong, s.unanswered, s.percent)}</div>
        <div class="res-bars">
          <div class="rbar">
            <div class="rbar-lbl"><span>✅ ${P.T('সঠিক', 'Correct')}</span><b>${P.n(s.correct)} (${P.n(wOk)}%)</b></div>
            <div class="rbar-track"><i style="width:${wOk}%;background:#16a34a"></i></div>
          </div>
          <div class="rbar">
            <div class="rbar-lbl"><span>❌ ${P.T('ভুল', 'Wrong')}</span><b>${P.n(s.wrong)} (${P.n(wBad)}%)</b></div>
            <div class="rbar-track"><i style="width:${wBad}%;background:#dc2626"></i></div>
          </div>
          <div class="rbar">
            <div class="rbar-lbl"><span>⚪ ${P.T('উত্তরহীন', 'Unanswered')}</span><b>${P.n(s.unanswered)} (${P.n(wUn)}%)</b></div>
            <div class="rbar-track"><i style="width:${wUn}%;background:#f59e0b"></i></div>
          </div>
          <div class="rbar">
            <div class="rbar-lbl"><span>🎯 ${P.T('মোট অর্জন', 'Total Score')}</span><b>${P.fmt(s.obtained)} / ${P.fmt(s.total)} (${P.n(wTot)}%)</b></div>
            <div class="rbar-track"><i style="width:${wTot}%;background:#0284c7"></i></div>
          </div>
        </div>
      </div>

      <div class="res-pills">
        <div class="rpill c-blue"><b>${P.fmt(s.mcqGot)} / ${P.fmt(s.mcqTotal)}</b><span>${P.T('বহুনির্বাচনি', 'MCQ')}</span></div>
        <div class="rpill c-purple"><b>${P.fmt(s.selfGot)}</b><span>${P.T('লিখিত (নিজে দেওয়া)', 'Written (self)')}</span></div>
        <div class="rpill c-amber"><b>${P.n(Math.round(r.timeUsedSec / 60))} ${P.T('মিনিট', 'min')}</b><span>${P.T('সময় লেগেছে', 'Time used')}</span></div>
        <div class="rpill c-green"><b>${P.fmt(s.percent)}%</b><span>${P.T('শতকরা', 'Percentage')}</span></div>
      </div>

      ${s.pendingMarks > 0 ? `<div class="notice warn">${P.T(`লিখিত প্রশ্নের ${P.fmt(s.pendingMarks)} নম্বর এখনো যোগ হয়নি। নিচে আদর্শ উত্তর দেখে নিজে নম্বর বসাও — মোট নম্বর নিজে থেকেই হালনাগাদ হবে।`, `${P.fmt(s.pendingMarks)} marks of written questions are not counted yet. Enter marks below to update your total.`)}</div>` : ''}
    </div>`;

    h += `<div class="card"><h2>${P.T('📤 শিক্ষককে ফলাফল পাঠাও', '📤 Share with your teacher')}</h2><div class="row"><button class="btn" id="shShare">${P.T('শেয়ার করো', 'Share')}</button><button class="btn ghost" id="shCopy">${P.T('লেখা কপি', 'Copy text')}</button><button class="btn ghost" id="shCard">${P.T('ফলাফল কার্ড (ছবি)', 'Result card (image)')}</button><button class="btn ghost" id="shCode">${P.T('ফলাফল কোড কপি', 'Copy result code')}</button></div><div class="notice" style="margin-top:12px">${P.T('<b>মনে রাখো:</b> এই ফলাফল শুধু তোমার ডিভাইসে তৈরি হয়েছে এবং কোনো সার্ভারে জমা হয়নি। ব্রাউজারের ডেটা মুছলে ইতিহাস হারিয়ে যেতে পারে।', '<b>Remember:</b> this result was created on your device only and is not stored on any server.')}</div></div>`;

    h += `<div class="card"><h2>${P.T('📝 প্রশ্নভিত্তিক পর্যালোচনা', '📝 Question-wise review')}</h2><div class="chips" style="margin-bottom:10px">${[['all', P.T('সব', 'All')], ['wrong', P.T('ভুল', 'Wrong')], ['unanswered', P.T('উত্তরহীন', 'Unanswered')], ['written', P.T('লিখিত', 'Written')]].map((f) => `<button class="chip ${filter === f[0] ? 'on' : ''}" data-f="${f[0]}">${f[1]}</button>`).join('')}</div>${data ? review() : `<div class="notice warn">${P.T('প্রশ্নব্যাংক লোড করা যায়নি, তাই বিস্তারিত পর্যালোচনা দেখানো যাচ্ছে না।', 'The question bank could not be loaded, so the detailed review is unavailable.')}</div>`}</div>`;

    h += `<div class="row"><a class="btn" href="student.html">${P.T('🚀 নতুন পরীক্ষা', '🚀 New exam')}</a><a class="btn ghost" href="history.html">${P.T('📊 ইতিহাস', '📊 History')}</a></div>`;
    root.innerHTML = h;
  };

  function review() {
    const list = r.items.map((it, i) => ({ it, i })).filter(({ it }) => filter === 'all' || (filter === 'wrong' && it.status === 'wrong') || (filter === 'unanswered' && it.status === 'unanswered') || (filter === 'written' && it.kind === 'written'));
    if (!list.length) return `<p class="muted">${P.T('কিছু নেই।', 'Nothing here.')}</p>`;
    return list.map(({ it, i }) => {
      const x = P.resolve(it.e, data); if (!x) return `<div class="qline"><div class="body muted">${P.T('প্রশ্নটি প্রশ্নব্যাংকে নেই', 'Question missing from the bank')}</div></div>`;
      const q = x.q; const st = { correct: ['good', P.T('সঠিক', 'Correct')], wrong: ['bad', P.T('ভুল', 'Wrong')], unanswered: ['warn', P.T('উত্তরহীন', 'Unanswered')], written: ['', P.T('লিখিত', 'Written')], nokey: ['warn', P.T('উত্তর নেই', 'No answer')] }[it.status] || ['', ''];
      let h = `<div class="qline" style="display:block"><div class="row"><b>${P.n(i + 1)}.</b><span class="badge">${P.fmt(it.marks)} ${P.T('নম্বর', 'marks')}</span>${P.reviewBadge(q)}<span class="notice ${st[0]}" style="padding:1px 10px;margin:0">${st[1]}</span></div>`;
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
  const ans = (o) => (o.modelAnswer ? `<div class="notice good"><b>${P.T('আদর্শ উত্তর', 'Model answer')}:</b> ${P.math(o.modelAnswer)}${P.answerTablesHTML(o)}${o.rubric ? `<br><b>${P.T('নম্বর-নির্দেশনা', 'Marking guide')}:</b> ${P.math(o.rubric)}` : ''}</div>` : `<div class="notice warn">${P.T('আদর্শ উত্তর দেওয়া নেই।', 'No model answer provided.')}</div>`);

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
