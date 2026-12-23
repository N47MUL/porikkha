/* DOCX export (question paper or answer key) built in the browser with the free "docx" library.
   Bengali text stays real text, so Word shapes it correctly. Maths is converted to plain Unicode text (best effort). */
(function (P) {
  async function imgRun(src, maxW) {
    try {
      const blob = await (await fetch(P.base + src)).blob();
      const bmp = await createImageBitmap(blob);
      const k = Math.min(1, Math.min(maxW, 280) / bmp.width, 130 / bmp.height), w = Math.round(bmp.width * k), h = Math.round(bmp.height * k); // small figures save page space
      const c = document.createElement('canvas'); c.width = bmp.width; c.height = bmp.height; c.getContext('2d').drawImage(bmp, 0, 0);
      const png = await new Promise((r) => c.toBlob(r, 'image/png'));
      return new docx.ImageRun({ data: new Uint8Array(await png.arrayBuffer()), transformation: { width: w, height: h } });
    } catch (e) { return new docx.TextRun({ text: '[' + P.T('চিত্র যোগ করা যায়নি: ', 'image missing: ') + src + ']', italics: true }); }
  }
  const FONT = 'Nirmala UI';
  P.buildDocx = async function (paper, data, opts) {
    opts = opts || {}; const key = !!opts.key, D = docx, dg = (x) => P.dg(paper, x);
    const W = 9638, SIZE = 24; // text width in twips (A4, 2 cm margins); 12 pt
    const run = (t, o) => new D.TextRun(Object.assign({ size: SIZE }, o || {}, String(t).includes('\t') ? { children: String(t).split('\t').flatMap((x, i) => (i ? [new D.Tab(), x] : [x])) } : { text: t }));
    // figures placed inside text ([[img:path]]) are loaded first so that lines() can stay synchronous
    const figures = new Map();
    for (const src of new Set(JSON.stringify(P.paperModel(paper, data)).match(/data\/media\/[\w./-]+(?=\]\])/g) || [])) figures.set(src, await imgRun(src, 340));
    const lines = (text, o) => String(text == null ? '' : text).split(/\[\[img:([^\]]+)\]\]/).flatMap((piece, k) => (k % 2 ? [figures.get(piece) || run('[' + piece + ']', o)]
      : String(P.plain(piece)).split('\n').flatMap((ln, i) => (i ? [new D.TextRun({ break: 1, size: SIZE }), run(ln, o)] : [run(ln, o)]))));
    const P_ = (children, o) => new D.Paragraph(Object.assign({ children, spacing: { after: 80, line: 300 } }, o || {}));
    const tabs = [{ type: D.TabStopType.RIGHT, position: W }];
    const out = [];
    const total = P.paperMarks(paper, data);
    if (paper.institution) out.push(P_([run(paper.institution, { bold: true, size: 32 })], { alignment: D.AlignmentType.CENTER }));
    out.push(P_([run(paper.title || '', { bold: true, size: 28 })], { alignment: D.AlignmentType.CENTER }));
    out.push(P_([run(`${data.cls.name} · ${data.subject.name}${key ? ' — ' + P.T('উত্তরমালা', 'Answer key') : ''}`)], { alignment: D.AlignmentType.CENTER }));
    const line = { style: D.BorderStyle.SINGLE, size: 8, color: '000000', space: 2 };
    out.push(P_([run(`${P.T('সময়', 'Time')}: ${paper.duration ? dg(paper.duration) + ' ' + P.T('মিনিট', 'minutes') : '—'}`, { bold: true }), run('\t' + `${P.T('পূর্ণমান', 'Full marks')}: ${dg(+(+total).toFixed(2))}`, { bold: true })], { tabStops: tabs, border: { top: line, bottom: line }, spacing: { before: 100, after: 160 } }));
    if (paper.instructions && !key) out.push(P_(lines(paper.instructions, { italics: true })));

    const addBlock = async (o, indent) => {
      if (!o) return;
      if (o.text) out.push(P_(lines(o.text), { indent: { left: indent } }));
      for (const t of o.tables || []) out.push(tableOf(t, indent));
      for (const im of o.images || []) out.push(P_([await imgRun(im, 380)], { indent: { left: indent } }));
    };
    const tableOf = (t, indent) => {
      const cols = (t.head || t.rows[0] || []).length || 1;
      const cell = (txt, b) => new D.TableCell({ children: [P_([run(P.plain(txt), { bold: b })], { spacing: { after: 20 } })], width: { size: Math.floor((W - indent) / cols), type: D.WidthType.DXA } });
      const rows = [];
      if (t.head && t.head.length) rows.push(new D.TableRow({ children: t.head.map((h) => cell(h, true)) }));
      (t.rows || []).forEach((r) => rows.push(new D.TableRow({ children: r.map((c) => cell(c, false)) })));
      return new D.Table({ rows, indent: { size: indent, type: D.WidthType.DXA }, width: { size: W - indent, type: D.WidthType.DXA } });
    };
    const ansBlock = (o, indent) => {
      if (!(o.modelAnswer || o.rubric || o.explanation || o.answerTables)) { out.push(P_([run(P.T('(উত্তর দেওয়া নেই)', '(no answer provided)'), { italics: true })], { indent: { left: indent } })); return; }
      if (o.modelAnswer) out.push(P_([run(P.T('আদর্শ উত্তর: ', 'Model answer: '), { bold: true }), ...lines(o.modelAnswer)], { indent: { left: indent } }));
      for (const t of o.answerTables || []) out.push(tableOf(t, indent));
      if (o.rubric) out.push(P_([run(P.T('নম্বর-নির্দেশনা: ', 'Marking guide: '), { bold: true }), ...lines(o.rubric)], { indent: { left: indent } }));
      if (o.explanation) out.push(P_([run(P.T('ব্যাখ্যা: ', 'Explanation: '), { bold: true }), ...lines(o.explanation)], { indent: { left: indent } }));
    };
    const mk = (m) => `[${dg(+(+m).toFixed(2))}]`;
    for (const m of P.paperModel(paper, data)) {
      if (m.sec.heading) out.push(P_([run(m.sec.heading, { bold: true, underline: {} })], { alignment: D.AlignmentType.CENTER, spacing: { before: 220, after: 80 }, keepNext: true }));
      const ins = m.sec.instructions || P.autoInstruction(m.sec);
      if (ins && !key) out.push(P_(lines(ins, { italics: true })));
      for (const it of m.items) {
        const r = it.r, q = r.q, no = dg(it.no) + (paper.digits === 'en' ? '.' : '।') + '\t';
        const hang = { left: 500, hanging: 500 };
        if (r.kind === 'cq') {
          out.push(P_([run(no), ...lines((q.stimulus && q.stimulus.text) || '')], { indent: hang, keepNext: true }));
          for (const im of (q.stimulus && q.stimulus.images) || []) out.push(P_([await imgRun(im, 380)], { indent: { left: 500 } }));
          for (const t of (q.stimulus && q.stimulus.tables) || []) out.push(tableOf(t, 500));
          for (const p of r.part ? [r.part] : q.parts) {
            out.push(P_([run(p.label + '.\t'), ...lines(p.text), run('\t' + mk(r.part && r.e.marks != null ? r.marks : p.marks))], { indent: { left: 900, hanging: 400 }, tabStops: tabs }));
            for (const im of p.images || []) out.push(P_([await imgRun(im, 340)], { indent: { left: 900 } }));
            for (const t of p.tables || []) out.push(tableOf(t, 900));
            if (key) ansBlock(p, 900);
          }
          continue;
        }
        out.push(P_([run(no), ...lines(q.text), run('\t' + mk(r.marks))], { indent: hang, tabStops: tabs, keepNext: r.kind === 'mcq' }));
        for (const im of q.images || []) out.push(P_([await imgRun(im, 380)], { indent: { left: 500 } }));
        for (const t of q.tables || []) out.push(tableOf(t, 500));
        if (r.kind === 'mcq') {
          const ks = P.optionKeys(q), long = ks.some((k) => String(P.plain(q.options[k])).length > 30);
          const opt = (k) => `(${k}) ${P.plain(q.options[k])}`;
          if (long) ks.forEach((k) => out.push(P_([run(opt(k))], { indent: { left: 700 }, spacing: { after: 20 } })));
          else for (let i = 0; i < ks.length; i += 2) out.push(P_([run(opt(ks[i])), ...(ks[i + 1] ? [run('\t' + opt(ks[i + 1]))] : [])], { indent: { left: 700 }, tabStops: [{ type: D.TabStopType.LEFT, position: 5200 }], spacing: { after: 20 } }));
          if (key) out.push(P_([run(P.T('উত্তর: ', 'Answer: '), { bold: true }), run(q.answer ? `(${q.answer})` : P.T('উত্তর নেই', 'No answer')), ...(q.explanation ? [run(' — '), ...lines(q.explanation)] : [])], { indent: { left: 700 } }));
        } else if (key) ansBlock(q, 700);
      }
    }
    return new D.Document({
      creator: 'পরীক্ষা', title: paper.title || 'Question paper',
      styles: { default: { document: { run: { font: FONT, size: SIZE } } } },
      sections: [{ properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1134, bottom: 1134, left: 1134, right: 1134 } } }, children: out }],
    });
  };
  P.downloadDocx = async function (paper, data, opts) {
    const doc = await P.buildDocx(paper, data, opts);
    const blob = await docx.Packer.toBlob(doc);
    const safe = (paper.title || 'question-paper').replace(/[\\/:*?"<>|\s]+/g, '-').slice(0, 40);
    P.downloadBlob(`${safe}${opts && opts.key ? '-answer-key' : ''}.docx`, blob);
  };
})(window.P);
