/* Exam screen: timer, navigation, auto-save, auto-submit. Also the start screen for a teacher's exam link. */
(async function () {
  P.shell('student', 'student'); document.body.classList.add('exam-mode');
  const root = P.$('#exam');
  const params = new URLSearchParams(location.search);
  const pcode = params.get('p');
  let S = P.store.session();
  let data = null;

  const fail = (m) => { root.innerHTML = `<div class="wrap"><div class="card"><div class="notice bad">${m}</div><a class="btn" href="index.html">${P.T('হোমে যাও', 'Home')}</a></div></div>`; };

  // ----- teacher link: show a start screen
  if (pcode && !(S && S.paperKey === pcode)) {
    let o;
    try { o = P.decodePaperLink(pcode); data = await P.loadSubject(o.c, o.s); } catch (e) { return fail(P.T('এই পরীক্ষার লিংকটি কাজ করছে না বা প্রশ্নব্যাংক বদলে গেছে।', 'This exam link does not work, or the question bank has changed.') + ' ' + P.esc(e.message)); }
    const entries = []; o.sec.forEach((s) => s.e.forEach((x) => entries.push({ e: { q: x[0], part: x[1] || null, marks: x[2] == null ? null : x[2] }, sec: s.h })));
    const missing = entries.filter((x) => !data.byId[x.e.q]).length;
    const total = entries.reduce((a, x) => a + ((P.resolve(x.e, data) || {}).marks || 0), 0);
    if (data.subject.demo) P.demoBanner();
    root.innerHTML = `<div class="wrap"><div class="card"><h1>${P.esc(o.t || P.T('পরীক্ষা', 'Exam'))}</h1><p>${P.esc(data.cls.name)} · ${P.esc(data.subject.name)}</p><p>${P.T('প্রশ্ন', 'Questions')}: <b>${P.n(entries.length)}</b> · ${P.T('নম্বর', 'Marks')}: <b>${P.fmt(total)}</b> · ${P.T('সময়', 'Time')}: <b>${P.n(o.d)} ${P.T('মিনিট', 'min')}</b></p>${missing ? `<div class="notice warn">${P.T(`${P.n(missing)}টি প্রশ্ন এখন প্রশ্নব্যাংকে নেই।`, `${missing} question(s) are no longer in the bank.`)}</div>` : ''}<label class="f">${P.T('তোমার নাম', 'Your name')}</label><input type="text" id="nm" value="${P.esc(P.store.name())}"><div class="notice">${P.T('"শুরু করো" চাপলেই সময় চলতে শুরু করবে। ফল শুধু এই ডিভাইসে থাকবে; শিক্ষককে পাঠাতে ফলাফল পাতার শেয়ার বাটন ব্যবহার করো।', 'The timer starts when you press Start. Your result stays on this device; use the share buttons on the result page to send it to your teacher.')}</div><button class="btn" id="go" ${entries.length ? '' : 'disabled'}>${P.T('শুরু করো', 'Start')}</button></div></div>`;
    P.$('#go').onclick = () => {
      const name = P.$('#nm').value.trim(); P.store.setName(name);
      const s = P.startExam({ title: o.t, data, entries, durationMin: o.d, mode: 'paper', chapters: [], studentName: name, institution: o.i });
      s.paperKey = pcode; s.digits = o.g; P.store.saveSession(s); S = s; run();
    };
    return;
  }
  if (!S) return fail(P.T('চলমান কোনো পরীক্ষা নেই। <a href="student.html">নতুন পরীক্ষা তৈরি করো</a>।', 'No exam in progress. <a href="student.html">Create a new exam</a>.'));
  try { data = await P.loadSubject(S.classId, S.subjectId); } catch (e) { return fail(P.esc(e.message)); }
  run();

  function run() {
    if (S.demo) P.demoBanner();
    const R = S.items.map((it) => P.resolve(it.e, data)); // may contain null
    const total = R.reduce((a, r) => a + (r ? r.marks : 0), 0);
    root.innerHTML = `<div class="exam-top"><div class="wrap"><div style="flex:1;min-width:0"><h1>${P.esc(S.title)}</h1><div class="muted small">${P.esc(S.className)} · ${P.esc(S.subjectName)}${S.chapters && S.chapters.length ? ' · ' + S.chapters.map(P.esc).join(', ') : ''} · ${P.T('মোট নম্বর', 'Total')} ${P.fmt(total)}</div></div><div class="timer" id="timer" role="timer" aria-live="off">--:--</div><button class="btn" id="submit">${P.T('জমা দাও', 'Submit')}</button></div></div>
      <main><div class="wrap exam-layout"><div><div class="card exam-q" id="qbox"></div><div class="row"><button class="btn ghost" id="prev">${P.T('← আগের', '← Previous')}</button><span class="spacer"></span><button class="btn" id="next">${P.T('পরের →', 'Next →')}</button></div></div><aside class="exam-nav card"><b>${P.T('প্রশ্ন তালিকা', 'Questions')}</b><div class="nav-grid" id="nav" style="margin-top:8px"></div><p class="muted small" style="margin-top:10px">${P.T('উত্তর স্বয়ংক্রিয়ভাবে এই ব্রাউজারে সংরক্ষিত হচ্ছে।', 'Answers are saved automatically in this browser.')}</p></aside></div></main>`;
    const qbox = P.$('#qbox'), nav = P.$('#nav');
    let finished = false;

    function show() {
      const i = S.current, it = S.items[i], r = R[i], uid = P.uid(it.e), ans = S.answers[uid];
      let h = `<div class="row"><span class="qno">${P.T('প্রশ্ন', 'Question')} ${P.n(i + 1)} / ${P.n(R.length)}</span>${it.sec ? `<span class="badge">${P.esc(it.sec)}</span>` : ''}<span class="spacer"></span><span class="badge">${P.T('নম্বর', 'Marks')}: ${r ? P.fmt(r.marks) : '—'}</span></div>`;
      if (!r) h += `<div class="notice warn">${P.T('এই প্রশ্নটি প্রশ্নব্যাংকে পাওয়া যায়নি।', 'This question is missing from the bank.')}</div>`;
      else if (r.kind === 'mcq') {
        h += `<div style="margin:10px 0">${P.blockHTML(r.q)}</div>` + P.optionKeys(r.q).map((k) => `<button class="opt ${ans === k ? 'sel' : ''}" data-opt="${P.esc(k)}"><span class="k">(${P.esc(k)})</span><span>${P.math(r.q.options[k])}</span></button>`).join('') + (ans ? `<button class="btn ghost sm" id="clr">${P.T('উত্তর মুছো', 'Clear answer')}</button>` : '');
      } else {
        if (r.kind === 'cq') { h += `<div class="stim">${P.blockHTML(r.q.stimulus)}</div>`; (r.part ? [r.part] : r.q.parts).forEach((p) => (h += `<div style="margin:8px 0;display:flex;gap:6px;align-items:baseline"><b>${P.esc(p.label)}.</b><span>${P.blockHTML(p)}</span></div>`)); }
        else h += `<div style="margin:10px 0">${P.blockHTML(r.q)}</div>`;
        h += `<label class="f">${P.T('তোমার উত্তর (ঐচ্ছিক — খাতায় লিখলে এখানে খালি রাখতে পারো)', 'Your answer (optional — leave empty if you write on paper)')}</label><textarea id="wans">${P.esc(ans || '')}</textarea><div class="muted small">${P.T('লিখিত উত্তর স্বয়ংক্রিয়ভাবে মূল্যায়ন হয় না; জমা দেওয়ার পর আদর্শ উত্তর দেখে নিজে নম্বর দিতে পারবে।', 'Written answers are not marked automatically; after submitting you can compare with the model answer and mark yourself.')}</div>`;
      }
      qbox.innerHTML = h;
      P.$('#prev').disabled = i === 0; P.$('#next').disabled = i === R.length - 1;
      drawNav();
    }
    function drawNav() { nav.innerHTML = S.items.map((it, i) => `<button class="${P.uid(it.e) in S.answers ? 'ans' : ''} ${i === S.current ? 'cur' : ''}" data-go="${i}" aria-label="${P.T('প্রশ্ন', 'Question')} ${i + 1}">${P.n(i + 1)}</button>`).join(''); }
    qbox.addEventListener('click', (e) => {
      const o = e.target.closest('[data-opt]'); if (o) { P.setAnswer(S, P.uid(S.items[S.current].e), o.dataset.opt); show(); return; }
      if (e.target.id === 'clr') { P.setAnswer(S, P.uid(S.items[S.current].e), ''); show(); }
    });
    qbox.addEventListener('input', (e) => { if (e.target.id === 'wans') { P.setAnswer(S, P.uid(S.items[S.current].e), e.target.value); drawNav(); } });
    nav.addEventListener('click', (e) => { const b = e.target.closest('[data-go]'); if (b) { S.current = +b.dataset.go; P.store.saveSession(S); show(); } });
    P.$('#prev').onclick = () => { if (S.current > 0) { S.current--; P.store.saveSession(S); show(); window.scrollTo(0, 0); } };
    P.$('#next').onclick = () => { if (S.current < R.length - 1) { S.current++; P.store.saveSession(S); show(); window.scrollTo(0, 0); } };

    function finish(auto) {
      if (finished) return; finished = true; clearInterval(tick);
      const r = P.finishExam(S, data, auto); location.replace('result.html?id=' + encodeURIComponent(r.id) + (auto ? '&auto=1' : ''));
    }
    P.$('#submit').onclick = async () => {
      const un = S.items.filter((it) => !(P.uid(it.e) in S.answers)).length;
      const ok = await P.confirm(P.T('পরীক্ষা জমা দেবে?', 'Submit the exam?'), un ? P.T(`${P.n(un)}টি প্রশ্নের উত্তর দেওয়া হয়নি। জমা দিলে আর বদলানো যাবে না।`, `${un} question(s) are unanswered. You cannot change answers after submitting.`) : P.T('জমা দিলে আর উত্তর বদলানো যাবে না।', 'You cannot change answers after submitting.'), P.T('জমা দাও', 'Submit'), P.T('ফিরে যাও', 'Go back'));
      if (ok) finish(false);
    };
    const timer = P.$('#timer');
    const tickFn = () => { const ms = P.remainingMs(S); timer.textContent = P.clock(ms); timer.classList.toggle('low', ms <= Math.min(300000, S.durationMin * 6000)); if (ms <= 0) finish(true); };
    const tick = setInterval(tickFn, 500); tickFn();
    show();
  }
})();
