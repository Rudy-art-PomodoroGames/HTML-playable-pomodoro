// Splash screen: Layer key art + logo, and a loading bar drawn as a pixel ingot heating up
// (cold grey > dull red > orange > glowing yellow). Hides when the page has loaded (at least `MIN` seconds).
(() => {
  const MIN = 1.8, FADE = 0.45;
  const el = document.getElementById('splash');
  if (!el) return;
  const cv = el.querySelector('canvas'), g = cv.getContext('2d');
  const BW = 64, BH = 14;                     // the bar in art pixels (scaled up by CSS, pixelated)
  cv.width = BW; cv.height = BH;
  const t0 = performance.now();
  let loaded = document.readyState === 'complete', p = 0, done = false;
  addEventListener('load', () => { loaded = true; });

  // Heat ramp: dark / mid / light per step.
  const HEAT = [
    ['#3a3a44', '#6b6b78', '#9a9aa8'],        // cold iron
    ['#5a1410', '#9a2418', '#c8402a'],        // dull red
    ['#8a2a08', '#e0601a', '#ff9a3a'],        // orange
    ['#b0600a', '#ffb02a', '#ffe070'],        // yellow
    ['#d89a20', '#ffe070', '#fffbe0'],        // white hot
  ];
  const mix = (a, b, k) => {
    const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
    const c = (s) => Math.round(((pa >> s) & 255) * (1 - k) + ((pb >> s) & 255) * k);
    return `rgb(${c(16)},${c(8)},${c(0)})`;
  };
  const heat = (h, i) => { const x = Math.min(HEAT.length - 1.001, h * (HEAT.length - 1)), n = Math.floor(x); return mix(HEAT[n][i], HEAT[n + 1][i], x - n); };

  function draw(now) {
    g.clearRect(0, 0, BW, BH);
    // Ingot outline: a long bar with bevelled ends (trapezoid seen from the front).
    const L = 2, R = BW - 3, top = 2, bot = BH - 3, w = Math.round(p * (R - L - 1));
    g.fillStyle = '#1a0c05';
    g.fillRect(L + 1, top - 1, R - L - 1, 1); g.fillRect(L, bot + 1, R - L + 1, 1);
    g.fillRect(L - 1, top, 1, bot - top + 1); g.fillRect(R + 1, top, 1, bot - top + 1);
    // Cold part.
    g.fillStyle = '#2a2a32'; g.fillRect(L, top, R - L + 1, bot - top + 1);
    g.fillStyle = '#3a3a44'; g.fillRect(L, top, R - L + 1, 2);
    // Hot part: the whole hot part gets hotter as loading goes on; a flicker on the leading edge.
    if (w > 0) {
      const h = 0.15 + 0.85 * p, fl = 0.04 * Math.sin(now / 60);
      g.fillStyle = heat(h, 1); g.fillRect(L, top, w, bot - top + 1);
      g.fillStyle = heat(Math.min(1, h + 0.1), 2); g.fillRect(L, top, w, 2);                // bright top face
      g.fillStyle = heat(Math.max(0, h - 0.1), 0); g.fillRect(L, bot - 1, w, 2);            // dark bottom
      g.fillStyle = heat(Math.min(1, h + 0.25 + fl), 2); g.fillRect(L + w - 1, top, 1, bot - top + 1);   // glowing edge
    }
    // Shine pixel.
    g.fillStyle = 'rgba(255,255,255,0.55)'; g.fillRect(L + 2, top, 3, 1);
  }

  function frame(now) {
    const t = (now - t0) / 1000;
    const target = loaded && t >= MIN ? 1 : Math.min(0.9, t / (MIN * 1.3));   // creeps to 90%, then finishes when loaded
    p += (target - p) * Math.min(1, 0.12);
    if (target === 1 && p > 0.995) p = 1;
    draw(now);
    if (p === 1 && !done) {
      done = true;
      el.style.transition = `opacity ${FADE}s`; el.style.opacity = '0';
      setTimeout(() => el.remove(), FADE * 1000 + 50);
      return;
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
