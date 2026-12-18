/* Тесты, экзамен, работа над ошибками, карточки Лейтнера. */
(function () {
  const { esc, $, $$ } = NVP;
  const S = NVP.state;
  S.mistakes = S.mistakes || {};

  const allQ = () => Object.entries(NVP.bank).flatMap(([tid, arr]) => arr.map((q, i) => ({ tid, i, key: tid + '|' + i, q })));
  const prep = (items) => items.map(x => {
    const order = NVP.shuffle(x.q[1].map((_, k) => k));
    return { ...x, text: x.q[0], opts: order.map(k => x.q[1][k]), right: order.indexOf(x.q[2]), ans: null };
  });

  /* Движок теста. opts: {title, items, kind, id, time (сек), label} */
  function runTest(v, o) {
    const qs = prep(o.items);
    let cur = 0, done = false, left = o.time || 0, timer;
    const draw = () => {
      if (done) return;
      const q = qs[cur];
      v.innerHTML = `<div class="card">
        <div class="row"><h2 class="sp" style="margin:0">${esc(o.title)}</h2>${o.time ? `<span class="timer" id="tm">${NVP.fmtTime(left)}</span>` : ''}</div>
        <div class="qnav">${qs.map((x, i) => `<button class="${x.ans != null ? 'ans' : ''} ${i === cur ? 'cur' : ''}" data-i="${i}">${i + 1}</button>`).join('')}</div>
        <div class="q"><div class="muted small">Вопрос ${cur + 1} из ${qs.length}${o.showTopic ? ' · тема ' + NVP.topic(q.tid)?.code : ''}</div><h3>${esc(q.text)}</h3>
        ${q.opts.map((t, i) => `<button class="opt ${q.ans === i ? 'sel' : ''}" data-o="${i}"><b>${'АБВГД'[i]}.</b> ${esc(t)}</button>`).join('')}</div>
        <div class="row"><button class="btn ghost" id="pv" ${cur ? '' : 'disabled'}>‹ Назад</button><button class="btn ghost" id="nx" ${cur < qs.length - 1 ? '' : 'disabled'}>Далее ›</button><span class="sp"></span>
        <span class="small muted">Отвечено ${qs.filter(x => x.ans != null).length}/${qs.length}</span><button class="btn" id="fin">Завершить</button></div>
        <p class="small muted">Клавиши: 1–4 — выбор ответа, ← → — навигация, Enter — далее.</p></div>`;
      $$('[data-i]', v).forEach(b => b.onclick = () => { cur = +b.dataset.i; draw(); });
      $$('[data-o]', v).forEach(b => b.onclick = () => { q.ans = +b.dataset.o; if (cur < qs.length - 1) { cur++; } draw(); });
      $('#pv', v).onclick = () => { cur--; draw(); };
      $('#nx', v).onclick = () => { cur++; draw(); };
      $('#fin', v).onclick = () => { const un = qs.filter(x => x.ans == null).length; if (!un || confirm(`Без ответа: ${un}. Завершить?`)) finish(); };
    };
    const key = (e) => {
      if (done || e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      const q = qs[cur];
      if (/^[1-5]$/.test(e.key) && +e.key <= q.opts.length) { q.ans = +e.key - 1; draw(); }
      else if (e.key === 'ArrowRight' || e.key === 'Enter') { if (cur < qs.length - 1) { cur++; draw(); } }
      else if (e.key === 'ArrowLeft') { if (cur) { cur--; draw(); } }
    };
    document.addEventListener('keydown', key);
    NVP.onLeave(() => { document.removeEventListener('keydown', key); clearInterval(timer); });
    if (o.time) timer = setInterval(() => { left--; const el = $('#tm', v); if (el) el.textContent = NVP.fmtTime(left); if (left <= 0) { NVP.toast('Время вышло', 'bad'); finish(); } }, 1000);

    function finish() {
      done = true; clearInterval(timer);
      const score = qs.filter(x => x.ans === x.right).length;
      qs.forEach(x => { if (!NVP.bank[x.tid]?.[x.i] || NVP.bank[x.tid][x.i] !== x.q) return; if (x.ans === x.right) delete S.mistakes[x.key]; else S.mistakes[x.key] = (S.mistakes[x.key] || 0) + 1; });
      const pct = Math.round(score / qs.length * 100), mk = NVP.markOf(pct);
      NVP.logResult(o.kind, o.id, score, qs.length, { label: o.label || o.title, mark: mk.mark });
      v.innerHTML = `<div class="card" style="text-align:center">
        <div class="ring" style="--p:${pct};margin:auto" data-v="${pct}%"></div>
        <h2>Оценка: ${mk.mark} (${mk.label})</h2><p>Правильных ответов: ${score} из ${qs.length}${o.time ? ` · время: ${NVP.fmtTime(o.time - left)}` : ''}</p>
        <div class="row" style="justify-content:center"><button class="btn" id="again">Пройти ещё раз</button>${score < qs.length ? '<a class="btn ghost" href="#/test/mistakes">Работа над ошибками</a>' : ''}<a class="btn ghost" href="#/tests">К списку тестов</a></div></div>
        <div class="card"><h3>Разбор ответов</h3>${qs.map((x, i) => `<div class="q"><h3>${i + 1}. ${esc(x.text)}</h3>${x.opts.map((t, k) => `<div class="opt ${k === x.right ? 'right' : k === x.ans ? 'wrong' : ''}">${esc(t)}${k === x.ans ? ' ← ваш ответ' : ''}</div>`).join('')}${x.ans !== x.right ? `<a class="small" href="#/topic/${x.tid}">Повторить тему ${NVP.topic(x.tid)?.code}</a>` : ''}</div>`).join('')}</div>`;
      $('#again', v).onclick = () => NVP.render();
      if (pct === 100) NVP.beep(1200, .3);
    }
    draw();
  }
  NVP.runTest = runTest;

  NVP.route('/tests', (v) => {
    const mist = Object.keys(S.mistakes).length;
    v.innerHTML = `<h1>Тесты</h1>
    <div class="grid">
      <a class="tile" href="#/exam"><div class="ico">🏁</div><h3>Итоговый экзамен</h3><p>30 вопросов по всему курсу, 30 минут</p></a>
      <a class="tile" href="#/test/random"><div class="ico">🎲</div><h3>Случайные 15</h3><p>Быстрая самопроверка</p></a>
      <a class="tile" href="#/test/mistakes"><div class="ico">🔁</div><h3>Работа над ошибками</h3><p>${mist} вопрос(ов) с ошибками</p></a>
    </div>
    <h2>По разделам</h2><div class="grid">${Object.entries(NVP.sections).map(([k, s]) => {
      const n = Object.entries(NVP.bank).filter(([id]) => NVP.topic(id).s == k).reduce((a, [, x]) => a + x.length, 0);
      return `<a class="tile" href="#/test/s${k}"><h3>Раздел ${k}</h3><p>${esc(s)} · ${n} вопр.</p></a>`;
    }).join('')}</div>
    <h2>По темам</h2><div class="card tbl-wrap"><table class="tbl"><tr><th>Тема</th><th>Вопросов</th><th>Лучший</th><th>Попыток</th><th></th></tr>
    ${Object.keys(NVP.bank).map(id => { const t = NVP.topic(id), p = S.progress[id] || {}; return `<tr><td>${t.field ? 'УПС ' : ''}Тема ${t.code}. ${esc(t.title)}</td><td>${NVP.bank[id].length}</td><td>${p.best != null ? `<span class="badge ${p.best >= 75 ? 'ok' : p.best >= 50 ? 'warn' : 'bad'}">${p.best}%</span>` : '—'}</td><td>${p.attempts || 0}</td><td><a class="btn sm" href="#/test/${id}">Начать</a></td></tr>`; }).join('')}</table></div>`;
  }, { title: 'Тесты' });

  NVP.route('/test/:id', (v, id) => {
    let items, title, kind = 'test';
    const all = allQ();
    if (id === 'random') { items = NVP.shuffle(all).slice(0, 15); title = 'Случайные 15 вопросов'; kind = 'quiz'; }
    else if (id === 'mistakes') { items = all.filter(x => S.mistakes[x.key]); title = 'Работа над ошибками'; kind = 'quiz'; if (!items.length) return '<div class="card"><h2>Ошибок нет 🎉</h2><a href="#/tests">К тестам</a></div>'; }
    else if (/^s\d$/.test(id)) { const s = id.slice(1); items = NVP.shuffle(all.filter(x => NVP.topic(x.tid).s == s)).slice(0, 20); title = `Раздел ${s}. ${NVP.sections[s]}`; kind = 'quiz'; }
    else { const t = NVP.topic(id); if (!NVP.bank[id]) return '<div class="card">Для темы нет теста</div>'; items = all.filter(x => x.tid === id); title = `Тест: тема ${t.code}`; }
    runTest(v, { title, items, kind, id, showTopic: kind !== 'test', label: title });
  }, { title: 'Тест' });

  NVP.route('/exam', (v) => {
    v.innerHTML = `<div class="card"><h1>Итоговый экзамен</h1><p>30 вопросов, выбранных случайно из всех разделов курса (пропорционально). Время — 30 минут. Результат фиксируется в истории и отчёте для преподавателя.</p>
    <p>Шкала: ${NVP.scale().map(x => `«${x.mark}» — от ${x.min}%`).join(', ')}.</p><button class="btn" id="go">Начать экзамен</button></div>`;
    $('#go', v).onclick = () => {
      const all = allQ(), by = {};
      all.forEach(x => (by[NVP.topic(x.tid).s] ||= []).push(x));
      let items = Object.values(by).flatMap(a => NVP.shuffle(a).slice(0, Math.max(2, Math.round(30 * a.length / all.length))));
      items = NVP.shuffle(items).slice(0, 30);
      runTest(v, { title: 'Итоговый экзамен', items, kind: 'exam', id: 'exam', time: 1800, showTopic: false, label: 'Итоговый экзамен' });
    };
  }, { title: 'Экзамен' });

  /* ── Карточки (система Лейтнера: коробки 0–5, интервалы в днях) ── */
  const INT = [0, 1, 2, 4, 8, 16];
  NVP.allCards = () => {
    const c = [];
    Object.entries(NVP.lessons).forEach(([tid, L]) => {
      Object.entries(L.terms).forEach(([a, b], i) => c.push({ id: `${tid}:t${i}`, tid, f: a, b }));
      L.key.forEach((k, i) => { const parts = k.split(/ — | = /); if (parts.length === 2) c.push({ id: `${tid}:k${i}`, tid, f: parts[0], b: parts[1] }); });
    });
    NVP.signals.forEach((s, i) => c.push({ id: `sig${i}`, tid: 't8.1', f: 'Сигнал ' + s.s, b: s.d }));
    NVP.drill.forEach((d, i) => c.push({ id: `dr${i}`, tid: 't6.6', f: 'Команда ' + d[0], b: d[1] }));
    return c;
  };
  NVP.route('/cards', (v) => {
    const all = NVP.allCards(), now = Date.now();
    const due = NVP.shuffle(all.filter(c => !S.cards[c.id] || S.cards[c.id].due <= now));
    const boxes = [0, 1, 2, 3, 4, 5].map(b => all.filter(c => (S.cards[c.id]?.box || 0) === b).length);
    let i = 0;
    const draw = () => {
      const c = due[i];
      v.innerHTML = `<h1>Карточки</h1><div class="card"><div class="row small">${boxes.map((n, b) => `<span class="badge ${b >= 3 ? 'ok' : ''}">Коробка ${b}: ${n}</span>`).join('')}<span class="sp"></span><span>К повторению: <b>${due.length - i}</b></span></div></div>
      ${c ? `<div class="flash" id="fl"><div class="in"><div class="f"><div><div class="small muted">Тема ${NVP.topic(c.tid)?.code}</div>${esc(c.f)}<div class="small muted" style="margin-top:12px">нажмите, чтобы перевернуть (пробел)</div></div></div><div class="b">${esc(c.b)}</div></div></div>
      <div class="row" style="justify-content:center;margin-top:14px"><button class="btn bad" id="no">✗ Не помню (1)</button><button class="btn" id="yes">✓ Помню (2)</button></div>`
      : `<div class="card" style="text-align:center"><h2>На сегодня всё! 🎉</h2><p>Следующие карточки появятся по расписанию интервального повторения.</p><button class="btn ghost" id="all">Повторить всё сейчас</button></div>`}`;
      if (!c) { $('#all', v).onclick = () => { Object.values(S.cards).forEach(x => x.due = 0); NVP.save(); NVP.render(); }; return; }
      $('#fl', v).onclick = () => $('#fl', v).classList.toggle('flip');
      const ans = (ok) => { const r = S.cards[c.id] || { box: 0 }; r.box = ok ? Math.min(5, r.box + 1) : 0; r.due = Date.now() + INT[r.box] * 864e5; S.cards[c.id] = r; NVP.save(); i++; NVP.checkAch(); draw(); };
      $('#yes', v).onclick = () => ans(true); $('#no', v).onclick = () => ans(false);
    };
    const key = (e) => { if (e.key === ' ') { e.preventDefault(); $('#fl', v)?.classList.toggle('flip'); } if (e.key === '1') $('#no', v)?.click(); if (e.key === '2') $('#yes', v)?.click(); };
    document.addEventListener('keydown', key); NVP.onLeave(() => document.removeEventListener('keydown', key));
    draw();
  }, { title: 'Карточки' });
})();
