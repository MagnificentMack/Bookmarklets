(() => {
  // Remembers the last addresses and the window size (saved per website, in this site's storage)
  const SAVE = "__ifw_v2";
  const mem = (() => { try { return JSON.parse(localStorage.getItem(SAVE)) || {}; } catch { return {}; } })();
  const store = () => { try { localStorage.setItem(SAVE, JSON.stringify(mem)); } catch {} };
  mem.urls = mem.urls || [];
  const fix = u => {
    u = String(u || "").trim();
    if (!u) return "";
    if (!/^(https?|file|about|blob):/i.test(u)) {
      if (!/^[^\s]+\.[^\s]+/.test(u) && !/^localhost/.test(u)) return "https://www.google.com/search?igu=1&q=" + encodeURIComponent(u);   // words: search instead
      u = (/^(localhost|127\.|192\.168\.|10\.)/.test(u) ? "http://" : "https://") + u;
    }
    return /^https?:\/\/$/i.test(u) ? "" : u;
  };
  let u = fix(prompt("Enter a web address (or words to search):", mem.urls[0] || "https://"));
  if (!u) return;
  const E = (t, c, p, x) => {
    const n = document.createElement(t);
    if (c) n.className = c;
    if (x) n.textContent = x;
    if (p) p.append(n);
    return n;
  };
  const host = E("div"),
    root = host.attachShadow({ mode: "open" });
  host.style.cssText = "all:initial;position:fixed;display:block";
  E(
    "style",
    0,
    root,
    ".w{position:absolute;inset:0;display:flex;flex-direction:column;background:#fff;border-radius:8px;box-shadow:0 8px 30px rgba(0,0,0,.4);overflow:hidden;font:12px system-ui,sans-serif}.t{height:28px;flex:none;display:flex;align-items:center;gap:2px;padding:0 4px 0 10px;background:#2b2b2f;color:#ddd;cursor:move;user-select:none;touch-action:none}.t input{flex:1;min-width:40px;background:#1c1c1f;color:#ddd;border:1px solid #3a3a40;border-radius:4px;padding:2px 6px;font:12px system-ui,sans-serif;outline:none;cursor:text}.t input:focus{border-color:#4f8bff}.nb{position:absolute;left:8px;right:8px;top:34px;z-index:4;background:#2b2b2f;color:#ddd;border-radius:6px;padding:6px 10px;font:12px system-ui,sans-serif;box-shadow:0 4px 14px rgba(0,0,0,.4)}.nb[hidden]{display:none}.nb a{color:#8cb4ff;cursor:pointer;text-decoration:underline}button{all:unset;width:26px;height:22px;text-align:center;line-height:22px;cursor:pointer;border-radius:4px;font-size:14px}button:hover{background:#555}button.x:hover{background:#d33}iframe{flex:1;border:0;background:#fff}.h{position:absolute;z-index:5;touch-action:none}",
  );
  const w = E("div", "w", root),
    bar = E("div", "t", w),
    ttl = E("input", "", bar);
  ttl.value = u;
  ttl.title = "Type an address and press Enter";
  ttl.setAttribute("list", "__ifw_list");
  const dl = E("datalist", "", w);
  dl.id = "__ifw_list";
  const note = E("div", "nb", w);
  note.hidden = true;
  let noteT = 0;
  const remember = x => {
    mem.urls = [x, ...mem.urls.filter(y => y !== x)].slice(0, 12);
    store();
    dl.textContent = "";
    mem.urls.forEach(y => { const o = E("option", "", dl); o.value = y; });
  };
  ["keydown", "keyup", "keypress"].forEach(t => ttl.addEventListener(t, e => e.stopPropagation()));
  const g = { l: 0, t: 0, w: 0, h: 0 };
  let mn = 0,
    mx = 0,
    pre;
  const front = () => {
    host.style.zIndex = window.__ifz = Math.min(2147483647, (window.__ifz || 2147483000) + 1);
  };
  const set = (l, t, wd, h) => {
    wd = Math.max(260, wd);
    h = Math.max(160, h);
    l = Math.min(Math.max(l, 40 - wd), innerWidth - 40);
    t = Math.min(Math.max(t, 0), innerHeight - 28);
    Object.assign(g, { l, t, w: wd, h });
    Object.assign(host.style, { left: l + "px", top: t + "px", width: wd + "px", height: (mn ? 28 : h) + "px" });
  };
  const drag = (el, fn) => {
    el.onpointerdown = (e) => {
      if (e.button || e.target.tagName === "BUTTON" || e.target.tagName === "INPUT" || mx) return;
      e.preventDefault();
      front();
      if (mn && el !== bar) {
        mn = 0;
        ifr.hidden = false;
        set(g.l, g.t, g.w, g.h);
      }
      const s = { x: e.clientX, y: e.clientY, ...g };
      el.setPointerCapture(e.pointerId);
      el.onpointermove = (v) => fn(v.clientX - s.x, v.clientY - s.y, s);
      ifr.style.pointerEvents = "none";                 // the page inside must not steal the mouse while moving
      el.onpointerup = el.onpointercancel = () => {
        el.onpointermove = null;
        ifr.style.pointerEvents = "";
        if (!mx && !mn) { mem.size = { w: g.w, h: g.h }; store(); }
      };
    };
  };
  const B = (x, tip, f, c) => {
    const b = E("button", c || "", bar, x);
    b.title = tip;
    b.onclick = f;
    return b;
  };
  const ifr = E("iframe", "", w);
  ifr.setAttribute("allow", "fullscreen; clipboard-read; clipboard-write; autoplay");
  const go = x => {
    x = fix(x);
    if (!x) return;
    u = x; ttl.value = x; ifr.src = x; remember(x);
    // Many big sites refuse to be shown inside another page; the browser then shows an empty or error frame
    note.textContent = "";
    note.append("If this stays blank, the site does not allow being shown in a window. ");
    const a = E("a", "", note, "Open it in a new tab");
    a.onclick = () => open(u, "_blank", "noopener");
    note.hidden = false;
    clearTimeout(noteT);
    noteT = setTimeout(() => { note.hidden = true; }, 6000);
  };
  ttl.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); go(ttl.value); ttl.blur(); } });
  ifr.addEventListener("load", () => { clearTimeout(noteT); noteT = setTimeout(() => { note.hidden = true; }, 2500); });
  go(u);
  const tm = () => {
    if (mx) {
      mx = 0;
      set(pre.l, pre.t, pre.w, pre.h);
    } else {
      if (mn) {
        mn = 0;
        ifr.hidden = false;
      }
      pre = { ...g };
      mx = 1;
      set(0, 0, innerWidth, innerHeight);
    }
  };
  const bl = () => {
    if (document.activeElement === host) front();
  };
  const rz = () => {
    mx ? set(0, 0, innerWidth, innerHeight) : set(g.l, g.t, g.w, g.h);
  };
  addEventListener("blur", bl);
  addEventListener("resize", rz);
  B("\u21BB", "Reload", () => {
    try {
      ifr.contentWindow.location.reload();
    } catch (e) {
      ifr.src = ifr.src;
    }
  });
  B("\u2197", "Open in new tab", () => open(u, "_blank", "noopener"));
  B("\u2013", "Minimize / restore", () => {
    if (mx) return;
    mn = !mn;
    ifr.hidden = mn;
    set(g.l, g.t, g.w, g.h);
  });
  B("\u25A1", "Maximize", tm);
  B(
    "\u00D7",
    "Close",
    () => {
      removeEventListener("blur", bl);
      removeEventListener("resize", rz);
      host.remove();
    },
    "x",
  );
  bar.ondblclick = (e) => {
    if (e.target.tagName !== "BUTTON" && e.target.tagName !== "INPUT") tm();
  };
  drag(bar, (dx, dy, s) => set(s.l + dx, s.t + dy, s.w, s.h));
  ["n", "s", "e", "w", "ne", "nw", "se", "sw"].forEach((d) => {
    const z = E("div", "h", w),
      c = d.length > 1 ? 12 : 6,
      V = /[ns]/.test(d),
      H = /[ew]/.test(d);
    let css = "cursor:" + d + "-resize;";
    css += d.includes("n") ? "top:0;" : d.includes("s") ? "bottom:0;" : "top:12px;bottom:12px;";
    css += d.includes("w") ? "left:0;" : d.includes("e") ? "right:0;" : "left:12px;right:12px;";
    css += (V ? "height:" + c + "px;" : "") + (H ? "width:" + c + "px;" : "");
    z.style.cssText = css;
    drag(z, (dx, dy, s) => {
      let l = s.l,
        t = s.t,
        wd = s.w,
        h = s.h;
      if (d.includes("e")) wd = s.w + dx;
      if (d.includes("s")) h = s.h + dy;
      if (d.includes("w")) {
        wd = Math.max(260, s.w - dx);
        l = s.l + s.w - wd;
      }
      if (d.includes("n")) {
        h = Math.max(160, s.h - dy);
        t = s.t + s.h - h;
      }
      set(l, t, wd, h);
    });
  });
  const n = (window.__ifn = (window.__ifn || 0) + 1),
    o = 60 + (n % 8) * 30;
  set(o, o, Math.min((mem.size && mem.size.w) || 760, innerWidth - 40), Math.min((mem.size && mem.size.h) || 520, innerHeight - 40));
  front();
  (document.body || document.documentElement).append(host);
})();
