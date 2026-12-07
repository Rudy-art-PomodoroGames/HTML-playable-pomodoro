// Hungry Ember — feeding test.
// The procedural pixel fire (fire.js). Press the round button to throw a log from a random
// point on the screen edge; it flies into the fire (the flame dents and parts around it),
// the fire bites and chews, and the counter goes up. Every value is in ⚙, the log art in 🎨.

// Build number, shown in the corner. Bump it with the ?v= in index.html on every push.
const BUILD = 27;

// ---- Tunable values -------------------------------------------------------

const CONFIG = {
  fire: {
    width: 36, height: 48,
    pixelScale: 6,
    resolution: 2,
    fps: 20,
    bodyRadius: 0.34,
    tipStretch: 2.4,
    coreLow: 1.0,
    flicker: 0.55,
    riseSpeed: 35,
    sway: 4,
    swaySpeed: 2.6,
    eyeSpacing: 0.4, eyeY: -0.07, eyeW: 0.17, eyeH: 0.21,
    blinkEvery: 3.5,
    happyEyes: true, happyWidth: 1, happyThickness: 2, happyY: -0.06,
    hue: 0, colorSteps: 7,
    rimColor: '#45dcff', rimWidth: 22, rimSide: 1, holeColor: '#1a0b3d',
    mouthY: 0.36, mouthW: 0.3, mouthH: 0.12,
    mouthOpen: 0,
    faceMargin: 3, faceWake: 3.5, faceCalm: 0.2, facePart: 3, faceHeat: 29,
    objDent: 150, objMargin: 3, objWake: 2.5, objPart: 3, objCool: -70,
    biteFlare: 65, biteSquash: 0.2, biteBounce: 0.8, biteWhoosh: 43,
    chewsMin: 2, chewsMax: 3, chewTime: 0.24, chewOpen: 0.45,
    biteSparks: 2,
    biteSpeed: 260, biteDrag: 8, biteLife: 0.7, biteSpread: 140, popNoise: 260, popNoiseSize: 1, popColor: '#7ff6ff', popEdge: '#2b1470',
    sparks: 15,
    glow: 0.16,
    eatBrightness: 1, eatGlow: 0.15, heatPerFeed: 0.4, heatDecay: 0.35,
    palette: ['#000000', '#1c0b40', '#7a2bd0', '#c03ee0', '#f05ad8', '#e292fe', '#ffc8f4', '#fff2ff'],
    seed: 7,
  },
  chewSeconds: 0.35,
  throw: {
    minTime: 0.6, maxTime: 0.85,      // flight time of a log, in seconds (random in between)
    arcMin: 50, arcMax: 130,          // how high the log arcs on the way, in game units
    spin: 9,                          // max spin speed of a flying log
    colliderRadius: 5,                // how big the log is for the flame (fire pixels)
  },
  feedPerLog: 1,
  haptics: { on: true, onTap: true, onBite: true, tapMs: 12, biteMs: 30 },
  button: { radius: 57, y: 0.885 },
  background: '#170935',
  backgroundGlow: '#33137a',
  backgroundHue: 0,
  showStats: true,
};

