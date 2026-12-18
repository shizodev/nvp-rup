/* Тренажёр «Неполная разборка и сборка АК-74»: порядок действий, время, ошибки. */
(function () {
  const { esc, $, $$ } = NVP;
  const DIS = ['Отделить магазин', 'Проверить, нет ли патрона в патроннике', 'Вынуть пенал с принадлежностью', 'Отделить шомпол', 'Отделить крышку ствольной коробки', 'Отделить возвратный механизм', 'Отделить затворную раму с затвором', 'Отделить затвор от затворной рамы', 'Отделить газовую трубку со ствольной накладкой'];
  const AS = ['Присоединить газовую трубку со ствольной накладкой', 'Присоединить затвор к затворной раме', 'Присоединить затворную раму с затвором к ствольной коробке', 'Присоединить возвратный механизм', 'Присоединить крышку ствольной коробки', 'Спустить курок с боевого взвода и поставить на предохранитель', 'Присоединить шомпол', 'Вложить пенал в гнездо приклада', 'Присоединить магазин'];
  const PARTS = [
    ['Ствол со ствольной коробкой', 'Направляет полёт пули; в коробке размещаются части и механизмы автомата.'],
    ['Дульный тормоз-компенсатор', 'Уменьшает энергию отдачи и повышает кучность при стрельбе очередями.'],
    ['Крышка ствольной коробки', 'Предохраняет от загрязнения части и механизмы.'],
    ['Затворная рама с газовым поршнем', 'Приводит в действие затвор и ударно-спусковой механизм.'],
    ['Затвор', 'Досылает патрон в патронник, запирает канал ствола, разбивает капсюль, извлекает гильзу.'],
    ['Возвратный механизм', 'Возвращает затворную раму с затвором в переднее положение.'],
    ['Газовая трубка со ствольной накладкой', 'Направляет движение газового поршня, предохраняет руки от ожогов.'],
    ['Ударно-спусковой механизм', 'Спуск курка с боевого взвода, удар по ударнику, ведение автоматического или одиночного огня, прекращение стрельбы, постановка на предохранитель.'],
    ['Цевьё', 'Для удобства действия и предохранения рук от ожогов.'],
    ['Магазин', 'Для помещения 30 патронов и подачи их в ствольную коробку.'],
    ['Штык-нож', 'Для поражения противника в рукопашном бою; может использоваться как нож, пила, ножницы.']
  ];

  NVP.route('/trainer/ak', (v) => {
    let mode = 'dis';
    const draw = () => {
      v.innerHTML = `<div class="row small noprint"><a href="#/trainers">← Тренажёры</a></div><h1>🔧 Неполная разборка и сборка АК-74</h1>
      <div class="tabs"><button data-m="dis" class="${mode === 'dis' ? 'on' : ''}">Разборка</button><button data-m="as" class="${mode === 'as' ? 'on' : ''}">Сборка</button><button data-m="parts" class="${mode === 'parts' ? 'on' : ''}">Части и назначение</button></div><div id="z"></div>`;
      $$('[data-m]', v).forEach(b => b.onclick = () => { mode = b.dataset.m; draw(); });
      mode === 'parts' ? parts($('#z', v)) : seq($('#z', v), mode === 'dis' ? DIS : AS, mode);
    };
    function parts(z) {
      let q = NVP.shuffle(PARTS).slice(0, 6), i = 0, ok = 0;
      z.innerHTML = `<div class="card"><table class="tbl">${PARTS.map(p => `<tr><th>${esc(p[0])}</th><td>${esc(p[1])}</td></tr>`).join('')}</table></div><div class="card" id="pq"></div>`;
      const ask = () => {
        if (i >= q.length) { const pct = NVP.logResult('trainer', 'ak-parts', ok, q.length, { label: 'АК: назначение частей' }); $('#pq', z).innerHTML = `<h3>Результат: ${ok}/${q.length} (${pct}%)</h3><button class="btn" id="r">Ещё раз</button>`; $('#r', z).onclick = () => parts(z); return; }
        const p = q[i], opts = NVP.shuffle([p, ...NVP.shuffle(PARTS.filter(x => x !== p)).slice(0, 3)]);
        $('#pq', z).innerHTML = `<h3>Самопроверка ${i + 1}/${q.length}: какая часть — «${esc(p[1])}»</h3>${opts.map(o => `<button class="opt" data-n="${esc(o[0])}">${esc(o[0])}</button>`).join('')}`;
        $$('[data-n]', z).forEach(b => b.onclick = () => { const r = b.dataset.n === p[0]; if (r) ok++; b.classList.add(r ? 'right' : 'wrong'); setTimeout(() => { i++; ask(); }, 600); });
      };
      ask();
    }
    function seq(z, steps, m) {
      const n = NVP.norms().find(x => x.id === (m === 'dis' ? 'ak-dis' : 'ak-as'));
      let next = 0, errors = 0, t0 = 0, raf;
      z.innerHTML = `<div class="card"><div class="row"><div class="sp">Нажимайте действия в правильном порядке. Каждая ошибка — +2 с штрафа.<br><span class="small muted">Норматив (реальное оружие): «5» — ${n.e} с, «4» — ${n.g} с, «3» — ${n.s} с.</span></div><div class="timer" id="tm">0.0</div></div></div>
      <div class="grid g3"><div class="stage"><h3>Выполнено</h3><ol id="done" style="text-align:left"></ol></div><div class="stage"><h3>Действия</h3><div class="parts" id="pp">${NVP.shuffle(steps).map(s => `<button class="part" data-s="${esc(s)}">${esc(s)}</button>`).join('')}</div></div></div>`;
      const tick = () => { $('#tm', z).textContent = ((performance.now() - t0) / 1000 + errors * 2).toFixed(1); raf = requestAnimationFrame(tick); };
      NVP.onLeave(() => cancelAnimationFrame(raf));
      $$('.part', z).forEach(b => b.onclick = () => {
        if (!t0) { t0 = performance.now(); tick(); }
        if (b.dataset.s === steps[next]) {
          b.classList.add('done'); $('#done', z).insertAdjacentHTML('beforeend', `<li>${esc(steps[next])}</li>`); next++; NVP.beep(660, .05);
          if (next === steps.length) {
            cancelAnimationFrame(raf);
            const time = (performance.now() - t0) / 1000 + errors * 2;
            const mark = errors === 0 ? 5 : errors === 1 ? 4 : errors <= 3 ? 3 : 2;
            NVP.logResult('trainer', 'ak', steps.length - Math.min(errors, steps.length), steps.length, { label: m === 'dis' ? 'АК: разборка' : 'АК: сборка', mark, time: +time.toFixed(1) });
            z.insertAdjacentHTML('afterbegin', `<div class="card" style="text-align:center"><h2>${mark >= 4 ? '✅' : '⚠️'} Оценка: ${mark}</h2><p>Время: ${time.toFixed(1)} с · ошибок: ${errors}</p><button class="btn" id="r">Повторить</button></div>`);
            $('#r', z).onclick = () => seq(z, steps, m);
          }
        } else { errors++; b.classList.remove('err'); void b.offsetWidth; b.classList.add('err'); NVP.beep(200, .15); }
      });
    }
    draw();
  }, { title: 'Разборка АК-74' });
})();
