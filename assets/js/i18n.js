/* Language (Bengali first, English toggle), small helpers, page shell */
window.P = window.P || {};
(function (P) {
  P.lang = localStorage.getItem('porikkha.lang') || 'bn';
  // T('বাংলা','English') -> text for the current language
  P.T = (bn, en) => (P.lang === 'en' && en != null ? en : bn);
  const BN = '০১২৩৪৫৬৭৮৯';
  P.n = (x) => (P.lang === 'bn' ? String(x).replace(/\d/g, (d) => BN[d]) : String(x));
  P.bnDigits = (x) => String(x).replace(/\d/g, (d) => BN[d]); // always Bengali (question papers)
  P.esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  P.$ = (sel, root) => (root || document).querySelector(sel);
  P.$$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  P.fmt = (x) => { const v = Math.round(x * 100) / 100; return P.n(Number.isInteger(v) ? v : v.toFixed(2).replace(/0+$/, '')); };

  // swap static text marked with data-en
  P.applyLang = function () {
    P.$$('[data-en]').forEach((el) => {
      if (!el.hasAttribute('data-bn')) el.setAttribute('data-bn', el.innerHTML);
      el.innerHTML = P.lang === 'en' ? el.getAttribute('data-en') : el.getAttribute('data-bn');
    });
    P.$$('[data-en-ph]').forEach((el) => {
      if (!el.hasAttribute('data-bn-ph')) el.setAttribute('data-bn-ph', el.placeholder);
      el.placeholder = P.lang === 'en' ? el.getAttribute('data-en-ph') : el.getAttribute('data-bn-ph');
    });
    document.documentElement.lang = P.lang === 'en' ? 'en' : 'bn';
  };
  P.setLang = (l) => { localStorage.setItem('porikkha.lang', l); location.reload(); };

  P.toast = function (msg) {
    const d = document.createElement('div'); d.className = 'toast'; d.textContent = msg; document.body.appendChild(d);
    setTimeout(() => d.remove(), 2600);
  };
  // Simple confirm dialog (no browser pop-ups). buttons: [{label, cls, value}]
  P.dialog = function (title, body, buttons) {
    return new Promise((res) => {
      const back = document.createElement('div'); back.className = 'modal-back';
      back.innerHTML = `<div class="modal" role="dialog" aria-modal="true"><h3>${P.esc(title)}</h3><div>${body}</div><div class="row end" style="margin-top:14px"></div></div>`;
      const row = back.querySelector('.row');
      buttons.forEach((b) => { const el = document.createElement('button'); el.className = 'btn ' + (b.cls || ''); el.textContent = b.label; el.onclick = () => { back.remove(); res(b.value); }; row.appendChild(el); });
      document.body.appendChild(back); row.lastChild.focus();
    });
  };
  P.confirm = (title, body, yes, no) => P.dialog(title, body, [{ label: no || P.T('না', 'No'), cls: 'ghost', value: false }, { label: yes || P.T('হ্যাঁ', 'Yes'), value: true }]);

  // Header / footer. active: 'home' | 'student' | 'teacher' | 'history' | 'about'
  P.shell = function (active, mode, opts) {
    opts = opts || {};
    if (mode) document.body.classList.add(mode);
    const nav = [['index.html', 'home', 'হোম', 'Home'], ['student.html', 'student', 'শিক্ষার্থী', 'Student'], ['teacher.html', 'teacher', 'শিক্ষক', 'Teacher'], ['history.html', 'history', 'ফলাফলের ইতিহাস', 'History'], ['about.html', 'about', 'সম্পর্কে', 'About']];
    const h = document.createElement('header'); h.className = 'site-header';
    h.innerHTML = `<div class="wrap"><a class="brand" href="index.html">পরীক্ষা</a><nav>${nav.map((n) => `<a href="${n[0]}" class="${n[1] === active ? 'on' : ''}">${P.T(n[2], n[3])}</a>`).join('')}</nav><button class="lang" id="langBtn" aria-label="Language">${P.lang === 'bn' ? 'English' : 'বাংলা'}</button></div>`;
    document.body.prepend(h);
    P.$('#langBtn').onclick = () => P.setLang(P.lang === 'bn' ? 'en' : 'bn');
    const f = document.createElement('footer'); f.className = 'site-footer';
    f.innerHTML = `<div class="wrap">${P.T('পরীক্ষা — বিনামূল্যের অনলাইন পরীক্ষা ও প্রশ্নপত্র প্ল্যাটফর্ম। আপনার ফলাফল শুধু এই ডিভাইসেই থাকে।', 'পরীক্ষা — a free online exam and question-paper platform. Your results stay on this device only.')}</div>`;
    document.body.appendChild(f);
    P.applyLang();
  };
  // shows a red banner when demo data is in use
  P.demoBanner = function () {
    const b = document.createElement('div'); b.className = 'demo-banner';
    b.textContent = P.T('⚠ এটি ডেমো (নমুনা) উপাদান — আসল পাঠ্য, প্রশ্ন বা প্যাটার্ন নয়।', '⚠ This is DEMO (sample) content — not real syllabus, questions or patterns.');
    const hd = P.$('.site-header'); hd.after(b);
  };
})(window.P);
