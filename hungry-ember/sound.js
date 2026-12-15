// Sounds (made in Layer, mono mp3, about 90 KB in all), played with Web Audio.
// sfx(name) plays a one-shot; the cozy fire loop starts on the first tap (phones only allow sound after a tap).
// Volumes and the on/off switch are in CONFIG.sound (read at play time).
(() => {
  const NAMES = ['chew', 'glurp', 'coin', 'bounce', 'fury', 'button', 'anvil', 'fire'];
  const GAP = { chew: 0.04, glurp: 0.05, coin: 0.05, bounce: 0.07, button: 0.05, fury: 0.5, anvil: 0.5 };   // min seconds between two plays
  const AC = window.AudioContext || window.webkitAudioContext;
  const ac = AC ? new AC() : null;
  const bufs = {}, last = {};
  let master = null, loop = null, loopGain = null, unlocked = false;
  const cfg = () => (typeof CONFIG !== 'undefined' && CONFIG.sound) || { on: true, volume: 1 };

  if (ac) {
    master = ac.createGain(); master.connect(ac.destination);
    const v = ((document.currentScript && document.currentScript.src.match(/v=(\d+)/)) || [0, 0])[1];   // same cache tag as this script
    for (const n of NAMES) {
      fetch(`assets/sfx/${n}.mp3?v=${v}`).then((r) => r.arrayBuffer())
        .then((a) => new Promise((ok, no) => ac.decodeAudioData(a, ok, no)))
        .then((b) => { bufs[n] = b; if (n === 'fire') startLoop(); })
        .catch(() => {});
    }
  }

  function startLoop() {
    const b = bufs.fire;
    if (!ac || !b || !unlocked || loop) return;
    loopGain = ac.createGain(); loopGain.connect(master); update();
    loop = ac.createBufferSource(); loop.buffer = b; loop.loop = true;
    loop.loopStart = 0.03; loop.loopEnd = b.duration - 0.03;        // skip the mp3 padding at both ends: no click at the seam
    loop.connect(loopGain); loop.start(0, 0.03);
  }

  // Phones start Web Audio only inside a tap.
  function unlock() {
    if (!ac) return;
    if (ac.state !== 'running') ac.resume();
    if (!unlocked) {
      unlocked = true;
      const s = ac.createBufferSource(); s.buffer = ac.createBuffer(1, 1, 22050); s.connect(ac.destination); s.start(0);   // iOS wake-up
      startLoop();
    }
  }
  for (const ev of ['pointerdown', 'touchend', 'mousedown', 'keydown']) addEventListener(ev, unlock, { capture: true, passive: true });
  document.addEventListener('visibilitychange', () => { if (!ac) return; if (document.hidden) ac.suspend(); else if (unlocked) ac.resume(); });

  function update() {
    if (!ac) return;
    const c = cfg();
    master.gain.value = c.on ? (c.volume ?? 1) : 0;
    if (loopGain) loopGain.gain.value = c.fire ?? 0.35;
  }

  window.sfx = function (name, vol = 1) {
    const b = bufs[name], c = cfg();
    if (!ac || !b || !unlocked || !c.on) return;
    const t = ac.currentTime;
    if (t - (last[name] || -1) < (GAP[name] || 0.03)) return;      // mashing: no pile-up
    last[name] = t;
    update();
    const g = ac.createGain(); g.gain.value = (c[name] ?? 1) * vol; g.connect(master);
    const s = ac.createBufferSource(); s.buffer = b;
    s.playbackRate.value = name === 'fury' || name === 'anvil' ? 1 : 1 + (Math.random() * 2 - 1) * (c.pitchJitter ?? 0.06);   // a little variety
    s.connect(g); s.start(t);
  };
  window.sfxUpdate = update;
})();