const CONFIG_HELP = {
  'fire.width': 'Fire grid width, in fire pixels. Smaller = chunkier pixels and cheaper. Applies right away.',
  'fire.height': 'Fire grid height, in fire pixels. Applies right away.',
  'fire.pixelScale': 'How big one fire pixel is on screen. 6 = each fire pixel covers 6×6 game units.',
  'fire.resolution': 'Pixel density of the flame, same size on screen: 2 = twice as many smaller pixels (finer), 0.5 = big chunky pixels. Costs more CPU as it goes up (2 = about 4× the pixels).',
  'fire.fps': 'How many times per second the fire is recomputed. 12–20 looks right for pixel art and saves battery.',
  'fire.bodyRadius': 'Size of the round body, as a share of the grid width.',
  'fire.tipStretch': 'How tall the flame rises above the body. 1 = round blob, 2+ = tall flame.',
  'fire.coreLow': 'Moves the white-hot core down toward the base of the flame, away from the face. 0 = centred on the face.',
  'fire.flicker': 'How much the moving noise eats into the flame. Higher = wilder, more licks breaking off.',
  'fire.riseSpeed': 'How fast the flame pattern climbs, in fire pixels per second.',
  'fire.sway': 'How far the top of the flame wobbles sideways, in fire pixels.',
  'fire.swaySpeed': 'How fast the flame wobbles.',
  'fire.eyeSpacing': 'Distance of each eye from the centre, as a share of the body radius.',
  'fire.eyeY': 'Eye height: negative = higher, positive = lower, as a share of the body radius.',
  'fire.eyeW': 'Eye width, as a share of the body radius.',
  'fire.eyeH': 'Eye height, as a share of the body radius.',
  'fire.blinkEvery': 'Seconds between blinks. 0 = never blinks.',
  'fire.happyEyes': 'While eating (the bite and the chews after it), the eyes become happy ^^ carets.',
  'fire.happyWidth': 'Width of the happy ^^ eyes, compared to the normal eye width.',
  'fire.happyY': 'Moves the happy ^^ eyes down (positive) or up (negative), as a share of the body radius, to sit them in the brighter part of the flame.',
  'fire.happyThickness': 'Line thickness of the happy ^^ eyes, in fire pixels: 1 = thin, 2 = bold.',
  'fire.mouthY': 'Mouth height below the eyes, as a share of the body radius.',
  'fire.mouthW': 'Mouth width, as a share of the body radius.',
  'fire.mouthH': 'Mouth height, as a share of the body radius.',
  'fire.mouthOpen': 'Resting mouth: 0 = smile, 1 = wide open.',
  'fire.faceMargin': 'How far around the eyes and mouth the flame reacts to the face, in fire pixels.',
  'fire.faceWake': 'How far that reaction trails upward above the eyes and mouth, as the flame rises past them.',
  'fire.faceCalm': '0 to 1: how much calmer the flicker is around the face, so the flame flows smoothly around it.',
  'fire.facePart': 'How far the flame pattern is pushed aside around the face, so it parts around the eyes and mouth. In fire pixels.',
  'fire.faceHeat': 'Heat of the flame flowing around the face. Negative = cooler orange/red streaks wrapping the eyes and mouth (this is what makes the flow visible); -60 light, -100 medium, -150 strong. 0 = off.',
  'fire.biteFlare': 'How much the flame flares up each time the mouth snaps shut while chewing.',
  'fire.biteSquash': 'How much the fire squashes on each bite. 0.25 = 25% shorter and a bit wider. The fire is recomputed squashed (feet on the ground, face moving with it), not stretched.',
  'fire.biteBounce': '0 to 1: how much it overshoots when springing back from a bite (stretching taller before settling). 0 = no overshoot.',
  'fire.biteWhoosh': 'How much faster the flame pattern rises right after a bite, like a whoosh.',
  'fire.chewsMin': 'After the bite, the fire chews (mouth only) at least this many times.',
  'fire.chewsMax': 'After the bite, the fire chews at most this many times. Each feed picks a number between min and max.',
  'fire.chewTime': 'How long one chew takes, in seconds.',
  'fire.chewOpen': 'How wide the mouth opens when chewing, from 0 (closed) to 1 (as wide as the bite).',
  'fire.biteSparks': 'Number of particles popping out of the mouth on each bite.',
  'fire.biteSpeed': 'Starting speed of the bite particles, in fire pixels per second. They start fast and slow down.',
  'fire.biteDrag': 'How fast the bite particles slow down. Higher = they stop sooner, closer to the mouth.',
  'fire.biteLife': 'How long the bite particles live, in seconds (each one varies a little).',
  'fire.biteSpread': 'Width of the fan the particles pop in, in degrees, centred straight up. 360 = all around.',
  'fire.popNoise': 'Turbulence pushing the bite particles around, so their paths curl and wobble. 0 = straight paths.',
  'fire.popNoiseSize': 'Size of the turbulence swirls. Higher = smaller, twitchier swirls; lower = big lazy curves.',
  'fire.popColor': 'Colour of the bite particles. A saturated yellow stays readable over the white-hot core.',
  'fire.popEdge': 'Dark edge colour around and behind each particle, so it stands out from the fire.',
  'fire.sparks': 'Number of hot pixels rising off the flame.',
  'fire.glow': 'Strength of the soft light behind the fire. 0 = none.',
  'fire.eatBrightness': 'How much brighter all the fire\'s colours get when it eats, at full heat. 0.2 = 20% brighter. Each log adds heat, then it cools down.',
  'fire.eatGlow': 'How much the glow around the fire grows when it eats, at full heat (added to glow).',
  'fire.heatPerFeed': 'Heat added by each log, from 0 to 1. 0.4 = about 3 logs in a row reach full heat.',
  'fire.heatDecay': 'How fast the fire cools back down, in heat per second. 0.35 = from full heat to normal in about 3 seconds.',
  'fire.hue': 'Turns the colour of the whole fire around the colour wheel, in degrees (0 = original). The rim light, glow and bite particles turn with it.',
  'fire.colorSteps': 'How many colour bands the flame uses, from dark edge to white-hot core. 7 = original; fewer = bolder and more graphic, more = smoother.',
  'fire.seed': 'Changes the flame pattern without changing its style.',
  chewSeconds: 'How long the fire bites when a log arrives. Each bite takes about 0.33 s: 0.33 = 1 bite, 1 = 3 bites. The chews come after.',
  'fire.objDent': 'How strongly a flying log pushes the flame away: the flame dents and parts around it.',
  'fire.objMargin': 'How far around the log the flame reacts, in fire pixels.',
  'fire.objWake': 'How far the flame\'s reaction trails upward above the log as it passes.',
  'fire.objPart': 'How far the flame pattern is pushed aside around the log, in fire pixels.',
  'fire.objCool': 'Heat of the flame right around the log. Negative = a cooler edge that makes the dent visible.',
  'throw.minTime': 'Shortest flight time of a thrown log, in seconds.',
  'throw.maxTime': 'Longest flight time of a thrown log, in seconds. Each throw picks a time in between.',
  'throw.arcMin': 'Lowest arc of a thrown log, in game units.',
  'throw.arcMax': 'Highest arc of a thrown log. Each throw picks a height in between.',
  'throw.spin': 'Fastest spin of a flying log. Each throw spins a random amount up to this, either way.',
  'throw.colliderRadius': 'Size of the log for the flame (how big a dent it makes), in fire pixels.',
  'haptics.on': 'Phone haptics (vibration ticks). Android: real vibration. iPhone (Safari or Chrome): a small system tick, which Apple only allows during a tap. Usually not available inside ad networks.',
  'haptics.onTap': 'Tick when tapping the feed button. Works on Android and iPhone.',
  'haptics.onBite': 'Tick when a log reaches the fire and it bites. Works on Android; on iPhone it may stay silent, because the bite happens after the tap.',
  'haptics.tapMs': 'Length of the tap vibration on Android, in milliseconds (iPhone has one fixed tick).',
  'haptics.biteMs': 'Length of the bite vibration on Android, in milliseconds.',
  feedPerLog: 'How much the counter goes up when a log reaches the fire. Will change with upgrades later.',
  'button.radius': 'Size of the feed button.',
  'button.y': 'Height of the feed button: 0 = top of the screen, 1 = bottom.',
  background: 'Background colour at the edges of the screen.',
  backgroundGlow: 'Lighter background colour behind the fire, fading out to the edges.',
  backgroundHue: 'Turns both background colours around the colour wheel together, in degrees (0 = original).',
  'fire.rimColor': 'Colour of the rim light just inside the fire\'s outline, on one side (cyan in the neon look).',
  'fire.rimWidth': 'How thick the rim light is. 0 = no rim light.',
  'fire.holeColor': 'Colour of the eye and mouth holes. The fire is never drawn there; this fills them so the face reads. Empty = see-through.',
  'fire.rimSide': 'Which side the rim light is on: 1 = right, -1 = left.',
  showStats: 'Show the fire\'s cost per update (milliseconds), its grid size, and CPU used: the share of the phone\'s time this whole test takes (fire, drawing, particles), averaged over the last second. Under 5% is light.',
};

