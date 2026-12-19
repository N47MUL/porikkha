/* Local exam history + result-code reader (for teachers) */
(function () {
  P.shell('history', 'student');
  const list = P.$('#list');
  function draw() {
    const h = P.store.history();
    list.innerHTML = h.length ? h.map((r) => { const s = P.summarize(r); return `<div class="qline"><div class="body"><b>${P.esc(r.title)}</b><div class="muted small">${P.esc(r.className)} · ${P.esc(r.subjectName)} · ${P.dateStr(r.finishedAt)}</div></div><div style="text-align:right"><b>${P.fmt(s.obtained)} / ${P.fmt(s.total)}</b><div class="muted small">${P.fmt(s.percent)}%</div></div><div class="row"><a class="btn sm ghost" href="result.html?id=${encodeURIComponent(r.id)}">${P.T('দেখো', 'View')}</a><button class="btn sm danger" data-del="${P.esc(r.id)}">${P.T('মুছো', 'Delete')}</button></div></div>`; }).join('') : `<p class="muted">${P.T('এখনো কোনো পরীক্ষা দেওয়া হয়নি।', 'No exams taken yet.')}</p>`;
  }
  list.addEventListener('click', async (e) => { const b = e.target.closest('[data-del]'); if (!b) return; if (await P.confirm(P.T('মুছে ফেলবে?', 'Delete?'), P.T('এই ফলাফলটি এই ডিভাইস থেকে মুছে যাবে।', 'This result will be removed from this device.'), P.T('মুছো', 'Delete'), P.T('না', 'Cancel'))) { P.store.deleteResult(b.dataset.del); draw(); } });
  P.$('#bk').onclick = () => P.download('porikkha-history.json', P.store.exportAll());
  P.$('#imp').onchange = async (e) => { const f = e.target.files[0]; if (!f) return; try { const n = P.store.importAll(await f.text()); P.toast(P.T(`${P.n(n)}টি ফলাফল যোগ হয়েছে`, `${n} result(s) added`)); draw(); } catch (err) { P.toast(P.T('ফাইলটি সঠিক নয়', 'Invalid file')); } e.target.value = ''; };
  P.$('#clr').onclick = async () => { if (await P.confirm(P.T('সব ইতিহাস মুছবে?', 'Delete all history?'), P.T('আগে ব্যাকআপ নিয়ে রাখতে পারো। এটি ফেরানো যাবে না।', 'You may want to back up first. This cannot be undone.'), P.T('সব মুছো', 'Delete all'), P.T('না', 'Cancel'))) { P.store.clearHistory(); draw(); } };
  P.$('#decode').onclick = () => {
    const out = P.$('#decOut');
    try { const d = P.decodeCode(P.$('#code').value); out.innerHTML = `<div class="notice good"><b>${P.esc(d.n || P.T('(নাম নেই)', '(no name)'))}</b><br>${P.esc(d.t)} · ${P.esc(d.c)} · ${P.esc(d.s)}<br>${P.T('নম্বর', 'Marks')}: <b>${P.fmt(d.o)} / ${P.fmt(d.m)}</b>${d.w > 0 ? ' (' + P.T(`লিখিত ${P.fmt(d.w)} নম্বর বাকি`, `${P.fmt(d.w)} written marks pending`) + ')' : ''}<br>${P.dateStr(d.d)}<br><span class="small">${P.T('নিজ-প্রতিবেদিত ফলাফল — যাচাইকৃত নয়।', 'Self-reported result — not verified.')}</span></div>`; }
    catch (e) { out.innerHTML = `<div class="notice bad">${e.message === 'checksum' ? P.T('কোডটিতে ভুল আছে (সম্ভবত টাইপ বা কপির সময় বদলে গেছে)।', 'The code has an error (probably altered while typing or copying).') : P.T('কোডের ফরম্যাট সঠিক নয়।', 'Invalid code format.')}</div>`; }
  };
  draw();
})();
