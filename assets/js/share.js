/* Sharing: summary text, result card image, result code, teacher exam link */
(function (P) {
  const pad = (n) => String(n).padStart(2, '0');
  P.dateStr = (ms) => { const d = new Date(ms); return P.n(`${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}, ${pad(d.getHours())}:${pad(d.getMinutes())}`); };
  P.summaryText = function (r) {
    const s = P.summarize(r);
    const L = [`পরীক্ষা — ${r.title}`, `${r.className} · ${r.subjectName}`];
    if (r.studentName) L.unshift(P.T('নাম: ', 'Name: ') + r.studentName);
    L.push(P.T(`প্রাপ্ত নম্বর: ${P.fmt(s.obtained)} / ${P.fmt(s.total)} (${P.fmt(s.percent)}%)`, `Marks: ${P.fmt(s.obtained)} / ${P.fmt(s.total)} (${P.fmt(s.percent)}%)`));
    if (s.mcqCount) L.push(P.T(`বহুনির্বাচনি: সঠিক ${P.n(s.correct)}, ভুল ${P.n(s.wrong)}, উত্তরহীন ${P.n(s.unanswered)}`, `MCQ: ${s.correct} correct, ${s.wrong} wrong, ${s.unanswered} unanswered`));
    if (s.pendingMarks > 0) L.push(P.T(`লিখিত প্রশ্নের ${P.fmt(s.pendingMarks)} নম্বরের মূল্যায়ন বাকি।`, `${P.fmt(s.pendingMarks)} marks of written questions are not marked yet.`));
    L.push(P.dateStr(r.finishedAt));
    L.push(P.T('(এটি শিক্ষার্থীর নিজের ডিভাইসে তৈরি ফলাফল)', '(Result generated on the student’s own device)'));
    return L.join('\n');
  };
  // ---- result code (works without a server; self-reported, checked only for typing mistakes)
  const b64 = (s) => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const unb64 = (s) => decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/'))));
  const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };
  P.resultCode = function (r) {
    const s = P.summarize(r);
    const j = JSON.stringify({ v: 1, n: r.studentName, t: r.title, c: r.className, s: r.subjectName, o: +s.obtained.toFixed(2), m: s.total, w: s.pendingMarks, d: r.finishedAt });
    const body = b64(j); return 'PRK-' + body + '-' + hash(body);
  };
  P.decodeCode = function (code) {
    const m = /^PRK-([\w-]+)-(\w+)$/.exec(code.trim()); if (!m) throw new Error('format');
    if (hash(m[1]) !== m[2]) throw new Error('checksum');
    return JSON.parse(unb64(m[1]));
  };
  // ---- teacher paper link
  P.encodePaperLink = function (o) { return b64(JSON.stringify(o)); };
  P.decodePaperLink = (s) => JSON.parse(unb64(s));
  // ---- copy / share
  P.copy = async function (text) {
    try { await navigator.clipboard.writeText(text); } catch (e) { const t = document.createElement('textarea'); t.value = text; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); } catch (e2) {} t.remove(); }
    P.toast(P.T('কপি হয়েছে', 'Copied'));
  };
  P.nativeShare = async function (data) {
    if (navigator.share) { try { await navigator.share(data); return true; } catch (e) { return e && e.name === 'AbortError'; } }
    return false;
  };
  // ---- result card (PNG drawn on a canvas)
  P.resultCard = async function (r) {
    const s = P.summarize(r);
    try { await Promise.all([document.fonts.load('700 30px PBn', 'অআক'), document.fonts.load('400 22px PBn', 'অআক')]); } catch (e) {}
    const W = 1000, H = 560, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
    x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.fillStyle = '#1f6feb'; x.fillRect(0, 0, W, 92);
    x.fillStyle = '#fff'; x.font = '700 44px PBn, sans-serif'; x.fillText('পরীক্ষা', 36, 62);
    x.font = '400 22px PBn, sans-serif'; x.textAlign = 'right'; x.fillText(P.dateStr(r.finishedAt), W - 36, 58); x.textAlign = 'left';
    x.fillStyle = '#1c2233'; x.font = '700 32px PBn, sans-serif';
    const clip = (t, w) => { while (x.measureText(t).width > w && t.length > 4) t = t.slice(0, -2); return t; };
    x.fillText(clip(r.title, W - 72), 36, 150);
    x.font = '400 24px PBn, sans-serif'; x.fillStyle = '#5d667d';
    x.fillText(clip(`${r.className} · ${r.subjectName}`, W - 72), 36, 190);
    if (r.studentName) x.fillText(clip(P.T('নাম: ', 'Name: ') + r.studentName, W - 72), 36, 226);
    x.fillStyle = '#1f6feb'; x.font = '700 96px PBn, sans-serif'; x.fillText(`${P.fmt(s.obtained)} / ${P.fmt(s.total)}`, 36, 350);
    x.fillStyle = '#1c2233'; x.font = '700 44px PBn, sans-serif'; x.fillText(`${P.fmt(s.percent)}%`, 36, 410);
    x.font = '400 26px PBn, sans-serif';
    let y = 460;
    if (s.mcqCount) { x.fillText(P.T(`সঠিক ${P.n(s.correct)} · ভুল ${P.n(s.wrong)} · উত্তরহীন ${P.n(s.unanswered)}`, `Correct ${s.correct} · Wrong ${s.wrong} · Unanswered ${s.unanswered}`), 36, y); y += 36; }
    if (s.pendingMarks > 0) { x.fillStyle = '#8a5a00'; x.fillText(P.T(`লিখিত ${P.fmt(s.pendingMarks)} নম্বর মূল্যায়ন বাকি`, `${P.fmt(s.pendingMarks)} written marks not marked yet`), 36, y); }
    x.fillStyle = '#5d667d'; x.font = '400 20px PBn, sans-serif'; x.fillText(P.T('এই ডিভাইসে তৈরি — কেন্দ্রীয়ভাবে সংরক্ষিত নয়', 'Generated on this device — not stored centrally'), 36, H - 24);
    return new Promise((res) => c.toBlob(res, 'image/png'));
  };
})(window.P);
