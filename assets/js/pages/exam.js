/* Exam screen: clean all-in-one-page scrollable layout + optional Flashcard mode,
   minimal floating top bar (no cluttered topic list), Times New Roman typography, auto-bold questions. */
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

  // Format question text cleanly: bold instructions, bold numbered Qs (1..10, (i)..(viii), ক/খ/গ)
  function fmtQText(raw) {
    let html = P.math(raw || '');
    const lines = html.split('<br>');
    return lines.map((ln) => {
      const t = ln.trim();
      if (!t) return '<div class="q-gap"></div>';
      // Bold main question prompts & numbered English/Bengali sections
      if (/^(?:Read the (?:following|above|passage)|Choose the correct|\d{1,2}\.\s+[A-Z]|Write a (?:paragraph|dialogue|short)|Answer (?:any|the following)|Rearrange the|Transform the|Use appropriate|Fill in the|Identify the|Make (?:four|five)|Complete the|Summarize the)/i.test(t)) {
        return `<div class="q-head-line">${t}</div>`;
      }
      // Bold roman sub-question stems (i)...(viii)
      if (/^\((?:i|ii|iii|iv|v|vi|vii|viii)\)\s+/i.test(t)) {
        return `<div class="q-sub-line">${t}</div>`;
      }
      // Clean inline option pairs ONLY when 2+ options share the same line, e.g. "(a) next to (b) remote"
      if (/\(a\)\s/.test(t) && /\(b\)\s/.test(t)) {
        return `<div class="q-opt-line">${t}</div>`;
      }
      if (/\(c\)\s/.test(t) && /\(d\)\s/.test(t)) {
        return `<div class="q-opt-line">${t}</div>`;
      }
      // Clean spacing after roman numeral like "(iv)Nijhum" -> "(iv) Nijhum"
      const spaced = t.replace(/^(\((?:i|ii|iii|iv|v|vi|vii|viii)\))([A-Za-z])/, '$1 $2');
      return `<div class="q-body-line">${spaced}</div>`;
    }).join('');
  }

  function renderRichBlock(o) {
    if (!o) return '';
    const tbls = (o.tables || []).map(P.tableHTML).join('');
    let body = fmtQText(o.text);
    // For Unseen Passage (Q5/Q6/Q7): place the info-transfer table RIGHT UNDER Q5 (before Q6), not below Q7!
    if (tbls && o.type === 'unseen-p') {
      const m6 = body.match(/<div class="q-head-line">6\.\s/);
      if (m6) {
        body = body.slice(0, m6.index) + `<div class="q-inline-tbl">${tbls}</div>` + body.slice(m6.index);
        return `<div>${body}</div>${P.imgHTML(o.images)}`;
      }
    }
    return `<div>${body}</div>${tbls}${P.imgHTML(o.images)}`;
  }

  function run() {
    if (S.demo) P.demoBanner();
    const R = S.items.map((it) => P.resolve(it.e, data));
    let flashMode = false;
    let finished = false;

    // Minimal clean floating bar — NO cluttered "অনুশীলন পরীক্ষা" or wall-of-text topics!
    root.innerHTML = `<div class="exam-top"><div class="wrap">
      <div class="exam-prog">
        <span class="prog-lbl" id="progLbl">0 / ${P.n(R.length)}</span>
        <div class="prog-track"><i id="progFill" style="width:0%"></i></div>
      </div>
      <button class="hdr-btn" id="modeBtn" title="${P.T('সব প্রশ্ন বা ফ্ল্যাশকার্ড মোড', 'Toggle all questions / flashcard mode')}">${P.T('🗂️ ফ্ল্যাশকার্ড', '🗂️ Flashcard')}</button>
      <div class="timer" id="timer" role="timer" aria-live="off">--:--</div>
      <button class="btn sm" id="submit">${P.T('জমা দাও', 'Submit')}</button>
    </div></div>
    <main><div class="wrap exam-layout">
      <div id="qWrap"></div>
      <aside class="exam-nav card">
        <div class="row" style="margin-bottom:6px"><b>${P.T('প্রশ্ন তালিকা', 'Questions')}</b><span class="spacer"></span><span class="small muted" id="navCount"></span></div>
        <div class="nav-grid" id="nav"></div>
        <p class="muted small" style="margin:10px 0 0">${P.T('ক্লিক করলেই সেই প্রশ্নে চলে যাবে। উত্তর স্বয়ংক্রিয়ভাবে সেভ হচ্ছে।', 'Click any number to jump. Answers save automatically.')}</p>
      </aside>
    </div></main>`;

    const qWrap = P.$('#qWrap'), nav = P.$('#nav'), progLbl = P.$('#progLbl'), progFill = P.$('#progFill'), navCount = P.$('#navCount'), modeBtn = P.$('#modeBtn');

    function buildCardHTML(i) {
      const it = S.items[i], r = R[i], uid = P.uid(it.e), ans = S.answers[uid];
      let h = `<article class="card exam-q" id="qcard-${i}" data-qi="${i}">
        <div class="q-meta-row">
          <span class="qno-pill">${P.T('প্রশ্ন', 'Q')} ${P.n(i + 1)} / ${P.n(R.length)}</span>
          ${it.sec ? `<span class="badge q-sec-badge">${P.esc(it.sec)}</span>` : ''}
          <span class="spacer"></span>
          <span class="badge q-mk-badge">${P.T('নম্বর', 'Marks')}: ${r ? P.fmt(r.marks) : '—'}</span>
        </div>`;
      if (!r) {
        h += `<div class="notice warn">${P.T('এই প্রশ্নটি প্রশ্নব্যাংকে পাওয়া যায়নি।', 'This question is missing from the bank.')}</div>`;
      } else if (r.kind === 'mcq') {
        h += `<div class="q-stem-bold">${P.blockHTML(r.q)}</div>` +
          P.optionKeys(r.q).map((k) => `<button class="opt ${ans === k ? 'sel' : ''}" data-uid="${P.esc(uid)}" data-opt="${P.esc(k)}"><span class="k">(${P.esc(k)})</span><span>${P.math(r.q.options[k])}</span></button>`).join('') +
          (ans ? `<button class="btn ghost sm" data-clr="${P.esc(uid)}" style="margin-top:4px">${P.T('উত্তর মুছো', 'Clear')}</button>` : '');
      } else {
        if (r.kind === 'cq') {
          h += `<div class="stim q-passage">${renderRichBlock(r.q.stimulus)}</div>`;
          (r.part ? [r.part] : r.q.parts).forEach((p) => {
            h += `<div class="q-cq-part"><b class="q-part-lbl">${P.esc(p.label)}.</b><div class="q-part-txt">${renderRichBlock(p)}</div></div>`;
          });
        } else if (r.q.type === 'poem-qa') {
          // Randomly draw 8 poem questions from the entire ch-06 pool every exam — NO poem stem!
          const pool = [];
          (data.questions || []).filter((x) => x.type === 'poem-qa').forEach((pq) => {
            if (Array.isArray(pq.pool) && pq.pool.length) {
              pq.pool.forEach((it) => { if (it.q) pool.push(it.q); });
            } else {
              (pq.text || '').split('\n').filter((l) => /^\((?:[a-h]|\d+)\)\s+/i.test(l.trim()))
                .forEach((l) => pool.push(l.replace(/^\((?:[a-h]|\d+)\)\s+/i, '').trim()));
            }
          });
          if (!S._poemQs || S._poemQs.length < 8) {
            const sh = pool.slice();
            for (let k = sh.length - 1; k > 0; k--) { const j = Math.floor(Math.random() * (k + 1)); [sh[k], sh[j]] = [sh[j], sh[k]]; }
            S._poemQs = sh.slice(0, 8);
            P.store.saveSession(S);
          }
          const poemText = 'Answer any 5 (five) of the following questions from poems in English For Today. (2 × 5 = 10)\n\n' +
            S._poemQs.map((qt, qi) => `(${String.fromCharCode(97 + qi)}) ${qt}`).join('\n');
          h += `<div class="q-passage-wrap">${fmtQText(poemText)}</div>`;
        } else {
          h += `<div class="q-passage-wrap">${renderRichBlock(r.q)}</div>`;
        }
        h += `<label class="f q-ans-lbl">${P.T('তোমার উত্তর (ঐচ্ছিক — খাতায় লিখলে খালি রাখো)', 'Your answer (optional)')}</label>
          <textarea class="wans" data-uid="${P.esc(uid)}" placeholder="${P.T('এখানে উত্তর লিখতে পারো...', 'Type your answer here...')}">${P.esc(ans || '')}</textarea>`;
      }
      return h + `</article>`;
    }

    function updateProgress() {
      const done = S.items.filter((it) => String(S.answers[P.uid(it.e)] || '').trim().length > 0).length;
      const pct = R.length ? Math.round((done / R.length) * 100) : 0;
      progLbl.textContent = `${P.n(done)} / ${P.n(R.length)}`;
      progFill.style.width = pct + '%';
      navCount.textContent = `${P.n(pct)}%`;
      nav.innerHTML = S.items.map((it, i) => {
        const has = String(S.answers[P.uid(it.e)] || '').trim().length > 0;
        const cur = flashMode && i === S.current;
        return `<button class="${has ? 'ans' : ''} ${cur ? 'cur' : ''}" data-go="${i}" aria-label="${P.T('প্রশ্ন', 'Question')} ${i + 1}">${P.n(i + 1)}</button>`;
      }).join('');
    }

    function render() {
      if (flashMode) {
        qWrap.innerHTML = `<div class="flash-wrap">${buildCardHTML(S.current)}
          <div class="row flash-nav">
            <button class="btn ghost" id="prev" ${S.current === 0 ? 'disabled' : ''}>${P.T('← আগের', '← Prev')}</button>
            <span class="spacer"></span>
            <button class="btn" id="next" ${S.current === R.length - 1 ? 'disabled' : ''}>${P.T('পরের →', 'Next →')}</button>
          </div></div>`;
        modeBtn.textContent = P.T('📄 সব প্রশ্ন', '📄 All Qs');
        P.$('#prev').onclick = () => { if (S.current > 0) { S.current--; P.store.saveSession(S); render(); window.scrollTo({ top: 0, behavior: 'smooth' }); } };
        P.$('#next').onclick = () => { if (S.current < R.length - 1) { S.current++; P.store.saveSession(S); render(); window.scrollTo({ top: 0, behavior: 'smooth' }); } };
      } else {
        qWrap.innerHTML = `<div class="all-q-list">${R.map((_, i) => buildCardHTML(i)).join('')}</div>`;
        modeBtn.textContent = P.T('🗂️ ফ্ল্যাশকার্ড', '🗂️ Flashcard');
      }
      updateProgress();
    }

    qWrap.addEventListener('click', (e) => {
      const o = e.target.closest('[data-opt]');
      if (o) {
        const uid = o.dataset.uid, val = o.dataset.opt;
        P.setAnswer(S, uid, val);
        const card = o.closest('.exam-q');
        card.querySelectorAll('.opt').forEach((b) => b.classList.toggle('sel', b.dataset.opt === val));
        if (!card.querySelector('[data-clr]')) {
          const btn = document.createElement('button');
          btn.className = 'btn ghost sm'; btn.dataset.clr = uid; btn.style.marginTop = '4px';
          btn.textContent = P.T('উত্তর মুছো', 'Clear');
          card.appendChild(btn);
        }
        updateProgress();
        return;
      }
      const c = e.target.closest('[data-clr]');
      if (c) {
        const uid = c.dataset.clr;
        P.setAnswer(S, uid, '');
        const card = c.closest('.exam-q');
        card.querySelectorAll('.opt').forEach((b) => b.classList.remove('sel'));
        c.remove();
        updateProgress();
      }
    });

    qWrap.addEventListener('input', (e) => {
      if (e.target.classList.contains('wans')) {
        P.setAnswer(S, e.target.dataset.uid, e.target.value);
        updateProgress();
      }
    });

    nav.addEventListener('click', (e) => {
      const b = e.target.closest('[data-go]');
      if (!b) return;
      const gi = +b.dataset.go;
      S.current = gi; P.store.saveSession(S);
      if (flashMode) {
        render(); window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        const el = P.$('#qcard-' + gi);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
          el.classList.remove('q-flash'); void el.offsetWidth; el.classList.add('q-flash');
        }
      }
    });

    modeBtn.onclick = () => { flashMode = !flashMode; render(); window.scrollTo({ top: 0, behavior: 'smooth' }); };

    function finish(auto) {
      if (finished) return; finished = true; clearInterval(tick);
      const r = P.finishExam(S, data, auto); location.replace('result.html?id=' + encodeURIComponent(r.id) + (auto ? '&auto=1' : ''));
    }
    P.$('#submit').onclick = async () => {
      const un = S.items.filter((it) => !String(S.answers[P.uid(it.e)] || '').trim()).length;
      const ok = await P.confirm(P.T('পরীক্ষা জমা দেবে?', 'Submit the exam?'), un ? P.T(`${P.n(un)}টি প্রশ্নের উত্তর দেওয়া হয়নি। জমা দিলে আর বদলানো যাবে না।`, `${un} question(s) are unanswered. You cannot change answers after submitting.`) : P.T('জমা দিলে আর উত্তর বদলানো যাবে না।', 'You cannot change answers after submitting.'), P.T('জমা দাও', 'Submit'), P.T('ফিরে যাও', 'Go back'));
      if (ok) finish(false);
    };
    const timer = P.$('#timer');
    const tickFn = () => { const ms = P.remainingMs(S); timer.textContent = '⏱ ' + P.clock(ms); timer.classList.toggle('low', ms <= Math.min(300000, S.durationMin * 60000)); if (ms <= 0) finish(true); };
    const tick = setInterval(tickFn, 500); tickFn();
    render();
  }
})();
