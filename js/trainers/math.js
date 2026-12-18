/* Тренажёры-расчёты: формула тысячной, тормозной путь, нормативы (секундомер). */
(function () {
  const { esc, $, $$ } = NVP;
  const S = NVP.state;
  const OBJ = [['человек в рост', 1.7], ['танк (высота)', 2.4], ['грузовой автомобиль (высота)', 2.6], ['телеграфный столб', 6], ['одноэтажный дом', 4], ['БТР (высота)', 2.4], ['легковой автомобиль (длина)', 4.5], ['железнодорожный вагон (длина)', 24], ['пулемёт (длина)', 1.2], ['дерево', 10]];

  /* ── Формула тысячной ── */
  NVP.route('/trainer/mils', (v) => {
    let i = 0, ok = 0; const N = 10;
    v.innerHTML = `<div class="row small"><a href="#/trainers">← Тренажёры</a></div><h1>📐 Формула тысячной</h1>
    <div class="card"><p class="formula">Д = В × 1000 / У &nbsp;·&nbsp; В = Д × У / 1000 &nbsp;·&nbsp; У = В × 1000 / Д</p>
    <div class="row"><b>Калькулятор:</b><label>В (м) <input id="cB" type="number" step="0.1" style="width:90px"></label><label>У (тыс.) <input id="cU" type="number" style="width:90px"></label><label>Д (м) <input id="cD" type="number" style="width:90px"></label><button class="btn sm" id="calc">Найти пустое</button></div></div>
    <div class="card" id="task"></div>`;
    $('#calc', v).onclick = () => {
      const B = +$('#cB', v).value, U = +$('#cU', v).value, D = +$('#cD', v).value;
      if (B && U && !D) $('#cD', v).value = Math.round(B * 1000 / U);
      else if (D && U && !B) $('#cB', v).value = (D * U / 1000).toFixed(2);
      else if (B && D && !U) $('#cU', v).value = Math.round(B * 1000 / D);
      else NVP.toast('Заполните два поля из трёх');
    };
    const fmtU = (u) => `${Math.floor(u / 100)}-${String(u % 100).padStart(2, '0')}`;
    const next = () => {
      if (i >= N) { const pct = NVP.logResult('trainer', 'mils', ok, N, { label: 'Формула тысячной' }); $('#task', v).innerHTML = `<h2>Результат: ${ok}/${N} (${pct}%), оценка ${NVP.markOf(pct).mark}</h2><button class="btn" id="r">Ещё раз</button>`; $('#r', v).onclick = () => NVP.render(); return; }
      const [name, B] = NVP.pick(OBJ), U = NVP.pick([4, 5, 6, 8, 10, 12, 15, 20, 24, 30, 40, 50]), D = Math.round(B * 1000 / U);
      const type = NVP.pick(['D', 'D', 'B', 'U']);
      const q = type === 'D' ? [`Наблюдатель видит <b>${name}</b> (${B} м) под углом <b>${fmtU(U)}</b> (${U} тысячных). Определите дальность, м.`, D]
        : type === 'B' ? [`Дальность до цели <b>${D} м</b>, угловая величина <b>${U}</b> тысячных. Определите высоту (длину) цели, м.`, +(D * U / 1000).toFixed(1)]
        : [`Предмет высотой <b>${B} м</b> находится на дальности <b>${D} м</b>. Под каким углом (в тысячных) он виден?`, U];
      $('#task', v).innerHTML = `<div class="muted small">Задача ${i + 1} из ${N} · допуск ±5%</div><h3>${q[0]}</h3><div class="row"><input id="a" type="number" step="0.1" autofocus><button class="btn" id="chk">Проверить</button></div><div id="fb"></div>`;
      const chk = () => {
        const a = +$('#a', v).value; if (!$('#a', v).value) return;
        const right = Math.abs(a - q[1]) <= Math.max(0.1, q[1] * 0.05);
        if (right) ok++;
        $('#fb', v).innerHTML = `<p class="badge ${right ? 'ok' : 'bad'}">${right ? 'Верно' : 'Неверно'} — ответ: ${q[1]}</p>`;
        $('#chk', v).disabled = true; i++; setTimeout(next, 1300);
      };
      $('#chk', v).onclick = chk; $('#a', v).onkeydown = (e) => e.key === 'Enter' && chk(); $('#a', v).focus();
    };
    next();
  }, { title: 'Формула тысячной' });

  /* ── Тормозной путь ── */
  const SURF = [['Сухой асфальт', 0.7], ['Мокрый асфальт', 0.4], ['Укатанный снег', 0.2], ['Гололёд', 0.1], ['Грунтовая дорога', 0.5]];
  NVP.stopDist = (kmh, mu, tr = 1) => { const ms = kmh / 3.6; return { react: ms * tr, brake: ms * ms / (2 * 9.81 * mu) }; };
  NVP.route('/trainer/brake', (v) => {
    v.innerHTML = `<div class="row small"><a href="#/trainers">← Тренажёры</a></div><h1>🚗 Остановочный путь</h1>
    <div class="card"><div class="row"><label>Скорость: <b id="sv">60</b> км/ч <input id="sp" type="range" min="10" max="150" step="5" value="60"></label>
    <label>Покрытие <select id="su">${SURF.map((s, i) => `<option value="${s[1]}">${s[0]} (μ=${s[1]})</option>`).join('')}</select></label>
    <label>Время реакции <select id="tr"><option value="0.8">0,8 с (внимательный)</option><option value="1" selected>1 с (норма)</option><option value="1.5">1,5 с (усталость)</option><option value="2.5">2,5 с (телефон)</option></select></label></div>
    <div id="res"></div></div>
    <div class="card"><h3>Сравнительная таблица (время реакции 1 с)</h3><div class="tbl-wrap"><table class="tbl"><tr><th>Скорость</th>${SURF.map(s => `<th>${s[0]}</th>`).join('')}</tr>
    ${[20, 40, 60, 90, 110, 140].map(k => `<tr><td>${k} км/ч</td>${SURF.map(s => { const d = NVP.stopDist(k, s[1]); return `<td>${Math.round(d.react + d.brake)} м</td>`; }).join('')}</tr>`).join('')}</table></div>
    <p class="small muted">S = v·t<sub>р</sub> + v²/(2gμ). Модель упрощённая: не учитывает время срабатывания тормозного привода, уклон дороги, состояние шин.</p></div>`;
    const upd = () => {
      const k = +$('#sp', v).value, mu = +$('#su', v).value, tr = +$('#tr', v).value; $('#sv', v).textContent = k;
      const d = NVP.stopDist(k, mu, tr), tot = d.react + d.brake, W = 600, sc = W / Math.max(150, tot);
      $('#res', v).innerHTML = `<p>Путь за время реакции: <b>${d.react.toFixed(1)} м</b> · тормозной путь: <b>${d.brake.toFixed(1)} м</b> · <b>остановочный путь: ${tot.toFixed(1)} м</b></p>
      <svg viewBox="0 0 ${W + 40} 70" style="width:100%;max-width:700px"><rect x="0" y="20" width="${W + 40}" height="30" fill="#555"/><line x1="0" y1="35" x2="${W + 40}" y2="35" stroke="#fff" stroke-dasharray="12 10"/>
      <rect x="10" y="24" width="${d.react * sc}" height="22" fill="#f3c77a" opacity=".85"/><rect x="${10 + d.react * sc}" y="24" width="${d.brake * sc}" height="22" fill="#e57373" opacity=".85"/>
      <text x="${10 + tot * sc}" y="15" font-size="12" fill="currentColor" text-anchor="middle">${Math.round(tot)} м</text><text x="10" y="66" font-size="11" fill="currentColor">■ реакция  ■ торможение</text></svg>
      ${k > 60 ? '<p class="badge warn">Превышение ограничения для населённого пункта (60 км/ч)</p>' : ''}`;
    };
    $$('input,select', v).forEach(e => e.oninput = upd); upd();
    if (!S.trainers.brake) { S.trainers.brake = { runs: 1 }; NVP.save(); }
  }, { title: 'Тормозной путь' });

  /* ── Нормативы ── */
  NVP.route('/norms', (v) => {
    const N = NVP.norms();
    let sel = N[0], t0 = 0, raf, running = false;
    v.innerHTML = `<h1>⏱ Нормативы</h1>
    <div class="card"><div class="row"><select id="ns">${N.map(n => `<option value="${n.id}">${esc(n.name)}</option>`).join('')}</select>
    <input id="who" placeholder="ФИО (для преподавателя)" value="${NVP.isTeacher() ? '' : esc(S.profile.name)}"><span class="sp"></span><span id="crit" class="small"></span></div>
    <div style="text-align:center;padding:20px"><div class="timer" id="tm" style="font-size:4rem">0.0</div><button class="btn" id="go" style="font-size:1.3rem;padding:14px 40px">Старт (пробел)</button><div id="res" style="margin-top:12px"></div></div>
    <div class="row small"><span class="muted">Или введите результат вручную:</span><input id="man" type="number" step="0.1" style="width:90px"><button class="btn sm ghost" id="manok">Записать</button></div></div>
    <div class="card"><div class="row"><h3 class="sp">Протокол</h3><button class="btn sm ghost" id="csv">⬇ CSV</button></div><div id="log"></div></div>`;
    const crit = () => $('#crit', v).innerHTML = `«5» ≤ ${sel.e} ${sel.unit} · «4» ≤ ${sel.g} · «3» ≤ ${sel.s}`;
    const mark = (x) => x <= sel.e ? 5 : x <= sel.g ? 4 : x <= sel.s ? 3 : 2;
    const record = (val) => {
      const m = mark(val);
      S.norms.unshift({ ts: Date.now(), id: sel.id, value: +val.toFixed(1), mark: m, who: $('#who', v).value.trim() });
      NVP.save(); $('#res', v).innerHTML = `<h2>${val.toFixed(1)} ${sel.unit} — оценка «${m}»</h2>`; NVP.beep(m >= 4 ? 1000 : 300, .2); log();
    };
    const log = () => { $('#log', v).innerHTML = S.norms.length ? `<table class="tbl"><tr><th>Дата</th><th>ФИО</th><th>Норматив</th><th>Результат</th><th>Оценка</th></tr>${S.norms.slice(0, 100).map(r => `<tr><td>${new Date(r.ts).toLocaleString('ru-RU')}</td><td>${esc(r.who || '')}</td><td>${esc(N.find(n => n.id === r.id)?.name || r.id)}</td><td>${r.value}</td><td>${r.mark}</td></tr>`).join('')}</table>` : '<p class="muted">Записей нет.</p>'; };
    const tick = () => { $('#tm', v).textContent = ((performance.now() - t0) / 1000).toFixed(1); raf = requestAnimationFrame(tick); };
    const toggle = () => {
      if (!running) { running = true; t0 = performance.now(); tick(); $('#go', v).textContent = 'Стоп (пробел)'; $('#res', v).innerHTML = ''; NVP.beep(800, .1); }
      else { running = false; cancelAnimationFrame(raf); $('#go', v).textContent = 'Старт (пробел)'; record((performance.now() - t0) / 1000); }
    };
    $('#go', v).onclick = toggle;
    $('#ns', v).onchange = (e) => { sel = N.find(n => n.id === e.target.value); crit(); };
    $('#manok', v).onclick = () => { const x = parseFloat($('#man', v).value); if (x > 0) record(x); };
    $('#csv', v).onclick = () => NVP.download('Нормативы.csv', NVP.csv([['Дата', 'ФИО', 'Норматив', 'Результат', 'Оценка'], ...S.norms.map(r => [new Date(r.ts).toLocaleString('ru-RU'), r.who, N.find(n => n.id === r.id)?.name, r.value, r.mark])]));
    const key = (e) => { if (e.code === 'Space' && e.target.tagName !== 'INPUT') { e.preventDefault(); toggle(); } };
    document.addEventListener('keydown', key);
    NVP.onLeave(() => { document.removeEventListener('keydown', key); cancelAnimationFrame(raf); });
    crit(); log();
  }, { title: 'Нормативы' });
})();