// ---- Setup -------------------------------------------------------------------

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const W = canvas.width;
const H = canvas.height;
const FIRE_X = W / 2, FIRE_Y = H * 0.72;

if (window.SettingsPanel) {
  SettingsPanel.init({
    config: CONFIG,
    storageKey: 'hungry-ember.config',
    help: CONFIG_HELP,
    sliders: { 'fire.eatBrightness': [0, 1, 0.01], 'fire.eatGlow': [0, 2, 0.05], 'fire.hue': [-180, 180, 1], 'fire.colorSteps': [3, 12, 1], backgroundHue: [-180, 180, 1], 'fire.resolution': [0.5, 3, 0.25] },
    hide: ['fire.palette'],   // the colours are set with the hue and colour-steps sliders
    mount: canvas.parentElement,
    onRestart: () => { count = 0; logs.length = 0; popups.length = 0; },
  });
}

const fire = EmberFire.create(CONFIG.fire);

// ---- Pixel-art log (built pixel by pixel; replaceable in 🎨) ------------------

// The log is drawn at 3× pixel density (42×24) but shown at the same size as before
// (14×8 "game pixels"), so it's rounder and more detailed.
const LOG_RES = 3;
const LOG_W = 42, LOG_H = 24;              // sprite pixels
const LOG_GW = LOG_W / LOG_RES;            // width in game pixels (14), used for sizing on screen
function makeLogSprite() {
  const c = document.createElement('canvas');
  c.width = LOG_W; c.height = LOG_H;
  const g = c.getContext('2d');
  const P = {
    o: '#2a1409',                                                       // outline
    b0: '#d8a05a', b1: '#b77836', b2: '#93582b', b3: '#6e3e1c', b4: '#4f2a12',   // bark, light to dark
    rim: '#7a4520',                                                     // bark ring around the cut end
    sap: '#f6dfae', r1: '#f0cf98', r2: '#b67d44', heart: '#a0652f', crack: '#5a3216',
  };
  const grid = Array.from({ length: LOG_H }, () => Array(LOG_W).fill(null));
  const hsh = (x, y) => { let n = (x * 374761393 + y * 668265263) | 0; n = (n ^ (n >>> 13)) * 1274126177; return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const cy = 11.5, ry = 10.5, ex = 6.5, erx = 5.6, endX = 38, endRx = 3;

  // Bark body: a cylinder, lit from the top. Grooves wobble along the length.
  for (let y = 0; y < LOG_H; y++) {
    const v = (y + 0.5 - cy) / ry;                   // -1 top .. 1 bottom
    if (Math.abs(v) > 1) continue;
    for (let x = Math.floor(ex); x < LOG_W; x++) {
      if (x + 0.5 > endX) {                          // rounded far end
        const dx = (x + 0.5 - endX) / endRx;
        if (dx * dx + v * v > 1) continue;
      }
      let shade = v < -0.62 ? 0 : v < -0.2 ? 1 : v < 0.38 ? 2 : v < 0.78 ? 3 : 4;
      // Grooves: wavy darker streaks running along the log.
      for (const gy of [-0.35, 0.15, 0.55]) {
        const wob = Math.sin(x * 0.45 + gy * 9) * 0.07;
        const dash = Math.sin(x * 0.7 + gy * 13) > -0.35;                     // broken, not one long line
        if (dash && Math.abs(v - gy - wob) < 0.07) shade = Math.min(4, shade + 1);
      }
      if (shade <= 2 && hsh(x, y) > 0.93) shade = Math.max(0, shade - 1);    // light flecks
      if (x + 0.5 > endX - 1.5 && shade < 4) shade++;                        // darker toward the far end
      grid[y][x] = 'b' + shade;
    }
  }
  // A knot on the side.
  for (let y = 4; y <= 10; y++) for (let x = 24; x <= 31; x++) {
    const d = Math.hypot((x + 0.5 - 27.5) / 2.6, (y + 0.5 - 7) / 1.8);
    if (d <= 1 && grid[y][x]) grid[y][x] = d < 0.45 ? 'b4' : d < 0.75 ? 'b2' : 'b4';
  }
  // The cut end: bark rim, sapwood, growth rings, darker heart, and a small crack.
  for (let y = 0; y < LOG_H; y++) for (let x = 0; x < 14; x++) {
    const dx = (x + 0.5 - ex) / erx, dy = (y + 0.5 - cy) / ry, d = Math.sqrt(dx * dx + dy * dy);
    if (d > 1) continue;
    let col;
    if (d > 0.88) col = 'rim';
    else if (d > 0.76) col = 'sap';
    else if (d < 0.16) col = 'heart';
    else col = Math.floor(d * 6.5) % 2 ? 'r2' : 'r1';   // a few clear growth rings
    const ang = Math.atan2(dy, dx);
    if (d > 0.2 && d < 0.72 && Math.abs(ang - 0.9) < 0.16) col = 'crack';
    if (col === 'sap' && dx + dy > 0.7) col = 'r1';                         // a bit darker lower-right
    grid[y][x] = col;
  }
  // 1px outline around everything.
  const filled = grid.map((r) => r.map((v) => v !== null));
  for (let y = 0; y < LOG_H; y++) for (let x = 0; x < LOG_W; x++) {
    if (filled[y][x]) continue;
    for (const [ax, ay] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      if (filled[y + ay] && filled[y + ay][x + ax]) { grid[y][x] = 'o'; break; }
    }
  }
  for (let y = 0; y < LOG_H; y++) for (let x = 0; x < LOG_W; x++) {
    if (!grid[y][x]) continue;
    g.fillStyle = P[grid[y][x]];
    g.fillRect(x, y, 1, 1);
  }
  return c;
}
const logSprite = makeLogSprite();

const ASSETS = [
  { key: 'log', label: 'Log (thrown food and button icon)', size: `${LOG_W}×${LOG_H} pixel art (shown like ${LOG_GW}×${LOG_H / LOG_RES}), or any size (keeps its proportions)`,
    draw: (c, w, h) => { c.imageSmoothingEnabled = false; const sc = Math.floor(Math.min(w / LOG_W, h / LOG_H)); c.drawImage(logSprite, (w - LOG_W * sc) / 2, (h - LOG_H * sc) / 2, LOG_W * sc, LOG_H * sc); } },
];
if (window.AssetPanel) {
  AssetPanel.init({
    storageKey: 'hungry-ember.assets',
    basePath: 'assets/',
    mount: canvas.parentElement,
    uploadUrl: 'https://github.com/Rudy-art-PomodoroGames/HTML-playable-pomodoro/upload/main/hungry-ember/assets',
    images: ASSETS,
  });
}
// The log image to draw: your art from 🎨 / assets/, else the built-in pixel log.
const logImage = () => (window.AssetPanel && AssetPanel.image('log')) || logSprite;

// Draw the log centred at (x, y), `px` screen units per log pixel, rotated by `rot`.
function drawLog(x, y, px, rot) {
  const img = logImage();
  const lw = LOG_GW * px, lh = (img.height / img.width) * lw;   // px = size of one game pixel
  ctx.save();
  ctx.translate(x, y);
  if (rot) ctx.rotate(rot);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(img, -lw / 2, -lh / 2, lw, lh);
  ctx.restore();
}

// ---- Haptics -------------------------------------------------------------------
// Android: navigator.vibrate. iPhone (any browser, they all use Safari's engine): there is
// no vibration API, but clicking a <label> around an <input type=checkbox switch> plays
// the system haptic tick (iOS 18+). iPhone only allows it from a completed tap (a "click"
// event), not from "finger down", so the iPhone tick is fired from the click handler below.
const canVibrate = typeof navigator.vibrate === 'function';
function iosTick() {
  const label = document.createElement('label');
  label.setAttribute('aria-hidden', 'true');
  label.style.display = 'none';
  const input = document.createElement('input');
  input.type = 'checkbox';
  input.setAttribute('switch', '');
  label.appendChild(input);
  document.head.appendChild(label);
  label.click();
  document.head.removeChild(label);
}
function haptic(ms) {
  if (!CONFIG.haptics.on) return;
  if (canVibrate) { try { navigator.vibrate(ms); } catch (e) { /* not allowed yet */ } return; }
  iosTick();   // only plays when called during a completed tap
}

// ---- Feeding ------------------------------------------------------------------

let count = 0;
const logs = [];    // flying logs
const popups = [];  // "+1" texts
let press = 0;      // button press animation (1 = just pressed)

const buttonPos = () => ({ x: W / 2, y: H * CONFIG.button.y, r: CONFIG.button.radius });

function throwLog() {
  // Random point on the left, right or top edge of the screen.
  const side = Math.floor(Math.random() * 3), m = 24;
  const sx = side === 0 ? -m : side === 1 ? W + m : 20 + Math.random() * (W - 40);
  const sy = side === 2 ? -m : 40 + Math.random() * (H * 0.55);
  const tc = CONFIG.throw;
  logs.push({
    sx, sy, x: sx, y: sy, t: 0,
    dur: tc.minTime + Math.random() * Math.max(0, tc.maxTime - tc.minTime),
    arc: tc.arcMin + Math.random() * Math.max(0, tc.arcMax - tc.arcMin),
    rot: Math.random() * Math.PI * 2,
    spin: (Math.random() * 2 - 1) * tc.spin,
  });
}

canvas.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  const r = canvas.getBoundingClientRect();
  const x = ((e.clientX - r.left) * W) / r.width, y = ((e.clientY - r.top) * H) / r.height;
  const b = buttonPos();
  if (Math.hypot(x - b.x, y - b.y) <= b.r * 1.15) {
    press = 1;
    throwLog();
    if (CONFIG.haptics.onTap && canVibrate) haptic(CONFIG.haptics.tapMs);   // Android: right away
  }
});

