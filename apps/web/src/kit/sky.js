/* The night sky, shared by every property that stands under it. Prototype only.
   <div class="d-sky" data-density="1" data-twinkle="0.07" data-fade="0.85" data-seed="11" data-avoid=".hero-line, .hero-lead"></div>
   Stars are seeded on a fixed field, so a resize reveals more sky and never reshuffles it. They thin towards the ground (data-fade is
   how far down the last star may fall, 0 to 1), keep clear of the ink named in data-avoid, and a few of them breathe: slowly, each on
   its own clock. By day there is no sky (kit.css hides it), under reduced motion nothing breathes. */
(function () {
  const NS = "http://www.w3.org/2000/svg";
  function rng(seed) { return function () { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const FIELD_W = 3200, FIELD_H = 2000;

  function draw(el) {
    const w = el.clientWidth, h = el.clientHeight;
    if (!w || !h) return;
    const density = Number(el.dataset.density || 1), twinkle = Number(el.dataset.twinkle == null ? 0.07 : el.dataset.twinkle), fade = Number(el.dataset.fade || 0.85);
    const r = rng(Number(el.dataset.seed || 11));
    const box = el.getBoundingClientRect();
    const avoid = el.dataset.avoid ? [...document.querySelectorAll(el.dataset.avoid)].map((n) => { const b = n.getBoundingClientRect(); return [b.left - box.left - 14, b.top - box.top - 10, b.right - box.left + 14, b.bottom - box.top + 10]; }) : [];
    const total = Math.round((FIELD_W * FIELD_H) / 5200 * density);
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("aria-hidden", "true");
    const groups = {};
    for (let i = 0; i < total; i++) {
      const x = r() * FIELD_W, y = r() * FIELD_H, size = r(), tone = r(), live = r(), clock = r(), lag = r(), keep = r();
      if (x > w || y > h) continue;
      const depth = y / (h * fade);
      if (depth > 1 || keep < Math.pow(depth, 1.8)) continue;
      if (avoid.some((a) => x > a[0] && x < a[2] && y > a[1] && y < a[3])) continue;
      const rad = size < 0.62 ? 0.5 : size < 0.9 ? 0.75 : size < 0.985 ? 1 : 1.35;
      const fill = tone < 0.6 ? "var(--basalt-art-tone-3)" : tone < 0.93 ? "var(--basalt-art-tone-4)" : "var(--basalt-art-mark)";
      if (live < twinkle && rad >= 0.75) {
        const c = document.createElementNS(NS, "circle");
        c.setAttribute("cx", x.toFixed(1)); c.setAttribute("cy", y.toFixed(1)); c.setAttribute("r", rad); c.setAttribute("fill", fill); c.setAttribute("class", "tw");
        c.style.setProperty("--t", (3.6 + clock * 5).toFixed(2) + "s"); c.style.setProperty("--o", (-lag * 8).toFixed(2) + "s");
        svg.appendChild(c);
      } else {
        const key = fill + "|" + rad;
        (groups[key] = groups[key] || []).push(`M${x.toFixed(1)},${y.toFixed(1)}h0`);
      }
    }
    // Still stars: one path for each tone and size, each star a zero-length stroke with a round cap.
    for (const key in groups) {
      const [fill, rad] = key.split("|"), p = document.createElementNS(NS, "path");
      p.setAttribute("d", groups[key].join("")); p.setAttribute("stroke", fill); p.setAttribute("stroke-width", rad * 2); p.setAttribute("stroke-linecap", "round"); p.setAttribute("fill", "none");
      svg.insertBefore(p, svg.firstChild);
    }
    el.replaceChildren(svg);
  }

  function init() {
    for (const el of document.querySelectorAll(".d-sky")) {
      if (el._sky) continue; el._sky = true;
      let last = 0;
      const go = () => { const w = el.clientWidth; if (Math.abs(w - last) > 1 || !el.firstChild) { last = w; draw(el); } };
      new ResizeObserver(() => requestAnimationFrame(go)).observe(el);
      (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => { last = 0; go(); });
    }
  }
  window.Sky = { init };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
