/* Paper preview: print/PDF, DOCX, answer key, online exam */
(async function () {
  P.shell('teacher', 'teacher');
  const root = P.$('#pv');
  const d = P.store.paper();
  if (!d || !d.paper) { root.innerHTML = `<div class="card"><div class="notice warn">${P.T('কোনো প্রশ্নপত্র তৈরি হয়নি।', 'No paper has been prepared.')}</div><a class="btn" href="teacher.html">${P.T('প্রশ্নপত্র তৈরি করো', 'Make a paper')}</a></div>`; return; }
  let data; try { data = await P.loadSubject(d.classId, d.subjectId); } catch (e) { root.innerHTML = `<div class="notice bad">${P.esc(e.message)}</div>`; return; }
  if (data.subject.demo) P.demoBanner();
  const paper = d.paper; let view = 'paper';
  const warns = P.checkPaper(paper, data), empty = P.paperIsEmpty(paper);
  const link = () => {
    const o = { v: 1, c: d.classId, s: d.subjectId, t: paper.title, i: paper.institution, d: +paper.duration, g: paper.digits, sec: paper.sections.filter((s) => s.entries.length).map((s) => ({ h: s.heading, e: s.entries.map((e) => [e.q, e.part, e.marks]) })) };
    return location.href.replace(/preview\.html.*$/, 'exam.html') + '?p=' + P.encodePaperLink(o);
  };
  function draw() {
    root.innerHTML = `<div class="no-print"><div class="row" style="margin-bottom:10px"><a class="btn ghost sm" href="teacher.html?resume=1">${P.T('← সম্পাদনা করো', '← Edit paper')}</a><span class="spacer"></span></div>
    ${warns.length ? `<details class="notice warn"><summary>${P.T(`${P.n(warns.length)}টি বিষয় দেখে নিতে পারো`, `${warns.length} things to check`)}</summary>${warns.map((w) => `<div>• ${P.esc(w)}</div>`).join('')}</details>` : ''}
    <div class="card"><div class="chips" style="margin-bottom:10px"><button class="chip ${view === 'paper' ? 'on' : ''}" data-view="paper">${P.T('প্রশ্নপত্র (ছাত্রদের জন্য)', 'Question paper (for students)')}</button><button class="chip ${view === 'key' ? 'on' : ''}" data-view="key">${P.T('উত্তরমালা (শুধু শিক্ষকের জন্য)', 'Answer key (teacher only)')}</button></div>
    <div class="row"><button class="btn" id="print" ${empty ? 'disabled' : ''}>${P.T('প্রিন্ট / PDF', 'Print / PDF')}</button><button class="btn ghost" id="docx" ${empty ? 'disabled' : ''}>DOCX ${view === 'key' ? P.T('(উত্তরমালা)', '(answer key)') : P.T('(প্রশ্নপত্র)', '(paper)')}</button><button class="btn ghost" id="online" ${empty ? 'disabled' : ''}>${P.T('অনলাইন পরীক্ষা', 'Online exam')}</button></div>
    <p class="muted small">${P.T('PDF করতে: "প্রিন্ট / PDF" চেপে প্রিন্টার হিসেবে "Save as PDF" বেছে নাও (কাগজ A4, মার্জিন "Default")। উত্তরমালা কখনোই ছাত্রদের প্রশ্নপত্রে ছাপা হয় না — আলাদা ট্যাবে।', 'To make a PDF: press "Print / PDF" and choose "Save as PDF" as the printer (paper A4, margins Default). Answers are never printed on the student paper — the key is a separate tab.')}</p><div id="onl"></div></div></div>
    <div id="paperbox">${empty ? '' : P.paperHTML(paper, data, { key: view === 'key' })}</div>`;
  }
  root.addEventListener('click', async (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.view) { view = b.dataset.view; draw(); }
    else if (b.id === 'print') { document.title = (paper.title || 'question-paper') + (view === 'key' ? '-answer-key' : ''); b.disabled = true; // wait for figures on slow connections, so none print blank
      await Promise.race([Promise.all(Array.from(document.querySelectorAll('#paperbox img'), (i) => i.decode().catch(() => {}))), new Promise((r) => setTimeout(r, 15000))]);
      b.disabled = false; window.print(); }
    else if (b.id === 'docx') { b.disabled = true; try { await P.downloadDocx(paper, data, { key: view === 'key' }); } catch (err) { P.toast('DOCX error: ' + err.message); } b.disabled = false; }
    else if (b.id === 'online') {
      if (!(+paper.duration > 0)) { P.$('#onl').innerHTML = `<div class="notice"><label class="f">${P.T('অনলাইন পরীক্ষার সময় কত মিনিট?', 'Online exam time in minutes?')}</label><input type="number" min="1" id="mins"><button class="btn sm" id="setmins" style="margin-top:8px">${P.T('লিংক বানাও', 'Make the link')}</button></div>`; return; }
      const l = link(); const att = paper.sections.some((s) => s.attempt && s.attempt < s.entries.length);
      P.$('#onl').innerHTML = `<div class="notice"><b>${P.T('অনলাইন পরীক্ষা', 'Online exam')}</b><p class="small">${P.T('<b>১)</b> নিচের লিংক ছাত্রদের পাঠাও — প্রত্যেকে নিজের ফোনে খুলে "শুরু করো" চাপলে সময় চলবে। <b>২)</b> অথবা এই ডিভাইসেই শুরু করো।', '<b>1)</b> Send the link below to students; each opens it on their own phone and presses Start. <b>2)</b> Or start the exam on this device.')}</p><input type="text" readonly value="${P.esc(l)}" id="lnk" onfocus="this.select()"><div class="row" style="margin-top:8px"><button class="btn sm" id="cplink">${P.T('লিংক কপি', 'Copy link')}</button><button class="btn sm ghost" id="here">${P.T('এই ডিভাইসে শুরু করো', 'Start on this device')}</button></div>${att ? `<div class="notice warn">${P.T('অনলাইন পরীক্ষায় সব প্রশ্নই দেখানো হয়; "যেকোনো কয়টি" নিয়মটি প্রযোজ্য হয় না এবং মোট নম্বর সব প্রশ্ন ধরে হবে। যে কয়টি দরকার শুধু সেই কয়টি প্রশ্ন রাখলে ভালো।', 'Online exams show every question; the "answer any N" rule is not applied and total marks count all questions. Keep only as many questions as students should answer.')}</div>` : ''}<p class="small muted">${P.T('সতর্কতা: লিংকটি কাজ করবে যদি সাইট অনলাইনে (GitHub Pages) থাকে এবং প্রশ্নব্যাংক বদলে না যায়। ফলাফল প্রতিটি ছাত্রের ডিভাইসে থাকে — আপনি লাইভ দেখতে পারবেন না; ছাত্ররা ফলাফল কোড/ছবি পাঠালে "ইতিহাস" পাতায় কোড পড়তে পারবেন। এটি গুরুত্বপূর্ণ পরীক্ষার জন্য নিরাপদ নয়।', 'Note: the link works when the site is online (GitHub Pages) and the question bank has not changed. Results stay on each student’s device; you cannot watch live. Students can send a result code/image and you can read codes on the History page. Not secure enough for high-stakes exams.')}</p></div>`;
    } else if (b.id === 'setmins') { const m = Math.floor(+P.$('#mins').value); if (m > 0) { paper.duration = m; P.store.savePaper(d); P.$('#online').click(); } }
    else if (b.id === 'cplink') P.copy(P.$('#lnk').value);
    else if (b.id === 'here') {
      const entries = []; paper.sections.forEach((s) => s.entries.forEach((en) => entries.push({ e: en, sec: s.heading })));
      const chNames = (d.chapters || []).map((id) => data.chapterName[id]);
      P.startExam({ title: paper.title || P.T('পরীক্ষা', 'Exam'), data, entries, durationMin: +paper.duration, mode: 'paper', chapters: chNames, studentName: P.store.name(), institution: paper.institution });
      location.href = 'exam.html';
    }
  });
  const todo = new URLSearchParams(location.search).get('do');
  if (todo === 'key') view = 'key';
  draw();
  if (todo === 'online' && !empty) P.$('#online').click();
  else if (todo === 'print' && !empty) { await (document.fonts && document.fonts.ready); P.$('#print').click(); }
  if (todo) history.replaceState(null, '', 'preview.html'); // a reload must not print again
})();
