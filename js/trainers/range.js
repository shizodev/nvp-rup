/* Тренажёр «Тир»: стрельба по мишени № 8 (пневматическая винтовка, 10 м). Колебание прицела, задержка дыхания. */
(function () {
  const { $ } = NVP;
  NVP.route('/trainer/range', (v) => {
    v.innerHTML = `<div class="row small"><a href="#/trainers">← Тренажёры</a></div><h1>🎯 Тир: мишень № 8, 10 м</h1>
    <div class="card"><div class="row"><div class="sp small">Наводите мышью (пальцем). <b>Удерживайте пробел</b> (или кнопку «Дыхание») — задержка дыхания уменьшает колебания на ~4 с, затем рука устаёт. Клик / «Выстрел» — спуск. 3 пробных + 5 зачётных выстрелов.</div>
    <div><b id="info">Пробный 1/3</b> · Очки: <b id="sc">0</b></div></div>
    <div style="text-align:center"><canvas id="cv" width="420" height="420" style="max-width:100%;touch-action:none;border-radius:12px;background:#f5f0e1;cursor:none"></canvas></div>
    <div class="row" style="justify-content:center"><button class="btn ghost" id="br">🫁 Дыхание</button><button class="btn" id="fire">💥 Выстрел</button><button class="btn ghost" id="rs">Заново</button></div><div id="res"></div></div>`;
    const cv = $('#cv', v), ctx = cv.getContext('2d'), W = 420, C = W / 2, R = 190;
    let aim = { x: C, y: C }, holes = [], shot = 0, score = 0, breath = 0, breathOn = false, t = 0, raf, over = false;
    const ring = (d) => Math.max(0, 10 - Math.floor(d / (R / 10)));
    const sway = () => { const k = breathOn ? (breath < 4 ? 0.25 : 0.25 + (breath - 4) * 0.8) : 1; return { x: (Math.sin(t * 1.3) * 14 + Math.sin(t * 3.7) * 6) * k, y: (Math.cos(t * 1.1) * 12 + Math.sin(t * 2.9) * 7) * k }; };
    function draw() {
      t += 0.016; if (breathOn) breath += 0.016; else breath = Math.max(0, breath - 0.03);
      ctx.clearRect(0, 0, W, W);
      // кольцо i (внешний радиус R·i/10) даёт 11−i очков; «яблоко» (7–10) — чёрное
      for (let i = 10; i >= 1; i--) { ctx.beginPath(); ctx.arc(C, C, R * i / 10, 0, 7); ctx.fillStyle = i <= 4 ? '#222' : '#f5f0e1'; ctx.fill(); ctx.strokeStyle = i <= 4 ? '#aaa' : '#222'; ctx.stroke(); }
      ctx.font = '12px sans-serif'; ctx.textAlign = 'center';
      for (let p = 1; p <= 9; p++) { const r = R * (10.5 - p) / 10; ctx.fillStyle = p >= 7 ? '#ddd' : '#222'; ctx.fillText(p, C, C - r + 4); }
      holes.forEach(h => { ctx.beginPath(); ctx.arc(h.x, h.y, 5, 0, 7); ctx.fillStyle = h.trial ? '#3d8bfd' : '#e53935'; ctx.fill(); ctx.strokeStyle = '#fff'; ctx.stroke(); });
      const s = sway(), x = aim.x + s.x, y = aim.y + s.y;
      ctx.strokeStyle = breathOn && breath < 4 ? '#2e7d32' : '#e53935'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(x, y, 22, 0, 7); ctx.moveTo(x - 34, y); ctx.lineTo(x - 8, y); ctx.moveTo(x + 8, y); ctx.lineTo(x + 34, y); ctx.moveTo(x, y - 34); ctx.lineTo(x, y - 8); ctx.moveTo(x, y + 8); ctx.lineTo(x, y + 34); ctx.stroke(); ctx.lineWidth = 1;
      if (breathOn) { ctx.fillStyle = breath < 4 ? '#2e7d32' : '#c0392b'; ctx.fillRect(10, W - 16, Math.min(1, breath / 6) * 140, 8); }
      raf = requestAnimationFrame(draw);
    }
    function fire() {
      if (over) return;
      const s = sway(), x = aim.x + s.x + (Math.random() - .5) * 4, y = aim.y + s.y + (Math.random() - .5) * 4;
      const pts = ring(Math.hypot(x - C, y - C)), trial = shot < 3;
      holes.push({ x, y, trial }); shot++; NVP.beep(150, .08);
      if (!trial) score += pts;
      $('#sc', v).textContent = score;
      $('#info', v).textContent = shot < 3 ? `Пробный ${shot + 1}/3` : shot < 8 ? `Зачётный ${shot - 2}/5 (последний: ${pts})` : 'Стрельба окончена';
      if (shot >= 8) {
        over = true;
        const mark = score >= 40 ? 5 : score >= 33 ? 4 : score >= 25 ? 3 : 2;
        NVP.logResult('trainer', 'range', score, 50, { label: 'Тир (5 зачётных)', mark });
        $('#res', v).innerHTML = `<h2 style="text-align:center">Результат: ${score} из 50 · оценка «${mark}»</h2><p class="small muted" style="text-align:center">Ориентировочная шкала: «5» — 40, «4» — 33, «3» — 25 очков.</p>`;
      }
    }
    const pos = (e) => { const r = cv.getBoundingClientRect(), p = e.touches ? e.touches[0] : e; aim = { x: (p.clientX - r.left) * W / r.width, y: (p.clientY - r.top) * W / r.height }; };
    cv.onmousemove = pos; cv.ontouchmove = (e) => { e.preventDefault(); pos(e); }; cv.ontouchstart = pos;
    cv.onclick = fire;
    $('#fire', v).onclick = fire;
    $('#rs', v).onclick = () => NVP.render();
    const br = $('#br', v);
    br.onpointerdown = () => breathOn = true; br.onpointerup = br.onpointerleave = () => breathOn = false;
    const kd = (e) => { if (e.code === 'Space') { e.preventDefault(); breathOn = true; } if (e.key === 'Enter' || e.key === 'f') fire(); };
    const ku = (e) => { if (e.code === 'Space') breathOn = false; };
    document.addEventListener('keydown', kd); document.addEventListener('keyup', ku);
    NVP.onLeave(() => { cancelAnimationFrame(raf); document.removeEventListener('keydown', kd); document.removeEventListener('keyup', ku); });
    draw();
  }, { title: 'Тир' });
})();
