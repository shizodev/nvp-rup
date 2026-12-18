/* Тренажёры «Дорожные знаки» (SVG-генератор знаков) и «Билеты ПДД». */
(function () {
  const { esc, $, $$ } = NVP;
  const T = (txt, size = 34, color = '#000', y = 0) => `<text x="50" y="${58 + y}" font-size="${size}" text-anchor="middle" font-family="Arial" font-weight="700" fill="${color}">${txt}</text>`;
  const shapes = {
    warn: (c) => `<path d="M50 6 L95 88 L5 88 Z" fill="#fff" stroke="#d32f2f" stroke-width="8" stroke-linejoin="round"/><g transform="translate(0,10) scale(1)">${c}</g>`,
    ban: (c) => `<circle cx="50" cy="50" r="44" fill="#fff" stroke="#d32f2f" stroke-width="10"/>${c}`,
    must: (c) => `<circle cx="50" cy="50" r="46" fill="#1565c0"/>${c}`,
    info: (c) => `<rect x="5" y="5" width="90" height="90" rx="8" fill="#1565c0"/>${c}`,
    serv: (c) => `<rect x="10" y="5" width="80" height="90" rx="6" fill="#1565c0"/><rect x="20" y="18" width="60" height="55" fill="#fff"/>${c}`
  };
  /* [название, группа, svg] */
  NVP.signsList = [
    ['Пешеходный переход (предупреждающий)', 'Предупреждающие', shapes.warn(T('🚶', 34, '#000', 6))],
    ['Дети', 'Предупреждающие', shapes.warn(T('👫', 32, '#000', 6))],
    ['Скользкая дорога', 'Предупреждающие', shapes.warn(T('🚗', 22, '#000', 0) + '<path d="M32 78 q6 -8 12 0 t12 0 t12 0" stroke="#000" stroke-width="3" fill="none"/>')],
    ['Опасный поворот направо', 'Предупреждающие', shapes.warn('<path d="M42 82 L42 55 Q42 45 52 45 L60 45" stroke="#000" stroke-width="7" fill="none"/><path d="M58 36 L70 45 L58 54 Z" fill="#000"/>')],
    ['Светофорное регулирование', 'Предупреждающие', shapes.warn('<rect x="42" y="38" width="16" height="44" rx="4" fill="#222"/><circle cx="50" cy="46" r="4.5" fill="#e53935"/><circle cx="50" cy="60" r="4.5" fill="#fdd835"/><circle cx="50" cy="74" r="4.5" fill="#43a047"/>')],
    ['Пересечение равнозначных дорог', 'Предупреждающие', shapes.warn('<path d="M36 50 L64 82 M64 50 L36 82" stroke="#000" stroke-width="7"/>')],
    ['Дорожные работы', 'Предупреждающие', shapes.warn(T('⛏', 30, '#000', 6))],
    ['Железнодорожный переезд без шлагбаума', 'Предупреждающие', shapes.warn(T('🚂', 30, '#000', 6))],
    ['Дикие животные', 'Предупреждающие', shapes.warn(T('🦌', 30, '#000', 6))],
    ['Неровная дорога', 'Предупреждающие', shapes.warn('<path d="M24 78 Q34 58 44 78 Q54 58 64 78 Q70 66 76 78" stroke="#000" stroke-width="6" fill="none"/>')],
    ['Главная дорога', 'Приоритета', '<rect x="18" y="18" width="64" height="64" transform="rotate(45 50 50)" fill="#fff" stroke="#333" stroke-width="2"/><rect x="28" y="28" width="44" height="44" transform="rotate(45 50 50)" fill="#fdd835"/>'],
    ['Конец главной дороги', 'Приоритета', '<rect x="18" y="18" width="64" height="64" transform="rotate(45 50 50)" fill="#fff" stroke="#333" stroke-width="2"/><rect x="28" y="28" width="44" height="44" transform="rotate(45 50 50)" fill="#fdd835"/><path d="M22 78 L78 22" stroke="#333" stroke-width="5"/><path d="M28 84 L84 28 M16 72 L72 16" stroke="#333" stroke-width="2"/>'],
    ['Уступите дорогу', 'Приоритета', '<path d="M50 92 L95 12 L5 12 Z" fill="#fff" stroke="#d32f2f" stroke-width="8" stroke-linejoin="round"/>'],
    ['Движение без остановки запрещено', 'Приоритета', '<path d="M30 4 L70 4 L96 30 L96 70 L70 96 L30 96 L4 70 L4 30 Z" fill="#d32f2f" stroke="#fff" stroke-width="3"/>' + T('STOP', 24, '#fff', 0)],
    ['Въезд запрещён', 'Запрещающие', '<circle cx="50" cy="50" r="46" fill="#d32f2f"/><rect x="18" y="42" width="64" height="16" fill="#fff"/>'],
    ['Движение запрещено', 'Запрещающие', shapes.ban('')],
    ['Обгон запрещён', 'Запрещающие', shapes.ban(T('🚘', 22, '#d32f2f', -2).replace('x="50"', 'x="38"') + T('🚘', 22, '#000', -2).replace('x="50"', 'x="62"'))],
    ['Ограничение максимальной скорости 60 км/ч', 'Запрещающие', shapes.ban(T('60', 38, '#000', 4))],
    ['Ограничение максимальной скорости 20 км/ч', 'Запрещающие', shapes.ban(T('20', 38, '#000', 4))],
    ['Остановка запрещена', 'Запрещающие', '<circle cx="50" cy="50" r="44" fill="#1565c0" stroke="#d32f2f" stroke-width="9"/><path d="M20 20 L80 80 M80 20 L20 80" stroke="#d32f2f" stroke-width="8"/>'],
    ['Стоянка запрещена', 'Запрещающие', '<circle cx="50" cy="50" r="44" fill="#1565c0" stroke="#d32f2f" stroke-width="9"/><path d="M80 20 L20 80" stroke="#d32f2f" stroke-width="8"/>'],
    ['Поворот налево запрещён', 'Запрещающие', shapes.ban('<path d="M58 78 L58 48 Q58 40 50 40 L38 40" stroke="#000" stroke-width="7" fill="none"/><path d="M40 30 L28 40 L40 50 Z" fill="#000"/><path d="M22 22 L78 78" stroke="#d32f2f" stroke-width="7"/>')],
    ['Подача звукового сигнала запрещена', 'Запрещающие', shapes.ban(T('📯', 30, '#000', 2) + '<path d="M22 22 L78 78" stroke="#d32f2f" stroke-width="7"/>')],
    ['Движение прямо', 'Предписывающие', shapes.must('<path d="M50 82 L50 30" stroke="#fff" stroke-width="10"/><path d="M34 36 L50 16 L66 36 Z" fill="#fff"/>')],
    ['Движение направо', 'Предписывающие', shapes.must('<path d="M40 80 L40 52 Q40 44 48 44 L62 44" stroke="#fff" stroke-width="10" fill="none"/><path d="M60 28 L80 44 L60 60 Z" fill="#fff"/>')],
    ['Круговое движение', 'Предписывающие', shapes.must(T('↻', 52, '#fff', 8))],
    ['Пешеходная дорожка', 'Предписывающие', shapes.must(T('🚶', 40, '#fff', 6))],
    ['Велосипедная дорожка', 'Предписывающие', shapes.must(T('🚲', 38, '#fff', 6))],
    ['Пешеходный переход (информационный)', 'Информационно-указательные', shapes.info('<path d="M50 14 L88 84 L12 84 Z" fill="#fff"/>' + T('🚶', 28, '#000', 14))],
    ['Место стоянки', 'Информационно-указательные', shapes.info(T('P', 64, '#fff', 14))],
    ['Жилая зона', 'Информационно-указательные', shapes.info(T('🏘', 44, '#fff', 8))],
    ['Тупик', 'Информационно-указательные', shapes.info('<path d="M50 85 L50 34" stroke="#fff" stroke-width="12"/><rect x="34" y="20" width="32" height="16" fill="#d32f2f"/>')],
    ['Дорога с односторонним движением', 'Информационно-указательные', shapes.info('<path d="M50 85 L50 34" stroke="#fff" stroke-width="12"/><path d="M30 40 L50 14 L70 40 Z" fill="#fff"/>')],
    ['Пункт первой медицинской помощи', 'Сервиса', shapes.serv('<path d="M50 26 L50 66 M30 46 L70 46" stroke="#d32f2f" stroke-width="12"/>')],
    ['Автозаправочная станция', 'Сервиса', shapes.serv(T('⛽', 38, '#000', -4))],
    ['Техническое обслуживание автомобилей', 'Сервиса', shapes.serv(T('🔧', 36, '#000', -4))],
    ['Телефон', 'Сервиса', shapes.serv(T('☎', 40, '#000', -4))]
  ];
  NVP.signSVG = (svg, cls = 'sign') => `<svg class="${cls}" viewBox="0 0 100 100">${svg}</svg>`;

  NVP.route('/trainer/signs', (v) => {
    const L = NVP.signsList;
    let tab = 'quiz';
    const draw = () => {
      v.innerHTML = `<div class="row small"><a href="#/trainers">← Тренажёры</a></div><h1>🚦 Дорожные знаки</h1>
      <div class="tabs"><button data-t="quiz" class="${tab === 'quiz' ? 'on' : ''}">Тренировка</button><button data-t="group" class="${tab === 'group' ? 'on' : ''}">Определи группу</button><button data-t="ref" class="${tab === 'ref' ? 'on' : ''}">Справочник</button></div><div class="card" id="z"></div>`;
      $$('[data-t]', v).forEach(b => b.onclick = () => { tab = b.dataset.t; draw(); });
      const z = $('#z', v);
      if (tab === 'ref') {
        const groups = [...new Set(L.map(s => s[1]))];
        z.innerHTML = groups.map(g => `<h3>${g}</h3><div class="signs-grid">${L.filter(s => s[1] === g).map(s => `<div style="width:130px;text-align:center">${NVP.signSVG(s[2])}<div class="small">${esc(s[0])}</div></div>`).join('')}</div>`).join('');
        return;
      }
      const N = 20, qs = NVP.shuffle(L).slice(0, N); let i = 0, ok = 0;
      const groups = [...new Set(L.map(s => s[1]))];
      const ask = () => {
        if (i >= qs.length) { const pct = NVP.logResult('trainer', tab === 'quiz' ? 'signs' : 'signs-group', ok, qs.length, { label: tab === 'quiz' ? 'Дорожные знаки' : 'Группы знаков' }); z.innerHTML = `<h2>Результат: ${ok}/${qs.length} (${pct}%) · оценка ${NVP.markOf(pct).mark}</h2><button class="btn" id="r">Ещё раз</button>`; $('#r', z).onclick = draw; return; }
        const s = qs[i];
        const opts = tab === 'quiz' ? NVP.shuffle([s[0], ...NVP.shuffle(L.filter(x => x !== s)).slice(0, 3).map(x => x[0])]) : NVP.shuffle(groups).slice(0, 4).concat(groups.includes(s[1]) ? [] : []).filter((x, k, a) => a.indexOf(x) === k);
        if (tab === 'group' && !opts.includes(s[1])) opts[0] = s[1];
        z.innerHTML = `<div class="muted small">Знак ${i + 1} из ${qs.length} · верно: ${ok}</div><div style="text-align:center">${NVP.signSVG(s[2], 'sign" style="width:170px;height:170px')}</div><h3 style="text-align:center">${tab === 'quiz' ? 'Как называется этот знак?' : 'К какой группе относится знак?'}</h3>${NVP.shuffle(opts).map(o => `<button class="opt" data-o="${esc(o)}">${esc(o)}</button>`).join('')}`;
        $$('[data-o]', z).forEach(b => b.onclick = () => {
          const right = b.dataset.o === (tab === 'quiz' ? s[0] : s[1]); if (right) ok++;
          b.classList.add(right ? 'right' : 'wrong');
          if (!right) $$('[data-o]', z).find(x => x.dataset.o === (tab === 'quiz' ? s[0] : s[1]))?.classList.add('right');
          setTimeout(() => { i++; ask(); }, right ? 500 : 1300);
        });
      };
      ask();
    };
    draw();
  }, { title: 'Дорожные знаки' });

  /* ── Билеты ПДД: ситуационные вопросы + вопросы из тем 9.x ── */
  NVP.pddExtra = [
    ['Вы подъезжаете к нерегулируемому пешеходному переходу, на который вступил пешеход. Ваши действия?', ['Уступить дорогу пешеходу', 'Проехать, подав звуковой сигнал', 'Объехать пешехода', 'Ускориться'], 0],
    ['На перекрёстке равнозначных дорог вы обязаны уступить дорогу ТС, приближающимся:', ['Справа', 'Слева', 'Сзади', 'Никому'], 0],
    ['Разрешается ли водителю пользоваться телефоном во время движения?', ['Только с устройством hands-free', 'Да, всегда', 'Только на светофоре', 'Только в населённом пункте'], 0],
    ['Ремнями безопасности обязаны пристёгиваться:', ['Водитель и все пассажиры', 'Только водитель', 'Только пассажир спереди', 'Только на трассе'], 0],
    ['Детей до какого возраста перевозят в детском удерживающем устройстве?', ['До 12 лет (или роста 150 см)', 'До 3 лет', 'До 7 лет', 'До 16 лет'], 0],
    ['При остановке на проезжей части в тёмное время при вынужденной остановке необходимо:', ['Включить аварийную сигнализацию и выставить знак аварийной остановки', 'Ничего не делать', 'Включить дальний свет', 'Подавать звуковые сигналы'], 0],
    ['Знак аварийной остановки вне населённого пункта выставляется на расстоянии не менее:', ['30 м', '5 м', '15 м', '100 м'], 0],
    ['Обгон запрещён:', ['На пешеходных переходах и регулируемых перекрёстках', 'На прямых участках дороги', 'На автомагистрали', 'Днём'], 0],
    ['Водитель, впервые получивший права (стаж до 2 лет), может двигаться со скоростью не более:', ['70 км/ч', '90 км/ч', '110 км/ч', '50 км/ч'], 0],
    ['Пешеход в тёмное время вне населённого пункта обязан:', ['Иметь световозвращающие элементы', 'Идти по середине дороги', 'Идти попутно движению ТС по правой обочине', 'Включить фонарик в телефоне'], 0],
    ['Как обозначается буксируемое на гибкой сцепке ТС?', ['Включённой аварийной сигнализацией', 'Флажком', 'Не обозначается', 'Звуковым сигналом'], 0],
    ['Минимальная длина гибкой сцепки при буксировке:', ['4–6 м', '1 м', '10 м', '20 м'], 0]
  ];
  NVP.route('/trainer/pdd', (v) => {
    const items = [
      ...['t9.1', 't9.2', 't9.3', 't9.4'].flatMap(tid => NVP.bank[tid].map((q, i) => ({ tid, i, key: tid + '|' + i, q }))),
      ...NVP.pddExtra.map((q, i) => ({ tid: 't9.1', i, key: 'pdd|' + i, q }))
    ];
    v.innerHTML = '<div class="row small"><a href="#/trainers">← Тренажёры</a></div>';
    const box = document.createElement('div'); v.appendChild(box);
    NVP.runTest(box, { title: 'Билет ПДД (20 вопросов, 20 минут)', items: NVP.shuffle(items).slice(0, 20), kind: 'trainer', id: 'pdd', time: 1200, label: 'Билет ПДД' });
  }, { title: 'Билеты ПДД' });
})();
