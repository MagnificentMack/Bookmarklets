(() => {
  const ID = '__chess_tool';
  const old = document.getElementById(ID);
  if (old) { old._destroy ? old._destroy() : old.remove(); return; }

  // ---- Engine (also runs inside a background worker, so it must not use anything from outside this function) ----
  function ENGINE(scope) {
    const VAL = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };
    const isW = p => p === p.toUpperCase();
    const KN = [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]];
    const KG = [[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]];
    const DIAG = [[-1,-1],[-1,1],[1,-1],[1,1]], ORTH = [[-1,0],[1,0],[0,-1],[0,1]];
    // Piece-square tables, from White's side (row 0 = rank 8)
    const T = s => s.trim().split(/\s+/).map(Number);
    const PST = {
      p: T(`0 0 0 0 0 0 0 0  50 50 50 50 50 50 50 50  10 10 20 30 30 20 10 10  5 5 10 25 25 10 5 5  0 0 0 20 20 0 0 0  5 -5 -10 0 0 -10 -5 5  5 10 10 -20 -20 10 10 5  0 0 0 0 0 0 0 0`),
      n: T(`-50 -40 -30 -30 -30 -30 -40 -50  -40 -20 0 0 0 0 -20 -40  -30 0 10 15 15 10 0 -30  -30 5 15 20 20 15 5 -30  -30 0 15 20 20 15 0 -30  -30 5 10 15 15 10 5 -30  -40 -20 0 5 5 0 -20 -40  -50 -40 -30 -30 -30 -30 -40 -50`),
      b: T(`-20 -10 -10 -10 -10 -10 -10 -20  -10 0 0 0 0 0 0 -10  -10 0 5 10 10 5 0 -10  -10 5 5 10 10 5 5 -10  -10 0 10 10 10 10 0 -10  -10 10 10 10 10 10 10 -10  -10 5 0 0 0 0 5 -10  -20 -10 -10 -10 -10 -10 -10 -20`),
      r: T(`0 0 0 0 0 0 0 0  5 10 10 10 10 10 10 5  -5 0 0 0 0 0 0 -5  -5 0 0 0 0 0 0 -5  -5 0 0 0 0 0 0 -5  -5 0 0 0 0 0 0 -5  -5 0 0 0 0 0 0 -5  0 0 0 5 5 0 0 0`),
      q: T(`-20 -10 -10 -5 -5 -10 -10 -20  -10 0 0 0 0 0 0 -10  -10 0 5 5 5 5 0 -10  -5 0 5 5 5 5 0 -5  0 0 5 5 5 5 0 -5  -10 5 5 5 5 5 0 -10  -10 0 5 0 0 0 0 -10  -20 -10 -10 -5 -5 -10 -10 -20`),
      k: T(`-30 -40 -40 -50 -50 -40 -40 -30  -30 -40 -40 -50 -50 -40 -40 -30  -30 -40 -40 -50 -50 -40 -40 -30  -30 -40 -40 -50 -50 -40 -40 -30  -20 -30 -30 -40 -40 -30 -30 -20  -10 -20 -20 -20 -20 -20 -20 -10  20 20 0 0 0 0 20 20  20 30 10 0 0 10 30 20`),
      ke: T(`-50 -40 -30 -20 -20 -30 -40 -50  -30 -20 -10 0 0 -10 -20 -30  -30 -10 20 30 30 20 -10 -30  -30 -10 30 40 40 30 -10 -30  -30 -10 30 40 40 30 -10 -30  -30 -10 20 30 30 20 -10 -30  -30 -30 0 0 0 0 -30 -30  -50 -30 -30 -30 -30 -30 -30 -50`),
    };
    const start = () => ({
      b: [...'rnbqkbnr', ...'pppppppp', ...Array(32).fill(''), ...'PPPPPPPP', ...'RNBQKBNR'],
      w: true, c: { K: 1, Q: 1, k: 1, q: 1 }, ep: -1, h: 0,
    });
    const attacked = (b, sq, byW) => {
      const r = sq >> 3, c = sq & 7;
      const at = (rr, cc) => (rr >= 0 && rr < 8 && cc >= 0 && cc < 8 ? b[rr * 8 + cc] : '');
      const pr = byW ? r + 1 : r - 1;
      if (at(pr, c - 1) === (byW ? 'P' : 'p') || at(pr, c + 1) === (byW ? 'P' : 'p')) return true;
      for (const [dr, dc] of KN) if (at(r + dr, c + dc) === (byW ? 'N' : 'n')) return true;
      for (const [dr, dc] of KG) if (at(r + dr, c + dc) === (byW ? 'K' : 'k')) return true;
      for (const [dirs, A] of [[DIAG, 'b'], [ORTH, 'r']]) {
        for (const [dr, dc] of dirs) {
          let rr = r + dr, cc = c + dc;
          while (rr >= 0 && rr < 8 && cc >= 0 && cc < 8) {
            const p = b[rr * 8 + cc];
            if (p) { const l = p.toLowerCase(); if (isW(p) === byW && (l === A || l === 'q')) return true; break; }
            rr += dr; cc += dc;
          }
        }
      }
      return false;
    };
    const gen = (s, capsOnly) => {
      const { b, w, c, ep } = s, out = [];
      const add = (f, t, x) => out.push(x ? { f, t, ...x } : { f, t });
      for (let f = 0; f < 64; f++) {
        const p = b[f];
        if (!p || isW(p) !== w) continue;
        const r = f >> 3, col = f & 7, l = p.toLowerCase();
        if (l === 'p') {
          const d = w ? -1 : 1, sr = w ? 6 : 1, pr = w ? 0 : 7;
          const push = (t, x) => add(f, t, (t >> 3) === pr ? { ...x, promo: 'q' } : x);
          const t1 = f + d * 8;
          if (!b[t1] && (!capsOnly || (t1 >> 3) === pr)) {
            push(t1);
            if (!capsOnly && r === sr && !b[t1 + d * 8]) add(f, t1 + d * 8, { dbl: true });
          }
          for (const dc of [-1, 1]) {
            const cc = col + dc;
            if (cc < 0 || cc > 7) continue;
            const t = (r + d) * 8 + cc;
            if (b[t] && isW(b[t]) !== w) push(t);
            else if (t === ep) add(f, t, { ep: true });
          }
        } else if (l === 'n' || l === 'k') {
          for (const [dr, dc] of (l === 'n' ? KN : KG)) {
            const rr = r + dr, cc = col + dc;
            if (rr < 0 || rr > 7 || cc < 0 || cc > 7) continue;
            const t = rr * 8 + cc;
            if (b[t] ? isW(b[t]) !== w : !capsOnly) add(f, t);
          }
          if (!capsOnly && l === 'k' && f === (w ? 60 : 4) && !attacked(b, f, !w)) {
            const h = w ? 56 : 0, R = w ? 'R' : 'r';
            if (c[w ? 'K' : 'k'] && b[h + 7] === R && !b[h + 5] && !b[h + 6] && !attacked(b, h + 5, !w) && !attacked(b, h + 6, !w)) add(f, h + 6, { castle: 'K' });
            if (c[w ? 'Q' : 'q'] && b[h] === R && !b[h + 1] && !b[h + 2] && !b[h + 3] && !attacked(b, h + 3, !w) && !attacked(b, h + 2, !w)) add(f, h + 2, { castle: 'Q' });
          }
        } else {
          const dirs = l === 'b' ? DIAG : l === 'r' ? ORTH : DIAG.concat(ORTH);
          for (const [dr, dc] of dirs) {
            let rr = r + dr, cc = col + dc;
            while (rr >= 0 && rr < 8 && cc >= 0 && cc < 8) {
              const t = rr * 8 + cc;
              if (!b[t]) { if (!capsOnly) add(f, t); }
              else { if (isW(b[t]) !== w) add(f, t); break; }
              rr += dr; cc += dc;
            }
          }
        }
      }
      return out;
    };
    const make = (s, m) => {
      const b = s.b.slice(), p = b[m.f], w = s.w, c = { ...s.c }, cap = b[m.t] || m.ep;
      b[m.t] = m.promo ? (w ? m.promo.toUpperCase() : m.promo.toLowerCase()) : p;
      b[m.f] = '';
      if (m.ep) b[(m.f >> 3) * 8 + (m.t & 7)] = '';
      if (m.castle) {
        const h = w ? 56 : 0;
        if (m.castle === 'K') { b[h + 5] = b[h + 7]; b[h + 7] = ''; } else { b[h + 3] = b[h]; b[h] = ''; }
      }
      if (p === 'K') { c.K = 0; c.Q = 0; }
      if (p === 'k') { c.k = 0; c.q = 0; }
      for (const sq of [m.f, m.t]) { if (sq === 56) c.Q = 0; if (sq === 63) c.K = 0; if (sq === 0) c.q = 0; if (sq === 7) c.k = 0; }
      return { b, w: !w, c, ep: m.dbl ? (m.f + m.t) / 2 : -1, h: (p === 'P' || p === 'p' || cap) ? 0 : (s.h || 0) + 1 };
    };
    const kingSq = (b, w) => b.indexOf(w ? 'K' : 'k');
    const inCheck = s => attacked(s.b, kingSq(s.b, s.w), !s.w);
    const legal = s => gen(s).filter(m => { const n = make(s, m); return !attacked(n.b, kingSq(n.b, s.w), !s.w); });
    const posKey = s => s.b.map(p => p || '.').join('') + (s.w ? 'w' : 'b') + (s.c.K ? 'K' : '') + (s.c.Q ? 'Q' : '') + (s.c.k ? 'k' : '') + (s.c.q ? 'q' : '') + s.ep;
    const dead = b => {
      const x = b.filter(p => p && p.toLowerCase() !== 'k').map(p => p.toLowerCase());
      return x.length === 0 || (x.length === 1 && (x[0] === 'n' || x[0] === 'b'));
    };
    const evalS = s => {
      let v = 0, mat = 0;
      for (let i = 0; i < 64; i++) { const p = s.b[i]; if (p && p.toLowerCase() !== 'k' && p.toLowerCase() !== 'p') mat += VAL[p.toLowerCase()]; }
      const endgame = mat <= 2600;
      for (let i = 0; i < 64; i++) {
        const p = s.b[i];
        if (!p) continue;
        const l = p.toLowerCase(), w = isW(p), idx = w ? i : (7 - (i >> 3)) * 8 + (i & 7);
        const x = VAL[l] + (l === 'k' && endgame ? PST.ke : PST[l])[idx];
        v += w ? x : -x;
      }
      return s.w ? v : -v;                                       // from the side to move
    };
    const score = (s, m) => (s.b[m.t] ? VAL[s.b[m.t].toLowerCase()] * 10 - VAL[s.b[m.f].toLowerCase()] + 10000 : 0) + (m.ep ? 10000 : 0) + (m.promo ? 9000 : 0);
    const order = (s, ms, first) => ms.map(m => [m, (first && m.f === first.f && m.t === first.t ? 1e6 : 0) + score(s, m)]).sort((a, b) => b[1] - a[1]).map(x => x[0]);

    let nodes = 0, deadline = Infinity;
    const TIMEOUT = {};
    const tick = () => { if ((++nodes & 1023) === 0 && Date.now() > deadline) throw TIMEOUT; };
    const quiesce = (s, a, bt, qd) => {
      tick();
      const stand = evalS(s);
      if (stand >= bt) return stand;
      if (stand > a) a = stand;
      if (qd > 6) return stand;
      for (const m of order(s, gen(s, true))) {
        const n = make(s, m);
        if (attacked(n.b, kingSq(n.b, s.w), !s.w)) continue;
        const v = -quiesce(n, -bt, -a, qd + 1);
        if (v >= bt) return v;
        if (v > a) a = v;
      }
      return a;
    };
    const search = (s, d, a, bt, ply, q) => {
      tick();
      if (d <= 0) return q ? quiesce(s, a, bt, 0) : evalS(s);
      const ms = legal(s);
      if (!ms.length) return inCheck(s) ? -100000 + ply : 0;
      if (s.h >= 100) return 0;
      let best = -Infinity;
      for (const m of order(s, ms)) {
        const v = -search(make(s, m), d - 1, -bt, -a, ply + 1, q);
        if (v > best) best = v;
        if (best > a) a = best;
        if (a >= bt) break;
      }
      return best;
    };
    // L = { d: max depth, ms: time budget, n: random noise (makes easy levels make mistakes), q: use quiescence }
    const pick = (s, L) => {
      const root = legal(s);
      if (!root.length) return null;
      deadline = Date.now() + (L.ms || 1e9); nodes = 0;
      let best = root[0], prev = null;
      for (let d = 1; d <= L.d; d++) {
        try {
          let bv = -Infinity, bm = null, alpha = -Infinity;
          for (const m of order(s, root, prev)) {
            // with no randomness, moves that cannot beat the best so far are cut short (much faster)
            const raw = -search(make(s, m), d - 1, -Infinity, L.n ? Infinity : -alpha, 1, L.q), v = raw + Math.random() * (L.n || 0);
            if (raw > alpha) alpha = raw;
            if (v > bv) { bv = v; bm = m; }
          }
          best = prev = bm;
          if (bv > 90000) break;                                 // found a forced mate
        } catch (e) { if (e !== TIMEOUT) throw e; break; }
      }
      return best;
    };
    const api = { start, legal, make, inCheck, dead, posKey, pick, isW, attacked };
    if (scope && typeof scope.postMessage === 'function' && typeof scope.document === 'undefined') {
      scope.onmessage = e => { const { id, s, L } = e.data; let m = null; try { m = pick(s, L); } catch {} scope.postMessage({ id, m }); };
    }
    return api;
  }
  const E = ENGINE(null);

  // The bot thinks in a background worker so the page never freezes; if the site blocks workers, it thinks here instead.
  let worker = null, wid = 0;
  try { worker = new Worker(URL.createObjectURL(new Blob(['(' + ENGINE.toString() + ')(self)'], { type: 'text/javascript' }))); } catch { worker = null; }
  const think = (s, L) => new Promise(res => {
    const local = () => setTimeout(() => res(E.pick(s, L)), 30);
    if (!worker) return local();
    const id = ++wid; let done = false;
    const onMsg = e => { if (e.data.id !== id) return; done = true; worker.removeEventListener('message', onMsg); res(e.data.m); };
    worker.addEventListener('message', onMsg);
    worker.onerror = () => { if (done) return; done = true; try { worker.terminate(); } catch {} worker = null; local(); };
    worker.postMessage({ id, s, L });
  });

  // ---- UI ----
  const LEVELS = [
    { name: 'Easy', d: 1, n: 90 }, { name: 'Medium', d: 2, n: 18, q: 1 },
    { name: 'Hard', d: 4, ms: 1500, q: 1 }, { name: 'Expert', d: 7, ms: 4000, q: 1 }];
  const HINT = { d: 4, ms: 1200, q: 1 };
  const GLYPH = { k: '\u265A', q: '\u265B', r: '\u265C', b: '\u265D', n: '\u265E', p: '\u265F' };
  const SAVE = '__chess_v2';
  const lsGet = d => { try { return JSON.parse(localStorage.getItem(SAVE)) || d; } catch { return d; } };
  const lsSet = v => { try { localStorage.setItem(SAVE, JSON.stringify(v)); } catch {} };

  const host = document.createElement('div');
  host.id = ID;
  host.style.cssText = 'all:initial;position:fixed;top:20px;right:20px;z-index:2147483647';
  const root = host.attachShadow({ mode: 'open' });
  root.innerHTML = `
    <style>
      *{box-sizing:border-box}[hidden]{display:none!important}
      .box{width:344px;background:#262522;color:#fff;border:1px solid #3d3b38;border-radius:10px;position:relative;
        box-shadow:0 8px 30px rgba(0,0,0,.6);font:14px -apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;padding:12px;user-select:none}
      .hd{display:flex;justify-content:space-between;align-items:center;cursor:move;padding-bottom:8px;margin-bottom:10px;border-bottom:1px solid #3d3b38;font-weight:700;color:#f0d9b5}
      .x{cursor:pointer;color:#aaa;padding:2px 6px}
      .g{display:grid;grid-template-columns:repeat(8,40px);grid-template-rows:repeat(8,40px);width:320px;border:2px solid #1a1917;border-radius:4px;overflow:hidden;box-sizing:content-box;touch-action:none}
      .s{width:40px;height:40px;display:flex;align-items:center;justify-content:center;font-size:29px;line-height:1;cursor:pointer;position:relative}
      .l{background:#f0d9b5}.d{background:#b58863}
      .lm{box-shadow:inset 0 0 0 40px rgba(246,246,105,.45)}
      .sel{box-shadow:inset 0 0 0 40px rgba(186,196,102,.85)}
      .hint{box-shadow:inset 0 0 0 40px rgba(90,170,255,.55)}
      .chk{box-shadow:inset 0 0 0 40px rgba(255,70,70,.6)}
      .w{color:#fff;text-shadow:0 0 2px #000,0 0 2px #000,0 0 3px #000}
      .bl{color:#161616;text-shadow:0 0 1px rgba(255,255,255,.35)}
      .lift{opacity:.25}
      .mv::after{content:'';position:absolute;width:12px;height:12px;border-radius:50%;background:rgba(0,0,0,.3)}
      .cap::after{width:32px;height:32px;background:none;border:3px solid rgba(0,0,0,.3)}
      .co{position:absolute;font-size:9px;font-weight:700;line-height:1;pointer-events:none}.co.f{right:2px;bottom:2px}.co.r{left:2px;top:2px}
      .l .co{color:#b58863}.d .co{color:#f0d9b5}
      .ghost{position:fixed;pointer-events:none;font-size:34px;transform:translate(-50%,-55%);z-index:3}
      .st{margin-top:10px;min-height:20px;text-align:center;font-weight:600;color:#bababa}
      .ml{margin-top:6px;height:34px;overflow:auto;font:12px/1.4 ui-monospace,Consolas,monospace;color:#bababa;background:#1e1d1b;border-radius:6px;padding:3px 6px}
      .ct{display:flex;gap:6px;margin-top:8px}
      button,select{flex:1;background:#3d3b38;color:#fff;border:0;border-radius:6px;padding:7px 4px;font:inherit;cursor:pointer;min-width:0}
      button:hover,select:hover{background:#4a4845}button:disabled{opacity:.5;cursor:default}
      .pp{position:absolute;inset:0;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;gap:8px;border-radius:10px;z-index:2}
      .pp div{width:56px;height:56px;background:#f0d9b5;border-radius:8px;display:flex;align-items:center;justify-content:center;font-size:40px;cursor:pointer}
      .pp div:hover{background:#ffe7c2}
    </style>
    <div class='box'>
      <div class='hd'><span class='tt'>\u265F Chess</span><span class='x' title='Close (your game is saved)'>\u2715</span></div>
      <div class='g'></div>
      <div class='st'></div>
      <div class='ml'></div>
      <div class='ct'><button class='nw'>New game</button><button class='un' title='Take back your last move'>Undo</button><button class='hn' title='Show a good move'>Hint</button></div>
      <div class='ct'><select class='lv' title='Bot strength'></select><select class='sd' title='Your side'><option value='w'>Play White</option><option value='b'>Play Black</option></select></div>
      <div class='pp' hidden></div>
    </div>`;
  document.body.appendChild(host);

  const $ = q => root.querySelector(q);
  const grid = $('.g'), stat = $('.st'), lvSel = $('.lv'), sdSel = $('.sd'), hd = $('.hd'), ml = $('.ml'), pp = $('.pp'), hnBtn = $('.hn'), tt = $('.tt');
  LEVELS.forEach((L, i) => lvSel.add(new Option(L.name, i)));

  let st, hist, moves, keys, last, sel, targets, busy, over, hint = null, token = 0, me = 'w';
  const saved = lsGet({});
  lvSel.value = saved.lv != null && LEVELS[saved.lv] ? saved.lv : 1;
  sdSel.value = saved.side === 'b' ? 'b' : 'w';

  const status = (t, col) => { stat.textContent = t; stat.style.color = col || '#bababa'; };
  const myTurn = () => st.w === (me === 'w');
  const sqName = i => 'abcdefgh'[i & 7] + (8 - (i >> 3));
  const san = (s, m) => {
    const p = s.b[m.f], l = p.toLowerCase(), capt = s.b[m.t] || m.ep;
    let t = m.castle ? (m.castle === 'K' ? 'O-O' : 'O-O-O') : '';
    if (!t) {
      if (l === 'p') t = (capt ? 'abcdefgh'[m.f & 7] + 'x' : '') + sqName(m.t) + (m.promo ? '=' + m.promo.toUpperCase() : '');
      else {
        const others = E.legal(s).filter(o => o.t === m.t && o.f !== m.f && s.b[o.f] === p);
        let dis = '';
        if (others.length) dis = others.some(o => (o.f & 7) === (m.f & 7)) ? (others.some(o => (o.f >> 3) === (m.f >> 3)) ? sqName(m.f) : sqName(m.f)[1]) : sqName(m.f)[0];
        t = l.toUpperCase() + dis + (capt ? 'x' : '') + sqName(m.t);
      }
    }
    const n = E.make(s, m);
    if (E.inCheck(n)) t += E.legal(n).length ? '+' : '#';
    return t;
  };
  const save = () => lsSet({ lv: +lvSel.value, side: me, moves: over ? [] : moves.map(x => x.m) });

  const afterMove = () => {
    const ms = E.legal(st), chk = E.inCheck(st), meW = me === 'w';
    const rep = keys.filter(k => k === keys[keys.length - 1]).length;
    if (!ms.length) {
      over = true;
      if (chk) (st.w !== meW) ? status('Checkmate! You win!', '#51cf66') : status('Checkmate. The bot wins.', '#ff6b6b');
      else status('Stalemate. Draw.');
    } else if (E.dead(st.b)) { over = true; status('Draw: not enough material.'); }
    else if (rep >= 3) { over = true; status('Draw: the same position came up three times.'); }
    else if (st.h >= 100) { over = true; status('Draw: 50 moves without a capture or pawn move.'); }
    else if (myTurn()) status(chk ? 'Check! Your move.' : 'Your move', chk ? '#ff6b6b' : '#bababa');
    else status(chk ? 'Check! Bot is thinking...' : 'Bot is thinking...', chk ? '#ffa94d' : '#bababa');
    ml.textContent = moves.map((x, i) => (i % 2 ? '' : (i / 2 + 1) + '. ') + x.san).join(' ');
    ml.scrollTop = ml.scrollHeight;
    hnBtn.disabled = over || !myTurn();
    save();
  };

  const order = () => { const a = [...Array(64).keys()]; return me === 'b' ? a.reverse() : a; };
  const render = () => {
    grid.textContent = '';
    const ks = E.inCheck(st) ? st.b.indexOf(st.w ? 'K' : 'k') : -1;
    order().forEach((i, n) => {
      const el = document.createElement('div'), p = st.b[i];
      el.className = 's ' + (((i >> 3) + (i & 7)) % 2 ? 'd' : 'l');
      el.dataset.i = i;
      if (last && (i === last.f || i === last.t)) el.classList.add('lm');
      if (hint && (i === hint.f || i === hint.t)) el.classList.add('hint');
      if (i === sel) el.classList.add('sel');
      if (i === ks) el.classList.add('chk');
      const tg = targets.find(m => m.t === i);
      if (tg) el.classList.add('mv', ...(p || tg.ep ? ['cap'] : []));
      if (p) { el.append(GLYPH[p.toLowerCase()] + '\uFE0E'); el.classList.add(E.isW(p) ? 'w' : 'bl'); }
      if (n % 8 === 7) el.append(Object.assign(document.createElement('span'), { className: 'co r', textContent: 8 - (i >> 3) }));
      if (n >= 56) el.append(Object.assign(document.createElement('span'), { className: 'co f', textContent: 'abcdefgh'[i & 7] }));
      grid.appendChild(el);
    });
  };

  const choosePromo = () => new Promise(res => {
    pp.textContent = ''; pp.hidden = false;
    for (const l of ['q', 'r', 'b', 'n']) {
      const d = document.createElement('div'); d.textContent = GLYPH[l] + '\uFE0E'; d.title = { q: 'Queen', r: 'Rook', b: 'Bishop', n: 'Knight' }[l];
      d.style.color = me === 'w' ? '#fff' : '#161616'; if (me === 'w') d.style.textShadow = '0 0 2px #000,0 0 2px #000';
      d.onclick = () => { pp.hidden = true; res(l); };
      pp.append(d);
    }
  });

  const play = async m => {
    const s0 = st;
    hist.push({ s: st, last }); moves.push({ m, san: san(s0, m) });
    st = E.make(st, m); keys.push(E.posKey(st)); last = m; sel = null; targets = []; hint = null;
    afterMove(); render();
    if (!over && !myTurn()) botMove();
  };
  const botMove = async () => {
    busy = true; const my = token;
    const bm = await think(st, LEVELS[+lvSel.value]);
    if (my !== token) return;
    busy = false;
    if (bm) play(bm);
  };

  const tryMove = async i => {
    const mvs = targets.filter(m => m.t === i);
    if (!mvs.length) return false;
    let m = mvs[0];
    if (m.promo) { const l = await choosePromo(); m = { ...m, promo: l }; }
    play(m); return true;
  };
  const select = i => {
    const p = st.b[i];
    if (p && E.isW(p) === (me === 'w')) { sel = i; targets = E.legal(st).filter(m => m.f === i); }
    else { sel = null; targets = []; }
    render();
  };

  // click to move, or drag a piece
  let dragFrom = -1, ghost = null, moved = false;
  const sqAt = (x, y) => { const e = root.elementFromPoint ? root.elementFromPoint(x, y) : null; const s = e && e.closest && e.closest('.s'); return s ? +s.dataset.i : -1; };
  grid.addEventListener('pointerdown', async e => {
    const s = e.target.closest('.s'); if (!s || busy || over || !myTurn() || !pp.hidden) return;
    const i = +s.dataset.i;
    if (sel !== null && i !== sel && targets.some(m => m.t === i)) { await tryMove(i); return; }
    select(i);
    if (sel === i) {
      dragFrom = i; moved = false; grid.setPointerCapture(e.pointerId);
      ghost = document.createElement('div'); ghost.className = 'ghost ' + (me === 'w' ? 'w' : 'bl'); ghost.textContent = GLYPH[st.b[i].toLowerCase()] + '\uFE0E';
      ghost.style.left = e.clientX + 'px'; ghost.style.top = e.clientY + 'px'; ghost.hidden = true; $('.box').append(ghost);
    }
  });
  grid.addEventListener('pointermove', e => {
    if (dragFrom < 0) return;
    moved = true; ghost.hidden = false; ghost.style.left = e.clientX + 'px'; ghost.style.top = e.clientY + 'px';
    const s = grid.querySelector('[data-i="' + dragFrom + '"]'); if (s) s.classList.add('lift');
  });
  const endDrag = async e => {
    if (dragFrom < 0) return;
    const from = dragFrom; dragFrom = -1; if (ghost) { ghost.remove(); ghost = null; }
    if (!moved) return;
    const to = sqAt(e.clientX, e.clientY);
    if (to >= 0 && to !== from && await tryMove(to)) return;
    render();
  };
  grid.addEventListener('pointerup', endDrag);
  grid.addEventListener('pointercancel', () => { dragFrom = -1; if (ghost) { ghost.remove(); ghost = null; } render(); });

  const reset = replay => {
    token++; st = E.start(); hist = []; moves = []; keys = [E.posKey(st)]; last = null; sel = null; targets = []; busy = false; over = false; hint = null;
    me = sdSel.value; tt.textContent = '\u265F Chess (you are ' + (me === 'w' ? 'White' : 'Black') + ')';
    for (const m of replay || []) {                       // resume a saved game
      const ok = E.legal(st).find(x => x.f === m.f && x.t === m.t && (x.promo ? true : !m.promo));
      if (!ok) break;
      const mm = { ...ok, ...(m.promo ? { promo: m.promo } : {}) };
      hist.push({ s: st, last }); moves.push({ m: mm, san: san(st, mm) }); st = E.make(st, mm); keys.push(E.posKey(st)); last = mm;
    }
    afterMove(); render();
    if (!over && !myTurn()) botMove();
  };

  $('.nw').onclick = () => reset();
  sdSel.onchange = () => reset();
  lvSel.onchange = save;
  $('.un').onclick = () => {
    if (!hist.length) return;
    token++; busy = false;
    do { const h = hist.pop(); moves.pop(); keys.pop(); st = h.s; last = h.last; } while (!myTurn() && hist.length);
    over = false; sel = null; targets = []; hint = null; afterMove(); render();
    if (!myTurn()) botMove();                           // only happens if you play Black and undid the bot's first move
  };
  hnBtn.onclick = async () => {
    if (busy || over || !myTurn()) return;
    hnBtn.disabled = true; status('Looking for a good move...');
    const my = token, m = await think(st, HINT);
    if (my !== token) return;
    hint = m; afterMove(); render();
    if (m) status('Hint: ' + san(st, m));
  };
  const destroy = () => { token++; try { worker && worker.terminate(); } catch {} host.remove(); };
  host._destroy = destroy; $('.x').onclick = destroy;
  for (const t of ['keydown', 'keyup', 'keypress']) $('.box').addEventListener(t, e => e.stopPropagation());

  let drag = false, dx = 0, dy = 0;
  hd.addEventListener('pointerdown', e => {
    if (e.target.classList.contains('x')) return;
    drag = true; const r = host.getBoundingClientRect(); dx = e.clientX - r.left; dy = e.clientY - r.top;
    hd.setPointerCapture(e.pointerId); e.preventDefault();
  });
  hd.addEventListener('pointermove', e => { if (drag) { host.style.left = (e.clientX - dx) + 'px'; host.style.top = (e.clientY - dy) + 'px'; host.style.right = 'auto'; } });
  hd.addEventListener('pointerup', () => { drag = false; });

  reset(saved.moves);
})();
