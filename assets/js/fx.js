/* Interactive subtle sound effects (Web Audio API) + confetti celebration */
window.P = window.P || {};
(function (P) {
  let ctx = null;
  P.soundOn = localStorage.getItem('porikkha.sound') !== 'off';
  function getCtx() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }
  function tone(freq, dur, type, vol, endFreq) {
    if (!P.soundOn) return;
    const c = getCtx(); if (!c) return;
    try {
      const o = c.createOscillator(), g = c.createGain();
      o.type = type || 'sine';
      const now = c.currentTime;
      o.frequency.setValueAtTime(freq, now);
      if (endFreq) o.frequency.exponentialRampToValueAtTime(endFreq, now + dur);
      g.gain.setValueAtTime(vol || 0.06, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur);
      o.connect(g); g.connect(c.destination);
      o.start(now); o.stop(now + dur + 0.02);
    } catch (e) {}
  }
  P.sfx = {
    click: () => tone(520, 0.055, 'triangle', 0.045, 680),
    select: () => tone(440, 0.075, 'sine', 0.05, 660),
    submit: () => {
      tone(523, 0.12, 'triangle', 0.06);
      setTimeout(() => tone(659, 0.12, 'triangle', 0.06), 90);
      setTimeout(() => tone(784, 0.22, 'triangle', 0.07), 180);
    },
  };
  P.toggleSound = function () {
    P.soundOn = !P.soundOn;
    localStorage.setItem('porikkha.sound', P.soundOn ? 'on' : 'off');
    if (P.soundOn) P.sfx.select();
    return P.soundOn;
  };
  // Subtle click sound on buttons, chips, MCQ options, nav links
  document.addEventListener('click', (e) => {
    const t = e.target.closest('button, .btn, .chip, .opt, .mode-card, .subj-card, .main-nav a');
    if (!t || t.id === 'soundBtn') return;
    if (t.classList.contains('chip') || t.classList.contains('opt')) P.sfx.select();
    else P.sfx.click();
  }, true);

  // Confetti burst for result page
  P.confetti = function () {
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const cv = document.createElement('canvas'); cv.className = 'confetti-cv';
    cv.width = window.innerWidth; cv.height = window.innerHeight;
    document.body.appendChild(cv);
    const g = cv.getContext('2d');
    const cols = ['#0284c7', '#f97316', '#fde047', '#16a34a', '#ec4899', '#8b5cf6'];
    const ps = Array.from({ length: 75 }, () => ({
      x: Math.random() * cv.width, y: -20 - Math.random() * 140,
      vx: (Math.random() - 0.5) * 4, vy: 2.5 + Math.random() * 4,
      s: 6 + Math.random() * 6, c: cols[(Math.random() * cols.length) | 0],
      r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.25,
    }));
    let f = 0;
    function tick() {
      g.clearRect(0, 0, cv.width, cv.height);
      ps.forEach((p) => {
        p.x += p.vx; p.y += p.vy; p.r += p.vr; p.vy += 0.06;
        g.save(); g.translate(p.x, p.y); g.rotate(p.r);
        g.fillStyle = p.c; g.fillRect(-p.s / 2, -p.s / 2, p.s, p.s * 0.65);
        g.restore();
      });
      if (++f < 110) requestAnimationFrame(tick); else cv.remove();
    }
    tick();
  };
  if (location.pathname.endsWith('result.html')) {
    window.addEventListener('load', () => { setTimeout(() => { P.sfx.submit(); P.confetti(); }, 250); });
  }
})(window.P);
