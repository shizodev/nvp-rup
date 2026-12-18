/* Ядро: хранилище, маршрутизатор, утилиты UI. */
(function () {
  const KEY = 'nvp.rup.v1';
  const defaults = () => ({
    profile: { name: '', group: NVP.meta.groups[0], role: 'student' },
    progress: {},          // topicId → {read, best, attempts, last}
    trainers: {},          // trainerId → {best, runs, last}
    results: [],           // журнал попыток {ts, kind, id, score, max, pct}
    notes: {},             // topicId → текст
    srsp: {},              // topicId → {done, text, ts, mark}
    cards: {},             // id карточки → {box, due}
    norms: [],             // {ts, id, value, mark}
    journal: { groups: {} },
    ktp: null,
    settings: { theme: 'auto', scale: null, normatives: null, pin: '', fontScale: 1 },
    ach: {}
  });

  function load() {
    try { return Object.assign(defaults(), JSON.parse(localStorage.getItem(KEY)) || {}); }
    catch (e) { return defaults(); }
  }
  const S = load();
  let saveTimer;
  NVP.state = S;
  NVP.save = () => { clearTimeout(saveTimer); saveTimer = setTimeout(() => localStorage.setItem(KEY, JSON.stringify(S)), 50); };
  NVP.saveNow = () => localStorage.setItem(KEY, JSON.stringify(S));
  NVP.reset = () => { localStorage.removeItem(KEY); location.reload(); };
  NVP.exportState = () => JSON.stringify(S, null, 1);
  NVP.importState = (json) => { const d = JSON.parse(json); localStorage.setItem(KEY, JSON.stringify(Object.assign(defaults(), d))); location.reload(); };

  NVP.scale = () => S.settings.scale || NVP.defaultScale;
  NVP.norms = () => S.settings.normatives || NVP.normatives;
  NVP.markOf = (pct) => NVP.scale().find(x => pct >= x.min) || NVP.scale().at(-1);
  NVP.isTeacher = () => S.profile.role === 'teacher';

  /* ── Утилиты ── */
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  NVP.esc = esc;
  NVP.$ = (sel, root = document) => root.querySelector(sel);
  NVP.$$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  NVP.shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0;[a[i], a[j]] = [a[j], a[i]]; } return a; };
  NVP.pick = (a) => a[Math.random() * a.length | 0];
  NVP.rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  NVP.fmtDate = (d) => new Date(d).toLocaleDateString('ru-RU');
  NVP.fmtTime = (sec) => { sec = Math.max(0, Math.round(sec)); return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`; };
  NVP.topic = (id) => NVP.topics.find(t => t.id === id);
  NVP.uid = () => Math.random().toString(36).slice(2, 9);

  NVP.toast = (msg, kind = '') => {
    const el = document.createElement('div');
    el.className = 'toast ' + kind; el.textContent = msg;
    document.body.appendChild(el);
    setTimeout(() => el.classList.add('show'), 10);
    setTimeout(() => { el.classList.remove('show'); setTimeout(() => el.remove(), 300); }, 2600);
  };

  NVP.modal = (html, { wide } = {}) => {
    const wrap = document.createElement('div');
    wrap.className = 'modal-bg';
    wrap.innerHTML = `<div class="modal ${wide ? 'wide' : ''}" role="dialog" aria-modal="true"><button class="modal-x" aria-label="Закрыть">×</button>${html}</div>`;
    const close = () => wrap.remove();
    wrap.addEventListener('click', e => { if (e.target === wrap || e.target.classList.contains('modal-x')) close(); });
    document.addEventListener('keydown', function k(e) { if (e.key === 'Escape') { close(); document.removeEventListener('keydown', k); } });
    document.body.appendChild(wrap);
    return { el: wrap.firstChild, close };
  };

  NVP.download = (name, content, type = 'text/plain;charset=utf-8') => {
    const blob = content instanceof Blob ? content : new Blob([content], { type });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  NVP.csv = (rows) => '\uFEFF' + rows.map(r => r.map(c => { c = String(c ?? ''); return /[;"\n]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c; }).join(';')).join('\r\n');
  /* Экспорт HTML-фрагмента в документ Word (.doc, открывается MS Word / LibreOffice) */
  NVP.toWord = (name, title, html) => {
    const doc = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word"><head><meta charset="utf-8"><title>${esc(title)}</title>
<style>body{font-family:'Times New Roman';font-size:12pt}table{border-collapse:collapse;width:100%}td,th{border:1px solid #000;padding:3pt;vertical-align:top;font-size:10pt}h1,h2,h3{text-align:center}.noprint{display:none}</style></head><body>${html}</body></html>`;
    NVP.download(name, new Blob(['\uFEFF' + doc], { type: 'application/msword' }));
  };
  NVP.readFile = (accept) => new Promise(res => {
    const i = document.createElement('input'); i.type = 'file'; i.accept = accept;
    i.onchange = () => { const f = i.files[0]; if (!f) return; const r = new FileReader(); r.onload = () => res(r.result); r.readAsText(f); };
    i.click();
  });
  NVP.speak = (text) => {
    if (!('speechSynthesis' in window)) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text); u.lang = 'ru-RU'; u.rate = 0.95;
    speechSynthesis.speak(u);
  };
  NVP.beep = (f = 880, d = 0.12) => {
    try { const c = NVP._ac || (NVP._ac = new AudioContext()); const o = c.createOscillator(), g = c.createGain(); o.frequency.value = f; o.connect(g); g.connect(c.destination); g.gain.setValueAtTime(0.15, c.currentTime); g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + d); o.start(); o.stop(c.currentTime + d); } catch (e) { }
  };

  /* Учёт результатов */
  NVP.logResult = (kind, id, score, max, extra = {}) => {
    const pct = max ? Math.round(score / max * 100) : 0;
    S.results.unshift({ ts: Date.now(), kind, id, score, max, pct, ...extra });
    S.results = S.results.slice(0, 500);
    if (kind === 'test') {
      const p = S.progress[id] || (S.progress[id] = {});
      p.attempts = (p.attempts || 0) + 1; p.best = Math.max(p.best || 0, pct); p.last = pct;
    } else if (kind === 'trainer') {
      const t = S.trainers[id] || (S.trainers[id] = { runs: 0 });
      t.runs++; t.last = pct; t.best = Math.max(t.best || 0, pct);
    }
    NVP.save(); NVP.checkAch && NVP.checkAch();
    return pct;
  };

  /* Маршрутизатор на hash */
  const routes = [];
  NVP.route = (pattern, fn, opts = {}) => routes.push({ re: new RegExp('^' + pattern.replace(/:(\w+)/g, '([^/]+)') + '$'), fn, opts });
  NVP.go = (h) => { location.hash = h; };
  NVP.cleanup = [];
  NVP.onLeave = (fn) => NVP.cleanup.push(fn);
  NVP.render = () => {
    NVP.cleanup.splice(0).forEach(f => { try { f(); } catch (e) { } });
    const raw = location.hash.slice(1) || '/';
    const [path, qs] = raw.split('?');
    const q = Object.fromEntries(new URLSearchParams(qs || ''));
    const view = NVP.$('#view');
    for (const r of routes) {
      const m = path.match(r.re);
      if (m) {
        if (r.opts.teacher && !NVP.isTeacher()) { view.innerHTML = `<div class="card"><h2>Раздел преподавателя</h2><p>Переключите роль на «Преподаватель» в верхней панели или в настройках.</p></div>`; return; }
        view.innerHTML = '';
        const out = r.fn(view, ...m.slice(1).map(decodeURIComponent), q);
        if (typeof out === 'string') view.innerHTML = out;
        NVP.$$('.nav a').forEach(a => a.classList.toggle('active', !!(path === a.getAttribute('href').slice(1) || (a.dataset.prefix && path.startsWith(a.dataset.prefix)))));
        document.title = (r.opts.title ? r.opts.title + ' · ' : '') + 'НВП — электронная РУП';
        window.scrollTo(0, 0);
        NVP.$('body').classList.remove('nav-open');
        return;
      }
    }
    view.innerHTML = '<div class="card"><h2>Страница не найдена</h2><a href="#/">На главную</a></div>';
  };
  window.addEventListener('hashchange', NVP.render);
})();
