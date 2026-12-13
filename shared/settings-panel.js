// Settings panel for tuning a playable.
// Lists every value of a config object (generated automatically, so new
// values show up without extra work), applies edits live, saves them in this
// browser, and can export them as JSON to paste back as the new defaults.
//
// Usage:
//   SettingsPanel.init({ config: CONFIG, storageKey: 'my-game.config',
//                        mount: stageElement, onRestart, onToggle });
//   SettingsPanel.save()   // after changing CONFIG from elsewhere, keep it saved

(function () {
  const clone = (o) => JSON.parse(JSON.stringify(o));

  // Copy values from src into target in place, only for keys target has.
  // In place matters: the game keeps references to nested objects.
  function assignIn(target, src) {
    for (const k of Object.keys(target)) {
      if (!src || !(k in src)) continue;
      const t = target[k];
      const s = src[k];
      if (t && typeof t === 'object') assignIn(t, s);
      else if (typeof s === typeof t) target[k] = s;
    }
  }

  // Only the values that differ from the defaults, so new defaults in a
  // later build still apply to everything you haven't changed.
  function diff(cfg, def) {
    const out = {};
    for (const k of Object.keys(cfg)) {
      if (cfg[k] && typeof cfg[k] === 'object') {
        const d = diff(cfg[k], def[k] || {});
        if (Object.keys(d).length) out[k] = d;
      } else if (cfg[k] !== def[k]) out[k] = cfg[k];
    }
    return out;
  }

  function load(key) {
    try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : null; } catch (e) { return null; }
  }
  function save(key, cfg) {
    try { localStorage.setItem(key, JSON.stringify(cfg)); } catch (e) { /* storage unavailable */ }
  }
  function clear(key) {
    try { localStorage.removeItem(key); } catch (e) { /* storage unavailable */ }
  }

  const CSS = `
    .sp-gear { position: absolute; top: 8px; left: 8px; width: 36px; height: 36px; border: 0; border-radius: 10px;
      background: rgba(0,0,0,0.35); color: #fff; font-size: 20px; line-height: 36px; padding: 0; cursor: pointer; z-index: 5; min-width: 0; }
    .sp-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.1); display: none; align-items: center;
      justify-content: center; z-index: 100; font-family: system-ui, sans-serif; }
    .sp-overlay.open { display: flex; }
    .sp-card { background: rgba(23,36,26,0.85); text-shadow: 0 1px 2px rgba(0,0,0,0.6); color: #e8f5ea; width: min(420px, calc(100vw - 32px)); max-height: 85vh;
      border-radius: 14px; display: flex; flex-direction: column; overflow: hidden; }
    .sp-head { display: flex; justify-content: space-between; align-items: center; padding: 12px 16px; font-weight: 700; }
    .sp-body { overflow-y: auto; padding: 0 16px 8px; }
    .sp-search-wrap { padding: 0 16px 8px; }
    .sp-search { width: 100%; box-sizing: border-box; font-size: 16px; padding: 8px 10px; border-radius: 8px;
      border: 1px solid #3d5a43; background: #0f1a12; color: #e8f5ea; }
    .sp-group { margin: 12px 0 4px; font-size: 12px; text-transform: uppercase; letter-spacing: 0.06em; color: #9fc3a6; }
    .sp-row { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 5px 0; font-size: 14px; }
    .sp-row.changed label { color: #f5e663; }
    .sp-row input[type=number], .sp-row input[type=text] { width: 96px; font-size: 16px; padding: 4px 6px; border-radius: 6px;
      border: 1px solid #3d5a43; background: #0f1a12; color: #e8f5ea; }
    .sp-row input[type=color] { width: 48px; height: 30px; border: 0; background: none; padding: 0; }
    .sp-num { display: flex; align-items: center; gap: 4px; flex: none; }
    .sp-slide { display: flex; align-items: center; gap: 8px; flex: none; }
    .sp-slide input[type=range] { width: 130px; accent-color: #7bd389; height: 28px; }
    .sp-slide output { min-width: 40px; text-align: right; font: 600 14px system-ui, sans-serif; color: #e8f5ea; }
    .sp-num input[type=number] { width: 64px; text-align: center; }
    .sp-num button { width: 34px; height: 34px; flex: none; border: 0; border-radius: 8px; background: #2a3a2e; color: #e8f5ea;
      font: 700 18px system-ui, sans-serif; line-height: 1; padding: 0; cursor: pointer; touch-action: manipulation;
      -webkit-user-select: none; user-select: none; }
    .sp-num button:active { background: #3d7a4a; }
    .sp-row input[type=checkbox] { width: 22px; height: 22px; }
    .sp-foot { display: flex; flex-wrap: wrap; gap: 8px; padding: 12px 16px; border-top: 1px solid #2a3a2e; }
    .sp-foot button, .sp-head button { flex: 1; min-width: 0; padding: 10px; font: inherit; font-weight: 600; font-size: 14px;
      border: 0; border-radius: 8px; background: #3d7a4a; color: #fff; cursor: pointer; }
    .sp-head button { flex: none; background: transparent; font-size: 20px; padding: 0 4px; }
    .sp-foot .sp-secondary { background: #2a3a2e; }
    .sp-foot button { flex: 1 1 28%; }
    .sp-foot .sp-extra { flex-basis: 40%; }
    .sp-json { width: 100%; box-sizing: border-box; height: 140px; margin-top: 8px; font: 12px ui-monospace, monospace;
      background: #0f1a12; color: #e8f5ea; border: 1px solid #3d5a43; border-radius: 6px; display: none; }
    .sp-hint { font-size: 12px; color: #9fc3a6; margin: 8px 0 0; }
    .sp-row label.sp-has-help { text-decoration: underline dotted rgba(232,245,234,0.5); text-underline-offset: 3px; cursor: help; }
    .sp-tip { position: fixed; inset: 0; display: none; align-items: center; justify-content: center; z-index: 110;
      background: rgba(0,0,0,0.35); font-family: system-ui, sans-serif; }
    .sp-tip.open { display: flex; }
    .sp-tip-card { background: #24382a; color: #e8f5ea; width: min(340px, calc(100vw - 48px)); border-radius: 12px;
      padding: 14px 16px; box-shadow: 0 8px 24px rgba(0,0,0,0.4); }
    .sp-tip-title { font: 600 13px ui-monospace, monospace; color: #9fc3a6; margin-bottom: 6px; word-break: break-all; }
    .sp-tip-text { font-size: 15px; line-height: 1.4; }
    .sp-tip-close { font-size: 12px; color: #9fc3a6; margin-top: 10px; }
    .sp-tip-reset { display: none; width: 100%; margin-top: 12px; padding: 10px; font: 600 14px system-ui, sans-serif;
      border: 0; border-radius: 8px; background: #3d7a4a; color: #fff; cursor: pointer; }
    .sp-tip-reset:disabled { background: #2a3a2e; color: #7a8a7e; cursor: default; }
  `;

  // help: { 'path.to.value': 'what it does' }. Tapping a setting's name shows it.
  // sliders: { 'path.to.value': [min, max, step] } shows those numbers as a slider instead of − / +.
  function init({ config, storageKey, mount, onRestart, onToggle, help = {}, hide = [], sliders = {}, restartLabel = 'Restart', restartConfirm = '', buttons = [] }) {
    const defaults = clone(config);
    assignIn(config, load(storageKey));
    // Lets other panels (e.g. 🎨 font weight) change a value and keep it saved.
    window.SettingsPanel.save = () => save(storageKey, diff(config, defaults));

    const style = document.createElement('style');
    style.textContent = CSS;
    document.head.appendChild(style);

    const gear = document.createElement('button');
    gear.className = 'sp-gear';
    gear.textContent = '⚙';
    gear.setAttribute('aria-label', 'Settings');
    mount.appendChild(gear);

    const overlay = document.createElement('div');
    overlay.className = 'sp-overlay';
    overlay.innerHTML = `
      <div class="sp-card" role="dialog" aria-label="Settings">
        <div class="sp-head"><span>Settings</span><button class="sp-close" aria-label="Close">✕</button></div>
        <div class="sp-search-wrap"><input class="sp-search" type="search" placeholder="Search settings…" autocomplete="off"></div>
        <div class="sp-body"></div>
        <div class="sp-foot">
          <button class="sp-restart">${restartLabel}</button>
          <button class="sp-copy sp-secondary">Copy JSON</button>
          <button class="sp-reset sp-secondary">Reset defaults</button>
          ${buttons.map((b, i) => `<button class="sp-extra sp-secondary" data-i="${i}">${b.label}</button>`).join('')}
        </div>
      </div>`;
    document.body.appendChild(overlay);
    const body = overlay.querySelector('.sp-body');

    // Search: shows only the settings whose name contains every typed word.
    const search = overlay.querySelector('.sp-search');
    function applySearch() {
      const words = search.value.toLowerCase().split(/\s+/).filter(Boolean);
      const matches = (el) => words.every((w) => el.dataset.search.includes(w));
      const groups = [...body.querySelectorAll('.sp-group')];
      for (const row of body.querySelectorAll('.sp-row')) row.style.display = matches(row) ? '' : 'none';
      for (const g of groups) {
        const prefix = g.dataset.path + '.';
        const any = [...body.querySelectorAll('.sp-row')].some((r) => r.style.display !== 'none' && r.dataset.path.startsWith(prefix));
        g.style.display = any ? '' : 'none';
      }
      const hint = body.querySelector('.sp-hint');
      if (hint) hint.style.display = words.length ? 'none' : '';
    }
    search.addEventListener('input', applySearch);

    // Help popup, shown on top of the panel when a setting's name is tapped.
    const tip = document.createElement('div');
    tip.className = 'sp-tip';
    tip.innerHTML = '<div class="sp-tip-card"><div class="sp-tip-title"></div><div class="sp-tip-text"></div>' +
      '<button class="sp-tip-reset"></button><div class="sp-tip-close">Tap anywhere to close</div></div>';
    document.body.appendChild(tip);
    tip.addEventListener('click', () => tip.classList.remove('open'));
    // "Reset to default" for just this one setting.
    const tipReset = tip.querySelector('.sp-tip-reset');
    let tipResetFn = null;
    tipReset.addEventListener('click', (e) => {
      e.stopPropagation();
      if (tipResetFn) tipResetFn();
      tip.classList.remove('open');
    });
    const helpFor = (path) => help[path] || help[path.replace(/\.\d+$/, '')]; // list items share their list's text
    function showTip(path, text, reset) {
      tip.querySelector('.sp-tip-title').textContent = path;
      tip.querySelector('.sp-tip-text').textContent = text || 'No description yet.';
      tipResetFn = reset ? reset.run : null;
      tipReset.style.display = reset ? 'block' : 'none';
      if (reset) {
        tipReset.textContent = reset.isDefault ? `Already at default: ${reset.label}` : `Reset to default: ${reset.label}`;
        tipReset.disabled = reset.isDefault;
      }
      tip.classList.add('open');
    }

    function setOpen(open) {
      overlay.classList.toggle('open', open);
      if (onToggle) onToggle(open);
    }

    function addRow(obj, def, key, path) {
      const value = obj[key];
      const row = document.createElement('div');
      row.className = 'sp-row';
      row.dataset.path = path;
      row.dataset.search = path.toLowerCase();
      const label = document.createElement('label');
      label.textContent = path;
      const text = helpFor(path);
      if (text) label.classList.add('sp-has-help');
      // Tapping the name shows what it does, with a button to reset only this setting.
      label.addEventListener('click', () => showTip(path, text, {
        label: String(def[key]),
        isDefault: obj[key] === def[key],
        run: () => {
          obj[key] = def[key];
          save(storageKey, diff(config, defaults));
          const keep = body.scrollTop;
          build();                       // redraw so every control shows the default again
          body.scrollTop = keep;
        },
      }));
      const input = document.createElement('input');

      if (typeof value === 'boolean') {
        input.type = 'checkbox';
        input.checked = value;
      } else if (typeof value === 'number') {
        input.type = 'number';
        input.step = 'any';
        input.inputMode = 'decimal';
        input.value = value;
      } else if (typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value)) {
        input.type = 'color';
        input.value = value;
      } else {
        input.type = 'text';
        input.value = value;
      }

      const markChanged = () => row.classList.toggle('changed', obj[key] !== def[key]);
      input.addEventListener(input.type === 'checkbox' ? 'change' : 'input', () => {
        if (input.type === 'checkbox') obj[key] = input.checked;
        else if (input.type === 'number') {
          const n = parseFloat(input.value);
          if (Number.isNaN(n)) return;
          obj[key] = n;
        } else obj[key] = input.value;
        save(storageKey, diff(config, defaults));
        markChanged();
      });

      markChanged();
      let control = input;
      if (input.type === 'number' && sliders[path]) control = slider(obj, key, sliders[path], markChanged);
      else if (input.type === 'number') control = stepper(obj, def, key, input, markChanged);
      row.append(label, control);
      body.appendChild(row);
    }

    // Step size for a number setting, from its default: whole numbers move by 1 (10 when 100+),
    // decimals by their last digit (0.34 -> 0.01, 1.2 -> 0.1), and a default of 0 by 0.1.
    function stepFor(d) {
      if (d === 0) return 0.1;
      if (Number.isInteger(d)) return Math.abs(d) >= 100 ? 10 : 1;
      const decimals = Math.min(3, (String(d).split('.')[1] || '').length);
      return Math.pow(10, -decimals);
    }

    // A slider for a number setting, with its value shown next to it.
    function slider(obj, key, [min, max, step], markChanged) {
      const wrap = document.createElement('span');
      wrap.className = 'sp-slide';
      const range = document.createElement('input');
      range.type = 'range';
      range.min = min; range.max = max; range.step = step;
      range.value = obj[key];
      const out = document.createElement('output');
      const decimals = Math.max(0, -Math.floor(Math.log10(step)));
      out.textContent = Number(obj[key]).toFixed(decimals);
      range.addEventListener('input', () => {
        obj[key] = parseFloat(range.value);
        out.textContent = Number(obj[key]).toFixed(decimals);
        save(storageKey, diff(config, defaults));
        markChanged();
      });
      wrap.append(range, out);
      return wrap;
    }

    // − / + buttons around a number input. Hold to repeat, faster after a moment.
    function stepper(obj, def, key, input, markChanged) {
      const step = stepFor(typeof def[key] === 'number' ? def[key] : obj[key]);
      const decimals = Math.max(0, -Math.floor(Math.log10(step)));
      const wrap = document.createElement('span');
      wrap.className = 'sp-num';
      const make = (text, dir) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = text;
        b.setAttribute('aria-label', dir < 0 ? 'Decrease' : 'Increase');
        let timer = null, count = 0;
        const bump = () => {
          const v = parseFloat((Math.round(((Number(obj[key]) || 0) + dir * step) / step) * step).toFixed(decimals));
          obj[key] = v;
          input.value = v;
          save(storageKey, diff(config, defaults));
          markChanged();
        };
        const stop = () => { clearTimeout(timer); timer = null; };
        const repeat = () => { bump(); count++; timer = setTimeout(repeat, count > 12 ? 40 : 90); };
        b.addEventListener('pointerdown', (e) => {
          e.preventDefault();
          stop();
          count = 0;
          bump();
          timer = setTimeout(repeat, 380);
        });
        for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(ev, stop);
        b.addEventListener('contextmenu', (e) => e.preventDefault());
        return b;
      };
      wrap.append(make('−', -1), input, make('+', 1));
      return wrap;
    }

    function walk(obj, def, prefix) {
      // Plain values first, then nested groups. Paths listed in `hide` (and everything under them) are left out.
      const shown = (key) => !hide.includes(prefix ? `${prefix}.${key}` : key);
      for (const key of Object.keys(obj)) {
        if (typeof obj[key] !== 'object' && shown(key)) addRow(obj, def, key, prefix ? `${prefix}.${key}` : key);
      }
      for (const key of Object.keys(obj)) {
        if (obj[key] && typeof obj[key] === 'object' && shown(key)) {
          const h = document.createElement('div');
          h.className = 'sp-group';
          h.textContent = prefix ? `${prefix}.${key}` : key;
          h.dataset.path = h.textContent;
          body.appendChild(h);
          walk(obj[key], def[key], prefix ? `${prefix}.${key}` : key);
        }
      }
    }

    const json = document.createElement('textarea');
    json.className = 'sp-json';
    json.readOnly = true;

    function build() {
      body.innerHTML = '';
      walk(config, defaults, '');
      const hint = document.createElement('p');
      hint.className = 'sp-hint';
      hint.textContent = 'Tap a setting name to see what it does and to reset just that setting. Changes apply live and are saved in this browser. Start and zone values apply on Restart. Yellow = changed from default.';
      body.appendChild(hint);
      json.style.display = 'none';
      body.appendChild(json);
      applySearch(); // keep the last search when the panel reopens
    }

    gear.addEventListener('click', () => { build(); setOpen(true); });
    overlay.querySelector('.sp-close').addEventListener('click', () => setOpen(false));
    overlay.addEventListener('click', (e) => { if (e.target === overlay) setOpen(false); });

    overlay.querySelector('.sp-restart').addEventListener('click', () => {
      if (restartConfirm && !window.confirm(restartConfirm)) return;   // e.g. a game with a save asks first
      setOpen(false);
      if (onRestart) onRestart();
    });

    // Extra buttons a game adds to the footer (e.g. export / import its save).
    overlay.querySelectorAll('.sp-extra').forEach((el) => el.addEventListener('click', () => buttons[+el.dataset.i].onClick()));

    overlay.querySelector('.sp-reset').addEventListener('click', () => {
      assignIn(config, clone(defaults));
      clear(storageKey);
      build();
    });

    overlay.querySelector('.sp-copy').addEventListener('click', () => {
      const text = JSON.stringify(config, null, 2);
      json.value = text;
      json.style.display = 'block';
      json.focus();
      json.select();
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).catch(() => { /* text stays selected for manual copy */ });
      }
    });
  }

  window.SettingsPanel = { init, save: () => {} };
})();