canvas.addEventListener('click', (e) => {
  if (canVibrate || !CONFIG.haptics.onTap) return;
  const r = canvas.getBoundingClientRect();
  const x = ((e.clientX - r.left) * W) / r.width, y = ((e.clientY - r.top) * H) / r.height;
  const b = buttonPos();
  if (Math.hypot(x - b.x, y - b.y) <= b.r * 1.15) haptic(0);   // iPhone: tick on the completed tap
});

function updateFeeding(dt) {
  press = Math.max(0, press - dt * 6);
  const o = fire.origin(FIRE_X, FIRE_Y);
  const [mx, my] = fire.mouthPos;
  const targetX = o.ox + (mx + 0.5) * o.s, targetY = o.oy + (my + 0.5) * o.s;
  const obstacles = [];
  for (let i = logs.length - 1; i >= 0; i--) {
    const L = logs[i];
    L.t += dt;
    const u = Math.min(1, L.t / L.dur);
    const e = u * u * (3 - 2 * u) * 0.35 + u * 0.65;          // slightly eased, still fast at the end
    L.x = L.sx + (targetX - L.sx) * e;                          // homes in on the mouth as the fire sways
    L.y = L.sy + (targetY - L.sy) * e - L.arc * 4 * u * (1 - u);
    L.rot += L.spin * dt;
    if (u >= 1) {
      logs.splice(i, 1);
      fire.chew(CONFIG.chewSeconds);                            // bite on arrival
      if (CONFIG.haptics.onBite) haptic(CONFIG.haptics.biteMs);
      count += CONFIG.feedPerLog;
      popups.push({ x: targetX, y: o.oy + o.s * 6, age: 0, text: `+${CONFIG.feedPerLog}` });
      continue;
    }
    // The flame reacts to the log: its position in fire pixels.
    obstacles.push({ x: (L.x - o.ox) / o.s, y: (L.y - o.oy) / o.s, r: CONFIG.throw.colliderRadius });
  }
  fire.setObstacles(obstacles);
  for (let i = popups.length - 1; i >= 0; i--) {
    popups[i].age += dt;
    if (popups[i].age > 0.9) popups.splice(i, 1);
  }
}

