/* Режим преподавателя: журнал, КТП, аналитика, план занятия. */
(function () {
  const { esc, $, $$ } = NVP;
  const S = NVP.state;

  const grp = (g) => S.journal.groups[g] || (S.journal.groups[g] = { students: [], cols: [], cells: {}, reports: {} });
  const avgOf = (vals) => { const n = vals.filter(x => /^[2-5]$/.test(x)).map(Number); return n.length ? (n.reduce((a, b) => a + b, 0) / n.length) : null; };

  /* Праздничные дни РК (ММ-ДД). Курбан айт — по ежегодному постановлению, добавляется вручную. */
  const HOLIDAYS = ['10-25', '12-16', '12-17', '01-01', '01-02', '01-07', '03-08', '03-21', '03-22', '03-23', '05-01', '05-07', '05-09', '07-06', '08-30'];

  /* ── КТП ── */
  function genKTP(cfg) {
    const hol = new Set(cfg.holidays.split(/[\s,;]+/).filter(Boolean));
    const isHol = (d) => hol.has(d.toISOString().slice(5, 10)) || hol.has(d.toISOString().slice(0, 10));
    const days = cfg.days.map(Number);
    const dates = (start, n) => { const out = []; const d = new Date(start + 'T12:00:00'); let guard = 0; while (out.length < n && guard++ < 800) { if (days.includes(d.getDay()) && !isHol(d)) out.push(d.toISOString().slice(0, 10)); d.setDate(d.getDate() + 1); } return out; };
    const th = NVP.topics.filter(t => !t.field);
    const s1 = th.filter(t => NVP.semOf(t) === 1), s2 = th.filter(t => NVP.semOf(t) === 2);
    const d1 = dates(cfg.start1, s1.length), d2 = dates(cfg.start2, s2.length);
    const rows = [...s1.map((t, i) => ({ id: t.id, date: d1[i], sem: 1 })), ...s2.map((t, i) => ({ id: t.id, date: d2[i], sem: 2 }))];
    // УПС: 5 дней подряд (рабочие), ~7,2 ч/день
    const f = NVP.topics.filter(t => t.field);
    const camp = []; const d = new Date(cfg.camp + 'T12:00:00');
    while (camp.length < 5) { if (d.getDay() > 0 && d.getDay() < 6) camp.push(d.toISOString().slice(0, 10)); d.setDate(d.getDate() + 1); }
    let acc = 0; f.forEach(t => { const day = Math.min(4, Math.floor(acc / 7.2)); rows.push({ id: t.id, date: camp[day], sem: 2, camp: true }); acc += t.h; });
    return { cfg, rows, ts: Date.now() };
  }
  NVP.route('/ktp', (v) => {
    const c = S.ktp?.cfg || { start1: '2026-09-01', start2: '2027-01-12', camp: '2027-05-17', days: ['2'], holidays: HOLIDAYS.join(', '), groups: NVP.meta.groups.join(', ') };
    const wd = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];
    v.innerHTML = `<h1>Календарно-тематический план</h1>
    <div class="card noprint"><div class="row">
      <label>Начало 1 семестра <input type="date" id="s1" value="${c.start1}"></label>
      <label>Начало 2 семестра <input type="date" id="s2" value="${c.start2}"></label>
      <label>Учебно-полевые сборы с <input type="date" id="cp" value="${c.camp}"></label></div>
      <div class="row">Дни занятий (1 пара = 2 ч): ${[1, 2, 3, 4, 5, 6].map(d => `<label><input type="checkbox" value="${d}" class="wd" ${c.days.includes(String(d)) ? 'checked' : ''}> ${wd[d]}</label>`).join('')}</div>
      <label>Нерабочие дни (ММ-ДД или ГГГГ-ММ-ДД, через запятую): <input id="hol" value="${esc(c.holidays)}" style="width:100%"></label>
      <div class="row"><button class="btn" id="gen">Сформировать</button>${S.ktp ? '<button class="btn ghost" id="pr">🖨 Печать</button><button class="btn ghost" id="wd">⬇ Word</button><button class="btn ghost" id="csv">⬇ CSV</button><button class="btn ghost" id="toJ">→ Колонки журнала</button>' : ''}</div></div>
    <div class="card" id="out"></div>`;
    const html = () => {
      if (!S.ktp) return '<p class="muted">Задайте параметры и нажмите «Сформировать».</p>';
      let n = 0, sem = 0, camp = false;
      return `<div class="doc"><h2 class="center">Календарно-тематический план</h2><p class="center">по модулю «${esc(NVP.meta.module)}», группы ${NVP.meta.groups.join(', ')}, ${NVP.meta.year} уч. год</p>
      <table class="tbl"><tr><th>№</th><th>Дата</th><th>Тема занятия</th><th>Часы</th><th>Тип занятия</th><th>СРСП</th><th>СРС</th><th>Отметка о выполнении</th></tr>
      ${S.ktp.rows.map(r => { const t = NVP.topic(r.id); let pre = ''; if (r.sem !== sem && !r.camp) { sem = r.sem; pre = `<tr class="sec"><td colspan="8">${sem} семестр (${NVP.meta.semesters[sem]} ч)</td></tr>`; } if (r.camp && !camp) { camp = true; pre = `<tr class="sec"><td colspan="8">Учебно-полевые сборы (36 ч)</td></tr>`; } n++; return pre + `<tr><td>${n}</td><td>${r.date ? NVP.fmtDate(r.date) : '—'}</td><td>Тема ${t.code}. ${esc(t.title)}</td><td>${t.h}</td><td>${esc(t.type)}</td><td>${t.srsp || ''}</td><td>${t.srs || ''}</td><td></td></tr>`; }).join('')}
      <tr class="sec"><td colspan="3">Итого</td><td>96</td><td></td><td>24</td><td>12</td><td></td></tr></table>
      <p>Преподаватель ___________ ${esc(NVP.meta.author)}</p></div>`;
    };
    $('#out', v).innerHTML = html();
    $('#gen', v).onclick = () => {
      const days = $$('.wd', v).filter(x => x.checked).map(x => x.value);
      if (!days.length) return NVP.toast('Выберите дни занятий', 'bad');
      S.ktp = genKTP({ start1: $('#s1', v).value, start2: $('#s2', v).value, camp: $('#cp', v).value, days, holidays: $('#hol', v).value });
      NVP.save(); NVP.render(); NVP.toast('КТП сформирован', 'ok');
    };
    if (S.ktp) {
      $('#pr', v).onclick = () => print();
      $('#wd', v).onclick = () => NVP.toWord('КТП_НВП.doc', 'КТП', html());
      $('#csv', v).onclick = () => NVP.download('КТП_НВП.csv', NVP.csv([['№', 'Дата', 'Тема', 'Часы', 'Тип', 'СРСП', 'СРС'], ...S.ktp.rows.map((r, i) => { const t = NVP.topic(r.id); return [i + 1, r.date, `Тема ${t.code}. ${t.title}`, t.h, t.type, t.srsp, t.srs]; })]));
      $('#toJ', v).onclick = () => { NVP.meta.groups.forEach(g => { const G = grp(g); G.cols = S.ktp.rows.map(r => ({ id: 'c' + r.id, date: r.date, topic: r.id, label: NVP.topic(r.id).code })); }); NVP.save(); NVP.toast('Колонки журнала созданы по КТП', 'ok'); };
    }
  }, { title: 'КТП', teacher: true });

  /* ── Журнал ── */
  NVP.route('/journal', (v, q) => {
    const g = q.g || NVP.meta.groups[0];
    const G = grp(g);
    if (!G.cols.length) G.cols = NVP.topics.map(t => ({ id: 'c' + t.id, topic: t.id, label: t.code, date: S.ktp?.rows.find(r => r.id === t.id)?.date }));
    const extra = [{ id: 'exam', label: 'Экз.' }];
    const cols = [...G.cols, ...extra.filter(e => !G.cols.find(c => c.id === e.id))];
    v.innerHTML = `<h1>Электронный журнал</h1>
    <div class="card noprint row">
      <select id="g">${NVP.meta.groups.map(x => `<option ${x === g ? 'selected' : ''}>${x}</option>`).join('')}</select>
      <button class="btn sm" id="add">+ Студенты</button><button class="btn sm ghost" id="imp">⬆ Импорт отчётов</button>
      <button class="btn sm ghost" id="sync">↻ Оценки из отчётов</button><button class="btn sm ghost" id="csv">⬇ CSV</button><button class="btn sm ghost" onclick="print()">🖨</button>
      <span class="sp"></span><span class="small muted">Значения: 2–5, «н» — отсутствовал</span></div>
    <div class="card tbl-wrap">${G.students.length ? `<table class="tbl jr"><thead><tr><th class="nm">ФИО</th>${cols.map(c => { const t = c.topic && NVP.topic(c.topic); return `<th title="${t ? esc((t.field ? 'УПС ' : '') + 'Тема ' + t.code + '. ' + t.title) : ''}">${t?.field ? '<span class="muted">у</span>' : ''}${esc(c.label)}${c.date ? `<div class="small muted">${c.date.slice(8, 10)}.${c.date.slice(5, 7)}</div>` : ''}</th>`; }).join('')}<th>Ср.</th><th>Проп.</th><th>Онлайн</th><th class="noprint"></th></tr></thead><tbody>
      ${G.students.map(s => { const vals = cols.map(c => G.cells[c.id]?.[s.id] || ''); const a = avgOf(vals); const rep = G.reports[s.id];
        return `<tr><td class="nm">${esc(s.name)}</td>${cols.map((c, i) => `<td><input data-c="${c.id}" data-s="${s.id}" value="${esc(vals[i])}" class="${vals[i] === 'н' ? 'n' : ''}" maxlength="2"></td>`).join('')}
        <td><b>${a ? a.toFixed(1) : '—'}</b></td><td>${vals.filter(x => x === 'н').length * 2} ч</td><td>${rep ? `<span class="badge ${rep.pct >= 70 ? 'ok' : rep.pct >= 40 ? 'warn' : 'bad'}" title="Отчёт от ${NVP.fmtDate(rep.ts)}">${rep.pct}%</span>` : '—'}</td>
        <td class="noprint"><button class="btn sm ghost" data-del="${s.id}" title="Удалить">×</button></td></tr>`; }).join('')}
      </tbody></table>` : '<p class="muted">Список группы пуст. Нажмите «+ Студенты» и вставьте ФИО (по одному в строке).</p>'}</div>`;
    $('#g', v).onchange = (e) => NVP.go('#/journal?g=' + encodeURIComponent(e.target.value));
    $('#add', v).onclick = () => {
      const m = NVP.modal(`<h3>Добавить студентов в ${esc(g)}</h3><textarea id="names" style="min-height:220px" placeholder="Иванов Иван\nПетров Пётр"></textarea><button class="btn" id="ok">Добавить</button>`);
      $('#ok', m.el).onclick = () => { $('#names', m.el).value.split('\n').map(x => x.trim()).filter(Boolean).forEach(n => { if (!G.students.find(s => s.name === n)) G.students.push({ id: NVP.uid(), name: n }); }); G.students.sort((a, b) => a.name.localeCompare(b.name, 'ru')); NVP.save(); m.close(); NVP.render(); };
    };
    $$('input[data-c]', v).forEach(inp => {
      inp.oninput = () => { let x = inp.value.trim().toLowerCase().replace('h', 'н'); if (x && !/^([2-5]|н)$/.test(x)) { inp.value = ''; return; } (G.cells[inp.dataset.c] ||= {})[inp.dataset.s] = x; inp.classList.toggle('n', x === 'н'); NVP.save(); };
      inp.onkeydown = (e) => { const all = $$('input[data-c]', v), i = all.indexOf(inp), w = cols.length; const to = { ArrowRight: i + 1, ArrowLeft: i - 1, ArrowDown: i + w, Enter: i + w, ArrowUp: i - w }[e.key]; if (to != null && all[to]) { e.preventDefault(); all[to].focus(); all[to].select(); } };
    });
    $$('[data-del]', v).forEach(b => b.onclick = () => { if (confirm('Удалить студента?')) { G.students = G.students.filter(s => s.id !== b.dataset.del); NVP.save(); NVP.render(); } });
    $('#imp', v).onclick = () => {
      const m = NVP.modal(`<h3>Импорт отчётов студентов</h3><p class="small">Вставьте коды отчётов (каждый с новой строки) или загрузите файлы .nvp.</p><textarea id="codes" style="min-height:160px"></textarea><div class="row"><button class="btn" id="ok">Импортировать</button><button class="btn ghost" id="file">Загрузить файл</button></div>`);
      const doImp = (txt) => {
        let n = 0;
        txt.split(/\s+/).filter(Boolean).forEach(code => {
          try {
            const r = JSON.parse(decodeURIComponent(escape(atob(code))));
            const gg = grp(r.group || g);
            let s = gg.students.find(x => x.name.toLowerCase() === (r.name || '').toLowerCase());
            if (!s) { s = { id: NVP.uid(), name: r.name || 'Без имени' }; gg.students.push(s); }
            const th = NVP.topics.filter(t => !t.field);
            const read = th.filter(t => r.progress?.[t.id]?.read).length;
            const tests = Object.values(r.progress || {}).filter(p => p.best != null);
            r.pct = Math.round(read / th.length * 50 + (tests.length ? tests.reduce((a, p) => a + p.best, 0) / tests.length : 0) * 0.5);
            gg.reports[s.id] = r; n++;
          } catch (e) { }
        });
        NVP.save(); m.close(); NVP.toast(`Импортировано: ${n}`, n ? 'ok' : 'bad'); NVP.render();
      };
      $('#ok', m.el).onclick = () => doImp($('#codes', m.el).value);
      $('#file', m.el).onclick = async () => doImp(await NVP.readFile('.nvp,.txt'));
    };
    $('#sync', v).onclick = () => {
      let n = 0;
      G.students.forEach(s => {
        const r = G.reports[s.id]; if (!r) return;
        Object.entries(r.progress || {}).forEach(([tid, p]) => { if (p.best == null) return; const c = 'c' + tid; (G.cells[c] ||= {}); if (!G.cells[c][s.id]) { G.cells[c][s.id] = String(NVP.markOf(p.best).mark); n++; } });
        const ex = (r.results || []).filter(x => x.kind === 'exam').sort((a, b) => b.pct - a.pct)[0];
        if (ex) { (G.cells.exam ||= {})[s.id] = String(NVP.markOf(ex.pct).mark); n++; }
      });
      NVP.save(); NVP.toast(`Выставлено оценок: ${n} (пустые ячейки)`, 'ok'); NVP.render();
    };
    $('#csv', v).onclick = () => NVP.download(`Журнал_${g}.csv`, NVP.csv([['ФИО', ...cols.map(c => c.label + (c.date ? ' ' + c.date : '')), 'Средний'], ...G.students.map(s => { const vals = cols.map(c => G.cells[c.id]?.[s.id] || ''); const a = avgOf(vals); return [s.name, ...vals, a ? a.toFixed(2) : '']; })]));
  }, { title: 'Журнал', teacher: true });

  /* ── Аналитика ── */
  const bars = (data, max = 100, unit = '%') => `<div>${data.map(([l, val, cls]) => `<div class="row small" style="margin:3px 0"><span style="width:45%;min-width:140px">${esc(l)}</span><div class="progress sp" style="height:14px"><i style="width:${max ? val / max * 100 : 0}%;${cls ? 'background:' + cls : ''}"></i></div><b style="width:52px;text-align:right">${val == null ? '—' : (Math.round(val * 10) / 10) + unit}</b></div>`).join('')}</div>`;
  NVP.route('/analytics', (v, q) => {
    const g = q.g || NVP.meta.groups[0], G = grp(g);
    const studs = G.students;
    const marks = { 5: 0, 4: 0, 3: 0, 2: 0 }; let abs = 0, cells = 0;
    Object.values(G.cells).forEach(col => Object.values(col).forEach(x => { if (marks[x] != null) marks[x]++; if (x === 'н') abs++; if (x) cells++; }));
    const totalM = Object.values(marks).reduce((a, b) => a + b, 0);
    const quality = totalM ? Math.round((marks[5] + marks[4]) / totalM * 100) : 0;
    const success = totalM ? Math.round((totalM - marks[2]) / totalM * 100) : 0;
    const perStud = studs.map(s => { const vals = Object.values(G.cells).map(c => c[s.id] || ''); return [s.name, avgOf(vals), vals.filter(x => x === 'н').length * 2, G.reports[s.id]?.pct]; });
    const risk = perStud.filter(([, a, ab, p]) => (a && a < 3.5) || ab >= 8 || (p != null && p < 40));
    const topicAvg = Object.keys(NVP.bank).map(tid => { const vals = Object.values(G.reports).map(r => r.progress?.[tid]?.best).filter(x => x != null); return [`Тема ${NVP.topic(tid).code}`, vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null]; }).filter(x => x[1] != null);
    v.innerHTML = `<h1>Аналитика</h1><div class="card noprint row"><select id="g">${NVP.meta.groups.map(x => `<option ${x === g ? 'selected' : ''}>${x}</option>`).join('')}</select><span class="sp"></span><button class="btn ghost sm" onclick="print()">🖨 Отчёт</button></div>
    <div class="grid"><div class="card"><div class="muted small">Студентов</div><div class="kpi">${studs.length}</div></div>
    <div class="card"><div class="muted small">Качество знаний (4+5)</div><div class="kpi">${quality}%</div></div>
    <div class="card"><div class="muted small">Успеваемость</div><div class="kpi">${success}%</div></div>
    <div class="card"><div class="muted small">Пропущено часов</div><div class="kpi">${abs * 2}</div></div></div>
    <div class="grid g3"><div class="card"><h3>Распределение оценок</h3>${bars([['«5»', marks[5], 'var(--ok)'], ['«4»', marks[4], 'var(--acc2)'], ['«3»', marks[3], 'var(--warn)'], ['«2»', marks[2], 'var(--bad)']], Math.max(1, ...Object.values(marks)), '')}</div>
    <div class="card"><h3>Группа риска</h3>${risk.length ? `<ul>${risk.map(([n, a, ab, p]) => `<li>${esc(n)} — ср. ${a ? a.toFixed(1) : '—'}, пропуски ${ab} ч${p != null ? `, онлайн ${p}%` : ''}</li>`).join('')}</ul>` : '<p class="muted">Нет студентов в группе риска.</p>'}</div></div>
    <div class="card"><h3>Средний балл студентов</h3>${perStud.length ? bars(perStud.map(([n, a]) => [n, a]).sort((x, y) => (y[1] || 0) - (x[1] || 0)), 5, '') : '<p class="muted">Нет данных журнала.</p>'}</div>
    <div class="card"><h3>Освоение тем по онлайн-тестам (из отчётов)</h3>${topicAvg.length ? bars(topicAvg) : '<p class="muted">Импортируйте отчёты студентов в журнале.</p>'}</div>`;
    $('#g', v).onchange = (e) => NVP.go('#/analytics?g=' + encodeURIComponent(e.target.value));
  }, { title: 'Аналитика', teacher: true });

  /* ── План занятия ── */
  NVP.route('/plan', (v) => `<h1>План занятия</h1><div class="card"><p>Выберите тему для формирования плана занятия:</p>${NVP.topics.map(t => `<a class="chip" href="#/plan/${t.id}">${t.field ? 'УПС ' : ''}${t.code}</a>`).join('')}</div>`, { title: 'План занятия', teacher: true });
  NVP.route('/plan/:id', (v, id) => {
    const t = NVP.topic(id), L = NVP.lessons[id];
    const date = S.ktp?.rows.find(r => r.id === id)?.date;
    const html = `<div class="doc" contenteditable="true" id="pl">
      <p class="center"><b>${esc(NVP.meta.college)}</b></p><h2 class="center">План учебного занятия № ${t.n}</h2>
      <table class="tbl"><tr><th style="width:30%">Модуль</th><td>${esc(NVP.meta.module)}</td></tr>
      <tr><th>Группа</th><td>${NVP.meta.groups.join(', ')}</td></tr><tr><th>Дата</th><td>${date ? NVP.fmtDate(date) : '____________'}</td></tr>
      <tr><th>Раздел</th><td>${t.s}. ${esc(NVP.sections[t.s])}</td></tr><tr><th>Тема</th><td>Тема ${t.code}. ${esc(t.title)}</td></tr>
      <tr><th>Тип занятия</th><td>${esc(t.type)}</td></tr><tr><th>Количество часов</th><td>${t.h}</td></tr>
      <tr><th>Результат обучения</th><td>${esc(t.outcome)}</td></tr><tr><th>Критерии оценки</th><td>${esc(t.criteria)}</td></tr>
      <tr><th>Цели занятия</th><td><b>Обучающая:</b> ${esc(L?.goal || 'Отработать практические навыки по теме.')}<br><b>Развивающая:</b> развивать внимание, логическое мышление, навыки работы в команде.<br><b>Воспитательная:</b> воспитывать патриотизм, дисциплинированность, ответственность.</td></tr>
      <tr><th>Оснащение</th><td>Мультимедийный проектор, электронная РУП (тренажёры: ${(L?.tools || []).map(k => NVP.trainerList.find(x => x.id === k)?.name).filter(Boolean).join(', ') || '—'}), плакаты, учебное имущество.</td></tr>
      <tr><th>Литература</th><td>${NVP.literature.main.slice(0, 2).map(esc).join('<br>')}</td></tr></table>
      <h3>Ход занятия</h3><table class="tbl"><tr><th>Этап</th><th>Время</th><th>Деятельность преподавателя</th><th>Деятельность студентов</th></tr>
      <tr><td>1. Организационный момент</td><td>5 мин</td><td>Приём доклада дежурного, проверка наличия, внешнего вида, постановка цели.</td><td>Доклад, построение, запись темы.</td></tr>
      <tr><td>2. Актуализация знаний</td><td>10 мин</td><td>Опрос по предыдущей теме, экспресс-тест (5 вопросов).</td><td>Ответы на вопросы, тест на платформе.</td></tr>
      <tr><td>3. Изучение нового материала</td><td>35 мин</td><td>${L ? 'Изложение: ' + esc(L.key.join('; ')) + '.' : 'Показ, объяснение, тренировка по элементам.'}</td><td>Конспектирование, работа со схемами${L?.tools ? ', работа на тренажёре' : ''}.</td></tr>
      <tr><td>4. Закрепление</td><td>20 мин</td><td>Контрольные вопросы: ${L ? esc(L.q.slice(0, 3).join(' ')) : 'отработка нормативов.'}</td><td>Ответы, практическое выполнение.</td></tr>
      <tr><td>5. Рефлексия и оценивание</td><td>5 мин</td><td>Подведение итогов, выставление оценок.</td><td>Самооценка, обратная связь.</td></tr>
      <tr><td>6. Домашнее задание</td><td>5 мин</td><td>${esc(L?.hw || 'Повторить материал занятия.')}</td><td>Запись задания.</td></tr></table>
      <p>Преподаватель ___________ ${esc(NVP.meta.author)}</p></div>`;
    v.innerHTML = `<div class="row noprint"><a href="#/plan">← Темы</a><span class="sp"></span><span class="small muted">Текст можно редактировать прямо на странице</span><button class="btn sm" onclick="print()">🖨 Печать</button><button class="btn sm ghost" id="w">⬇ Word</button></div><div class="card">${html}</div>`;
    $('#w', v).onclick = () => NVP.toWord(`План_занятия_${t.code}.doc`, 'План занятия', $('#pl', v).innerHTML);
  }, { title: 'План занятия', teacher: true });
})();
