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

  // Small line icons (24x24, stroke = currentColor) for menus and steps
  const IC = {
    home: '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h5v-6h4v6h5V10"/>',
    student: '<circle cx="12" cy="7" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/>',
    teacher: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20l4-4 4 4M7 9h6M7 12h10"/>',
    history: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5M12 7v5l3 2"/>',
    about: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
    school: '<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c3 2.5 9 2.5 12 0v-5"/>',
    book: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 21V5M8 7h7"/>',
    list: '<path d="M9 6h12M9 12h12M9 18h12"/><circle cx="4" cy="6" r="1.3"/><circle cx="4" cy="12" r="1.3"/><circle cx="4" cy="18" r="1.3"/>',
    shapes: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><circle cx="17.5" cy="6.5" r="3.5"/><path d="M6.5 14l4 7h-8z"/><rect x="14" y="14" width="7" height="7" rx="3.5"/>',
    sliders: '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>'
  };
  P.icon = (k) => `<svg class="ico" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[k] || ''}</svg>`;

  // Header / footer. active: 'home' | 'student' | 'teacher' | 'history' | 'about'
  P.shell = function (active, mode, opts) {
    opts = opts || {};
    if (mode) document.body.classList.add(mode);
    const nav = [['index.html', 'home', 'হোম', 'Home', '#0EA5E9'], ['student.html', 'student', 'শিক্ষার্থী', 'Student', '#2563EB'], ['teacher.html', 'teacher', 'শিক্ষক', 'Teacher', '#4F46E5'], ['history.html', 'history', 'ফলাফলের ইতিহাস', 'History', '#0891B2'], ['about.html', 'about', 'সম্পর্কে', 'About', '#0C3A66']];
    const h = document.createElement('header'); h.className = 'site-header';
    h.innerHTML = `<div class="wrap"><a class="brand" href="index.html"><img src="assets/logos/logo.svg" alt="পরীক্ষা" width="133" height="46"></a><nav class="main-nav" aria-label="${P.T('মেনু', 'Menu')}">${nav.map((n) => `<a href="${n[0]}" style="--c:${n[4]}" class="${n[1] === active ? 'on' : ''}"${n[1] === active ? ' aria-current="page"' : ''}>${P.icon(n[1])}<span>${P.T(n[2], n[3])}</span></a>`).join('')}</nav><button class="lang" id="langBtn" aria-label="Language">${P.lang === 'bn' ? 'English' : 'বাংলা'}</button></div>`;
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
