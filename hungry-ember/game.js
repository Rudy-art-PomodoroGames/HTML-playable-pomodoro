// Hungry Ember — fire character test.
// Shows the procedural pixel fire (fire.js) with its eyes and mouth, how much it
// costs per update, and every value in the ⚙ panel. Tap the screen to make it chew.

// Build number, shown in the corner. Bump it with the ?v= in index.html on every push.
const BUILD = 10;

// ---- Tunable values -------------------------------------------------------

const CONFIG = {
  fire: {
    width: 36, height: 48,
    pixelScale: 6,
    fps: 20,
    bodyRadius: 0.34,
    tipStretch: 2.4,
    coreLow: 1.0,
    flicker: 0.55,
    riseSpeed: 16,
    sway: 1.6,
    swaySpeed: 2.6,
    eyeSpacing: 0.4, eyeY: -0.12, eyeW: 0.15, eyeH: 0.26,
    blinkEvery: 3.5,
    mouthY: 0.36, mouthW: 0.3, mouthH: 0.12,
    mouthOpen: 0,
    faceMargin: 3, faceWake: 3.5, faceCalm: 0.2, facePart: 3, faceHeat: -100,
    biteFlare: 40, biteSquash: 0.25, biteBounce: 0.8, biteWhoosh: 40,
    chewsMin: 2, chewsMax: 3, chewTime: 0.24, chewOpen: 0.45,
    biteSparks: 14,
    biteSpeed: 230, biteDrag: 6, biteLife: 0.7, biteSpread: 140, popNoise: 260, popNoiseSize: 1, popColor: '#ffd21f', popEdge: '#b3330c',
    sparks: 6,
    glow: 0.35,
    palette: ['#1f0b10', '#4a1118', '#8c1d1c', '#cc3a1a', '#f2701f', '#ffae35', '#ffe27a', '#fff8d6'],
    seed: 7,
  },
  chewSeconds: 1.2,
  background: '#16100f',
  showStats: true,
};

const CONFIG_HELP = {
  'fire.width': 'Fire grid width, in fire pixels. Smaller = chunkier pixels and cheaper. Applies right away.',
  'fire.height': 'Fire grid height, in fire pixels. Applies right away.',
  'fire.pixelScale': 'How big one fire pixel is on screen. 6 = each fire pixel covers 6×6 game units.',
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
  'fire.palette': 'Fire colors from darkest (edges) to brightest (white-hot core). The first one is not used.',
  'fire.seed': 'Changes the flame pattern without changing its style.',
  chewSeconds: 'How long the fire chews after a tap. Each bite takes about 0.33 s, and the first one happens right on the tap: 0.33 = 1 bite, 1 = 3 bites.',
  background: 'Background color behind the fire.',
  showStats: 'Show the fire\'s cost per update (milliseconds), its grid size, and CPU used: the share of the phone\'s time this whole test takes (fire, drawing, particles), averaged over the last second. Under 5% is light.',
};

// ---- Setup -------------------------------------------------------------------

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const W = canvas.width;
const H = canvas.height;

if (window.SettingsPanel) {
  SettingsPanel.init({
    config: CONFIG,
    storageKey: 'hungry-ember.config',
    help: CONFIG_HELP,
    mount: canvas.parentElement,
    onRestart: () => {},
  });
}

const fire = EmberFire.create(CONFIG.fire);

canvas.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  fire.chew(CONFIG.chewSeconds);
});

// ---- Loop --------------------------------------------------------------------

let last = performance.now();
// CPU used: time spent on our own work (fire, drawing, particles, HUD) per second of real time.
let workMs = 0, windowStart = performance.now(), cpuPct = 0;
function frame() {
  const now = performance.now();
  const work0 = now;
  const dt = Math.min(Math.max((now - last) / 1000, 0), 0.05);
  last = now;

  fire.update(dt);

  ctx.fillStyle = CONFIG.background;
  ctx.fillRect(0, 0, W, H);
  // Ground shadow under the fire.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(W / 2, H * 0.72, CONFIG.fire.width * CONFIG.fire.pixelScale * 0.32, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  fire.draw(ctx, W / 2, H * 0.72);

  ctx.fillStyle = 'rgba(243,230,216,0.75)';
  ctx.font = '13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Tap to feed', W / 2, H - 40);
  if (CONFIG.showStats) {
    ctx.textAlign = 'left';
    ctx.fillText(`fire: ${fire.renderMs.toFixed(3)} ms / update`, 54, 24);
    ctx.fillText(`grid ${CONFIG.fire.width}×${CONFIG.fire.height} @ ${CONFIG.fire.fps} fps`, 54, 42);
    ctx.fillText(`CPU used: ${cpuPct < 10 ? cpuPct.toFixed(1) : Math.round(cpuPct)}%`, 54, 60);
  }
  ctx.globalAlpha = 0.4;
  ctx.font = '11px system-ui, sans-serif';
  ctx.textAlign = 'right';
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
requestAnimationFrame(frame);
