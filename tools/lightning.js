(function () {
  // Click anywhere for a lightning strike. Run it again (or press Esc) to turn it off.
  if (window.__lnStop) { window.__lnStop(); return; }
  const R = Math.random;
  const canvas = document.createElement('canvas');
  canvas.style.cssText = 'position:fixed;top:0;left:0;width:100vw;height:100vh;z-index:2147483647;pointer-events:none';
  document.body.appendChild(canvas);
  const ctx = canvas.getContext('2d');
  let W = 0, H = 0, D = 1, raf = 0, last = 0;
  function resize() {
    W = innerWidth; H = innerHeight;
    D = Math.max(1, Math.min(devicePixelRatio || 1, 2));
    canvas.width = Math.round(W * D); canvas.height = Math.round(H * D);
  }
  resize();

  const strikes = [], particles = [];
  function strike(tx, ty) {
    // the main bolt, plus a few forks; each is one path so it draws quickly
    const main = [], forks = [];
    let x = tx + (R() * 400 - 200), y = 0;
    const steps = 25, dx = (tx - x) / steps, dy = ty / steps;
    main.push([x, y]);
    for (let i = 0; i < steps; i++) {
      let nx = x + dx + (R() * 40 - 20), ny = y + dy;
      if (i === steps - 1) { nx = tx; ny = ty; }
      if (R() < 0.15 && i < steps - 5) {
        const f = [[x, y]]; let bx = x, by = y;
        for (let k = 0; k < 8; k++) { bx += (nx - x) + (R() * 30 - 15); by += (ny - y) + R() * 10; f.push([bx, by]); }
        forks.push(f);
      }
      main.push([nx, ny]); x = nx; y = ny;
    }
    strikes.push({ main, forks, flash: 0.6, op: 1 });
    for (let i = 0; i < 20; i++) particles.push({ x: tx, y: ty, vx: (R() - 0.5) * 8, vy: (R() - 0.5) * 8 - R() * 3, a: 1, s: R() * 3 + 1, c: R() > 0.3 ? '#87CEEB' : '#FFF' });
  }
  const path = pts => { ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); };

  function frame(t) {
    const k = last ? Math.min(3, (t - last) / 16.67) : 1;      // same speed on 60 Hz and 120+ Hz screens
    last = t;
    ctx.setTransform(D, 0, 0, D, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (let i = strikes.length - 1; i >= 0; i--) {
      const s = strikes[i];
      if (s.flash > 0) { ctx.globalAlpha = 1; ctx.fillStyle = 'rgba(255,255,255,' + s.flash + ')'; ctx.fillRect(0, 0, W, H); s.flash -= 0.1 * k; }
      ctx.globalAlpha = Math.max(0, s.op);
      // soft blue glow (wide faint lines are much cheaper than canvas shadows)
      ctx.strokeStyle = 'rgba(0,191,255,0.18)';
      ctx.lineWidth = 16; path(s.main); ctx.stroke();
      ctx.lineWidth = 9; path(s.main); ctx.stroke();
      ctx.strokeStyle = 'rgba(135,206,235,0.8)'; ctx.lineWidth = 1.5;
      s.forks.forEach(f => { path(f); ctx.stroke(); });
      ctx.strokeStyle = '#FFF'; ctx.lineWidth = 4; path(s.main); ctx.stroke();
      s.op -= 0.05 * k;
      if (s.op <= 0) strikes.splice(i, 1);
    }
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx * k; p.y += p.vy * k; p.vy += 0.1 * k; p.a -= 0.03 * k;
      if (p.a <= 0) { particles.splice(i, 1); continue; }
      ctx.globalAlpha = p.a * 0.35; ctx.fillStyle = '#00BFFF';
      ctx.beginPath(); ctx.arc(p.x, p.y, p.s * 2.4, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = p.a; ctx.fillStyle = p.c;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.s, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    // stop drawing when nothing is on screen, so the page does not keep working in the background
    if (strikes.length || particles.length) raf = requestAnimationFrame(frame);
    else { raf = 0; last = 0; ctx.clearRect(0, 0, W, H); }
  }
  const onClick = e => { strike(e.clientX, e.clientY); if (!raf) raf = requestAnimationFrame(frame); };
  const onKey = e => { if (e.key === 'Escape') window.__lnStop(); };
  addEventListener('click', onClick, { passive: true, capture: true });
  addEventListener('resize', resize);
  addEventListener('keydown', onKey, true);
  window.__lnStop = () => {
    cancelAnimationFrame(raf);
    removeEventListener('click', onClick, true); removeEventListener('resize', resize); removeEventListener('keydown', onKey, true);
    canvas.remove(); delete window.__lnStop;
  };
  // a short note so it is clear how to turn it off
  const tip = document.createElement('div');
  tip.textContent = 'Lightning is on: click anywhere. Esc or run it again to turn it off.';
  tip.style.cssText = 'all:initial;position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:2147483647;background:#16181d;color:#e8e9ed;font:13px system-ui,sans-serif;padding:8px 14px;border-radius:8px;box-shadow:0 6px 20px rgba(0,0,0,.4);pointer-events:none;transition:opacity .4s';
  document.body.appendChild(tip);
  setTimeout(() => { tip.style.opacity = '0'; setTimeout(() => tip.remove(), 500); }, 3000);
})();
