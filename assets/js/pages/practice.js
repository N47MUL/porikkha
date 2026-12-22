/* Practice / Study Reader: pick Class -> Subject -> Chapter -> Type, read all questions with toggleable answers */
(async function () {
  P.shell('practice', 'student');
  const root = P.$('#practice');
  root.innerHTML = `<div class="card"><p class="muted">${P.T('লোড হচ্ছে…', 'Loading…')}</p></div>`;

  let cat;
  try { cat = await P.loadCatalog(); } catch (e) {
    root.innerHTML = `<div class="card"><div class="notice bad">${P.esc(e.message)}</div></div>`;
    return;
  }

  let selClass = cat.classes[0] ? cat.classes[0].id : null;
  let selSubj = null;
  let selCh = '';
  let selType = 'all';
  let searchQ = '';
  let showAllAns = false;
  let subjData = null;

  function renderShell() {
    const clsObj = cat.classes.find((c) => c.id === selClass) || cat.classes[0];
    const subjs = clsObj ? clsObj.subjects : [];
    if (!subjs.some((s) => s.id === selSubj)) selSubj = subjs[0] ? subjs[0].id : null;

    root.innerHTML = `
      <div class="card">
        <div class="row" style="margin-bottom:8px">
          <h1 style="margin:0">${P.T('📖 অনুশীলন ও প্রশ্নব্যাংক', '📖 Practice & Question Bank')}</h1>
          <span class="spacer"></span>
          <a class="btn ghost sm" href="student.html">${P.T('🎯 পরীক্ষা দাও', '🎯 Take Exam')}</a>
        </div>
        <p class="muted small" style="margin:0 0 12px">${P.T('শ্রেণি, বিষয় ও অধ্যায় বেছে নিয়ে ওই অধ্যায়ের সব ধরনের প্রশ্ন উত্তরসহ পড়ো।', 'Select class, subject and chapter to read all question types with toggleable answers.')}</p>
        <div class="prac-controls">
          <div>
            <label class="f" style="margin-top:0">${P.T('শ্রেণি', 'Class')}</label>
            <select id="pClass">${cat.classes.map((c) => `<option value="${P.esc(c.id)}" ${c.id === selClass ? 'selected' : ''}>${P.esc(c.name)}</option>`).join('')}</select>
          </div>
          <div>
            <label class="f" style="margin-top:0">${P.T('বিষয়', 'Subject')}</label>
            <select id="pSubj">${subjs.map((s) => `<option value="${P.esc(s.id)}" ${s.id === selSubj ? 'selected' : ''}>${P.esc(s.name)}</option>`).join('')}</select>
          </div>
          <div>
            <label class="f" style="margin-top:0">${P.T('অধ্যায়', 'Chapter')}</label>
            <select id="pCh"><option value="">${P.T('লোড হচ্ছে…', 'Loading…')}</option></select>
          </div>
          <div>
            <label class="f" style="margin-top:0">${P.T('খুঁজো', 'Search')}</label>
            <input type="text" id="pSearch" value="${P.esc(searchQ)}" placeholder="${P.T('শব্দ লিখে খুঁজো…', 'Search keyword…')}">
          </div>
        </div>
        <div class="row" style="margin-top:14px">
          <div class="chips" id="pTypes" style="flex:1"></div>
          <button class="btn sm ${showAllAns ? '' : 'ghost'}" id="pToggleAll">${showAllAns ? P.T('🙈 সব উত্তর লুকাও', '🙈 Hide all answers') : P.T('👁️ সব উত্তর দেখাও', '👁️ Show all answers')}</button>
        </div>
      </div>
      <div id="pMeta" class="row" style="margin:0 0 12px"></div>
      <div id="pList"></div>`;

    P.$('#pClass').onchange = (e) => { selClass = +e.target.value || e.target.value; selSubj = null; selCh = ''; selType = 'all'; loadSubjectAndDraw(); };
    P.$('#pSubj').onchange = (e) => { selSubj = e.target.value; selCh = ''; selType = 'all'; loadSubjectAndDraw(); };
    P.$('#pCh').onchange = (e) => { selCh = e.target.value; selType = 'all'; drawQuestions(); };
    P.$('#pSearch').oninput = (e) => { searchQ = e.target.value.trim().toLowerCase(); drawQuestions(); };
    P.$('#pToggleAll').onclick = () => {
      showAllAns = !showAllAns;
      const b = P.$('#pToggleAll');
      b.classList.toggle('ghost', !showAllAns);
      b.textContent = showAllAns ? P.T('🙈 সব উত্তর লুকাও', '🙈 Hide all answers') : P.T('👁️ সব উত্তর দেখাও', '👁️ Show all answers');
      drawQuestions();
    };
  }

  async function loadSubjectAndDraw() {
    renderShell();
    const listEl = P.$('#pList');
    if (!selClass || !selSubj) { listEl.innerHTML = `<div class="card"><p class="muted">${P.T('কোনো বিষয় পাওয়া যায়নি।', 'No subject found.')}</p></div>`; return; }
    listEl.innerHTML = `<div class="card"><p class="muted">${P.T('প্রশ্ন লোড হচ্ছে…', 'Loading questions…')}</p></div>`;
    try { subjData = await P.loadSubject(selClass, selSubj); } catch (e) {
      listEl.innerHTML = `<div class="card"><div class="notice bad">${P.esc(e.message)}</div></div>`;
      return;
    }
    const chSel = P.$('#pCh');
    const chs = subjData.subject.chapters || [];
    if (!selCh || !chs.some((c) => c.id === selCh)) selCh = chs[0] ? chs[0].id : '';
    chSel.innerHTML = chs.map((c) => `<option value="${P.esc(c.id)}" ${c.id === selCh ? 'selected' : ''}>${P.esc(c.name)}</option>`).join('');
    drawQuestions();
  }

  function formatCleanText(raw) {
    return P.math(raw || '');
  }

  function drawQuestions() {
    if (!subjData) return;
    const chQs = (subjData.questions || []).filter((q) => !selCh || q.chapter === selCh);
    // Build dynamic type filter chips for this chapter
    const typeCounts = {};
    chQs.forEach((q) => { typeCounts[q.type] = (typeCounts[q.type] || 0) + 1; });
    const typeKeys = Object.keys(typeCounts);
    if (selType !== 'all' && !typeCounts[selType]) selType = 'all';

    const tWrap = P.$('#pTypes');
    tWrap.innerHTML = `<button class="chip ${selType === 'all' ? 'on' : ''}" data-t="all">${P.T('সব', 'All')} (${P.n(chQs.length)})</button>` +
      typeKeys.map((tk) => `<button class="chip ${selType === tk ? 'on' : ''}" data-t="${P.esc(tk)}">${P.esc(P.typeLabel(subjData.subject, tk))} (${P.n(typeCounts[tk])})</button>`).join('');
    tWrap.onclick = (e) => {
      const b = e.target.closest('[data-t]'); if (!b) return;
      selType = b.dataset.t; drawQuestions();
    };

    const filtered = chQs.filter((q) => {
      if (selType !== 'all' && q.type !== selType) return false;
      if (searchQ) {
        const hay = [q.text, q.stimulus && q.stimulus.text, q.modelAnswer, q.explanation,
          ...Object.values(q.options || {}),
          ...(q.parts || []).map((p) => p.text + ' ' + p.modelAnswer)].join(' ').toLowerCase();
        if (!hay.includes(searchQ)) return false;
      }
      return true;
    });

    P.$('#pMeta').innerHTML = `<span class="stat-pill">📚 ${P.T('মোট প্রশ্ন', 'Showing')}: <b>${P.n(filtered.length)}</b></span>`;
    const listEl = P.$('#pList');
    if (!filtered.length) {
      listEl.innerHTML = `<div class="card"><p class="muted">${P.T('এই ফিল্টারে কোনো প্রশ্ন নেই।', 'No questions match this filter.')}</p></div>`;
      return;
    }

    listEl.innerHTML = filtered.map((q, i) => renderCard(q, i)).join('');
  }

  function renderCard(q, i) {
    const kind = P.kindOf(q);
    const tLabel = P.typeLabel(subjData.subject, q.type);
    const openCls = showAllAns ? '' : 'hidden';
    let body = '';
    let ansHTML = '';

    if (kind === 'mcq') {
      body = `<div class="q-stem-bold" style="margin:6px 0 10px">${P.blockHTML(q)}</div>` +
        `<div class="prac-opts">${P.optionKeys(q).map((k) => `<div class="opt prac-opt ${showAllAns && k === q.answer ? 'right' : ''}" data-ans="${k === q.answer ? '1' : '0'}"><span class="k">(${P.esc(k)})</span><span>${P.math(q.options[k])}${k === q.answer ? `<span class="prac-tick ${openCls}"> ✔</span>` : ''}</span></div>`).join('')}</div>`;
      ansHTML = `<div class="notice good prac-ans ${openCls}"><b>${P.T('সঠিক উত্তর', 'Correct Answer')}:</b> (${P.esc(q.answer || '—')})${q.explanation ? `<br><b>${P.T('ব্যাখ্যা', 'Explanation')}:</b> ${formatCleanText(q.explanation)}` : ''}</div>`;
    } else if (kind === 'cq') {
      body = `<div class="stim q-passage">${P.blockHTML(q.stimulus)}</div>` +
        (q.parts || []).map((p) => `<div class="q-cq-part"><b class="q-part-lbl">${P.esc(p.label)}.</b><div class="q-part-txt">${P.blockHTML(p)} <span class="badge">${P.fmt(p.marks)}</span></div></div>`).join('');
      const partsAns = (q.parts || []).map((p) => p.modelAnswer ? `<div style="margin:6px 0"><b>${P.esc(p.label)}.</b> ${formatCleanText(p.modelAnswer)}</div>` : '').join('');
      ansHTML = `<div class="notice good prac-ans ${openCls}"><b>${P.T('আদর্শ উত্তর', 'Model Answer')}:</b>${partsAns || ' ' + P.T('দেওয়া নেই', 'Not provided')}</div>`;
    } else {
      body = `<div class="q-passage-wrap">${P.blockHTML(q)}</div>`;
      ansHTML = `<div class="notice good prac-ans ${openCls}"><b>${P.T('আদর্শ উত্তর', 'Model Answer')}:</b><br>${q.modelAnswer ? formatCleanText(q.modelAnswer) : P.T('দেওয়া নেই', 'Not provided')}</div>`;
    }

    return `<article class="card prac-card">
      <div class="q-meta-row">
        <span class="qno-pill">${P.n(i + 1)}</span>
        <span class="badge q-sec-badge">${P.esc(tLabel)}</span>
        ${P.diffBadge(q.difficulty)}
        <span class="spacer"></span>
        <button class="btn ghost sm prac-toggle">${showAllAns ? P.T('🙈 উত্তর লুকাও', '🙈 Hide answer') : P.T('👁️ উত্তর দেখো', '👁️ Show answer')}</button>
      </div>
      ${body}
      ${ansHTML}
    </article>`;
  }

  root.addEventListener('click', (e) => {
    const t = e.target.closest('.prac-toggle');
    if (!t) return;
    const card = t.closest('.prac-card');
    const ans = card.querySelector('.prac-ans');
    const isHidden = ans.classList.toggle('hidden');
    card.querySelectorAll('.prac-opt[data-ans="1"]').forEach((el) => el.classList.toggle('right', !isHidden));
    card.querySelectorAll('.prac-tick').forEach((el) => el.classList.toggle('hidden', isHidden));
    t.textContent = isHidden ? P.T('👁️ উত্তর দেখো', '👁️ Show answer') : P.T('🙈 উত্তর লুকাও', '🙈 Hide answer');
  });

  loadSubjectAndDraw();
})();
