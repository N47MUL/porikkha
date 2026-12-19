/* Everything saved in this browser (localStorage). Nothing leaves the device. */
(function (P) {
  const K = { hist: 'porikkha.history', sess: 'porikkha.session', paper: 'porikkha.paper', name: 'porikkha.name' };
  const get = (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } };
  const set = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { P.toast(P.T('ব্রাউজারে সংরক্ষণ করা যায়নি (জায়গা শেষ?)', 'Could not save in the browser (storage full?)')); return false; } };
  P.store = {
    name: () => localStorage.getItem(K.name) || '', setName: (n) => localStorage.setItem(K.name, n || ''),
    history: () => get(K.hist, []),
    saveResult(r) { const h = P.store.history().filter((x) => x.id !== r.id); h.unshift(r); return set(K.hist, h.slice(0, 300)); },
    getResult: (id) => P.store.history().find((r) => r.id === id),
    deleteResult(id) { set(K.hist, P.store.history().filter((r) => r.id !== id)); },
    clearHistory() { localStorage.removeItem(K.hist); },
    session: () => get(K.sess, null), saveSession: (s) => set(K.sess, s), clearSession: () => localStorage.removeItem(K.sess),
    paper: () => get(K.paper, null), savePaper: (p) => set(K.paper, p), clearPaper: () => localStorage.removeItem(K.paper),
    exportAll: () => JSON.stringify({ app: 'porikkha', v: 1, exportedAt: new Date().toISOString(), history: P.store.history() }),
    importAll(text) { const d = JSON.parse(text); if (d.app !== 'porikkha' || !Array.isArray(d.history)) throw new Error('bad file'); const have = new Set(P.store.history().map((r) => r.id)); const add = d.history.filter((r) => !have.has(r.id)); set(K.hist, P.store.history().concat(add).sort((a, b) => b.finishedAt - a.finishedAt)); return add.length; },
  };
  P.download = function (name, text, type) { const b = new Blob([text], { type: type || 'application/json' }); P.downloadBlob(name, b); };
  P.downloadBlob = function (name, blob) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); };
})(window.P);
