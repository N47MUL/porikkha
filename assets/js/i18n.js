/* Language (Bengali first, English toggle), small helpers, playful page shell */
window.P = window.P || {};
(function (P) {
  P.lang = localStorage.getItem('porikkha.lang') || 'bn';
  P.T = (bn, en) => (P.lang === 'en' && en != null ? en : bn);
  const BN = '০১২৩৪৫৬৭৮৯';
  P.n = (x) => (P.lang === 'bn' ? String(x).replace(/\d/g, (d) => BN[d]) : String(x));
  P.bnDigits = (x) => String(x).replace(/\d/g, (d) => BN[d]);
  P.esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  P.$ = (sel, root) => (root || document).querySelector(sel);
  P.$$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  P.fmt = (x) => { const v = Math.round(x * 100) / 100; return P.n(Number.isInteger(v) ? v : v.toFixed(2).replace(/0+$/, '')); };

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

  const IC = {
    home: '🏠', practice: '📖', student: '🎒', teacher: '📝', history: '📊', about: 'ℹ️',
    school: '🎓', book: '📚', list: '🗂️', shapes: '🧩', sliders: '⚙️', check: '✅'
  };
  P.icon = (k) => `<span aria-hidden="true">${IC[k] || '•'}</span>`;

  P.shell = function (active, mode) {
    if (mode) document.body.classList.add(mode);
    const nav = [
      ['index.html', 'home', 'হোম', 'Home'],
      ['practice.html', 'practice', 'অনুশীলন', 'Practice'],
      ['student.html', 'student', 'শিক্ষার্থী', 'Student'],
      ['teacher.html', 'teacher', 'শিক্ষক', 'Teacher'],
      ['history.html', 'history', 'ফলাফল', 'History'],
      ['about.html', 'about', 'পরিচিতি', 'About'],
    ];
    const h = document.createElement('header'); h.className = 'site-header';
    const soundIcon = P.soundOn !== false ? '🔊' : '🔇';
    h.innerHTML = `<div class="wrap"><a class="brand" href="index.html"><img src="assets/logos/logo.svg" alt="পরীক্ষা" width="133" height="46"></a><nav class="main-nav" aria-label="${P.T('মেনু', 'Menu')}">${nav.map((n) => `<a href="${n[0]}" class="${n[1] === active ? 'on' : ''}"${n[1] === active ? ' aria-current="page"' : ''}><span aria-hidden="true">${IC[n[1]]}</span><span>${P.T(n[2], n[3])}</span></a>`).join('')}</nav><button class="hdr-btn" id="soundBtn" title="${P.T('শব্দ চালু/বন্ধ', 'Toggle sound')}" aria-label="Sound">${soundIcon}</button><button class="lang" id="langBtn" aria-label="Language">${P.lang === 'bn' ? 'EN' : 'বাং'}</button></div>`;
    document.body.prepend(h);
    P.$('#langBtn').onclick = () => P.setLang(P.lang === 'bn' ? 'en' : 'bn');
    P.$('#soundBtn').onclick = () => {
      if (P.toggleSound) P.$('#soundBtn').textContent = P.soundOn ? '🔊' : '🔇';
    };
    const f = document.createElement('footer'); f.className = 'site-footer';
    f.innerHTML = `<div class="wrap">${P.T('© পরীক্ষা · লগইন ছাড়াই ✨ (তোমার ফলাফল শুধু এই ডিভাইসেই থাকে)', '© পরীক্ষা · No login needed ✨ (Results stay on this device only)')}</div>`;
    document.body.appendChild(f);
    P.applyLang();
  };
  P.demoBanner = function () {
    const b = document.createElement('div'); b.className = 'demo-banner';
    b.textContent = P.T('⚠ এটি ডেমো (নমুনা) উপাদান — আসল পাঠ্য, প্রশ্ন বা প্যাটার্ন নয়।', '⚠ This is DEMO (sample) content — not real syllabus, questions or patterns.');
    const hd = P.$('.site-header'); hd.after(b);
  };
})(window.P);
