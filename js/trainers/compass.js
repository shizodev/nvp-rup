/* Тренажёр «Компас и азимут»: азимут на ориентир по схеме, обратный азимут, ориентирование по Солнцу. */
(function () {
  const { esc, $, $$ } = NVP;
  const OBJS = [['🌳', 'отдельное дерево'], ['🏠', 'дом лесника'], ['🗼', 'водонапорная башня'], ['🌉', 'мост'], ['⛽', 'АЗС'], ['🕌', 'мечеть'], ['🏭', 'завод'], ['⛰', 'высота 212,4'], ['🚧', 'КПП'], ['📡', 'вышка связи']];
  const rad = (d) => d * Math.PI / 180;

  function mapSVG(rot, objs, ring) {
    const C = 160, R = 120;
    const pt = (ang, r) => [C + r * Math.sin(rad(ang)), C - r * Math.cos(rad(ang))];
    let ticks = '';
    if (ring) for (let a = 0; a < 360; a += 10) {
      const [x1, y1] = pt(rot + a, 140), [x2, y2] = pt(rot + a, a % 30 ? 146 : 152);
      ticks += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="currentColor" stroke-width="${a % 30 ? 1 : 2}"/>`;
      if (a % 30 === 0) { const [tx, ty] = pt(rot + a, 128); ticks += `<text x="${tx}" y="${ty + 4}" font-size="10" text-anchor="middle" fill="currentColor">${a}</text>`; }
    }
    const [nx, ny] = pt(rot, 105), [sx, sy] = pt(rot + 180, 30);
    return `<svg viewBox="0 0 320 320" style="width:100%;max-width:380px;background:#e8efe0;border-radius:12px;color:#334">
      <circle cx="${C}" cy="${C}" r="150" fill="none" stroke="#9aa" stroke-dasharray="3 4"/>${ticks}
      <line x1="${sx}" y1="${sy}" x2="${nx}" y2="${ny}" stroke="#c0392b" stroke-width="3" marker-end="url(#ar)"/>
      <defs><marker id="ar" markerWidth="8" markerHeight="8" refX="4" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="#c0392b"/></marker></defs>
      <text x="${pt(rot, 92)[0] + 10}" y="${pt(rot, 92)[1]}" fill="#c0392b" font-weight="700">С</text>
      ${objs.map(o => { const [x, y] = pt(rot + o.az, o.d); return `<line x1="${C}" y1="${C}" x2="${x}" y2="${y}" stroke="#667" stroke-dasharray="2 3"/><text x="${x}" y="${y + 8}" font-size="24" text-anchor="middle">${o.e}</text><text x="${x}" y="${y + 22}" font-size="9" text-anchor="middle">${o.n}</text>`; }).join('')}
      <circle cx="${C}" cy="${C}" r="6" fill="#2e7d32"/><text x="${C}" y="${C + 20}" font-size="10" text-anchor="middle">вы</text></svg>`;
  }

  NVP.route('/trainer/compass', (v) => {
    let level = 1, i = 0, ok = 0; const N = 10;
    v.innerHTML = `<div class="row small"><a href="#/trainers">← Тренажёры</a></div><h1>🧭 Компас и азимут</h1>
    <div class="card row"><span>Уровень:</span><button class="btn sm" data-l="1">1 — со шкалой</button><button class="btn sm ghost" data-l="2">2 — север повёрнут</button><button class="btn sm ghost" data-l="3">3 — без шкалы</button>
    <span class="sp"></span><span class="small muted">Допуск ±${'5'}° (цена деления компаса 3°)</span></div><div class="card" id="t"></div>`;
    $$('[data-l]', v).forEach(b => b.onclick = () => { level = +b.dataset.l; $$('[data-l]', v).forEach(x => x.classList.toggle('ghost', x !== b)); i = 0; ok = 0; next(); });
    function next() {
      if (i >= N) { const pct = NVP.logResult('trainer', 'compass', ok, N, { label: `Компас, уровень ${level}` }); $('#t', v).innerHTML = `<h2>Результат: ${ok}/${N} (${pct}%) · оценка ${NVP.markOf(pct).mark}</h2><button class="btn" id="r">Ещё раз</button>`; $('#r', v).onclick = () => { i = 0; ok = 0; next(); }; return; }
      const kind = NVP.pick(['az', 'az', 'az', 'back', 'sun']);
      let html, answer, check;
      if (kind === 'az') {
        const rot = level === 1 ? 0 : NVP.rnd(0, 359);
        const objs = NVP.shuffle(OBJS).slice(0, 4).map((o, k) => ({ e: o[0], n: o[1], az: (k * 90 + NVP.rnd(10, 80)) % 360, d: NVP.rnd(70, 110) }));
        const target = NVP.pick(objs);
        answer = target.az;
        html = `<div class="row" style="align-items:flex-start"><div style="flex:1;min-width:260px">${mapSVG(rot, objs, level < 3)}</div><div style="flex:1;min-width:220px"><h3>Определите магнитный азимут на ориентир «${esc(target.n)}» ${target.e}</h3><p class="small muted">Азимут отсчитывается от направления на север (красная стрелка) по ходу часовой стрелки.</p><div class="row"><input id="a" type="number" min="0" max="359" style="width:100px">°<button class="btn" id="chk">Проверить</button></div><div id="fb"></div></div></div>`;
        check = (a) => { let d = Math.abs(((a - answer) % 360 + 540) % 360 - 180); return d <= 5; };
      } else if (kind === 'back') {
        const az = NVP.rnd(1, 359); answer = (az + 180) % 360;
        html = `<h3>Прямой азимут на ориентир — ${az}°. Определите обратный азимут.</h3><p class="small muted">Обратный = прямой ± 180°</p><div class="row"><input id="a" type="number" style="width:100px">°<button class="btn" id="chk">Проверить</button></div><div id="fb"></div>`;
        check = (a) => a === answer;
      } else {
        const opts = [['7 ч', 'на востоке'], ['13 ч', 'на юге'], ['19 ч', 'на западе']];
        const [h, dir] = NVP.pick(opts); answer = dir;
        html = `<h3>Местное время ${h}. В каком направлении находится Солнце?</h3><div id="opts">${NVP.shuffle(['на востоке', 'на юге', 'на западе', 'на севере']).map(o => `<button class="opt" data-o="${o}">${o}</button>`).join('')}</div><div id="fb"></div>`;
      }
      $('#t', v).innerHTML = `<div class="muted small">Задание ${i + 1} из ${N}</div>` + html;
      const done = (right) => { if (right) ok++; $('#fb', v).innerHTML = `<p class="badge ${right ? 'ok' : 'bad'}">${right ? 'Верно!' : 'Неверно.'} Правильный ответ: ${answer}${typeof answer === 'number' ? '°' : ''}</p>`; i++; setTimeout(next, 1500); };
      if (kind === 'sun') $$('[data-o]', v).forEach(b => b.onclick = () => done(b.dataset.o === answer));
      else { const go = () => { const x = $('#a', v).value; if (x === '') return; $('#chk', v).disabled = true; done(check(+x)); }; $('#chk', v).onclick = go; $('#a', v).onkeydown = e => e.key === 'Enter' && go(); $('#a', v).focus(); }
    }
    next();
  }, { title: 'Компас' });
})();
