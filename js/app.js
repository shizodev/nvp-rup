/* Инициализация: реестр тренажёров, роль, тема, PWA. */
(function () {
  const { esc, $ } = NVP;
  const S = NVP.state;

  NVP.trainerList = [
    { id: 'ak', e: '🔧', name: 'Разборка и сборка АК-74', d: 'Порядок неполной разборки/сборки на время, назначение частей', topic: 't5.7' },
    { id: 'mils', e: '📐', name: 'Формула тысячной', d: 'Задачи на определение дальности, высоты и угла + калькулятор', topic: 't5.5' },
    { id: 'range', e: '🎯', name: 'Тир', d: 'Стрельба по мишени № 8 с колебанием прицела и задержкой дыхания', topic: 't5.10' },
    { id: 'compass', e: '🧭', name: 'Компас и азимут', d: 'Азимут по схеме местности, обратный азимут, ориентирование по Солнцу', topic: 't7.3' },
    { id: 'signals', e: '📢', name: 'Сигналы оповещения ГЗ', d: 'Действия по сигналам «Внимание всем!», «Химическая тревога!» и командам', topic: 't8.1' },
    { id: 'firstaid', e: '⛑', name: 'Первая помощь', d: '8 ситуационных задач: кровотечения, СЛР, ожоги, переломы, ДТП', topic: 't8.5' },
    { id: 'scenarios', e: '🌊', name: 'Чрезвычайные ситуации', d: 'Землетрясение, паводок, пожар, химическая авария, буран, теракт', topic: 't8.6' },
    { id: 'robot', e: '🤖', name: 'Программирование робота', d: '6 уровней: алгоритмы, циклы, маршрут робота-сапёра', topic: 't8.7' },
    { id: 'signs', e: '🚦', name: 'Дорожные знаки', d: `${NVP.signsList.length} знаков: тренировка, группы, справочник`, topic: 't9.2' },
    { id: 'pdd', e: '🚗', name: 'Билеты ПДД', d: '20 вопросов за 20 минут — как на экзамене', topic: 't9.1' },
    { id: 'brake', e: '🛑', name: 'Остановочный путь', d: 'Интерактивный расчёт: скорость, покрытие, время реакции', topic: 't9.4' },
    { id: 'drill', e: '🪖', name: 'Строевые команды', d: 'Действия по командам + голосовой «виртуальный командир»', topic: 't6.6' },
    { id: 'norms', e: '⏱', name: 'Нормативы', d: 'Секундомер с автоматической оценкой и протоколом', topic: 't8.3', href: '#/norms' }
  ];

  NVP.route('/trainers', () => `<h1>Тренажёры</h1><p class="muted">Интерактивная отработка умений из раздела «умеет / приобретает навыки» РУП. Результаты сохраняются в прогрессе.</p>
    <div class="grid g3">${NVP.trainerList.map(t => { const r = S.trainers[t.id]; return `<a class="tile" href="${t.href || '#/trainer/' + t.id}"><div class="row"><span class="ico">${t.e}</span><span class="sp"></span>${r?.best != null ? `<span class="badge ${r.best >= 75 ? 'ok' : 'warn'}">лучший ${r.best}%</span>` : r ? '<span class="badge ok">✓</span>' : ''}</div><h3>${esc(t.name)}</h3><p>${esc(t.d)}</p><p class="small">Тема ${NVP.topic(t.topic).code}</p></a>`; }).join('')}</div>`, { title: 'Тренажёры' });

  /* Роль */
  NVP.setRole = (role) => {
    if (role === 'teacher' && S.settings.pin && S.profile.role !== 'teacher') {
      const p = prompt('PIN преподавателя:');
      if (p !== S.settings.pin) { NVP.toast('Неверный PIN', 'bad'); $('#role').value = S.profile.role; return; }
    }
    S.profile.role = role; NVP.save();
    document.body.classList.toggle('teacher', role === 'teacher');
    $('#role').value = role;
    NVP.render();
  };

  /* Тема */
  NVP.applyTheme = () => {
    const t = S.settings.theme === 'auto' ? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light') : S.settings.theme;
    document.documentElement.dataset.theme = t;
    document.documentElement.style.setProperty('--fs', S.settings.fontScale || 1);
  };

  function init() {
    NVP.applyTheme();
    document.body.classList.toggle('teacher', NVP.isTeacher());
    $('#role').value = S.profile.role;
    $('#role').onchange = (e) => NVP.setRole(e.target.value);
    $('#themeBtn').onclick = () => { const cur = document.documentElement.dataset.theme; S.settings.theme = cur === 'dark' ? 'light' : 'dark'; NVP.applyTheme(); NVP.save(); };
    NVP.render();
    window.addEventListener('beforeunload', NVP.saveNow);
    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => { });
  }
  init();
})();
