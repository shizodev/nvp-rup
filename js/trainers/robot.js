/* Тренажёр «Программирование робота» (основы робототехники и алгоритмизации). */
(function () {
  const { esc, $, $$ } = NVP;
  const S = NVP.state;
  const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]]; // вверх, вправо, вниз, влево
    const CMD = { F: 'Вперёд', L: 'Налево', R: 'Направо', '2': '×2', '3': '×3' };

  /* Разворачивает программу: «×N» повторяет предыдущую команду N раз */
  NVP.expandProgram = (prog) => { const out = []; prog.forEach(c => { if (c === '2' || c === '3') { const last = out.at(-1); if (last) for (let k = 1; k < +c; k++) out.push(last); } else out.push(c); }); return out; };
  NVP.runRobot = (map, prog) => {
    let y = map.findIndex(r => r.includes('S')), x = map[y].indexOf('S'), d = 1; const path = [[x, y, d]];
    for (const c of NVP.expandProgram(prog)) {
      if (c === 'L') d = (d + 3) % 4; else if (c === 'R') d = (d + 1) % 4;
      else { x += DIRS[d][0]; y += DIRS[d][1]; if (!map[y] || map[y][x] === undefined || map[y][x] === '#') { path.push([x, y, d, 'crash']); return { ok: false, path }; } }
      path.push([x, y, d]);
    }
    return { ok: map[y][x] === 'G', path };
  };

  NVP.route('/trainer/robot', (v) => {
    const st = S.trainers.robot || (S.trainers.robot = { runs: 0, level: 0 });
    let lv = Math.min(st.level || 0, NVP.robotLevels.length - 1), prog = [], anim;
    const draw = (pos) => {
      const L = NVP.robotLevels[lv], map = L.map;
      const [px, py, pd, crash] = pos || (() => { const y = map.findIndex(r => r.includes('S')); return [map[y].indexOf('S'), y, 1]; })();
      v.innerHTML = `<div class="row small"><a href="#/trainers">← Тренажёры</a></div><h1>🤖 Программирование робота</h1>
      <div class="card row">${NVP.robotLevels.map((l, i) => `<button class="btn sm ${i === lv ? '' : 'ghost'}" data-lv="${i}" ${i > (st.level || 0) ? 'disabled' : ''}>${i + 1}. ${esc(l.name)}</button>`).join('')}</div>
      <div class="grid g3"><div class="card"><div class="robot-grid" style="grid-template-columns:repeat(${map[0].length},42px)">
      ${map.map((r, y) => [...r].map((c, x) => `<div class="${c === '#' ? 'w' : c === 'G' ? 'g' : ''}">${x === px && y === py ? (crash ? '💥' : `<b style="color:var(--acc);font-size:1.5rem" title="робот">${'▲▶▼◀'[pd]}</b>`) : c === 'G' ? '🏁' : c === '#' ? '' : ''}</div>`).join('')).join('')}</div>
      <p class="small muted" style="text-align:center">${esc(L.hint || 'Доведите робота до флажка 🏁, не задев стены.')}</p></div>
      <div class="card"><h3>Программа (${prog.length} команд)</h3><div class="prog" id="pg">${prog.map((c, i) => `<span data-rm="${i}" title="Удалить">${CMD[c]}</span>`).join('')}</div>
      <div class="row" style="margin-top:10px">${['F', 'L', 'R', '2', '3'].map(k => [k, CMD[k]]).map(([k, n]) => `<button class="btn sm ghost" data-c="${k}">${k === 'F' ? '⬆' : k === 'L' ? '↶' : k === 'R' ? '↷' : '🔁'} ${n}</button>`).join('')}</div>
      <div class="row" style="margin-top:10px"><button class="btn" id="run">▶ Выполнить</button><button class="btn ghost" id="clr">Очистить</button></div>
      <p class="small muted">Робот ▶ изначально смотрит вправо. «×2/×3» повторяет предыдущую команду. Клик по команде — удалить. Клавиши: ↑ ← → , Enter — запуск, Backspace — удалить.</p><div id="msg"></div></div></div>
      <div class="card small"><b>Связь с темой 8.7:</b> так же программируют маршруты наземных роботов-сапёров и БПЛА — последовательность команд (алгоритм), циклы (повторения), датчики препятствий.</div>`;
      $$('[data-lv]', v).forEach(b => b.onclick = () => { lv = +b.dataset.lv; prog = []; draw(); });
      $$('[data-c]', v).forEach(b => b.onclick = () => { prog.push(b.dataset.c); draw(); });
      $$('[data-rm]', v).forEach(b => b.onclick = () => { prog.splice(+b.dataset.rm, 1); draw(); });
      $('#clr', v).onclick = () => { prog = []; draw(); };
      $('#run', v).onclick = run;
    };
    function run() {
      clearTimeout(anim);
      const L = NVP.robotLevels[lv], res = NVP.runRobot(L.map, prog);
      let k = 0;
      const step = () => {
        draw(res.path[k]);
        if (++k < res.path.length) { anim = setTimeout(step, 280); return; }
        st.runs++;
        if (res.ok) {
          NVP.beep(1200, .2);
          if (lv + 1 > (st.level || 0)) st.level = lv + 1;
          NVP.logResult('trainer', 'robot', lv + 1, NVP.robotLevels.length, { label: `Робот: уровень ${lv + 1}` });
          $('#msg', v).innerHTML = `<p class="badge ok">✅ Цель достигнута за ${prog.length} команд!</p>${lv + 1 < NVP.robotLevels.length ? '<button class="btn sm" id="nl">Следующий уровень →</button>' : '<p>🏆 Все уровни пройдены!</p>'}`;
          const nl = $('#nl', v); if (nl) nl.onclick = () => { lv++; prog = []; draw(); };
        } else { NVP.beep(200, .2); $('#msg', v).innerHTML = `<p class="badge bad">${res.path.at(-1)[3] ? 'Столкновение со стеной!' : 'Робот не дошёл до цели.'}</p>`; }
        NVP.save();
      };
      step();
    }
    const key = (e) => {
      if (e.target.tagName === 'INPUT') return;
      const m = { ArrowUp: 'F', ArrowLeft: 'L', ArrowRight: 'R' }[e.key];
      if (m) { e.preventDefault(); prog.push(m); draw(); } else if (e.key === 'Backspace') { prog.pop(); draw(); } else if (e.key === 'Enter') run();
    };
    document.addEventListener('keydown', key);
    NVP.onLeave(() => { document.removeEventListener('keydown', key); clearTimeout(anim); });
    draw();
  }, { title: 'Робот' });
})();
