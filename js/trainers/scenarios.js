/* Ситуационные тренажёры: первая помощь, ЧС, сигналы ГЗ, строевые команды. */
(function () {
  const { esc, $, $$ } = NVP;

  function scenarioTrainer(v, { id, title, icon, list, label }) {
    v.innerHTML = `<div class="row small"><a href="#/trainers">← Тренажёры</a></div><h1>${icon} ${title}</h1><div class="grid g3" id="lst"></div><div id="z"></div>`;
    const best = NVP.state.trainers[id]?.best;
    $('#lst', v).innerHTML = list.map((s, i) => `<button class="tile" data-i="${i}" style="text-align:left;cursor:pointer"><h3>${esc(s.title)}</h3><p>${s.steps.length} шаг(ов)</p></button>`).join('') +
      `<button class="tile" data-i="all" style="text-align:left;cursor:pointer;border-color:var(--acc)"><h3>▶ Все ситуации подряд</h3><p>Зачётный режим${best != null ? ` · лучший: ${best}%` : ''}</p></button>`;
    $$('[data-i]', v).forEach(b => b.onclick = () => run(b.dataset.i === 'all' ? list : [list[+b.dataset.i]], b.dataset.i === 'all'));
    function run(scen, full) {
      $('#lst', v).hidden = true;
      const steps = scen.flatMap(s => s.steps.map((st, k) => ({ ...st, sc: s.title, k })));
      let i = 0, ok = 0;
      const z = $('#z', v);
      const ask = () => {
        if (i >= steps.length) {
          const pct = full ? NVP.logResult('trainer', id, ok, steps.length, { label }) : Math.round(ok / steps.length * 100);
          z.innerHTML = `<div class="card" style="text-align:center"><h2>Результат: ${ok}/${steps.length} (${pct}%)</h2>${full ? `<p>Оценка: ${NVP.markOf(pct).mark}</p>` : ''}<button class="btn" id="back">К списку ситуаций</button></div>`;
          $('#back', z).onclick = () => NVP.render(); return;
        }
        const s = steps[i];
        z.innerHTML = `<div class="card"><div class="muted small">${esc(s.sc)} · шаг ${s.k + 1} · ${i + 1}/${steps.length}</div><h3>${esc(s.t)}</h3>${NVP.shuffle(s.o.map((o, k) => ({ o, k }))).map(x => `<button class="opt" data-k="${x.k}">${esc(x.o[0])}</button>`).join('')}<div id="fb"></div></div>`;
        $$('[data-k]', z).forEach(b => b.onclick = () => {
          const o = s.o[+b.dataset.k]; if (o[1]) ok++;
          $$('[data-k]', z).forEach(x => { x.disabled = true; if (s.o[+x.dataset.k][1]) x.classList.add('right'); });
          if (!o[1]) b.classList.add('wrong');
          $('#fb', z).innerHTML = `<p class="badge ${o[1] ? 'ok' : 'bad'}" style="white-space:normal">${esc(o[2])}</p><div><button class="btn" id="nx">Далее →</button></div>`;
          $('#nx', z).onclick = () => { i++; ask(); };
        });
      };
      ask();
    }
  }

  NVP.route('/trainer/firstaid', (v) => scenarioTrainer(v, { id: 'firstaid', title: 'Первая помощь: ситуационные задачи', icon: '⛑', list: NVP.firstAid, label: 'Первая помощь' }), { title: 'Первая помощь' });
  NVP.route('/trainer/scenarios', (v) => scenarioTrainer(v, { id: 'scenarios', title: 'Действия в чрезвычайных ситуациях', icon: '🌊', list: NVP.emergencies, label: 'Чрезвычайные ситуации' }), { title: 'ЧС' });

  /* Сигналы ГЗ и команды */
  NVP.route('/trainer/signals', (v) => {
    const L = NVP.signals; let i = 0, ok = 0; const qs = NVP.shuffle(L);
    v.innerHTML = `<div class="row small"><a href="#/trainers">← Тренажёры</a></div><h1>📢 Сигналы оповещения и команды</h1>
    <div class="card"><details><summary><b>Справочник сигналов</b></summary><table class="tbl" style="margin-top:8px">${L.map(s => `<tr><th>${esc(s.s)}</th><td>${esc(s.d)}</td></tr>`).join('')}</table></details></div><div class="card" id="z"></div>`;
    const z = $('#z', v);
    const ask = () => {
      if (i >= qs.length) { const pct = NVP.logResult('trainer', 'signals', ok, qs.length, { label: 'Сигналы ГЗ' }); z.innerHTML = `<h2>Результат: ${ok}/${qs.length} (${pct}%)</h2><button class="btn" id="r">Ещё раз</button>`; $('#r', z).onclick = () => NVP.render(); return; }
      const s = qs[i], opts = NVP.shuffle([s, ...NVP.shuffle(L.filter(x => x !== s)).slice(0, 3)]);
      z.innerHTML = `<div class="muted small">${i + 1}/${qs.length}</div><h2>🔊 ${esc(s.s)}</h2><p>Ваши действия?</p>${opts.map((o, k) => `<button class="opt" data-k="${k}">${esc(o.d)}</button>`).join('')}`;
      NVP.speak(s.s.replace(/[«»()]/g, ''));
      $$('[data-k]', z).forEach(b => b.onclick = () => { const r = opts[+b.dataset.k] === s; if (r) ok++; b.classList.add(r ? 'right' : 'wrong'); setTimeout(() => { i++; ask(); }, r ? 600 : 1500); });
    };
    ask();
  }, { title: 'Сигналы ГЗ' });

  NVP.route('/trainer/drill', (v) => {
    const L = NVP.drill;
    let mode = 'quiz';
    const draw = () => {
      v.innerHTML = `<div class="row small"><a href="#/trainers">← Тренажёры</a></div><h1>🪖 Строевые команды</h1>
      <div class="tabs"><button data-m="quiz" class="${mode === 'quiz' ? 'on' : ''}">Что делать по команде?</button><button data-m="cmd" class="${mode === 'cmd' ? 'on' : ''}">Командир (голос)</button><button data-m="ref" class="${mode === 'ref' ? 'on' : ''}">Справочник</button></div><div class="card" id="z"></div>`;
      $$('[data-m]', v).forEach(b => b.onclick = () => { mode = b.dataset.m; draw(); });
      const z = $('#z', v);
      if (mode === 'ref') { z.innerHTML = `<table class="tbl">${L.map(d => `<tr><th>${esc(d[0])}</th><td>${esc(d[1])}</td><td><button class="btn sm ghost" data-say="${esc(d[0])}">🔊</button></td></tr>`).join('')}</table>`; $$('[data-say]', z).forEach(b => b.onclick = () => NVP.speak(b.dataset.say.replace(/[«»()]/g, ''))); return; }
      if (mode === 'cmd') {
        let timer, n = 0;
        z.innerHTML = `<p>Режим для отработки на плацу: платформа подаёт случайные команды голосом с интервалом. Используйте как «виртуального командира» при самостоятельной строевой подготовке.</p>
        <div class="row"><label>Интервал <select id="iv"><option value="4000">4 с</option><option value="6000" selected>6 с</option><option value="9000">9 с</option></select></label><label><input type="checkbox" id="mv"> только команды на месте</label><button class="btn" id="st">▶ Старт</button><button class="btn ghost" id="sp">■ Стоп</button></div>
        <h2 id="cur" style="text-align:center;font-size:2rem;margin:30px 0">—</h2><p class="muted small" style="text-align:center" id="cnt"></p>`;
        const place = ['«Равняйсь!»', '«Смирно!»', '«Вольно!»', '«Заправиться!»', '«Напра-ВО!»', '«Нале-ВО!»', '«Кру-ГОМ!»'];
        const all = place.concat(['«Шагом — МАРШ!»', '«Отделение — СТОЙ!»', '«На месте шагом — МАРШ!»', '«Прямо!»', '«Шире ШАГ!»', '«Короче ШАГ!»']);
        const say = () => { const c = NVP.pick($('#mv', z).checked ? place : all); $('#cur', z).textContent = c; $('#cnt', z).textContent = `Команд подано: ${++n}`; NVP.speak(c.replace(/[«»]/g, '').replace(' — ', '... ')); };
        $('#st', z).onclick = () => { clearInterval(timer); say(); timer = setInterval(say, +$('#iv', z).value); if (!NVP.state.trainers.drillcmd) { NVP.state.trainers.drillcmd = { runs: 1 }; NVP.save(); } };
        $('#sp', z).onclick = () => { clearInterval(timer); speechSynthesis.cancel(); };
        NVP.onLeave(() => clearInterval(timer));
        return;
      }
      const qs = NVP.shuffle(L).slice(0, 12); let i = 0, ok = 0;
      const ask = () => {
        if (i >= qs.length) { const pct = NVP.logResult('trainer', 'drill', ok, qs.length, { label: 'Строевые команды' }); z.innerHTML = `<h2>Результат: ${ok}/${qs.length} (${pct}%)</h2><button class="btn" id="r">Ещё раз</button>`; $('#r', z).onclick = draw; return; }
        const d = qs[i], opts = NVP.shuffle([d[1], ...d[2]]);
        z.innerHTML = `<div class="muted small">${i + 1}/${qs.length}</div><h2>Команда: ${esc(d[0])}</h2>${opts.map(o => `<button class="opt" data-o="${esc(o)}">${esc(o)}</button>`).join('')}`;
        $$('[data-o]', z).forEach(b => b.onclick = () => { const r = b.dataset.o === d[1]; if (r) ok++; b.classList.add(r ? 'right' : 'wrong'); if (!r) $$('[data-o]', z).find(x => x.dataset.o === d[1]).classList.add('right'); setTimeout(() => { i++; ask(); }, r ? 500 : 1500); });
      };
      ask();
    };
    draw();
  }, { title: 'Строевые команды' });
})();
