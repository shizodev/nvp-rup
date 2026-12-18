/* Основные экраны: главная, документ РУП, темы, конспект, поиск, СРСП, прогресс, настройки. */
(function () {
  const { esc, $, $$ } = NVP;
  const S = NVP.state;
  const theory = () => NVP.topics.filter(t => !t.field);
  const field = () => NVP.topics.filter(t => t.field);
  const semOf = (t) => t.field ? 2 : (t.n <= 17 ? 1 : 2);
  NVP.semOf = semOf;

  NVP.stats = () => {
    const th = theory();
    const read = th.filter(t => S.progress[t.id]?.read).length;
    const tested = NVP.topics.filter(t => S.progress[t.id]?.best >= 50).length;
    const testsAvail = Object.keys(NVP.bank).length;
    const srspDone = NVP.srsp.filter(x => S.srsp[x.topic]?.done).length;
    const trainersRun = Object.keys(S.trainers).length;
    const total = Math.round((read / th.length) * 40 + (tested / testsAvail) * 35 + (srspDone / NVP.srsp.length) * 15 + Math.min(trainersRun, 10)) ;
    return { read, th: th.length, tested, testsAvail, srspDone, trainersRun, total: Math.min(100, total) };
  };

  /* ── Главная ── */
  NVP.route('/', (v) => {
    const st = NVP.stats();
    const next = theory().find(t => !S.progress[t.id]?.read);
    const name = S.profile.name ? `, ${esc(S.profile.name.split(' ')[1] || S.profile.name)}` : '';
    v.innerHTML = `
    <div class="card" style="background:linear-gradient(120deg,var(--acc),var(--acc2));color:var(--acc-fg)">
      <div class="row"><div class="sp">
        <h1 style="margin:0">Начальная военная подготовка${name}</h1>
        <p style="margin:.4em 0 0">${esc(NVP.meta.specialty)} · группы ${NVP.meta.groups.join(', ')} · ${NVP.meta.hours} ч / ${NVP.meta.credits} кредита</p>
      </div><div class="ring" style="--p:${st.total}" data-v="${st.total}%"></div></div>
    </div>
    ${!S.profile.name ? `<div class="card"><h3>👋 Представьтесь</h3><div class="row"><input id="pn" placeholder="Фамилия Имя" style="flex:1;min-width:200px"><select id="pg">${NVP.meta.groups.map(g => `<option>${g}</option>`).join('')}</select><button class="btn" id="psave">Сохранить</button></div><p class="small muted">Данные хранятся только на этом устройстве.</p></div>` : ''}
    <div class="grid">
      <div class="card"><div class="muted small">Изучено тем</div><div class="kpi">${st.read}/${st.th}</div><div class="progress"><i style="width:${st.read / st.th * 100}%"></i></div></div>
      <div class="card"><div class="muted small">Сдано тестов (≥50%)</div><div class="kpi">${st.tested}/${st.testsAvail}</div><div class="progress"><i style="width:${st.tested / st.testsAvail * 100}%"></i></div></div>
      <div class="card"><div class="muted small">СРСП выполнено</div><div class="kpi">${st.srspDone}/${NVP.srsp.length}</div><div class="progress"><i style="width:${st.srspDone / NVP.srsp.length * 100}%"></i></div></div>
      <div class="card"><div class="muted small">Тренажёров освоено</div><div class="kpi">${st.trainersRun}</div><div class="small muted">из ${NVP.trainerList.length}</div></div>
    </div>
    ${next ? `<div class="card"><div class="muted small">Следующая тема</div><h3>Тема ${next.code}. ${esc(next.title)}</h3><a class="btn" href="#/topic/${next.id}">Продолжить обучение →</a></div>` : `<div class="card"><h3>🎉 Все темы изучены!</h3><a class="btn" href="#/exam">Сдать итоговый экзамен</a></div>`}
    <h2>Быстрый доступ</h2>
    <div class="grid">
      <a class="tile" href="#/rup"><div class="ico">📄</div><h3>Документ РУП</h3><p>Паспорт, пояснительная записка, тематический план, экспорт в Word/PDF</p></a>
      <a class="tile" href="#/topics"><div class="ico">📚</div><h3>Конспекты</h3><p>30 тем теории + 21 тема учебно-полевых сборов</p></a>
      <a class="tile" href="#/trainers"><div class="ico">🎯</div><h3>Тренажёры</h3><p>${NVP.trainerList.length} интерактивных симуляторов</p></a>
      <a class="tile" href="#/tests"><div class="ico">✅</div><h3>Тесты</h3><p>${Object.values(NVP.bank).flat().length} вопросов в банке</p></a>
      <a class="tile" href="#/cards"><div class="ico">🃏</div><h3>Карточки</h3><p>Интервальное повторение терминов</p></a>
      <a class="tile" href="#/norms"><div class="ico">⏱</div><h3>Нормативы</h3><p>Секундомер с автоматической оценкой</p></a>
    </div>`;
    const ps = $('#psave', v);
    if (ps) ps.onclick = () => { const n = $('#pn', v).value.trim(); if (!n) return; S.profile.name = n; S.profile.group = $('#pg', v).value; NVP.save(); NVP.render(); };
  }, { title: 'Главная' });

  /* ── Документ РУП ── */
  function planTable(list, title) {
    let rows = '', sec = null, sum = { h: 0, t: 0, lab: 0, srsp: 0, srs: 0 };
    list.forEach(t => {
      if (t.s !== sec) { sec = t.s; rows += `<tr class="sec"><td colspan="10">Раздел ${t.s}. ${esc(NVP.sections[t.s])}</td></tr>`; }
      ['h', 't', 'lab', 'srsp', 'srs'].forEach(k => sum[k] += t[k]);
      rows += `<tr><td>${t.n}</td><td>${esc(t.outcome)}</td><td>${esc(t.criteria)}</td><td><a href="#/topic/${t.id}">Тема ${t.code}. ${esc(t.title)}</a></td><td>${t.h}</td><td>${t.t || '-'}</td><td>${t.lab || '-'}</td><td>${t.srsp || ''}</td><td>${t.srs || ''}</td><td>${esc(t.type)}</td></tr>`;
    });
    rows += `<tr class="sec"><td></td><td colspan="3">Итого</td><td>${sum.h}</td><td>${sum.t || '-'}</td><td>${sum.lab || '-'}</td><td>${sum.srsp || ''}</td><td>${sum.srs || ''}</td><td></td></tr>`;
    return `<h3>${title}</h3><div class="tbl-wrap"><table class="tbl"><thead><tr><th>№</th><th>Результаты обучения</th><th>Критерии оценки</th><th>Тема</th><th>Всего часов</th><th>Теор.</th><th>Лаб.-практ.</th><th>СРСП</th><th>СРС</th><th>Тип занятия</th></tr></thead><tbody>${rows}</tbody></table></div>`;
  }
  NVP.rupHTML = () => {
    const m = NVP.meta;
    return `<div class="doc">
    <p class="center"><b>${esc(m.college)}</b></p>
    <p style="text-align:right"><b>Утверждаю</b><br>${esc(m.approvedBy)}<br>«____» ____________ 20___ г.</p>
    <h1 class="center">Рабочая учебная программа</h1>
    <p class="center">по модулю <u>${esc(m.module)}</u><br>направление: <u>${esc(m.direction)}</u></p>
    <p>Специальность: <u>${esc(m.specialty)}</u><br>Квалификация: <u>${esc(m.qualification)}</u><br>Группы: <u>${m.groups.join(', ')}</u><br>Форма обучения: <u>${esc(m.form)}</u><br>Общее количество часов: <u>${m.hours}</u>, кредитов: <u>${m.credits}</u><br>Разработчик: <u>${esc(m.author)}</u></p>
    <p>Рассмотрена и одобрена на заседании УМО. ${esc(m.umo)}<br>Согласовано: ${esc(m.agreed)}</p>
    <h2 class="center pb">Пояснительная записка</h2>
    <table class="tbl">
      <tr><th style="width:28%">Описание дисциплины</th><td>${NVP.basis.map((b, i) => `${i + 1}) ${esc(b)}`).join('<br>')}<br><br>${NVP.description.map(esc).join('<br>')}</td></tr>
      <tr><th>Формируемая компетенция</th><td>${NVP.competence.levels.map((l, i) => `${i + 1}) <b>${l[0].toLowerCase()}</b> ${esc(l[1])}`).join('<br>')}<br><b>умеет:</b><ul>${NVP.competence.skills.map(s => `<li>${esc(s)}</li>`).join('')}</ul><b>приобретает навыки:</b><ul>${NVP.competence.habits.map(s => `<li>${esc(s)}</li>`).join('')}</ul></td></tr>
      <tr><th>Пререквизиты</th><td>${NVP.prereq.map(p => '«' + p + '»').join(', ')}</td></tr>
      <tr><th>Постреквизиты</th><td>${esc(NVP.postreq)}</td></tr>
      <tr><th>Необходимые средства обучения, оборудование</th><td><ol>${NVP.equipment.map(e => `<li>${esc(e)}</li>`).join('')}</ol></td></tr>
      <tr><th>Контактная информация преподавателя</th><td>${esc(m.author)}<br>тел.: ${m.contacts.phone}<br>e-mail: ${m.contacts.email}</td></tr>
    </table>
    <h3>Распределение часов по семестрам</h3>
    <table class="tbl"><tr><th>Дисциплина</th><th>Всего</th><th>1 сем.</th><th>2 сем.</th><th>3 сем.</th><th>4 сем.</th><th>5–8 сем.</th></tr>
    <tr><td>${m.short}</td><td>${m.hours}</td><td>${m.semesters[1]}</td><td>${m.semesters[2]}</td><td>-</td><td>-</td><td>-</td></tr></table>
    <h2 class="center pb">Содержание рабочей учебной программы</h2>
    ${planTable(theory(), 'Теоретическое обучение')}
    ${planTable(field(), 'Учебно-полевые сборы')}
    <p><b>Всего часов по модулю: 96</b> (теоретических — 36, лабораторно-практических — 36, СРСП — 24, СРС — 12).</p>
    <h2 class="center pb">Самостоятельная работа студентов под руководством педагога</h2>
    <div class="tbl-wrap"><table class="tbl"><tr><th>№</th><th>Результат обучения</th><th>Тема занятия</th><th>Содержание / задание СРСП</th><th>Форма выполнения</th><th>Форма контроля</th><th>Часы</th></tr>
    ${NVP.srsp.map((x, i) => { const t = NVP.topic(x.topic); return `<tr><td>${i + 1}</td><td>${esc(x.result)}</td><td>Тема ${t.code}. ${esc(t.title)}</td><td>${esc(x.task)}</td><td>${esc(x.form)}</td><td>${esc(x.control)}</td><td>${x.h}</td></tr>`; }).join('')}
    <tr class="sec"><td colspan="6">Итого</td><td>${NVP.srsp.reduce((a, x) => a + x.h, 0)}</td></tr></table></div>
    <h3>Основная литература</h3><ol>${NVP.literature.main.map(l => `<li>${esc(l)}</li>`).join('')}</ol>
    <h3>Дополнительная литература</h3><ol>${NVP.literature.extra.map(l => `<li>${esc(l)}</li>`).join('')}</ol>
    <p>Преподаватель ___________ ${esc(m.author)}<br>«____» ____________ 2026 г.</p></div>`;
  };
  NVP.route('/rup', (v) => {
    v.innerHTML = `<div class="row noprint" style="margin-bottom:12px">
      <h1 class="sp" style="margin:0">Рабочая учебная программа</h1>
      <button class="btn" onclick="print()">🖨 Печать / PDF</button>
      <button class="btn ghost" id="toWord">⬇ Word</button>
      <button class="btn ghost" id="toCsv">⬇ CSV плана</button></div>
      <div class="card">${NVP.rupHTML()}</div>`;
    $('#toWord', v).onclick = () => NVP.toWord('РУП_НВП_ТМ-26.doc', 'РУП НВП', NVP.rupHTML());
    $('#toCsv', v).onclick = () => NVP.download('Тематический_план_НВП.csv', NVP.csv([
      ['Блок', '№', 'Раздел', 'Тема', 'Всего', 'Теор.', 'Лаб.-практ.', 'СРСП', 'СРС', 'Тип', 'Результат обучения', 'Критерии'],
      ...NVP.topics.map(t => [t.field ? 'УПС' : 'Теория', t.n, t.s, `Тема ${t.code}. ${t.title}`, t.h, t.t, t.lab, t.srsp, t.srs, t.type, t.outcome, t.criteria])
    ]));
  }, { title: 'Документ РУП' });

  /* ── Список тем ── */
  NVP.route('/topics', (v, q) => {
    v.innerHTML = `<h1>Темы и конспекты</h1>
    <div class="card row noprint">
      <select id="fb"><option value="">Все блоки</option><option value="t">Теория (60 ч)</option><option value="f">Учебно-полевые сборы (36 ч)</option></select>
      <select id="fs"><option value="">Все разделы</option>${Object.entries(NVP.sections).map(([k, s]) => `<option value="${k}">${k}. ${esc(s)}</option>`).join('')}</select>
      <select id="fm"><option value="">Оба семестра</option><option value="1">1 семестр (34 ч)</option><option value="2">2 семестр (62 ч)</option></select>
      <select id="fst"><option value="">Любой статус</option><option value="new">Не изучено</option><option value="read">Изучено</option><option value="srsp">Есть СРСП</option></select>
      <input id="fq" placeholder="Фильтр по названию" style="flex:1;min-width:160px">
    </div><div id="list"></div>`;
    const draw = () => {
      const b = $('#fb', v).value, s = $('#fs', v).value, m = $('#fm', v).value, st = $('#fst', v).value, qq = $('#fq', v).value.toLowerCase();
      const list = NVP.topics.filter(t => (!b || (b === 'f') === t.field) && (!s || t.s == s) && (!m || semOf(t) == m) && (!qq || t.title.toLowerCase().includes(qq))
        && (!st || (st === 'read' ? S.progress[t.id]?.read : st === 'new' ? !S.progress[t.id]?.read : t.srsp)));
      $('#list', v).innerHTML = list.length ? `<div class="grid g3">${list.map(t => {
        const p = S.progress[t.id] || {};
        return `<a class="tile" href="#/topic/${t.id}">
          <div class="row small"><span class="badge ${t.field ? 'warn' : 'info'}">${t.field ? 'УПС' : 'Теория'} · Тема ${t.code}</span><span class="badge">${t.h} ч</span>${t.srsp ? '<span class="badge">СРСП</span>' : ''}<span class="sp"></span>${p.read ? '<span class="badge ok">✓ изучено</span>' : ''}${p.best != null ? `<span class="badge ${p.best >= 75 ? 'ok' : p.best >= 50 ? 'warn' : 'bad'}">${p.best}%</span>` : ''}</div>
          <h3>${esc(t.title)}</h3><p>Раздел ${t.s}. ${esc(NVP.sections[t.s])} · ${semOf(t)} семестр</p></a>`;
      }).join('')}</div>` : '<p class="muted">Ничего не найдено.</p>';
    };
    $$('select,input', v).forEach(e => e.oninput = draw);
    if (q.s) $('#fs', v).value = q.s;
    draw();
  }, { title: 'Темы' });

  /* ── Конспект темы ── */
  NVP.route('/topic/:id', (v, id) => {
    const t = NVP.topic(id); if (!t) return '<div class="card">Тема не найдена</div>';
    const L = NVP.lessons[id];
    const p = S.progress[id] || {};
    const srsp = NVP.srsp.find(x => x.topic === id);
    const list = NVP.topics.filter(x => x.field === t.field);
    const i = list.indexOf(t), prev = list[i - 1], next = list[i + 1];
    const tools = (L?.tools || []).map(k => NVP.trainerList.find(x => x.id === k)).filter(Boolean);
    v.innerHTML = `
    <div class="row noprint small"><a href="#/topics">← Все темы</a><span class="sp"></span>${prev ? `<a href="#/topic/${prev.id}">‹ Тема ${prev.code}</a>` : ''} ${next ? `<a href="#/topic/${next.id}">Тема ${next.code} ›</a>` : ''}</div>
    <div class="card">
      <div class="row small"><span class="badge ${t.field ? 'warn' : 'info'}">${t.field ? 'Учебно-полевые сборы' : 'Теоретическое обучение'}</span><span class="badge">Раздел ${t.s}. ${esc(NVP.sections[t.s])}</span><span class="badge">${semOf(t)} семестр</span></div>
      <h1>Тема ${t.code}. ${esc(t.title)}</h1>
      <table class="tbl small"><tr><th>Всего</th><th>Теория</th><th>Лаб.-практ.</th><th>СРСП</th><th>СРС</th><th>Тип занятия</th></tr><tr><td>${t.h}</td><td>${t.t || '-'}</td><td>${t.lab || '-'}</td><td>${t.srsp || '-'}</td><td>${t.srs || '-'}</td><td>${esc(t.type)}</td></tr></table>
      <p><b>Результат обучения:</b> ${esc(t.outcome)}</p><p><b>Критерии оценки:</b> ${esc(t.criteria)}</p>
      ${L ? `<p><b>Цель занятия:</b> ${esc(L.goal)}</p>` : ''}
    </div>
    ${L ? `<div class="card lesson-body"><h2>📖 Конспект</h2>${L.body}</div>
    <div class="grid g3">
      <div class="card"><h3>🔑 Ключевые положения</h3><ul class="key">${L.key.map(k => `<li>${esc(k)}</li>`).join('')}</ul></div>
      <div class="card"><h3>📘 Глоссарий</h3>${Object.entries(L.terms).map(([a, b]) => `<p><b>${esc(a)}</b> — ${esc(b)}</p>`).join('')}</div>
      <div class="card"><h3>❓ Контрольные вопросы</h3><ol>${L.q.map(k => `<li>${esc(k)}</li>`).join('')}</ol></div>
    </div>
    <div class="card"><h3>🏠 Задание для СРС</h3><p>${esc(L.hw)}</p></div>` :
    `<div class="card lesson-body"><h2>🛠 Методическая карта практического занятия</h2><p>${esc(NVP.fieldNotes[id] || '')}</p>
     <p class="small muted">Занятие проводится на базе воинской части или учебно-материальной базе колледжа. Перед занятием — инструктаж по технике безопасности с записью в журнале.</p></div>`}
    ${srsp ? `<div class="card"><h3>📝 СРСП (${srsp.h} ч)</h3><p><b>Задание:</b> ${esc(srsp.task)}</p><p><b>Форма выполнения:</b> ${esc(srsp.form)} · <b>Контроль:</b> ${esc(srsp.control)}</p><a class="btn ghost sm" href="#/srsp">Перейти к выполнению</a></div>` : ''}
    ${tools.length ? `<div class="card"><h3>🎯 Тренажёры по теме</h3>${tools.map(x => `<a class="chip" href="#/trainer/${x.id}">${x.e} ${esc(x.name)}</a>`).join('')}</div>` : ''}
    <div class="card noprint"><h3>🗒 Мои заметки</h3><textarea id="note" placeholder="Заметки сохраняются автоматически…">${esc(S.notes[id] || '')}</textarea></div>
    <div class="row noprint">
      <button class="btn" id="mark">${p.read ? '✓ Изучено' : 'Отметить как изученное'}</button>
      ${NVP.bank[id] ? `<a class="btn ghost" href="#/test/${id}">✅ Тест по теме (${NVP.bank[id].length})</a>` : ''}
      ${L ? `<button class="btn ghost" id="say">🔊 Прослушать</button>` : ''}
      <button class="btn ghost" onclick="print()">🖨 Печать</button>
      ${NVP.isTeacher() ? `<a class="btn ghost" href="#/plan/${id}">🧾 План занятия</a>` : ''}
    </div>`;
    $('#note', v).oninput = (e) => { S.notes[id] = e.target.value; NVP.save(); };
    $('#mark', v).onclick = () => { const pp = S.progress[id] || (S.progress[id] = {}); pp.read = !pp.read; pp.readTs = Date.now(); NVP.save(); NVP.checkAch(); NVP.render(); };
    const say = $('#say', v);
    if (say) {
      say.onclick = () => {
        if (speechSynthesis.speaking) { speechSynthesis.cancel(); return; }
        const tmp = document.createElement('div'); tmp.innerHTML = L.body; NVP.speak(`Тема ${t.code}. ${t.title}. ${tmp.textContent}`);
      };
      NVP.onLeave(() => window.speechSynthesis && speechSynthesis.cancel());
    }
  }, { title: 'Конспект' });

  /* ── Поиск ── */
  NVP.route('/search', (v, q) => {
    const term = (q.q || '').trim().toLowerCase();
    if (!term) return '<div class="card">Введите запрос в строку поиска.</div>';
    const hl = (s) => esc(s).replace(new RegExp(term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), m => `<mark>${m}</mark>`);
    const strip = (h) => { const d = document.createElement('div'); d.innerHTML = h; return d.textContent; };
    const res = [];
    NVP.topics.forEach(t => {
      const L = NVP.lessons[t.id];
      const text = [t.title, t.outcome, t.criteria, L ? strip(L.body) : NVP.fieldNotes[t.id] || '', L ? Object.entries(L.terms).flat().join(' ') : ''].join(' \u2022 ');
      const idx = text.toLowerCase().indexOf(term);
      if (idx >= 0) res.push({ t, snip: text.slice(Math.max(0, idx - 80), idx + 140) });
    });
    const tr = NVP.trainerList.filter(x => (x.name + x.d).toLowerCase().includes(term));
    v.innerHTML = `<h1>Поиск: «${esc(q.q)}»</h1><p class="muted">Найдено: ${res.length + tr.length}</p>
      ${tr.map(x => `<a class="tile" style="margin-bottom:8px" href="#/trainer/${x.id}"><b>${x.e} Тренажёр: ${esc(x.name)}</b><p>${esc(x.d)}</p></a>`).join('')}
      ${res.map(r => `<a class="tile" style="margin-bottom:8px" href="#/topic/${r.t.id}"><b>Тема ${r.t.code}. ${hl(r.t.title)}</b><p>…${hl(r.snip)}…</p></a>`).join('')}`;
  }, { title: 'Поиск' });

  /* ── СРСП ── */
  NVP.route('/srsp', (v) => {
    const srsTopics = theory().filter(t => t.srs);
    v.innerHTML = `<h1>СРСП и СРС</h1>
    <div class="tabs"><button class="on" data-t="a">СРСП (24 ч)</button><button data-t="b">СРС (12 ч)</button></div>
    <div id="pa">${NVP.srsp.map((x, i) => {
      const t = NVP.topic(x.topic), r = S.srsp[x.topic] || {};
      return `<div class="card"><div class="row"><b class="sp">${i + 1}. Тема ${t.code}. ${esc(t.title)}</b><span class="badge">${x.h} ч</span>${r.done ? '<span class="badge ok">сдано</span>' : '<span class="badge">не сдано</span>'}${r.mark ? `<span class="badge info">оценка: ${r.mark}</span>` : ''}</div>
      <p><b>Результат:</b> ${esc(x.result)}</p><p><b>Задание:</b> ${esc(x.task)}</p><p class="small"><b>Форма:</b> ${esc(x.form)} · <b>Контроль:</b> ${esc(x.control)}</p>
      <textarea data-k="${x.topic}" placeholder="Ответ / конспект / ссылка на файл…">${esc(r.text || '')}</textarea>
      <div class="row" style="margin-top:6px"><button class="btn sm" data-done="${x.topic}">${r.done ? 'Отменить сдачу' : 'Отметить выполненным'}</button><a class="btn ghost sm" href="#/topic/${x.topic}">Конспект темы</a>
      ${NVP.isTeacher() ? `<span class="sp"></span><label class="small">Оценка преподавателя: <select data-mark="${x.topic}"><option value="">—</option>${[5, 4, 3, 2].map(m => `<option ${r.mark == m ? 'selected' : ''}>${m}</option>`).join('')}</select></label>` : ''}</div></div>`;
    }).join('')}</div>
    <div id="pb" hidden>${srsTopics.map(t => `<div class="card"><div class="row"><b class="sp">Тема ${t.code}. ${esc(t.title)}</b><span class="badge">${t.srs} ч</span></div><p>${esc(NVP.lessons[t.id]?.hw || '')}</p></div>`).join('')}
    <p class="muted small">Итого СРС: ${srsTopics.reduce((a, t) => a + t.srs, 0)} ч.</p></div>`;
    $$('.tabs button', v).forEach(b => b.onclick = () => { $$('.tabs button', v).forEach(x => x.classList.toggle('on', x === b)); $('#pa', v).hidden = b.dataset.t !== 'a'; $('#pb', v).hidden = b.dataset.t !== 'b'; });
    $$('textarea[data-k]', v).forEach(ta => ta.oninput = () => { const r = S.srsp[ta.dataset.k] || (S.srsp[ta.dataset.k] = {}); r.text = ta.value; NVP.save(); });
    $$('[data-done]', v).forEach(b => b.onclick = () => { const r = S.srsp[b.dataset.done] || (S.srsp[b.dataset.done] = {}); r.done = !r.done; r.ts = Date.now(); NVP.save(); NVP.checkAch(); NVP.render(); });
    $$('[data-mark]', v).forEach(s => s.onchange = () => { const r = S.srsp[s.dataset.mark] || (S.srsp[s.dataset.mark] = {}); r.mark = s.value; NVP.save(); });
  }, { title: 'СРСП' });

  /* ── Достижения ── */
  NVP.checkAch = () => {
    NVP.achievements.forEach(a => {
      if (!S.ach[a.id] && a.test(S)) { S.ach[a.id] = Date.now(); NVP.save(); NVP.toast(`${a.e} Достижение: ${a.name}`, 'ok'); }
    });
  };

  /* ── Прогресс ── */
  NVP.route('/progress', (v) => {
    const st = NVP.stats();
    const testRes = S.results.filter(r => r.kind === 'test');
    const avg = testRes.length ? Math.round(testRes.reduce((a, r) => a + r.pct, 0) / testRes.length) : 0;
    const bySec = Object.keys(NVP.sections).map(s => {
      const ts = theory().filter(t => t.s == s);
      const done = ts.filter(t => S.progress[t.id]?.read).length;
      return `<tr><td>${s}. ${esc(NVP.sections[s])}</td><td>${done}/${ts.length}</td><td style="width:40%"><div class="progress"><i style="width:${ts.length ? done / ts.length * 100 : 0}%"></i></div></td></tr>`;
    }).join('');
    v.innerHTML = `<h1>Мой прогресс</h1>
    <div class="card row"><div class="ring" style="--p:${st.total}" data-v="${st.total}%"></div><div class="sp">
      <h2 style="margin:0">${esc(S.profile.name || 'Студент')}</h2><p class="muted">${esc(S.profile.group)} · ${esc(NVP.meta.qualification)}</p>
      <p>Средний результат тестов: <b>${avg}%</b> (${testRes.length} попыток) · оценка: <b>${testRes.length ? NVP.markOf(avg).mark : '—'}</b></p></div>
      <div class="row noprint"><button class="btn" id="rep">📤 Отчёт для преподавателя</button><button class="btn ghost" id="cert">🏅 Сертификат</button></div></div>
    <div class="card"><h3>По разделам</h3><table class="tbl">${bySec}</table></div>
    <div class="card"><h3>Достижения (${Object.keys(S.ach).length}/${NVP.achievements.length})</h3><div class="grid">${NVP.achievements.map(a => `<div class="ach ${S.ach[a.id] ? '' : 'off'}"><span class="e">${a.e}</span><div><b>${a.name}</b><div class="small muted">${a.d}</div></div></div>`).join('')}</div></div>
    <div class="card"><h3>История попыток</h3>${S.results.length ? `<div class="tbl-wrap"><table class="tbl"><tr><th>Дата</th><th>Вид</th><th>Что</th><th>Результат</th><th>Оценка</th></tr>${S.results.slice(0, 60).map(r => `<tr><td>${new Date(r.ts).toLocaleString('ru-RU')}</td><td>${{ test: 'Тест', trainer: 'Тренажёр', exam: 'Экзамен' }[r.kind] || r.kind}</td><td>${esc(r.label || r.id)}</td><td>${r.score}/${r.max} (${r.pct}%)</td><td>${r.mark || NVP.markOf(r.pct).mark}</td></tr>`).join('')}</table></div>` : '<p class="muted">Пока пусто.</p>'}</div>`;
    $('#rep', v).onclick = () => {
      const rep = { v: 1, name: S.profile.name, group: S.profile.group, ts: Date.now(), progress: S.progress, srsp: Object.fromEntries(Object.entries(S.srsp).map(([k, x]) => [k, { done: x.done }])), results: S.results.slice(0, 200).map(({ ts, kind, id, pct, mark }) => ({ ts, kind, id, pct, mark })), norms: S.norms };
      const code = btoa(unescape(encodeURIComponent(JSON.stringify(rep))));
      const m = NVP.modal(`<h3>Отчёт для преподавателя</h3><p class="small">Скопируйте код и отправьте преподавателю (почта, мессенджер) или скачайте файл. Преподаватель импортирует его в «Журнал».</p><textarea readonly style="min-height:140px">${code}</textarea><div class="row"><button class="btn" id="cp">Копировать</button><button class="btn ghost" id="dl">Скачать файл</button></div>`);
      $('#cp', m.el).onclick = () => navigator.clipboard.writeText(code).then(() => NVP.toast('Скопировано', 'ok'));
      $('#dl', m.el).onclick = () => NVP.download(`отчёт_${(S.profile.name || 'студент').replace(/\s+/g, '_')}.nvp`, code);
    };
    $('#cert', v).onclick = () => {
      if (st.total < 70) return NVP.toast('Сертификат доступен при общем прогрессе от 70%', 'bad');
      const m = NVP.modal(`<div class="cert"><div style="font-size:3rem">🏅</div><h2>СЕРТИФИКАТ</h2><p>подтверждает, что</p><h1>${esc(S.profile.name || 'Студент')}</h1><p>группа ${esc(S.profile.group)}</p><p>освоил(а) электронный курс<br><b>«${esc(NVP.meta.module)}»</b> (${NVP.meta.hours} ч)<br>с общим результатом <b>${st.total}%</b></p><p class="small">${esc(NVP.meta.college)}<br>${NVP.fmtDate(Date.now())}</p></div><div class="row noprint" style="margin-top:10px"><button class="btn" onclick="print()">Печать</button></div>`, { wide: true });
    };
  }, { title: 'Прогресс' });

  /* ── Настройки ── */
  NVP.route('/settings', (v) => {
    const sc = NVP.scale(), nr = NVP.norms();
    v.innerHTML = `<h1>Настройки</h1>
    <div class="card"><h3>Профиль</h3><div class="row"><input id="sn" value="${esc(S.profile.name)}" placeholder="Фамилия Имя" style="flex:1"><select id="sg">${NVP.meta.groups.map(g => `<option ${g === S.profile.group ? 'selected' : ''}>${g}</option>`).join('')}</select>
    <select id="sr"><option value="student">Студент</option><option value="teacher" ${NVP.isTeacher() ? 'selected' : ''}>Преподаватель</option></select><button class="btn" id="ss">Сохранить</button></div>
    <label class="small">PIN для режима преподавателя (необязательно): <input id="pin" type="password" value="${esc(S.settings.pin)}" style="width:120px"></label></div>
    <div class="card"><h3>Интерфейс</h3><div class="row"><label>Тема: <select id="th"><option value="auto">Системная</option><option value="light">Светлая</option><option value="dark">Тёмная</option></select></label>
    <label>Размер шрифта: <input id="fs" type="range" min="0.85" max="1.3" step="0.05" value="${S.settings.fontScale || 1}"></label></div></div>
    <div class="card"><h3>Шкала оценивания (% → оценка)</h3><div class="row">${sc.map((x, i) => `<label>«${x.mark}» от <input data-sc="${i}" type="number" min="0" max="100" value="${x.min}" style="width:70px">%</label>`).join('')}</div></div>
    <div class="card"><h3>Нормативы</h3><p class="small muted">Значения ориентировочные; уточните по Сборнику нормативов ВС РК.</p><table class="tbl"><tr><th>Норматив</th><th>«5»</th><th>«4»</th><th>«3»</th></tr>${nr.map((n, i) => `<tr><td>${esc(n.name)} (${n.unit})</td>${['e', 'g', 's'].map(k => `<td><input data-nr="${i}" data-k="${k}" type="number" value="${n[k]}" style="width:80px"></td>`).join('')}</tr>`).join('')}</table>
    <div class="row" style="margin-top:8px"><button class="btn" id="saveScale">Сохранить шкалу и нормативы</button><button class="btn ghost" id="resetScale">По умолчанию</button></div></div>
    <div class="card"><h3>Данные</h3><p class="small muted">Все данные (прогресс, журнал, КТП) хранятся в браузере этого устройства. Делайте резервные копии.</p>
    <div class="row"><button class="btn" id="bk">⬇ Резервная копия</button><button class="btn ghost" id="rs">⬆ Восстановить</button><button class="btn bad" id="rst">Сбросить всё</button></div></div>`;
    $('#th', v).value = S.settings.theme;
    $('#ss', v).onclick = () => { S.profile.name = $('#sn', v).value.trim(); S.profile.group = $('#sg', v).value; S.settings.pin = $('#pin', v).value; NVP.setRole($('#sr', v).value); NVP.save(); NVP.toast('Сохранено', 'ok'); };
    $('#th', v).onchange = (e) => { S.settings.theme = e.target.value; NVP.applyTheme(); NVP.save(); };
    $('#fs', v).oninput = (e) => { S.settings.fontScale = +e.target.value; NVP.applyTheme(); NVP.save(); };
    $('#saveScale', v).onclick = () => {
      S.settings.scale = sc.map((x, i) => ({ ...x, min: +$(`[data-sc="${i}"]`, v).value })).sort((a, b) => b.min - a.min);
      S.settings.normatives = nr.map((n, i) => ({ ...n, e: +$(`[data-nr="${i}"][data-k=e]`, v).value, g: +$(`[data-nr="${i}"][data-k=g]`, v).value, s: +$(`[data-nr="${i}"][data-k=s]`, v).value }));
      NVP.save(); NVP.toast('Сохранено', 'ok');
    };
    $('#resetScale', v).onclick = () => { S.settings.scale = null; S.settings.normatives = null; NVP.save(); NVP.render(); };
    $('#bk', v).onclick = () => NVP.download(`nvp_backup_${new Date().toISOString().slice(0, 10)}.json`, NVP.exportState(), 'application/json');
    $('#rs', v).onclick = async () => { const t = await NVP.readFile('.json'); try { NVP.importState(t); } catch (e) { NVP.toast('Неверный файл', 'bad'); } };
    $('#rst', v).onclick = () => { if (confirm('Удалить все данные на этом устройстве?')) NVP.reset(); };
  }, { title: 'Настройки' });

  /* ── О программе ── */
  NVP.route('/about', () => `<h1>О программе</h1>
  <div class="card"><p>Электронная рабочая учебная программа по модулю <b>«${esc(NVP.meta.module)}»</b> для специальности ${esc(NVP.meta.specialty)}, групп ${NVP.meta.groups.join(', ')}.</p>
  <p>Разработчик РУП: ${esc(NVP.meta.author)}. Контакты: ${NVP.meta.contacts.phone}, ${NVP.meta.contacts.email}.</p>
  <h3>Возможности</h3><ul>
  <li>Полный текст РУП с экспортом в Word, CSV и печатью в PDF</li>
  <li>Конспекты 30 тем теории и методические карты 21 занятия учебно-полевых сборов</li>
  <li>Тесты по темам, тест по разделу, итоговый экзамен с таймером, работа над ошибками</li>
  <li>${NVP.trainerList.length} тренажёров: разборка АК-74, формула тысячной, компас, тир, дорожные знаки, ПДД, первая помощь, ЧС, сигналы ГЗ, строевые команды, робот, тормозной путь, нормативы</li>
  <li>Интервальное повторение терминов (карточки Лейтнера)</li>
  <li>Режим преподавателя: электронный журнал, импорт отчётов студентов, генератор КТП, аналитика, планы занятий</li>
  <li>Работа офлайн (PWA) — можно установить на телефон</li></ul>
  <h3>Как пользоваться</h3><ol><li>Студент: укажите ФИО и группу на главной, изучайте темы по порядку, проходите тесты и тренажёры, сдавайте СРСП, отправляйте отчёт преподавателю из раздела «Мой прогресс».</li>
  <li>Преподаватель: переключите роль, заполните список группы в «Журнале», сформируйте КТП, импортируйте отчёты студентов.</li></ol>
  <p class="small muted">Данные хранятся локально в браузере. Справочные значения нормативов и ТТХ — по учебникам НВТП (2019) и подлежат уточнению по действующим документам.</p></div>`, { title: 'О программе' });
})();
