/* Lit figures: the director's proposal for Basalt's charts. Prototype only.
   The number is the headline and the legend at once: picking a day changes the number in place, so nothing floats and nothing moves.
   Marks carry the page's one light: a bar is a column that catches more light the higher it stands, and a line throws a falloff under it.
   A day that was not observed is an empty seat, never a zero.

   figure.lit[data-lit="bar|line|ring"] holding one JSON script (type application/json):
   bar:  { title, unit, days[], values[(n|null)], reasons{ISO: words}, plan: n | n[], summary, height }
   line: { title, unit, days[], values[(n|null)], smooth: 7, decimals, band: [lo, hi], summary, height, compare: "since" }
   ring: { title, value, target, unit, note }                                                                                    */
(function () {
  const NS = "http://www.w3.org/2000/svg";
  let uid = 0;
  const svgEl = (name, attrs, parent) => { const e = document.createElementNS(NS, name); for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; };
  const html = (tag, cls, text, parent) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; if (parent) parent.appendChild(e); return e; };
  const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const num = (v, d = 0) => new Intl.NumberFormat("en-US", { minimumFractionDigits: d, maximumFractionDigits: d }).format(v);
  const day = (iso, opts) => new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", ...opts }).format(new Date(iso + "T00:00:00Z"));
  const dayLong = (iso) => day(iso, { weekday: "short", day: "numeric", month: "short" });
  const dayShort = (iso) => day(iso, { day: "numeric", month: "short" });

  function niceMax(v) {
    const p = Math.pow(10, Math.floor(Math.log10(v)));
    for (const m of [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]) if (m * p >= v) return m * p;
    return 10 * p;
  }
  const short = (v) => (v >= 1000 ? (v / 1000) % 1 === 0 ? v / 1000 + "k" : (v / 1000).toFixed(1) + "k" : String(v));

  /* A number that counts to its value instead of jumping, in a seat as wide as its widest form. */
  function glide(node, to, d, ms) {
    const from = node._v == null ? to : node._v;
    node._v = to;
    cancelAnimationFrame(node._raf);
    if (reduced() || from === to || !ms) { node.textContent = num(to, d); return; }
    const t0 = performance.now();
    const step = (t) => {
      const k = Math.min(1, (t - t0) / ms), e = 1 - Math.pow(1 - k, 4);
      node.textContent = num(from + (to - from) * e, d);
      if (k < 1) node._raf = requestAnimationFrame(step);
    };
    node._raf = requestAnimationFrame(step);
  }

  /* Monotone cubic through points (Fritsch-Carlson): a smooth line that never overshoots a reading. */
  function monotone(pts) {
    const n = pts.length;
    if (n < 2) return n ? `M${pts[0][0]},${pts[0][1]}` : "";
    const dx = [], dy = [], m = [], t = new Array(n);
    for (let i = 0; i < n - 1; i++) { dx[i] = pts[i + 1][0] - pts[i][0]; dy[i] = pts[i + 1][1] - pts[i][1]; m[i] = dy[i] / dx[i]; }
    t[0] = m[0]; t[n - 1] = m[n - 2];
    for (let i = 1; i < n - 1; i++) t[i] = m[i - 1] * m[i] <= 0 ? 0 : (2 * m[i - 1] * m[i]) / (m[i - 1] + m[i]);
    let d = `M${pts[0][0].toFixed(2)},${pts[0][1].toFixed(2)}`;
    for (let i = 0; i < n - 1; i++) {
      const h = dx[i] / 3;
      d += `C${(pts[i][0] + h).toFixed(2)},${(pts[i][1] + t[i] * h).toFixed(2)} ${(pts[i + 1][0] - h).toFixed(2)},${(pts[i + 1][1] - t[i + 1] * h).toFixed(2)} ${pts[i + 1][0].toFixed(2)},${pts[i + 1][1].toFixed(2)}`;
    }
    return d;
  }

  function frame(fig, data) {
    fig.textContent = "";
    const head = html("div", "lit-head", null, fig);
    const title = html("h3", "lit-title", data.title, head);
    title.id = "lit-t" + ++uid;
    const toggle = html("button", "lit-toggle", "Table", head);
    toggle.type = "button"; toggle.setAttribute("aria-pressed", "false");
    const readout = html("div", "lit-readout", null, fig);
    const figure = html("span", "lit-figure", null, readout);
    const unit = html("span", "lit-unit", data.unit || "", readout);
    const context = html("p", "lit-context", null, fig);
    const plot = html("div", "lit-plot", null, fig);
    plot.tabIndex = 0; plot.setAttribute("role", "group"); plot.setAttribute("aria-roledescription", "chart"); plot.setAttribute("aria-labelledby", title.id);
    const live = html("span", "visually-hidden", null, fig); live.setAttribute("aria-live", "polite");
    const table = html("div", "lit-table table-wrap", null, fig); table.hidden = true; table.setAttribute("role", "region"); table.setAttribute("aria-label", data.title + ", as a table"); table.tabIndex = 0;
    const cap = html("figcaption", "lit-caption", data.summary || "", fig);
    cap.id = "lit-c" + uid; plot.setAttribute("aria-describedby", cap.id);
    toggle.addEventListener("click", () => {
      const on = table.hidden;
      table.hidden = !on; plot.hidden = on; toggle.setAttribute("aria-pressed", String(on)); toggle.textContent = on ? "Chart" : "Table";
    });
    return { figure, unit, context, plot, live, table };
  }

  function fillTable(holder, data, cols) {
    const t = html("table", null, null, holder), head = html("tr", null, null, html("thead", null, null, t));
    for (const c of cols) html("th", null, c.name, head).scope = "col";
    const body = html("tbody", null, null, t);
    for (let i = data.days.length - 1; i >= 0; i--) {
      const tr = html("tr", null, null, body);
      const th = html("th", null, dayLong(data.days[i]), tr); th.scope = "row";
      for (const c of cols.slice(1)) html("td", null, c.cell(i), tr);
    }
  }

  /* One light for every mark in a plot: brightest at the top of the plot, so a taller mark reaches brighter light. */
  function light(svg, top, bottom) {
    const id = "lit-g" + ++uid, defs = svgEl("defs", {}, svg);
    const g = svgEl("linearGradient", { id, gradientUnits: "userSpaceOnUse", x1: 0, x2: 0, y1: top, y2: bottom }, defs);
    svgEl("stop", { offset: 0, "stop-color": "var(--d-lit-top)" }, g);
    svgEl("stop", { offset: 0.55, "stop-color": "var(--d-lit-mid)" }, g);
    svgEl("stop", { offset: 1, "stop-color": "var(--d-lit-base)" }, g);
    const f = svgEl("linearGradient", { id: id + "f", gradientUnits: "userSpaceOnUse", x1: 0, x2: 0, y1: top, y2: bottom }, defs);
    svgEl("stop", { offset: 0, "stop-color": "var(--d-falloff)" }, f);
    svgEl("stop", { offset: 1, "stop-color": "var(--d-falloff)", "stop-opacity": 0 }, f);
    return { fill: `url(#${id})`, falloff: `url(#${id}f)`, defs };
  }

  /* Picking a day: pointer, touch drag and keys all go through one function; leaving returns to the latest day. */
  function scrubber(fig, parts, n, home, pick, xToIndex) {
    let at = home;
    const set = (i, how) => {
      at = Math.max(0, Math.min(n - 1, i));
      if (how) fig.setAttribute("data-scrub", how); else fig.removeAttribute("data-scrub");
      pick(at, how);
    };
    const move = (e) => { const r = parts.plot.getBoundingClientRect(); set(xToIndex(e.clientX - r.left), "pointer"); };
    parts.plot.addEventListener("pointermove", move);
    parts.plot.addEventListener("pointerdown", move);
    parts.plot.addEventListener("pointerleave", (e) => { if (e.pointerType !== "touch" && document.activeElement !== parts.plot) set(home, null); });
    parts.plot.addEventListener("blur", () => set(home, null));
    parts.plot.addEventListener("keydown", (e) => {
      const step = { ArrowLeft: -1, ArrowRight: 1, PageUp: -7, PageDown: 7 }[e.key];
      if (step) set(at + step, "keys"); else if (e.key === "Home") set(0, "keys"); else if (e.key === "End") set(n - 1, "keys"); else if (e.key === "Escape") set(home, null); else return;
      e.preventDefault();
      parts.live.textContent = parts.figure.getAttribute("aria-label") || "";
    });
    return set;
  }

  function entrance(fig) {
    if (reduced() || !("IntersectionObserver" in window)) return;
    fig.setAttribute("data-armed", "");
    const io = new IntersectionObserver((entries) => {
      for (const en of entries) if (en.isIntersecting) { io.disconnect(); requestAnimationFrame(() => { fig.setAttribute("data-in", ""); fig._seen = true; fig.dispatchEvent(new CustomEvent("lit:in")); }); }
    }, { threshold: 0.35 });
    io.observe(fig);
  }

  /* ---- bars ---- */
  function bar(fig, data) {
    const parts = frame(fig, data), n = data.days.length, H = data.height || 240;
    const planAt = (i) => (data.plan == null ? null : Array.isArray(data.plan) ? data.plan[i] : data.plan);
    const peak = Math.max(...data.values.filter((v) => v != null), ...(data.plan == null ? [0] : [].concat(data.plan)));
    const max = niceMax(peak * 1.04);
    let home = n - 1; while (home > 0 && data.values[home] == null) home--;
    const svg = svgEl("svg", { height: H, "aria-hidden": "true" }, parts.plot);
    let bars = [], labels = [], slotW = 1;

    fillTable(parts.table, data, [
      { name: "Day" },
      { name: data.title, cell: (i) => (data.values[i] == null ? "Not observed" : num(data.values[i])) },
      ...(data.plan == null ? [] : [{ name: "Plan", cell: (i) => num(planAt(i)) }]),
      { name: "Note", cell: (i) => (data.values[i] == null ? (data.reasons || {})[data.days[i]] || "" : "") },
    ]);

    function draw() {
      const W = parts.plot.clientWidth; if (!W) return;
      svg.textContent = ""; svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
      const top = 26, bottom = H - 26, plotH = bottom - top;
      // The plan is named once, at its end, in a margin kept for it; the marks never run under a word.
      const margin = data.plan == null ? 0 : W < 420 ? 34 : 64, PW = W - margin;
      slotW = PW / n;
      const bw = Math.max(3, Math.min(30, Math.round(slotW * 0.58))), r = Math.min(5, bw / 3);
      const y = (v) => bottom - (v / max) * plotH;
      const paint = light(svg, top, bottom);
      // Two reference hairlines, each named once at its start. No grid.
      svgEl("line", { class: "lit-guide lit-fade", x1: 0, x2: PW, y1: top + 0.5, y2: top + 0.5 }, svg);
      svgEl("text", { class: "lit-fade", x: 0, y: top - 8 }, svg).textContent = short(max);
      svgEl("line", { class: "lit-base", x1: 0, x2: PW, y1: bottom + 0.5, y2: bottom + 0.5 }, svg);
      // The plan: a dotted hairline that steps when the plan changes, named at its end.
      if (data.plan != null) {
        let d = "", last = null;
        for (let i = 0; i < n; i++) { const py = y(planAt(i)); d += (py === last ? "L" : "M") + `${(i * slotW).toFixed(1)},${py.toFixed(1)}L${((i + 1) * slotW).toFixed(1)},${py.toFixed(1)}`; last = py; }
        svgEl("path", { class: "lit-plan lit-fade", d }, svg);
        const py = y(planAt(n - 1));
        if (margin >= 64) svgEl("text", { class: "lit-fade", x: W, y: py - 6, "text-anchor": "end" }, svg).textContent = "Plan";
        svgEl("text", { class: "plan lit-fade", x: W, y: py + (margin >= 64 ? 12 : 4), "text-anchor": "end" }, svg).textContent = margin >= 64 ? num(planAt(n - 1)) : short(planAt(n - 1));
      }
      bars = []; labels = [];
      const every = Math.max(1, Math.ceil(60 / slotW));
      for (let i = 0; i < n; i++) {
        const cx = (i + 0.5) * slotW, x = Math.round(cx - bw / 2), v = data.values[i];
        let g;
        if (v == null) {
          // Not observed: an empty seat the height of the plot. It claims no value.
          g = svgEl("rect", { class: "lit-ghost", x: x + 0.5, y: top + 0.5, width: bw - 1, height: plotH - 1, rx: r, style: `--i:${i}` }, svg);
        } else {
          g = svgEl("g", { class: "lit-bar", style: `--i:${i}` }, svg);
          const by = y(v), h = Math.max(2, bottom - by);
          svgEl("path", { fill: paint.fill, d: `M${x},${bottom}V${by + r}Q${x},${by} ${x + r},${by}H${x + bw - r}Q${x + bw},${by} ${x + bw},${by + r}V${bottom}Z` }, g);
          if (h > 8) svgEl("rect", { class: "lit-cap", x: x + r * 0.6, y: by, width: bw - r * 1.2, height: 1 }, g);
          const p = planAt(i);
          if (p != null && v > p + max * 0.012) svgEl("line", { class: "lit-cut", x1: x - 0.5, x2: x + bw + 0.5, y1: y(p), y2: y(p) }, g);
        }
        bars.push(g);
        if ((n - 1 - i) % every === 0) {
          const t = svgEl("text", { x: cx, y: H - 6, "text-anchor": "middle" }, svg);
          t.textContent = dayShort(data.days[i]); labels[i] = t;
        }
      }
      pick(at, fig.getAttribute("data-scrub"));
    }

    let at = home;
    function pick(i, how) {
      at = i;
      bars.forEach((b, k) => b && b.toggleAttribute("data-on", k === i));
      labels.forEach((t, k) => t && t.toggleAttribute("data-on", k === i && !!how));
      const v = data.values[i], p = planAt(i), when = (how ? "" : "Latest · ") + dayLong(data.days[i]);
      if (v == null) {
        parts.figure.textContent = "—"; parts.figure._v = null; parts.figure.setAttribute("data-empty", "");
        const why = (data.reasons || {})[data.days[i]];
        parts.context.innerHTML = `${when} · <b>Not observed</b>${why ? ": " + why : ""}. A gap, not a zero.`;
        parts.figure.setAttribute("aria-label", `${dayLong(data.days[i])}: not observed${why ? ", " + why : ""}`);
      } else {
        parts.figure.removeAttribute("data-empty");
        glide(parts.figure, v, 0, how ? 140 : 0);
        const gap = p == null ? "" : v >= p ? ` · <b>${num(v - p)} over</b> the plan of ${num(p)}` : ` · <b>${num(p - v)} under</b> the plan of ${num(p)}`;
        parts.context.innerHTML = when + gap;
        parts.figure.setAttribute("aria-label", `${dayLong(data.days[i])}: ${num(v)} ${data.unit || ""}${p == null ? "" : ", plan " + num(p)}`);
      }
    }
    scrubber(fig, parts, n, home, pick, (x) => Math.floor(x / slotW));
    new ResizeObserver(draw).observe(parts.plot);
    draw();
    entrance(fig);
    fig.addEventListener("lit:in", () => { if (data.values[home] != null) { parts.figure._v = 0; glide(parts.figure, data.values[home], 0, 480); } });  // the number is at rest before the marks are (motion audit, 12 Nov 2026)
  }

  /* ---- a line: the readings as quiet dots, the trend as the lit line ---- */
  function line(fig, data) {
    const parts = frame(fig, data), n = data.days.length, H = data.height || 240, d = data.decimals == null ? 1 : data.decimals;
    const win = data.smooth || 7;
    const trend = data.values.map((_, i) => {
      const seen = []; for (let k = Math.max(0, i - win + 1); k <= i; k++) if (data.values[k] != null) seen.push(data.values[k]);
      // A single day without a reading keeps its trend (the week still holds six); two or more in a row stop the line.
      const alone = data.values[i] != null || (data.values[i - 1] != null && data.values[i + 1] != null);
      return seen.length >= Math.min(3, win) && alone ? seen.reduce((a, b) => a + b, 0) / seen.length : null;
    });
    const all = data.values.filter((v) => v != null).concat(data.band || []);
    const lo0 = Math.min(...all), hi0 = Math.max(...all), pad = (hi0 - lo0) * 0.18 || 1, lo = lo0 - pad, hi = hi0 + pad;
    let home = n - 1; while (home > 0 && trend[home] == null) home--;
    let first = 0; while (first < n - 1 && trend[first] == null) first++;
    const svg = svgEl("svg", { height: H, "aria-hidden": "true" }, parts.plot);
    let cursor, headDot, halo, X = () => 0, Y = () => 0, labels = [];

    fillTable(parts.table, data, [
      { name: "Day" },
      { name: "Reading", cell: (i) => (data.values[i] == null ? "Not observed" : num(data.values[i], d)) },
      { name: `${win}-day trend`, cell: (i) => (trend[i] == null ? "" : num(trend[i], d)) },
    ]);

    function draw() {
      const W = parts.plot.clientWidth; if (!W) return;
      svg.textContent = ""; svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
      const top = 20, bottom = H - 26, inset = 6;
      X = (i) => inset + (i / (n - 1)) * (W - inset * 2);
      Y = (v) => bottom - ((v - lo) / (hi - lo)) * (bottom - top);
      const paint = light(svg, top, bottom);
      if (data.band) {
        svgEl("rect", { class: "lit-band lit-fade", x: 0, width: W, y: Y(data.band[1]), height: Y(data.band[0]) - Y(data.band[1]), rx: 4 }, svg);
        svgEl("text", { class: "plan lit-fade", x: W - 8, y: Y(data.band[1]) + 16, "text-anchor": "end" }, svg).textContent = data.bandLabel || "Plan";
      }
      for (const v of [hi0, lo0]) {
        svgEl("line", { class: "lit-guide lit-fade", x1: 0, x2: W, y1: Math.round(Y(v)) + 0.5, y2: Math.round(Y(v)) + 0.5 }, svg);
        svgEl("text", { class: "lit-fade", x: 0, y: Math.round(Y(v)) - 7 }, svg).textContent = num(v, d);
      }
      // Runs of observed trend; between two runs, a dotted bridge that admits it is a guess.
      const runs = []; let run = null;
      for (let i = 0; i < n; i++) { if (trend[i] == null) { run = null; continue; } if (!run) runs.push((run = [])); run.push([X(i), Y(trend[i])]); }
      // The line passes through every third day of a run and its two ends, so it reads as a trend and not as a tremor.
      const thin = (pts) => pts.filter((_, k) => k === 0 || k === pts.length - 1 || k % 3 === 0);
      const area = svgEl("path", { class: "lit-fade", fill: paint.falloff }, svg);
      let areaD = "";
      runs.forEach((all, k) => {
        const pts = thin(all);
        if (k) { const a = runs[k - 1][runs[k - 1].length - 1]; svgEl("path", { class: "lit-bridge lit-fade", d: `M${a[0]},${a[1]}L${pts[0][0]},${pts[0][1]}` }, svg); }
        const path = monotone(pts);
        areaD += (k ? `L${pts[0][0]},${pts[0][1]}` + path.replace(/^M[^C]+/, "") : path);
        const p = svgEl("path", { class: "lit-line lit-draw", d: path }, svg);
        p.style.setProperty("--len", Math.ceil(p.getTotalLength()) + 2);
      });
      if (runs.length) { const a = runs[0][0], z = runs[runs.length - 1]; area.setAttribute("d", `${areaD}L${z[z.length - 1][0]},${bottom}L${a[0]},${bottom}Z`); }
      for (let i = 0; i < n; i++) if (data.values[i] != null) svgEl("circle", { class: "lit-dot lit-fade", cx: X(i), cy: Y(data.values[i]), r: 1.75 }, svg);
      cursor = svgEl("line", { class: "lit-cursor", y1: top - 6, y2: bottom }, svg);
      halo = svgEl("circle", { class: "lit-halo lit-fade", r: 10 }, svg);
      headDot = svgEl("circle", { class: "lit-head-dot lit-fade", r: 5 }, svg);
      svgEl("line", { class: "lit-base", x1: 0, x2: W, y1: bottom + 0.5, y2: bottom + 0.5 }, svg);
      labels = [];
      const every = Math.max(1, Math.ceil(84 / ((W - inset * 2) / (n - 1))));
      for (let i = n - 1; i >= 0; i -= every) {
        const t = svgEl("text", { x: X(i), y: H - 6, "text-anchor": i === n - 1 ? "end" : i === 0 ? "start" : "middle" }, svg);
        t.textContent = dayShort(data.days[i]); labels[i] = t;
      }
      pick(at, fig.getAttribute("data-scrub"));
    }

    let at = home;
    function pick(i, how) {
      at = i;
      const v = trend[i], raw = data.values[i], when = (how ? "" : "Latest · ") + dayLong(data.days[i]);
      const x = X(i);
      cursor.setAttribute("x1", Math.round(x) + 0.5); cursor.setAttribute("x2", Math.round(x) + 0.5);
      labels.forEach((t, k) => t && t.toggleAttribute("data-on", k === i && !!how));
      if (v == null) {
        headDot.setAttribute("visibility", "hidden"); halo.setAttribute("visibility", "hidden");
        parts.figure.textContent = "—"; parts.figure._v = null; parts.figure.setAttribute("data-empty", "");
        parts.context.innerHTML = raw == null ? `${when} · <b>Not observed</b>. A gap, not a zero.` : `${when} · reading ${num(raw, d)} · too few days for a trend`;
        parts.figure.setAttribute("aria-label", `${dayLong(data.days[i])}: ${raw == null ? "not observed" : "reading " + num(raw, d)}`);
      } else {
        for (const c of [headDot, halo]) { c.setAttribute("visibility", "visible"); c.setAttribute("cx", x); c.setAttribute("cy", Y(v)); }
        parts.figure.removeAttribute("data-empty");
        glide(parts.figure, v, d, how ? 140 : 0);
        const delta = v - trend[first], sign = delta > 0 ? "+" : delta < 0 ? "−" : "";
        parts.context.innerHTML = `${when} · <b>${sign}${num(Math.abs(delta), d)} ${data.unit || ""}</b> since ${dayShort(data.days[first])}` + (raw == null ? " · no reading that day" : ` · reading ${num(raw, d)}`);
        parts.figure.setAttribute("aria-label", `${dayLong(data.days[i])}: trend ${num(v, d)} ${data.unit || ""}`);
      }
    }
    scrubber(fig, parts, n, home, pick, (x) => Math.round(((x - 6) / (parts.plot.clientWidth - 12)) * (n - 1)));
    new ResizeObserver(draw).observe(parts.plot);
    draw();
    entrance(fig);
    fig.addEventListener("lit:in", () => { parts.figure._v = trend[first]; glide(parts.figure, trend[home], d, 600); });
  }

  /* ---- a ring: how far round a target ---- */
  function ring(fig, data) {
    fig.classList.add("lit-ring");
    fig.textContent = "";
    const box = html("div", "lit-ring-box", null, fig), size = 120, sw = 7, r = (size - sw) / 2 - 1, circ = 2 * Math.PI * r;
    const svg = svgEl("svg", { viewBox: `0 0 ${size} ${size}`, "aria-hidden": "true" }, box);
    const id = "lit-r" + ++uid, defs = svgEl("defs", {}, svg);
    // The light falls from the top of the page; the ring is turned a quarter, so its gradient runs along x.
    const g = svgEl("linearGradient", { id, x1: 1, x2: 0, y1: 0, y2: 0 }, defs);
    svgEl("stop", { offset: 0, "stop-color": "var(--d-lit-top)" }, g); svgEl("stop", { offset: 1, "stop-color": "var(--d-lit-base)" }, g);
    svgEl("circle", { class: "lit-ring-track", cx: size / 2, cy: size / 2, r, "stroke-width": sw }, svg);
    const share = Math.max(0, Math.min(1, data.value / data.target));
    const arc = svgEl("circle", { class: "lit-ring-arc", cx: size / 2, cy: size / 2, r, "stroke-width": sw, stroke: `url(#${id})`, "stroke-dasharray": `${circ} ${circ}` }, svg);
    arc.style.setProperty("--circ", circ); arc.style.setProperty("--off", circ * (1 - share)); arc.setAttribute("stroke-dashoffset", circ * (1 - share));
    const mid = html("div", "lit-ring-mid", null, box);
    const figure = html("span", "lit-figure", num(data.value, data.decimals || 0), mid);
    html("small", null, `of ${num(data.target, data.decimals || 0)} ${data.unit || ""}`, mid);
    const label = html("p", "lit-ring-label", null, fig); html("b", null, data.title, label); if (data.note) label.append(data.note);
    fig.setAttribute("role", "img"); fig.setAttribute("aria-label", `${data.title}: ${num(data.value, data.decimals || 0)} of ${num(data.target, data.decimals || 0)} ${data.unit || ""}. ${data.note || ""}`);
    entrance(fig);
    fig.addEventListener("lit:in", () => { figure._v = 0; glide(figure, data.value, data.decimals || 0, 600); });
  }

  /* ---- a spark: a trace under a stat; it has no axes and is not read on its own ---- */
  function spark(svg) {
    const values = JSON.parse(svg.getAttribute("data-spark")), W = 240, H = 48, id = "lit-s" + ++uid;
    const lo = Math.min(...values), hi = Math.max(...values);
    const pts = values.map((v, i) => [4 + (i / (values.length - 1)) * (W - 8), H - 6 - ((v - lo) / (hi - lo || 1)) * (H - 14)]);
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`); svg.setAttribute("preserveAspectRatio", "none"); svg.setAttribute("aria-hidden", "true");
    const defs = svgEl("defs", {}, svg), f = svgEl("linearGradient", { id, x1: 0, x2: 0, y1: 0, y2: 1 }, defs);
    svgEl("stop", { offset: 0, "stop-color": "var(--d-falloff)" }, f); svgEl("stop", { offset: 1, "stop-color": "var(--d-falloff)", "stop-opacity": 0 }, f);
    const path = monotone(pts);
    svgEl("path", { fill: `url(#${id})`, d: `${path}L${pts[pts.length - 1][0]},${H}L${pts[0][0]},${H}Z` }, svg);
    svgEl("path", { class: "lit-line", d: path, "vector-effect": "non-scaling-stroke", "stroke-width": 1.5 }, svg);
  }

  function meters() {
    for (const m of document.querySelectorAll(".lit-meter")) { if (m._lit) continue; m._lit = true; entrance(m); }
  }

  const kinds = { bar, line, ring };
  function init(root) {
    for (const fig of (root || document).querySelectorAll("figure.lit[data-lit]")) {
      if (fig._lit) continue; fig._lit = true;
      const src = fig.querySelector('script[type="application/json"]');
      if (!src) continue;
      kinds[fig.getAttribute("data-lit")](fig, JSON.parse(src.textContent));
    }
    for (const s of (root || document).querySelectorAll("svg[data-spark]")) { if (!s._lit) { s._lit = true; spark(s); } }
    meters();
  }
  /* Draws one figure from data, for a caller that owns the element (the React wrappers in kit/react.tsx). */
  function render(fig, kind, data) { fig._lit = true; fig.removeAttribute("data-armed"); fig.removeAttribute("data-in"); kinds[kind](fig, data); }
  window.Lit = { init, render, spark };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => init()); else init();
})();
