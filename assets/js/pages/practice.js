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
            <label class="f" id="pChLabel" style="margin-top:0">${P.T('অধ্যায়', 'Chapter')}</label>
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
    if (subjData.subject.chapterLabel) P.$('#pChLabel').textContent = P.T(...subjData.subject.chapterLabel);
    const chSel = P.$('#pCh');
    const chs = subjData.subject.chapters || [];
    if (!selCh || !chs.some((c) => c.id === selCh)) selCh = chs[0] ? chs[0].id : '';
    chSel.innerHTML = chs.map((c) => `<option value="${P.esc(c.id)}" ${c.id === selCh ? 'selected' : ''}>${P.esc(c.name)}</option>`).join('');
    drawQuestions();
  }

  function formatCleanText(raw) {
    return P.math(raw || '');
  }

  // Smart organizer for Practice reading: puts passages in cream box, bolds numbered Q headers,
  // strips inline "1 × 7 = 7" marks in Practice, and turns stacked (i) + (a)(b)/(c)(d) MCQs into clean 2×2 mini-cards!
  function formatRichBlock(o) {
    if (!o) return '';
    if (P.isEn1(o)) return P.en1HTML(o);
    if (P.isEn2(o)) return P.en2HTML(o);
    const tbls = (o.tables || []).map(P.tableHTML).join('');
    let raw = String(o.text || '');
    // Strip trailing inline marks like "1 × 7 = 7", "2 × 5 = 10", or standalone "৫"/"১০"/"২০" in Practice
    raw = raw.replace(/\s+\d+\s*[×x✕]\s*\d+\s*=\s*\d+\s*(?=\n|$)/g, '');
    raw = raw.replace(/([।?!:])\s*(?:৫|১০|২০|০৫)(?=\s*(?:\n|$|অথবা))/g, '$1');
    const lines = raw.split('\n').map((l) => l.trim());
    let out = '';
    let passageBuf = [];
    let inPassage = false;
    let i = 0;

    const flushPassage = () => {
      if (!passageBuf.length) return;
      out += `<div class="stim q-passage">${passageBuf.map((p) => `<div class="q-body-line">${P.math(p)}</div>`).join('')}</div>`;
      passageBuf = [];
      inPassage = false;
    };

    const isHead = (t) => /^(?:Read the (?:following|above|passage)|Choose the correct|\d{1,2}\.\s+[A-Z]|Write a (?:paragraph|dialogue|short)|Answer (?:any|the following)|Rearrange the|Transform the|Use appropriate|Fill in the|Identify the|Make (?:four|five)|Complete the|Summarize the)/i.test(t);

    while (i < lines.length) {
      const t = lines[i];
      if (!t) {
        if (inPassage && passageBuf.length) passageBuf.push('');
        i++; continue;
      }
      // Start of a reading passage instruction
      if (/^Read the (?:following|passage|text)/i.test(t)) {
        flushPassage();
        out += `<div class="q-head-line">${P.math(t)}</div>`;
        inPassage = true;
        i++; continue;
      }
      // Numbered section heading
      if (isHead(t)) {
        flushPassage();
        const [head, rest] = P.splitHead(t);
        if (head) out += `<div class="q-head-line">${P.math(head)}</div>`;
        if (rest) out += `<div class="q-body-line">${P.math(rest)}</div>`;
        // For unseen-p Q5, place table immediately under Q5
        if (tbls && o.type === 'unseen-p' && /^5\.\s/.test(t)) {
          out += `<div class="q-inline-tbl">${tbls}</div>`;
        }
        i++; continue;
      }
      if (inPassage) {
        passageBuf.push(t);
        i++; continue;
      }
      // Sub-MCQ card: (i) stem (optional space) followed by (a)..(d) across 1–4 lines (even without spaces before (b)/(d))
      if (/^\((?:i|ii|iii|iv|v|vi|vii|viii)\)/i.test(t) && !/^\(h\)/i.test(lines[i - 1] || '')) {
        const mNum = t.match(/^(\((?:i|ii|iii|iv|v|vi|vii|viii)\))\s*(.*)$/i);
        const optLines = [];
        let j = i + 1;
        while (j < lines.length && optLines.length < 4) {
          const lj = lines[j];
          if (!lj) { j++; continue; }
          if (/^\((?:i|ii|iii|iv|v|vi|vii|viii)\)/i.test(lj) || isHead(lj)) break;
          optLines.push(lj);
          j++;
          const joinedSoFar = optLines.join(' ');
          if (/\(a\)/i.test(joinedSoFar) && /\(b\)/i.test(joinedSoFar) && /\(c\)/i.test(joinedSoFar) && /\(d\)/i.test(joinedSoFar)) break;
        }
        const optBlob = optLines.join(' ');
        if (/\(a\)/i.test(optBlob) && /\(b\)/i.test(optBlob) && /\(c\)/i.test(optBlob) && /\(d\)/i.test(optBlob)) {
          const opts = optBlob
            .split(/(?=\([a-d]\))/i)
            .map((s) => s.trim().replace(/^(\([a-d]\))\s*/i, '$1 '))
            .filter((s) => /^\([a-d]\)\s+/i.test(s));
          if (opts.length >= 2) {
            out += `<div class="en-mcq-card">
              <div class="en-mcq-stem"><span class="en-mcq-no">${P.esc(mNum[1])}</span> ${P.math(mNum[2])}</div>
              <div class="en-mcq-grid">${opts.map((op) => `<span class="en-mcq-opt">${P.math(op)}</span>`).join('')}</div>
            </div>`;
            i = j; continue;
          }
        }
        out += `<div class="q-sub-line"><span class="q-sub-no">${P.esc(mNum[1])}</span> ${P.math(mNum[2])}</div>`;
        i++; continue;
      }
      // Bengali "অথবা," divider for HSC/SSC alternative questions
      if (/^অথবা\s*[,।:]?$/.test(t)) {
        out += `<div class="bn-or-div"><span>অথবা</span></div>`;
        i++; continue;
      }
      // Bengali (ক)/(খ)/(গ)/(ঘ)/(ঙ)/(চ)/(ছ)/(জ) lines:
      const mBn = t.match(/^(\([ক-জ]\))\s*(.+)$/);
      if (mBn) {
        if (o.type === 'rochona' || !/^(?:\([কখ]\))$/.test(mBn[1])) {
          out += `<div class="q-sub-line"><span class="q-sub-no">${P.esc(mBn[1])}</span> ${P.math(mBn[2])}</div>`;
          i++; continue;
        }
        if (mBn[2].length > 14 || /লেখ|কর|নির্ণয়|নির্ণয়|আলোচনা|সংশোধন|অনুবাদ|সারাংশ|সারমর্ম|ভাবসম্প্রসারণ|প্রতিবেদন|দিনলিপি|সংলাপ|রচনা|ব্যাখ্যা|শুদ্ধ/.test(mBn[2])) {
          out += `<div class="bn-part-line"><span class="bn-part-tag">${P.esc(mBn[1])}</span> <span class="bn-part-text">${P.math(mBn[2])}</span></div>`;
          i++; continue;
        }
      }
      // Make the primary prompt line (line 0) of single-prompt Bengali questions bold for visual consistency
      if (i === 0 && /[\u0980-\u09FF]/.test(t) && t.length <= 260) {
        out += `<div class="q-body-line bn-part-text">${P.math(t)}</div>`;
      } else {
        out += `<div class="q-body-line">${P.math(t)}</div>`;
      }
      i++;
    }
    flushPassage();
    if (tbls && o.type !== 'unseen-p') out += tbls;
    out += P.imgHTML(o.images);
    return out;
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
      ansHTML = `<div class="notice good prac-ans ${openCls}"><b>${P.T('সঠিক উত্তর', 'Correct Answer')}:</b> ${q.answer ? `(${P.esc(q.answer)})` : P.T('উত্তর নেই', 'No answer')}${q.explanation ? `<br><b>${P.T('ব্যাখ্যা', 'Explanation')}:</b> ${formatCleanText(q.explanation)}` : ''}</div>`;
    } else if (kind === 'cq') {
      body = `<div class="stim q-passage">${P.blockHTML(q.stimulus)}</div>` +
        (q.parts || []).map((p) => `<div class="q-cq-part"><b class="q-part-lbl">${P.esc(p.label)}.</b><div class="q-part-txt">${P.blockHTML(p)}</div></div>`).join('');
      const partsAns = (q.parts || []).map((p) => p.modelAnswer ? `<div style="margin:6px 0"><b>${P.esc(p.label)}.</b> ${formatCleanText(p.modelAnswer)}${P.answerTablesHTML(p)}</div>` : '').join('');
      ansHTML = `<div class="notice good prac-ans ${openCls}"><b>${P.T('আদর্শ উত্তর', 'Model Answer')}:</b>${partsAns || ' ' + P.T('উত্তর নেই', 'No answer')}</div>`;
    } else {
      body = `<div class="q-passage-wrap">${formatRichBlock(q)}</div>`;
      ansHTML = `<div class="notice good prac-ans ${openCls}"><b>${P.T('আদর্শ উত্তর', 'Model Answer')}:</b><br>${q.modelAnswer ? formatCleanText(q.modelAnswer) : P.T('উত্তর নেই', 'No answer')}</div>`;
    }

    return `<article class="card prac-card">
      <div class="q-meta-row">
        <span class="qno-pill">${P.n(i + 1)}</span>
        <span class="badge q-sec-badge">${P.esc(tLabel)}</span>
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
