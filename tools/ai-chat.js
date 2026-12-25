(() => {
  const ID = '__aichat_tool';
  const old = document.getElementById(ID);
  if (old) { old._destroy ? old._destroy() : old.remove(); return; }
  const P = window.APIPool;
  if (!P) { alert('AI chat needs lib/apipool.js. In tools.json, give this tool "needs": ["lib/apipool.js"].'); return; }
  if (!P.capture) { alert('AI chat needs the newer lib/apipool.js (version 2). Update the hub (Settings > Update now) and try again.'); return; }
  const el = (tag, props = {}, ...kids) => { const e = document.createElement(tag); Object.assign(e, props); kids.forEach(k => k != null && e.append(k)); return e; };
  const LS = '__aichat_v2', lsGet = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch { return d; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
  const saved = lsGet(LS, {});

  const host = el('div', { id: ID });
  const W0 = Math.min(saved.w || 400, innerWidth - 16), H0 = Math.min(saved.h || 540, innerHeight - 16);
  host.style.cssText = 'all:initial;position:fixed;z-index:2147483647;' + (saved.x != null
    ? 'left:' + Math.max(0, Math.min(saved.x, innerWidth - 80)) + 'px;top:' + Math.max(0, Math.min(saved.y, innerHeight - 40)) + 'px'
    : 'right:20px;bottom:20px');
  const root = host.attachShadow({ mode: 'open' });
  root.innerHTML = `
    <style>
      *{box-sizing:border-box}[hidden]{display:none!important}
      .box{width:${W0}px;height:${H0}px;min-width:300px;min-height:320px;max-width:98vw;max-height:96vh;resize:both;overflow:hidden;display:flex;flex-direction:column;
        background:#16181d;color:#e8e9ed;border:1px solid #2c303a;border-radius:12px;box-shadow:0 12px 40px rgba(0,0,0,.55);font:14px/1.45 system-ui,sans-serif;position:relative}
      .box.drop::after{content:'Drop a picture to send it';position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(59,111,216,.35);border:2px dashed #8cb4ff;border-radius:12px;font-weight:700}
      .hd{display:flex;align-items:center;gap:6px;padding:8px 10px;border-bottom:1px solid #2c303a;cursor:move;user-select:none;font-weight:700}
      .hd .sp{flex:1}.ic{cursor:pointer;color:#9aa0b0;padding:2px 7px;border-radius:6px;font-weight:400;font-size:13px}.ic:hover{background:#2b303b;color:#fff}
      .list{flex:1;overflow:auto;padding:10px 12px;display:flex;flex-direction:column;gap:8px}
      .m{max-width:92%;padding:7px 11px;border-radius:12px;white-space:pre-wrap;overflow-wrap:anywhere;position:relative}
      .u{align-self:flex-end;background:#2b4a8a}.a{align-self:flex-start;background:#262a33}.e{align-self:stretch;background:#3d1f1f;color:#ffb4ab;font-size:12.5px}
      .m img{display:block;max-width:100%;max-height:160px;border-radius:8px;margin-bottom:6px;cursor:zoom-in}
      .m .noimg{display:block;font-size:12px;opacity:.7;margin-bottom:4px}
      .m pre{white-space:pre;overflow:auto;background:#0f1116;border:1px solid #2c303a;border-radius:8px;padding:8px;margin:6px 0;font:12.5px/1.4 ui-monospace,Consolas,monospace;position:relative}
      .m code{background:#0f1116;border-radius:4px;padding:0 4px;font:12.5px ui-monospace,Consolas,monospace}.m pre code{background:none;padding:0}
      .m pre .cp{position:absolute;top:4px;right:4px}
      .tools{display:flex;gap:4px;align-self:flex-start;margin-top:-4px}
      .cp,.rt{background:#2b303b;color:#c8ccd8;border:0;border-radius:6px;padding:1px 7px;font:11.5px system-ui,sans-serif;cursor:pointer}.cp:hover,.rt:hover{background:#363c4a;color:#fff}
      .meta{align-self:flex-start;color:#8b90a0;font-size:11.5px;margin-top:-4px}.meta.sw{color:#e3b341}
      .att{display:flex;align-items:center;gap:8px;margin:0 8px;padding:6px;border:1px solid #2c303a;border-bottom:0;border-radius:10px 10px 0 0;background:#1b1e25;font-size:12px;color:#aab0c0}
      .att img{height:42px;max-width:80px;object-fit:cover;border-radius:6px}.att .sp{flex:1}
      .cmp{display:flex;gap:6px;padding:8px;border-top:1px solid #2c303a;align-items:flex-end}
      textarea{flex:1;resize:none;background:#12141a;color:#e8e9ed;border:1px solid #2c303a;border-radius:10px;padding:8px 10px;font:inherit;outline:none;max-height:120px;min-height:36px}
      textarea:focus{border-color:#3b6fd8}
      .btn{background:#2b303b;color:#e8e9ed;border:0;border-radius:10px;height:36px;min-width:36px;padding:0 10px;cursor:pointer;font:inherit}.btn:hover{background:#363c4a}
      .btn.live{box-shadow:inset 0 0 0 2px #3fb950}
      .send{background:#3b6fd8;color:#fff;font-weight:600;padding:0 14px}.send:hover{background:#4a7be0}.send.stop{background:#b3392f}
      .btn:disabled{opacity:.5;cursor:default}
      .hint{color:#8b90a0;font-size:12.5px;text-align:center;margin:auto 0;line-height:1.5;white-space:pre-line}
      .zoom{position:absolute;inset:0;background:rgba(0,0,0,.85);display:flex;align-items:center;justify-content:center;cursor:zoom-out;z-index:2}.zoom img{max-width:96%;max-height:96%}
    </style>
    <div class='box'>
      <div class='hd'><span>AI chat</span><span class='sp'></span>
        <span class='ic share' title='Stop sharing the screen' hidden>Stop sharing</span><span class='ic nc' title='Start a new chat'>New chat</span><span class='ic x' title='Close (the chat is kept)'>\u2715</span></div>
      <div class='list'></div>
      <div class='att' hidden><img><span class='sp'></span><span class='ic rm' title='Remove the picture'>\u2715</span></div>
      <div class='cmp'><button class='btn shot' title='Screenshot: drag around part of the screen, or press Enter for all of it (Alt+S)'>\uD83D\uDCF7</button>
        <textarea rows='1' placeholder='Ask anything... (paste or drop a picture too)'></textarea><button class='btn send'>Send</button></div>
    </div>`;
  document.body.appendChild(host);
  const $ = q => root.querySelector(q), box = $('.box'), list = $('.list'), ta = $('textarea'), send = $('.send'), hd = $('.hd'), shot = $('.shot');
  const att = $('.att'), attImg = $('.att img'), attTxt = $('.att .sp'), shareBtn = $('.share');

  // hist: [{role, content, image?, meta?, switched?, err?}]   (pictures are kept for this session only)
  let hist = (saved.hist || []).filter(m => m && typeof m.content === 'string'), busy = false, ctl = null, pending = null, lastFail = null;
  const persist = () => lsSet(LS, { ...lsGet(LS, {}), hist: hist.slice(-60).map(m => { const c = { ...m }; if (c.image) { delete c.image; c.hadImage = 1; } return c; }) });

  // ---- small, safe markdown: ``` code blocks, `inline code`, **bold** ----
  const copyBtn = (getText, label = 'Copy') => {
    const b = el('button', { className: 'cp', textContent: label });
    b.onclick = e => { e.stopPropagation(); navigator.clipboard.writeText(getText()).then(() => { b.textContent = 'Copied'; setTimeout(() => (b.textContent = label), 1200); }).catch(() => { b.textContent = 'Could not copy'; }); };
    return b;
  };
  const inline = (parent, text) => {
    const re = /(`[^`\n]+`|\*\*[^*\n]+\*\*)/g; let last = 0, m;
    while ((m = re.exec(text))) {
      if (m.index > last) parent.append(text.slice(last, m.index));
      const t = m[0];
      parent.append(t[0] === '`' ? el('code', { textContent: t.slice(1, -1) }) : el('b', { textContent: t.slice(2, -2) }));
      last = m.index + t.length;
    }
    if (last < text.length) parent.append(text.slice(last));
  };
  const rich = (parent, text) => {
    const parts = text.split(/```[^\n]*\n?/);
    parts.forEach((p, i) => {
      if (i % 2) { const code = p.replace(/\n$/, ''); const pre = el('pre', {}, el('code', { textContent: code })); pre.append(copyBtn(() => code)); parent.append(pre); }
      else if (p) inline(parent, p);
    });
  };
  const zoom = src => { const z = el('div', { className: 'zoom' }, el('img', { src })); z.onclick = () => z.remove(); box.append(z); };

  const view = status => {
    list.textContent = '';
    if (!hist.length && !status) list.append(el('div', { className: 'hint', textContent: 'Ask a question, or press \uD83D\uDCF7 to send a screenshot of this page with it.\nYou can also paste or drop a picture. If one of your API keys runs out, the next one is used automatically.' }));
    hist.forEach((m, i) => {
      const b = el('div', { className: 'm ' + (m.role === 'user' ? 'u' : m.err ? 'e' : 'a') });
      if (m.image) { const im = el('img', { src: 'data:image/jpeg;base64,' + m.image, title: 'Click to enlarge' }); im.onclick = () => zoom(im.src); b.append(im); }
      else if (m.hadImage) b.append(el('span', { className: 'noimg', textContent: '[picture from an earlier session]' }));
      if (m.role === 'assistant' && !m.err) rich(b, m.content); else b.append(m.content);
      list.append(b);
      if (m.role === 'assistant' && !m.err) list.append(el('div', { className: 'tools' }, copyBtn(() => m.content)));
      if (m.err && i === hist.length - 1 && lastFail) { const r = el('button', { className: 'rt', textContent: 'Try again' }); r.onclick = retry; list.append(el('div', { className: 'tools' }, r)); }
      if (m.meta) list.append(el('div', { className: 'meta' + (m.switched ? ' sw' : ''), textContent: m.meta }));
    });
    if (status) list.append(el('div', { className: 'meta', textContent: status }));
    list.scrollTop = list.scrollHeight;
  };
  const syncShare = () => { const on = P.capturing(); shareBtn.hidden = !on; shot.classList.toggle('live', on); };
  const setPending = p => {
    pending = p; att.hidden = !p;
    if (p) { attImg.src = p.url; attTxt.textContent = 'Picture attached (' + p.w + '\u00D7' + p.h + ')'; }
    syncShare();
  };
  const setBusy = b => { busy = b; send.textContent = b ? 'Stop' : 'Send'; send.classList.toggle('stop', b); shot.disabled = b; };

  async function ask(msgsForApi) {
    ctl = new AbortController(); setBusy(true); view('Thinking...');
    try {
      const r = await P.ask({ messages: msgsForApi, signal: ctl.signal, onTry: s => view('Trying ' + s.entry.label + ' / ' + s.model + '...') });
      const sw = r.attempts.filter(a => a.skipped || a.error);
      hist.push({ role: 'assistant', content: r.text, meta: 'via ' + r.label + ' \u00B7 ' + r.model + (sw.length ? '  (skipped: ' + sw.map(a => a.label + ' / ' + a.model.split('/').pop()).join(', ') + ')' : ''), switched: !!sw.length });
      lastFail = null;
    } catch (e) {
      hist.push({ role: 'assistant', content: e.stopped ? 'Stopped.' : e.message, err: true });
      lastFail = msgsForApi;
    }
    ctl = null; setBusy(false); persist(); view(); ta.focus();
  }
  const apiMsgs = () => {
    const ok = hist.filter(m => !m.err).slice(-16);
    let pics = 0;                                    // send at most the 3 newest pictures, to keep requests small and fast
    for (let i = ok.length - 1; i >= 0; i--) if (ok[i].image && ++pics > 3) ok[i] = { ...ok[i], image: '' };
    return ok.map(m => ({ role: m.role, content: m.content, ...(m.image ? { image: m.image } : {}) }));
  };
  function go() {
    if (busy) { if (ctl) ctl.abort(); return; }
    const text = ta.value.trim();
    if (!text && !pending) return;
    ta.value = ''; ta.style.height = 'auto';
    hist.push({ role: 'user', content: text || 'What is in this picture? Answer any question it shows.', ...(pending ? { image: pending.data } : {}) });
    setPending(null);
    ask(apiMsgs());
  }
  function retry() { if (busy || !lastFail) return; if (hist.length && hist[hist.length - 1].err) hist.pop(); ask(lastFail); }

  async function screenshot() {
    if (busy) return;
    try { setPending(await P.capture({ hide: [host], select: true })); ta.focus(); }
    catch (e) {
      if (e.name === 'NotAllowedError') view('Screen sharing was cancelled.');
      else if (e.name !== 'AbortError') { hist.push({ role: 'assistant', content: e.message, err: true }); view(); }
    } finally { syncShare(); }
  }
  async function attachFile(file) {
    if (!file || !/^image\//.test(file.type)) return;
    try { setPending(await P.toJpeg(file)); ta.focus(); } catch { view('That picture could not be read.'); }
  }

  send.onclick = go;
  shot.onclick = screenshot;
  shareBtn.onclick = () => { P.stopCapture(); syncShare(); };
  $('.rm').onclick = () => setPending(null);
  ta.addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); go(); }
    else if (e.key === 'Escape' && busy && ctl) ctl.abort();
  });
  ta.addEventListener('input', () => { ta.style.height = 'auto'; ta.style.height = Math.min(ta.scrollHeight, 120) + 'px'; });
  ta.addEventListener('paste', e => { const f = [...(e.clipboardData ? e.clipboardData.files : [])].find(f => /^image\//.test(f.type)); if (f) { e.preventDefault(); attachFile(f); } });
  box.addEventListener('dragover', e => { if ([...e.dataTransfer.types].includes('Files')) { e.preventDefault(); box.classList.add('drop'); } });
  box.addEventListener('dragleave', e => { if (e.target === box) box.classList.remove('drop'); });
  box.addEventListener('drop', e => { box.classList.remove('drop'); const f = [...e.dataTransfer.files].find(f => /^image\//.test(f.type)); if (f) { e.preventDefault(); attachFile(f); } });
  $('.nc').onclick = () => { if (busy) return; hist = []; lastFail = null; setPending(null); persist(); view(); ta.focus(); };
  for (const t of ['keydown', 'keyup', 'keypress']) box.addEventListener(t, e => {
    if (t === 'keydown' && e.altKey && e.code === 'KeyS') { e.preventDefault(); screenshot(); }
    e.stopPropagation();
  });

  // remember where the window is and how big
  const savePos = () => { const r = host.getBoundingClientRect(); lsSet(LS, { ...lsGet(LS, {}), x: Math.round(r.left), y: Math.round(r.top), w: box.offsetWidth, h: box.offsetHeight }); };
  let rzT = 0;
  const ro = window.ResizeObserver ? new ResizeObserver(() => { clearTimeout(rzT); rzT = setTimeout(savePos, 400); }) : null;
  const destroy = () => { if (ctl) ctl.abort(); if (ro) ro.disconnect(); host.remove(); };
  host._destroy = destroy; $('.x').onclick = destroy;
  let drag = false, dx = 0, dy = 0;
  hd.addEventListener('pointerdown', e => { if (e.target.classList.contains('ic')) return; drag = true; const r = host.getBoundingClientRect(); dx = e.clientX - r.left; dy = e.clientY - r.top; hd.setPointerCapture(e.pointerId); e.preventDefault(); });
  hd.addEventListener('pointermove', e => { if (drag) { host.style.left = Math.max(0, Math.min(e.clientX - dx, innerWidth - 60)) + 'px'; host.style.top = Math.max(0, Math.min(e.clientY - dy, innerHeight - 30)) + 'px'; host.style.right = 'auto'; host.style.bottom = 'auto'; } });
  hd.addEventListener('pointerup', () => { if (drag) { drag = false; savePos(); } });
  syncShare(); view(); setTimeout(() => { ta.focus(); if (ro) ro.observe(box); }, 50);
})();