// ---- Drawing --------------------------------------------------------------------

function outlinedText(text, x, y, size, fill) {
  ctx.font = `800 ${size}px system-ui, sans-serif`;
  ctx.lineJoin = 'round';
  ctx.lineWidth = Math.max(3, size / 5);
  ctx.strokeStyle = '#1a0b3d';
  ctx.strokeText(text, x, y);
  ctx.fillStyle = fill;
  ctx.fillText(text, x, y);
}

// Big round button, chunky like a slot/spin button: dark outline, orange ring, glossy centre.
function drawButton() {
  const { x, y, r } = buttonPos();
  const sink = press * 4, sc = 1 - press * 0.05;
  // Glow and shadow / base.
  ctx.save();
  ctx.shadowColor = 'rgba(255,160,50,0.85)'; ctx.shadowBlur = 26;
  ctx.fillStyle = '#2b170c';
  ctx.beginPath(); ctx.arc(x, y + 6, r + 4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.translate(x, y + sink);
  ctx.scale(sc, sc);
  ctx.fillStyle = '#2b170c';
  ctx.beginPath(); ctx.arc(0, 0, r + 4, 0, Math.PI * 2); ctx.fill();
  // Bright gold ring around the button.
  ctx.save();
  ctx.shadowColor = 'rgba(255,200,60,0.9)'; ctx.shadowBlur = 16;
  ctx.strokeStyle = '#ffd54a'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(0, 0, r + 4, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
  let g = ctx.createLinearGradient(0, -r, 0, r);
  g.addColorStop(0, '#ffb43c'); g.addColorStop(1, '#e0541a');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
  g = ctx.createLinearGradient(0, -r * 0.78, 0, r * 0.78);
  g.addColorStop(0, '#ffe7a6'); g.addColorStop(1, '#ffb04a');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(0, 0, r * 0.78, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(43,23,12,0.35)'; ctx.lineWidth = 2;
  ctx.stroke();
  // Gloss.
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.beginPath(); ctx.ellipse(-r * 0.2, -r * 0.48, r * 0.42, r * 0.16, -0.25, 0, Math.PI * 2); ctx.fill();
  // The log icon.
  drawLog(0, r * 0.06, Math.max(2, Math.floor((r * 1.4) / LOG_GW)), -0.12);
  ctx.restore();
}

function drawHud() {
  // Counter: log icon + number, top centre. No glow.
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  outlinedText(String(count), W / 2 - 10, 31, 26, '#ffcf3f');
  drawLog(W / 2 - 36, 30, 2, 0);
  ctx.textAlign = 'center';
  for (const p of popups) {
    const k = p.age / 0.9;
    ctx.globalAlpha = 1 - k * k;
    outlinedText(p.text, p.x, p.y - k * 40, 22 + (k < 0.15 ? (0.15 - k) * 60 : 0), '#ffcf3f');
  }
  ctx.globalAlpha = 1;
  ctx.textBaseline = 'alphabetic';
}

// Background colours after backgroundHue. Only recomputed when a colour or the hue changes.
let bgSig = '', bgCols = ['#000', '#000'];
function hueRotateHex(hex, deg) {
  let r = parseInt(hex.slice(1, 3), 16) / 255, g = parseInt(hex.slice(3, 5), 16) / 255, b = parseInt(hex.slice(5, 7), 16) / 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2;
  if (!deg || mx === mn) return hex;
  const d = mx - mn, s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
  let h = (mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4) / 6;
  h = (h + deg / 360 + 1) % 1;
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
  const f = (t) => { t = (t + 1) % 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < 0.5 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; };
  return '#' + [f(h + 1 / 3), f(h), f(h - 1 / 3)].map((v) => Math.round(v * 255).toString(16).padStart(2, '0')).join('');
}
function backgroundColors() {
  const sig = CONFIG.background + CONFIG.backgroundGlow + CONFIG.backgroundHue;
  if (sig !== bgSig) {
    bgSig = sig;
    bgCols = [hueRotateHex(CONFIG.background, CONFIG.backgroundHue), hueRotateHex(CONFIG.backgroundGlow, CONFIG.backgroundHue)];
  }
  return bgCols;
}

// ---- Loop --------------------------------------------------------------------

let last = performance.now();
// CPU used: time spent on our own work (fire, drawing, particles, HUD) per second of real time.
let workMs = 0, windowStart = performance.now(), cpuPct = 0;
function frame() {
  const now = performance.now();
  const work0 = now;
  const dt = Math.min(Math.max((now - last) / 1000, 0), 0.05);
  last = now;

  updateFeeding(dt);
  fire.update(dt);

  // Background: lighter behind the fire, darker at the edges, turned by backgroundHue.
  const [bgEdge, bgMid] = backgroundColors();
  const bg = ctx.createRadialGradient(FIRE_X, FIRE_Y - 130, 20, FIRE_X, FIRE_Y - 130, 330);
  bg.addColorStop(0, bgMid);
  bg.addColorStop(1, bgEdge);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  // Ground shadow under the fire.
  ctx.fillStyle = 'rgba(8,0,24,0.5)';
  ctx.beginPath();
  ctx.ellipse(FIRE_X, FIRE_Y, CONFIG.fire.width * CONFIG.fire.pixelScale * 0.32, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  fire.draw(ctx, FIRE_X, FIRE_Y);
  // Flying logs, in front of the fire, at the fire's pixel size.
  for (const L of logs) drawLog(L.x, L.y, CONFIG.fire.pixelScale, L.rot);
  drawButton();
  drawHud();

  if (CONFIG.showStats) {
    ctx.font = '600 13px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#7fe8ff';
    ctx.fillText(`fire: ${fire.renderMs.toFixed(3)} ms / update`, 54, 64);
    ctx.fillStyle = '#e2d8ff';
    ctx.fillText(`grid ${Math.round(CONFIG.fire.width * CONFIG.fire.resolution)}×${Math.round(CONFIG.fire.height * CONFIG.fire.resolution)} @ ${CONFIG.fire.fps} fps`, 54, 82);
    ctx.fillText(`CPU used: ${cpuPct < 10 ? cpuPct.toFixed(1) : Math.round(cpuPct)}%`, 54, 100);
  }
  ctx.globalAlpha = 0.4;
  ctx.font = '11px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillStyle = '#b9a6ff';
  ctx.fillText(`build ${BUILD}`, W - 8, H - 8);
  ctx.globalAlpha = 1;

  workMs += performance.now() - work0;
  if (now - windowStart >= 1000) {         // update the % once per second
    cpuPct = (workMs / (now - windowStart)) * 100;
    workMs = 0;
    windowStart = now;
  }
  requestAnimationFrame(frame);
}

window.CONFIG = CONFIG;
window.fire = fire;
window.feed = { get count() { return count; }, get logs() { return logs; }, throwLog };
requestAnimationFrame(frame);
