/* Focus Mode: controller engine and component behaviour.
   No dependencies. Everything on the page that can take focus carries [data-f].
   Exactly one of them is in focus at a time. The page is a grid of cards: the
   D-pad moves between cards, A steps into one and B steps back out. Arrow keys,
   a gamepad D-pad or the pointer move the focus; Enter / Space / click / gamepad A is "A"; Esc / gamepad
   B is "B". Components listen for ordinary click events plus a few pad events. */
(() => {
'use strict';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rand = (a, b) => a + Math.random() * (b - a);
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
let booting = !!document.querySelector('[data-boot]');   // the loading bar is up: the pad waits for it
let sfx = () => {};   // the sound of an action; the sound section below fills this in
let loud = () => {};  // how loud every sound is, 0 to 1; the sound section fills this in too

/* ── icons ─────────────────────────────────────────────────── */
const ICONS = {
  home: 'M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6h-6v6H5a1 1 0 0 1-1-1z',
  file: 'M7 3h7l4 4v13a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM14 3v4h4',
  folder: 'M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20a7.5 7.5 0 0 1 15 0',
  image: 'M5 4h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zM4 16l4.5-4.5 4 4L15 13l5 5M15.5 8.5h.01',
  link: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1',
  bell: 'M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15zM10 20a2 2 0 0 0 4 0',
  download: 'M12 4v11M7.5 10.5L12 15l4.5-4.5M5 20h14',
  chat: 'M5 5h14a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-7l-4 4v-4H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z',
  star: 'M12 4l2.5 5 5.5.8-4 3.9.9 5.5-4.9-2.6-4.9 2.6.9-5.5-4-3.9 5.5-.8z',
  'chev-r': 'M9 5l7 7-7 7',
  'chev-l': 'M15 5l-7 7 7 7',
  'chev-d': 'M5 9l7 7 7-7',
  plus: 'M12 5v14M5 12h14',
  x: 'M6 6l12 12M18 6L6 18',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  sliders: 'M4 7h10M18 7h2M4 17h2M10 17h10M16 4.5v5M8 14.5v5',
  grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  rows: 'M4 6h16M4 12h16M4 18h16',
  share: 'M12 15V4M8 8l4-4 4 4M5 13v6a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-6',
  undo: 'M8 6L4 10l4 4M4 10h11a5 5 0 0 1 0 10h-3',
  redo: 'M16 6l4 4-4 4M20 10H9a5 5 0 0 0 0 10h3',
  trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6',
  edit: 'M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4',
  copy: 'M9 9h10a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1V10a1 1 0 0 1 1-1zM5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1',
  send: 'M12 19V5M6 11l6-6 6 6',
  panel: 'M4 5h16a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zM9 5v14',
  sun: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4',
  clock: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3 2',
  play: 'M7 4.5v15l12-7.5z',
  external: 'M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5',
  dpad: 'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z',
  library: 'M4 5h7v14H4zM13 5h7v6h-7zM13 13h7v6h-7z',
  globe: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c2.6 2.6 3.9 5.6 3.9 9s-1.3 6.4-3.9 9c-2.6-2.6-3.9-5.6-3.9-9S9.4 5.6 12 3z',
  drop: 'M12 3c3.6 4.2 6 7.2 6 10.2a6 6 0 0 1-12 0C6 10.200 8.4 7.2 12 3z',
  wifi: 'M3 9.6a13.2 13.2 0 0 1 18 0M6.6 13.2a8.4 8.4 0 0 1 10.8 0M10.2 16.8a3 3 0 0 1 3.6 0M12 19.8v.1',
  'wifi-off': 'M3 9.6a13.2 13.2 0 0 1 18 0M6.6 13.2a8.4 8.4 0 0 1 10.8 0M10.2 16.8a3 3 0 0 1 3.6 0M12 19.8v.1M4 4l16 16',
  pause: 'M8 5v14M16 5v14',
  sound: 'M4 9.500v5h3.500l5 4V5.500l-5 4zM16 9a4.500 4.500 0 0 1 0 6M18.500 6.500a8 8 0 0 1 0 11',
  'sound-off': 'M4 9.500v5h3.500l5 4V5.500l-5 4zM16.500 9.500l4.500 5M21 9.500l-4.500 5',
  shift: 'M12 4l8 9h-4.500v6h-7v-6H4z',
  space: 'M4 10v4h16v-4',
  backspace: 'M21 5H9l-6 7 6 7h12a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1zM17 9.500l-5 5M12 9.500l5 5',
  'arrow-r': 'M4 12h15M13 6l6 6-6 6',
  branch: 'M6 3v12M6 15a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM18 3a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM18 9a9 9 0 0 1-9 9',
  gamepad: 'M7.500 7h9a5.500 5.500 0 0 1 5.500 5.500V14a3 3 0 0 1-5.600 1.500L15.500 14h-7l-.900 1.500A3 3 0 0 1 2 14v-1.500A5.500 5.500 0 0 1 7.500 7zM7.500 9.500v3M6 11h3M16 10.200v.1M18 12v.1',
  frame: 'M4 5h16v14H4zM8 9h8v6H8z',
  resize: 'M4 14v6h6M20 10V4h-6M4 20l7-7M20 4l-7 7',
};
const icon = name => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[name] || ''}"/></svg>`;
/* an icon that has two states, drawn so that one becomes the other in a single motion: never swapped, and
   never left in pieces on the way. A plus and a check are both two strokes, so the strokes themselves turn and
   slide from one to the other. Play and pause are both three: the triangle's side, and the two strokes of its
   point, which flatten into the second bar. Any other icon steps back whole while the second is drawn as a
   line. An icon with nothing to start from (a button that is only words) is just the second half. */
const morph = (off, on) => {
  if (off === 'plus' && on === 'check') return '<svg class="morph morph--strokes" viewBox="0 0 24 24" aria-hidden="true"><path class="stroke stroke--a" d="M-7 0h14"/><path class="stroke stroke--b" d="M-7 0h14"/></svg>';
  if (off === 'play' && on === 'pause') return '<svg class="morph morph--strokes" viewBox="0 0 24 24" aria-hidden="true"><path class="pp pp--side" d="M0 0v15"/><path class="pp pp--up" d="M0 0h14.15"/><path class="pp pp--down" d="M0 0h14.15"/></svg>';
  const line = (cls, name) => name ? `<path class="${cls}" pathLength="1" d="${ICONS[name] || ''}"/>` : '';
  return `<svg class="morph" viewBox="0 0 24 24" aria-hidden="true">${line('morph__off', off)}${line('morph__on', on)}</svg>`;
};
$$('[data-icon]').forEach(el => { el.innerHTML = icon(el.dataset.icon); });

/* ── the four face buttons ───────────────────────────────────
   The controller is a PS5 one, so the buttons are shown by its symbols. In the code they keep the names of
   their places: A is the bottom one (Cross), B the right (Circle), X the left (Square), Y the top (Triangle).
   Wherever the page marks a button with one of those letters, the symbol is drawn in its place. */
const FACE = {
  A: ['Cross', '<path d="M8.4 8.4l7.2 7.2M15.6 8.4l-7.2 7.2"/>'],
  B: ['Circle', '<circle cx="12" cy="12" r="4.3"/>'],
  X: ['Square', '<rect x="8" y="8" width="8" height="8" rx=".6"/>'],
  Y: ['Triangle', '<path d="M12 7.3l4.7 8.2H7.3z"/>'],
};
$$('.glyph:not(.glyph--stick)').forEach(el => {
  const face = FACE[el.textContent.trim()];
  if (!face) return;
  el.dataset.face = face[0];
  el.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${face[1]}</svg>`;
});

/* ── the controller in the corner ────────────────────────────
   For a room that is watching and not holding the pad: a drawing of the controller that shows what the hands
   are doing. Whatever is pressed lights for as long as it is down, whether it came from the pad itself or
   from the key or the click that stands in for it; a stick's cap leans the way it is pushed; and every
   vibration the page asks for is drawn, pad or no pad, with the heavy motor in the left grip and the light
   one in the right. A tap stays lit just long enough to be seen. */
const ctl = (() => {
  const root = $('[data-ctl]'), none = () => {};
  if (!root) return { set: none, lean: none, tap: none, flick: none, rumble: none, pad: none, clear: none };
  const parts = {}, since = {}, off = {}, pose = {}, SEEN = 150;
  $$('[data-c]', root).forEach(el => { parts[el.dataset.c] = el; });
  const later = (name, fn) => {
    clearTimeout(off[name]);
    const left = SEEN - (performance.now() - (since[name] || 0));
    if (left > 0) off[name] = setTimeout(fn, left); else fn();
  };
  function set(name, on) {
    const el = parts[name];
    if (!el) return;
    if (on) { clearTimeout(off[name]); if (!el.classList.contains('is-on')) since[name] = performance.now(); el.classList.add('is-on'); }
    else if (el.classList.contains('is-on')) later(name, () => el.classList.remove('is-on'));
  }
  /* a stick: x and y run from -1 to 1; the cap travels a third of its own width and lights once it is pushed far enough to act */
  function lean(name, x, y) {
    const el = parts[name];
    if (!el) return;
    const key = `${x.toFixed(2)},${y.toFixed(2)}`;
    if (pose[name] === key) return;
    pose[name] = key;
    const put = () => { el.style.translate = `${(x * 8).toFixed(1)}px ${(y * 8).toFixed(1)}px`; el.classList.toggle('is-on', Math.hypot(x, y) > 0.5); };
    if (x || y) { clearTimeout(off[name]); if (!since[name] || !el.classList.contains('is-on')) since[name] = performance.now(); put(); }
    else later(name, put);
  }
  const tap = name => { set(name, true); set(name, false); };
  const flick = (name, x, y) => { lean(name, x, y); lean(name, 0, 0); };
  /* the pad itself, read each frame: only what changed touches the drawing */
  const BTN = { 0: 'a', 1: 'b', 2: 'x', 3: 'y', 4: 'l', 5: 'r', 9: 'opt', 12: 'up', 13: 'down', 14: 'left', 15: 'right' };
  const was = {};
  const dead = v => Math.abs(v) < 0.14 ? 0 : Math.round(v * 20) / 20;
  function pad(gp) {
    for (const n in BTN) {
      const on = !!(gp.buttons[n] && gp.buttons[n].pressed);
      if (on !== !!was[n]) { was[n] = on; set(BTN[n], on); }
    }
    lean('ls', dead(gp.axes[0] || 0), dead(gp.axes[1] || 0));
    lean('rs', dead(gp.axes[2] || 0), dead(gp.axes[3] || 0));
  }
  function clear() {
    for (const n in was) was[n] = false;
    for (const name in parts) { clearTimeout(off[name]); parts[name].classList.remove('is-on'); parts[name].style.translate = ''; pose[name] = ''; }
  }
  /* a vibration: how hard each motor runs, and for how long. The pad's own are often too short to see, so the
     drawing holds each one a moment; the heavy motor shakes it slowly and widely, the light one quickly and finely */
  let calm = 0;
  function rumble(strong, weak, ms) {
    const most = Math.max(strong, weak);
    if (!(most > 0)) return;
    root.style.setProperty('--l', strong.toFixed(2));
    root.style.setProperty('--r', weak.toFixed(2));
    root.style.setProperty('--amp', (0.6 + most * 3.4).toFixed(2));
    root.style.setProperty('--beat', strong >= weak ? '.11s' : '.07s');
    root.classList.add('is-buzz');
    clearTimeout(calm);
    calm = setTimeout(() => { root.classList.remove('is-buzz'); root.style.setProperty('--l', '0'); root.style.setProperty('--r', '0'); }, Math.max(ms, 240));
  }
  /* on a narrow window the drawing sits above the hints, so it has to know how tall they stand */
  const hints = $('[data-hud]');
  if (hints) {
    const measure = () => root.style.setProperty('--hud-top', `${Math.round(innerHeight - hints.getBoundingClientRect().top)}px`);
    if ('ResizeObserver' in window) new ResizeObserver(measure).observe(hints);
    addEventListener('resize', measure);
    measure();
  }
  addEventListener('blur', clear);
  return { set, lean, tap, flick, rumble, pad, clear };
})();

/* ── the pad: one focus, A, B, directions ──────────────────── */
const Pad = (() => {
  const NS = 'http://www.w3.org/2000/svg';
  const hudA = $('[data-hud-a]'), hudAWrap = $('[data-hud-a-wrap]'), hudB = $('[data-hud-b]'), hudBWrap = $('[data-hud-b-wrap]'), hudSrc = $('[data-hud-src]');
  const working = new Set();
  let cur = null, pressed = null, repeat = 0, movedAt = 0;
  const watch = 'ResizeObserver' in window ? new ResizeObserver(() => cur && fit(cur)) : null;

  const typing = () => { const t = document.activeElement; return !!t && (t.matches('input,textarea') || t.isContentEditable); };
  const usable = el => !el.disabled && el.getAttribute('aria-disabled') !== 'true' && !el.closest('[hidden],[inert]')
    && (el.checkVisibility ? el.checkVisibility({ visibilityProperty: true }) : el.offsetParent !== null);
  const all = () => $$('[data-f]').filter(usable);
  const emit = (el, name, detail, cancelable) => el.dispatchEvent(new CustomEvent(name, { bubbles: true, cancelable: !!cancelable, detail }));
  /* two levels: the page is a grid of cards; A steps into one, B steps back out */
  const isCard = el => el.hasAttribute('data-card');
  const cardOf = el => el.closest('[data-card]');
  let entered = null;

  /* every focusable gets the same ring: base (focus), run (working), fill (holding), bloom (commit) */
  function adopt(el) {
    if (el.querySelector(':scope > .ring')) return;
    if (!el.hasAttribute('tabindex') && el.tabIndex < 0) el.tabIndex = -1;
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'ring'); svg.setAttribute('aria-hidden', 'true');
    ['base', 'run', 'fill', 'bloom'].forEach(n => {
      const r = document.createElementNS(NS, 'rect');
      r.setAttribute('class', 'ring__' + n); r.setAttribute('pathLength', '100');
      svg.appendChild(r);
    });
    el.appendChild(svg);
  }
  function fit(el) {
    const svg = el.querySelector(':scope > .ring');
    if (!svg) return;
    const cs = getComputedStyle(el);
    const off = parseFloat(cs.getPropertyValue('--ro'));
    const ro = Number.isFinite(off) ? off : 4;
    const w = el.offsetWidth + ro * 2, h = el.offsetHeight + ro * 2;
    const raw = cs.borderTopLeftRadius;
    const r = raw.endsWith('%') ? Math.min(w, h) * parseFloat(raw) / 100 : parseFloat(raw) || 0;
    const rx = clamp(r + ro - 1, 0, Math.max(0, Math.min(w, h) / 2 - 1));
    svg.querySelectorAll('rect').forEach(q => {
      q.setAttribute('x', 1); q.setAttribute('y', 1);
      q.setAttribute('width', Math.max(0, w - 2)); q.setAttribute('height', Math.max(0, h - 2));
      q.setAttribute('rx', rx);
    });
  }
  const refit = () => $$('.is-focus,.is-busy,.is-filling,.is-done').forEach(fit);

  function hud() {
    if (!cur || !hudA) return;
    hudAWrap.hidden = cur.dataset.a === '';   // a card with nothing to step into offers no A
    hudA.textContent = cur.dataset.a || 'Select';
    const b = isCard(cur) ? null : cur.closest('[data-b]');
    const label = isCard(cur) ? '' : (b && b.dataset.b) || (cardOf(cur) ? 'Back' : '');
    hudBWrap.hidden = !label;
    if (label) hudB.textContent = label;
  }
  const PAD_SOURCE = 'Controller: D-pad, sticks, \u2715, \u25CB, L1, R1';
  const source = text => {
    byPad = text === PAD_SOURCE;
    document.body.classList.toggle('is-pointing', text.startsWith('Pointer'));   // a pointer hovers; it has not stepped in
    if (hudSrc && hudSrc.textContent !== text) hudSrc.textContent = text;
  };

  /* ── vibration ───────────────────────────────────────────────
     The controller answers through the hands as well: a tick when the focus moves, a notch as the wheel turns
     a topic, a thud under A, a rumble that grows while a hold fills, a firm beat when something that took
     time is done, and a heavy bump at an edge the focus cannot pass.
     Each has to be plain in the hand without being a jolt. A motor needs a few hundredths of a second to get
     going, so none is shorter than that; the tick that comes with every move is the lightest, at under half,
     and only something done and an edge reach three quarters. And a lighter one never cuts short a heavier
     one that is still playing: a pad plays one effect at a time, so the tick of the focus landing would
     otherwise swallow the beat of the thing that moved it.
     The pad itself shakes only while it is the thing in use, and only where the browser and the pad can do
     it; the drawing of it in the corner shows every one, so a room watching a keyboard or a mouse still sees
     what the hands would feel. */
  let byPad = false, lastBuzz = 0, playing = { until: 0, force: 0 };
  function buzz(strong, weak, ms, gap) {
    const t = performance.now();
    if (gap && t - lastBuzz < gap) return;
    const force = Math.max(strong, weak);
    if (t < playing.until && force < playing.force) return;
    lastBuzz = t;
    playing = { until: t + ms, force };
    ctl.rumble(strong, weak, ms);   // the drawing in the corner shows every one, whatever is driving the page
    if (!byPad) return;
    const gp = navigator.getGamepads ? [...navigator.getGamepads()].find(Boolean) : null;
    if (!gp) return;
    const act = gp.vibrationActuator, old = gp.hapticActuators && gp.hapticActuators[0];
    try {
      if (act && act.playEffect) { const p = act.playEffect('dual-rumble', { startDelay: 0, duration: ms, strongMagnitude: strong, weakMagnitude: weak }); if (p && p.catch) p.catch(() => {}); }
      else if (old && old.pulse) { const p = old.pulse(force, ms); if (p && p.catch) p.catch(() => {}); }   // browsers with the older, one-motor way
    } catch (_) {}
  }
  /* how each moment feels: the heavy motor, the light motor (each 0 to 1), and how long in milliseconds. The
     design system page reads this same table, so what it shows is what the hand gets. */
  const FEEL = { move: [0, 0.45, 30], notch: [0.35, 0.4, 50], press: [0.4, 0.4, 45], back: [0.15, 0.45, 40], page: [0.4, 0.6, 90], hold: [0.45, 0.4, 160], done: [0.7, 0.6, 110], edge: [0.7, 0.2, 80] };
  const tick = () => buzz(...FEEL.move, 40);
  const notch = () => buzz(...FEEL.notch);
  const bump = () => { buzz(...FEEL.edge, 80); sfx('bump'); };
  const stepped = (kind, v) => { tick(); sfx(kind, v); };   // one notch of a slider or a row of choices, in that element's own sound; v is how far along, 0 to 1

  /* ── the one focus outline ──────────────────────────────────
     Focus is a single outline that travels. It eases from the control it was on to the control it is
     on, changing size and corner radius on the way, instead of one outline fading out while another
     fades in. Each frame it reads where its control is now, and rides with a control that moves: a tile
     lifting, a row sinking under A, a pop-up flying in, the sidebar folding, a whole card pushing in.
     A navigation row is outlined round its icon, in white with the accent as a glow.
     The rings on the controls themselves are kept for what belongs to the control rather than to the
     focus: the running light, the filling ring, the white of done, the flash of a commit. */
  const glider = document.createElement('i');
  glider.className = 'glide';
  glider.setAttribute('aria-hidden', 'true');
  document.body.appendChild(glider);
  let aimAt = null, at = null, jump = true, shown = false, loop = 0, lastFrame = 0, lastWall = 0, drawn = '', rode = null, fadeEnd = 0;
  function aim(el, prev) {
    const box = el.matches('.nv,.tab') ? el.querySelector('.nv__box') : null;
    const node = box || el;
    const off = parseFloat(getComputedStyle(el).getPropertyValue('--ro'));
    const raw = getComputedStyle(node).borderTopLeftRadius;
    if (prev && prev.closest('.page') !== el.closest('.page')) jump = true;   // another page: appear there, do not fly across
    aimAt = { el, node, box: !!box, ro: box ? 0 : Number.isFinite(off) ? off : 4, pct: raw.endsWith('%') ? parseFloat(raw) / 100 : 0, rad: raw.endsWith('%') ? 0 : parseFloat(raw) || 0 };
    glider.classList.toggle('is-box', !!box);
    wake();
  }
  /* where the outline sits round the thing it is aimed at, as that thing is now */
  function boxOf(a) {
    const r = a.node.getBoundingClientRect();
    if (!r.width && !r.height) return null;
    const k = a.node.offsetWidth ? r.width / a.node.offsetWidth : 1, ro = a.ro * k;   // a card on the stage is scaled; the outline's gap and corners scale with it
    const w = r.width + ro * 2, h = r.height + ro * 2;
    return { x: r.left + scrollX - ro, y: r.top + scrollY - ro, w, h, r: Math.min(a.pct ? Math.min(w, h) * a.pct + ro : a.rad * k + ro, Math.min(w, h) / 2) };
  }
  function draw() {
    const next = `${at.x.toFixed(2)}|${at.y.toFixed(2)}|${at.w.toFixed(2)}|${at.h.toFixed(2)}|${at.r.toFixed(2)}`;
    if (next === drawn) return;
    drawn = next;
    glider.style.translate = `${at.x.toFixed(2)}px ${at.y.toFixed(2)}px`;
    glider.style.width = `${at.w.toFixed(2)}px`;
    glider.style.height = `${at.h.toFixed(2)}px`;
    glider.style.borderRadius = `${at.r.toFixed(2)}px`;
  }
  /* A control that is itself moving carries the outline with it. Whatever the control has moved or grown since
     the last frame, the outline does too, at once: only the journey from the control before is eased. Without
     this the outline eased after a moving control and trailed it, by some thirty pixels when a card pushes in
     beside the wheel. It holds while the outline fades as well, so stepping back out of a card does not leave
     a fading outline behind as the card moves off. */
  const ride = to => { if (rode && at) for (const p in to) at[p] += to[p] - rode.to[p]; };
  function frame(t) {
    const dt = clamp(t - lastFrame, 1, 48);
    lastFrame = t; lastWall = performance.now();
    const a = aimAt, el = a && a.el;
    const quiet = el && isCard(el) && el.closest('.is-staged');   // on the stage the wheel says which card it is; the card needs no outline as well
    const to = el && el === cur && !quiet && a.node.isConnected && !el.classList.contains('is-busy') && !el.classList.contains('is-filling') ? boxOf(a) : null;
    if (!to) {   // nothing to outline: working controls show their own light instead
      if (shown) { glider.classList.remove('on'); shown = false; fadeEnd = t + 220; }
      const was = rode && t < fadeEnd && rode.aim.node.isConnected ? boxOf(rode.aim) : null;
      if (was) { ride(was); rode.to = was; draw(); } else rode = null;
      jump = true;
      return;
    }
    if (rode && rode.aim === a && !jump) ride(to);
    rode = { aim: a, to: { ...to } };
    if (jump || !at || reduceMotion) { at = { ...to }; jump = false; }
    else { const k = 1 - Math.exp(-dt / 58); for (const p in to) at[p] = Math.abs(to[p] - at[p]) < 0.05 ? to[p] : at[p] + (to[p] - at[p]) * k; }
    draw();
    glider.classList.toggle('is-done', !a.box && el.classList.contains('is-done'));
    glider.classList.toggle('is-held', el.classList.contains('is-pressed'));
    if (!shown) { glider.classList.add('on'); shown = true; }
  }
  /* one loop, restarted if it has gone quiet (a tab that was in the background, for one); other
     things that run by the frame, the loading bar for one, ride on it */
  const perFrame = [];
  const onFrame = f => { perFrame.push(f); wake(); return () => { const i = perFrame.indexOf(f); if (i >= 0) perFrame.splice(i, 1); }; };
  function wake() {
    if (performance.now() - lastWall < 250) return;
    lastWall = performance.now();
    const id = ++loop;
    const run = t => { if (id !== loop) return; requestAnimationFrame(run); frame(t); perFrame.slice().forEach(f => f(t)); };
    requestAnimationFrame(run);
  }

  /* the first card of a page sits under the page's title: while it has the focus the page rests at its very top, so the title stays in view */
  const heads = el => { if (!isCard(el)) return false; const page = el.closest('.page'); return !!page && $('[data-card]', page) === el && el.getBoundingClientRect().top + scrollY < innerHeight - 220; };

  function focus(el, opt = {}) {
    if (!el) return;
    if (el !== cur) {
      const prev = cur;
      if (pressed) release();
      cur = el;
      if (prev) { prev.classList.remove('is-focus'); emit(prev, 'pad:blur', { to: el }); }
      el.classList.add('is-focus');
      fit(el);
      aim(el, prev);
      const inside = isCard(el) ? null : cardOf(el);
      if (inside !== entered) {
        if (entered) entered.classList.remove('is-entered');
        if (inside) inside.classList.add('is-entered');
        entered = inside;
        document.body.classList.toggle('has-entered', !!inside);
      }
      if (inside) inside._last = el;
      if (watch) { watch.disconnect(); watch.observe(el); }
      hud();
      emit(el, 'pad:focus', { from: prev });
      /* the wheel clicks round a notch when the topic changes; stepping into a card opens it; inside, the focus only ticks */
      const from = prev ? (isCard(prev) ? prev : cardOf(prev)) : null;
      const turned = isCard(el) && from && from !== el && from.closest('.page') === el.closest('.page');
      if (prev) (turned ? notch : tick)();   // the focus a page opens with is not a move
      if (isCard(el)) { if (turned) sfx('roll'); }
      else sfx(prev && isCard(prev) ? 'enter' : 'move');
    }
    if (opt.dom && document.activeElement !== el) el.focus({ preventScroll: true });
    if (opt.scroll) {
      movedAt = performance.now();
      const r = el.getBoundingClientRect();
      if (heads(el)) { if (scrollY > 0) scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' }); }
      else if (r.top < 90 || r.bottom > innerHeight - 150) el.scrollIntoView({ block: r.height > innerHeight - 220 ? 'start' : 'center', behavior: reduceMotion ? 'auto' : 'smooth' });
    }
  }

  /* spatial navigation: nearest usable thing in that direction, aligned ones first */
  /* While a card is still swinging onto the stage it is turned, and so is everything in it, so a row's box on the
     screen says little about what is above or below it: for the first half second a move inside the card went
     nowhere, or skipped a row. The search is made in the card's own upright space instead. Each box is put back
     through the card's transform as it is at this moment: its middle is turned back, and its size is the size
     it is laid out at. A card at rest is not turned, and its boxes are used as they are. */
  function upright(card) {
    const m = new DOMMatrixReadOnly(getComputedStyle(card).transform);
    if (Math.abs(m.b) < 0.02 && Math.abs(m.c) < 0.02) return null;
    const inv = m.inverse(), ox = card.offsetLeft + card.offsetWidth / 2, oy = card.offsetTop + card.offsetHeight / 2;
    return el => {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) return r;
      const p = inv.transformPoint(new DOMPoint(r.left + r.width / 2 - ox, r.top + r.height / 2 - oy));
      const x = p.x + ox, y = p.y + oy, w = el.offsetWidth, h = el.offsetHeight;
      return { left: x - w / 2, right: x + w / 2, top: y - h / 2, bottom: y + h / 2, width: w, height: h };
    };
  }
  function search(from, dx, dy, pool) {
    const card = isCard(from) ? null : cardOf(from);
    const box = (card && upright(card)) || (el => el.getBoundingClientRect());
    const a = box(from), ax = a.left + a.width / 2, ay = a.top + a.height / 2;
    /* On a page of cards, up and down may land on anything above or below. A screen laid out in columns sets
       how far to the side they may reach, so that the foot of one column is an edge and not a jump to the
       foot of another column across the screen. */
    const asked = from.closest('[data-reach]'), reach = asked ? +asked.dataset.reach : Infinity;
    let best = null, bestScore = Infinity;
    for (const el of pool) {
      if (el === from) continue;
      const b = box(el);
      if (!b.width || !b.height) continue;
      const bx = b.left + b.width / 2, by = b.top + b.height / 2;
      let main, cross;
      if (dx) {
        if ((bx - ax) * dx <= 2) continue;
        main = dx > 0 ? b.left - a.right : a.left - b.right;
        cross = Math.max(0, b.top - a.bottom, a.top - b.bottom);
        if (main < -8 || cross > 120) continue;   // it has to sit past my edge, roughly on my row
      } else {
        if ((by - ay) * dy <= 2) continue;
        main = dy > 0 ? b.top - a.bottom : a.top - b.bottom;
        cross = Math.max(0, b.left - a.right, a.left - b.right);
        if (main < -8 || cross > reach) continue;
      }
      const score = Math.max(0, main) + cross * 3 + (cross > 0 ? 24 : 0) + Math.hypot(bx - ax, by - ay) * 0.02;
      if (score < bestScore) { bestScore = score; best = el; }
    }
    return best;
  }
  function move(dx, dy) {
    if (!cur || !usable(cur)) {
      const first = all().find(el => { const r = el.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; }) || all()[0];
      focus(first, { dom: true, scroll: true });
      return;
    }
    if (!emit(cur, 'pad:dir', { dx, dy, repeat }, true)) return;
    if (dy && isCard(cur)) {   // a card taller than the screen shows the rest of itself before the focus moves on
      const r = cur.getBoundingClientRect();
      const over = dy > 0 ? r.bottom - (innerHeight - 150) : heads(cur) ? scrollY : 32 - r.top;   // up: the first card scrolls back to the page top, any other to where its own top rests
      if (over > 40) { movedAt = performance.now(); scrollBy({ top: dy * Math.min(over, innerHeight * 0.6), behavior: reduceMotion ? 'auto' : 'smooth' }); return; }
    }
    const card = isCard(cur) ? null : cardOf(cur);
    const pool = all().filter(el => card ? el !== card && card.contains(el) : isCard(el) || !cardOf(el));
    const scope = cur.closest('[data-scope]');
    let next = null;
    if (scope) {
      next = search(cur, dx, dy, pool.filter(el => scope.contains(el)));
      if (!next && scope.dataset.scope === 'trap') { bump(); return; }
    }
    next = next || search(cur, dx, dy, pool);
    if (next) focus(next, { dom: true, scroll: true });
    else if (!card && isCard(cur) && dx > 0 && !cur.closest('.page--boards')) enter(cur);   // at the wheel, right steps into the card the arrow points at; cards laid side by side have an edge instead
    else bump();
  }

  function press(src) {
    if (!cur || pressed || !usable(cur)) return;
    pressed = cur;
    cur.classList.add('is-pressed');
    buzz(...FEEL.press);
    if (cur.dataset.press !== 'none') sfx(cur.dataset.press || 'press');
    emit(cur, 'pad:down', { src });
  }
  let releasedAt = -1e9;
  function release(src, click) {
    if (!pressed) return;
    const el = pressed;
    pressed = null;
    releasedAt = performance.now();
    el.classList.remove('is-pressed');
    emit(el, 'pad:up', { src });
    if (click && el === cur && usable(el)) el.click();
  }
  const back = () => { if (!cur) return; buzz(...FEEL.back); emit(cur, 'pad:back', null, true); };   // whatever B closes makes its own sound
  const turnPage = dir => { buzz(...FEEL.page); document.dispatchEvent(new CustomEvent('pad:page', { detail: { dir } })); };   // L and R
  const turnTopic = dir => document.dispatchEvent(new CustomEvent('pad:topic', { detail: { dir } }));   // the right stick rolls the wheel
  let facedAt = -1e9;
  const face = k => { if (!cur) return; facedAt = performance.now(); emit(cur, 'pad:key', { key: k }); };   // a shortcut has no thud of its own until it does something: see landed()

  /* the working set drives the "everything else in the card steps back" look */
  function track(el) {
    const on = el.classList.contains('is-busy') || el.classList.contains('is-filling');
    if (on === working.has(el)) return;
    on ? working.add(el) : working.delete(el);
    $$('.card').forEach(s => s.classList.toggle('is-working', [...working].some(x => s.contains(x))));
  }
  function busy(el, on) { if (on && !el.classList.contains('is-busy')) { buzz(...FEEL.hold); sfx('busy'); } el.classList.toggle('is-busy', !!on); if (on) fit(el); track(el); }
  function fill(el, f) {
    const on = f != null;
    const r = el.querySelector(':scope > .ring .ring__fill');
    if (on && !el.classList.contains('is-filling')) fit(el);
    el.classList.toggle('is-filling', on);
    if (on) buzz(0.2 + f * 0.5, 0.2 + f * 0.5, 150, 80);
    sfx('fill', on ? f : null, el);
    el.style.setProperty('--v', on ? f.toFixed(3) : '0');
    if (r) r.style.strokeDasharray = on ? `${(f * 100).toFixed(2)} ${(100 - f * 100).toFixed(2)}` : '';
    track(el);
  }
  /* One press, one pulse. The thud under A is the hand's answer to a press. What the press then does (a switch
     going over, a row chosen, a button marked) used to get a second pulse of its own straight after it, and
     in the hand the two were the same thing said twice, so that second one is gone. What is left is the beat
     for something that finishes later than the press that began it: a hold reaching its end, a file that has
     loaded, a note that has gone. So a landing within a moment of A being let go is silent in the hand, and
     any other gets the beat of something done. A shortcut on Square or Triangle is a press as well, so when
     one lands it gets the thud, once. */
  const landed = () => {
    const t = performance.now();
    if (t - facedAt < 150) buzz(...FEEL.press);   // Square or Triangle as a shortcut: its one pulse is the thud, and only if it did something
    else if (t - releasedAt > 150) buzz(...FEEL.done);
  };
  function done(el, on, sound) { if (on && !el.classList.contains('is-done')) { landed(); if (sound !== null) sfx(sound || 'lock'); } el.classList.toggle('is-done', !!on); if (on) fit(el); }
  function flash(el, sound) {   // sound: what this element sounds like when its choice lands; null for none
    landed();
    if (sound !== null) sfx(sound || 'choose');
    fit(el);
    el.classList.remove('is-flash'); void el.offsetWidth; el.classList.add('is-flash');
    clearTimeout(el._flash); el._flash = setTimeout(() => el.classList.remove('is-flash'), 950);
  }

  /* pointer: hover is focus, press is A */
  let px = -1, py = -1;
  document.addEventListener('pointermove', e => {
    if (e.clientX === px && e.clientY === py) return;   // the page scrolled under a still pointer: not a hover
    px = e.clientX; py = e.clientY;
    if (e.pointerType === 'touch' || typing()) return;
    const el = e.target.closest && e.target.closest('[data-f]');
    if (!el || !usable(el)) return;
    if (isCard(el) && cur && cur !== el && el.contains(cur)) return;   // crossing a card's own padding keeps the focus inside it
    source('Pointer: hover and click');
    focus(el);
  });
  document.addEventListener('pointerdown', e => {
    const el = e.target.closest && e.target.closest('[data-f]');
    if (!el || !usable(el) || e.button !== 0) return;
    if (isCard(el) && cur && cur !== el && el.contains(cur)) return;
    focus(el);
    press('pointer');
    ctl.set('a', true);
  });
  ['pointerup', 'pointercancel'].forEach(t => document.addEventListener(t, () => { release('pointer', false); ctl.set('a', false); }));

  /* A on a card steps into it, onto the thing you last used there; B with nothing left to undo steps back out */
  function enter(card) {
    const t = card._last && usable(card._last) ? card._last : all().find(el => el !== card && card.contains(el));
    if (t) focus(t, { dom: true, scroll: true });
  }
  document.addEventListener('click', e => {
    const card = e.target.closest && e.target.closest('[data-card]');
    if (card && cur === card && !e.target.closest('[data-f]:not([data-card])')) enter(card);
  });
  document.addEventListener('pad:back', e => {
    if (e.defaultPrevented) return;
    const card = cardOf(e.target);
    if (card && e.target !== card) { e.preventDefault(); sfx('back'); focus(card, { dom: true, scroll: true }); }
  });
  document.addEventListener('focusin', e => {
    const el = e.target.closest && e.target.closest('[data-f]');
    if (el && usable(el)) focus(el);
  });

  /* keyboard */
  const DIRS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  /* the control each key stands in for, for the drawing in the corner */
  const STANDS = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', Enter: 'a', ' ': 'a', Escape: 'b', Backspace: 'b', x: 'x', y: 'y', q: 'l', '[': 'l', e: 'r', ']': 'r', m: 'opt' };
  const stands = e => STANDS[e.key] || STANDS[e.key.toLowerCase()];
  const mirror = (e, on) => {
    if (e.key === 'PageDown' || e.key === 'PageUp') ctl.lean('rs', 0, on ? (e.key === 'PageDown' ? 1 : -1) : 0);
    else if (stands(e)) ctl.set(stands(e), on);
  };
  document.addEventListener('keydown', e => {
    if (booting || e.metaKey || e.ctrlKey || e.altKey) return;
    if (typing()) {
      if (e.key === 'Escape') { e.preventDefault(); document.activeElement.blur(); }
      return;
    }
    mirror(e, true);
    const d = DIRS[e.key];
    if (d) { e.preventDefault(); source('Arrows, Enter, Esc, Q, E, PgUp, PgDn'); repeat = e.repeat ? repeat + 1 : 0; move(d[0], d[1]); }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); source('Arrows, Enter, Esc, Q, E, PgUp, PgDn'); if (!e.repeat) press('key'); }
    else if (e.key === 'Escape' || e.key === 'Backspace') { e.preventDefault(); back(); }
    else if (e.key === 'PageDown' || e.key === 'PageUp') { e.preventDefault(); source('Arrows, Enter, Esc, Q, E, PgUp, PgDn'); if (!e.repeat || ++repeat % 3 === 0) turnTopic(e.key === 'PageDown' ? 1 : -1); }   // Page Down and Page Up stand in for the right stick
    else if (/^[xy]$/i.test(e.key)) face(e.key.toUpperCase());
    else if (/^[qe[\]]$/i.test(e.key)) { source('Arrows, Enter, Esc, Q, E, PgUp, PgDn'); turnPage(/^[q[]$/i.test(e.key) ? -1 : 1); }   // Q and E stand in for L and R
  });
  document.addEventListener('keyup', e => {
    mirror(e, false);
    if ((e.key === 'Enter' || e.key === ' ') && pressed) { e.preventDefault(); release('key', true); }
  });

  /* gamepad: D-pad or left stick moves the focus, the right stick rolls the wheel, then A, B, X, Y, L, R */
  let padOn = false, was = {}, held = { key: '', next: 0 }, rolled = { dir: 0, next: 0 };
  function poll(t) {
    const gp = navigator.getGamepads ? [...navigator.getGamepads()].find(Boolean) : null;
    if (!gp) { padOn = false; ctl.clear(); return; }
    if (booting) { requestAnimationFrame(poll); return; }
    ctl.pad(gp);
    const on = n => !!(gp.buttons[n] && gp.buttons[n].pressed);
    const x = gp.axes[0] || 0, y = gp.axes[1] || 0;
    const dir = on(14) || x < -0.55 ? 'l' : on(15) || x > 0.55 ? 'r' : on(12) || y < -0.55 ? 'u' : on(13) || y > 0.55 ? 'd' : '';
    if (dir !== held.key) { held = { key: dir, next: t + 380 }; repeat = 0; if (dir) step(dir); }
    else if (dir && t >= held.next) { held.next = t + 110; repeat++; step(dir); }
    /* right stick: down is the next topic, up the one before; held, it keeps rolling at a slower pace */
    const y2 = gp.axes[3] || 0;
    const roll = y2 > 0.6 ? 1 : y2 < -0.6 ? -1 : Math.abs(y2) < 0.35 ? 0 : rolled.dir;
    if (roll !== rolled.dir) { rolled = { dir: roll, next: t + 460 }; if (roll) { source(PAD_SOURCE); turnTopic(roll); } }
    else if (roll && t >= rolled.next) { rolled.next = t + 260; turnTopic(roll); }
    const now = { a: on(0), b: on(1), x: on(2), y: on(3), l: on(4), r: on(5) };
    if ((now.b && !was.b) || (now.x && !was.x) || (now.y && !was.y) || (now.l && !was.l) || (now.r && !was.r)) source(PAD_SOURCE);
    if (now.a && !was.a) { source(PAD_SOURCE); press('pad'); }
    if (!now.a && was.a) release('pad', true);
    if (now.b && !was.b) back();
    if (now.x && !was.x) face('X');
    if (now.y && !was.y) face('Y');
    if (now.l && !was.l) turnPage(-1);
    if (now.r && !was.r) turnPage(1);
    was = now;
    requestAnimationFrame(poll);
  }
  function step(dir) { source(PAD_SOURCE); const d = { l: [-1, 0], r: [1, 0], u: [0, -1], d: [0, 1] }[dir]; move(d[0], d[1]); }
  addEventListener('gamepadconnected', () => { if (!padOn) { padOn = true; requestAnimationFrame(poll); } });

  addEventListener('resize', refit);
  addEventListener('resize', wake);
  document.addEventListener('visibilitychange', wake);
  $$('[data-f]').forEach(adopt);

  return { focus, adopt, fit, refit, busy, fill, done, flash, hud, onFrame, buzz, step: stepped, bump, sound: (kind, v) => sfx(kind, v), cur: () => cur, typing, movedAt: () => movedAt, feel: FEEL };
})();

/* ── shared pieces ─────────────────────────────────────────── */

/* button group with one selection */
function seg(root, onChange) {
  const btns = $$('button', root);
  const set = (val, silent) => {
    btns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.val === val)));
    if (!silent && onChange) onChange(val);
  };
  btns.forEach(b => b.addEventListener('click', () => { set(b.dataset.val); Pad.flash(b, 'seg'); }));
  return { set };
}

/* hold to confirm: the ring fills while A is down and drains when it is let go */
function makeHold(el, { seconds = 1.8, drain = 2.2, sound = 'complete', onChange = () => {}, onDone = () => {} } = {}) {
  const s = { v: 0, holding: false, done: false };
  let raf = 0, last = 0, armed = false;
  function paint() {
    Pad.fill(el, s.done || s.v <= 0 ? null : s.v / 100);
    Pad.done(el, s.done, null);
    onChange(s);
  }
  function tick(t) {
    const dt = Math.min(250, t - last) / 1000;
    last = t;
    s.v += (s.holding ? 1 : -drain) * 100 / seconds * dt;
    if (s.v >= 100) { s.v = 100; s.done = true; s.holding = false; raf = 0; armed = false; paint(); Pad.flash(el, sound); onDone(); return; }
    if (s.v <= 0) { s.v = 0; raf = 0; paint(); return; }
    paint();
    raf = requestAnimationFrame(tick);
  }
  const wake = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };
  const let_go = () => { if (s.holding) { s.holding = false; paint(); wake(); } };
  function reset() { cancelAnimationFrame(raf); raf = 0; s.v = 0; s.done = false; s.holding = false; paint(); }
  el.addEventListener('pad:down', () => {
    if (s.done) { armed = true; return; }   // a fresh press after it finished: the release resets it
    s.holding = true; paint(); wake();
  });
  el.addEventListener('pad:up', let_go);
  el.addEventListener('pad:blur', let_go);
  el.addEventListener('click', () => { if (s.done && armed) { armed = false; reset(); Pad.sound('clear'); } });
  el.addEventListener('pad:back', e => { if (s.done || s.v > 0) { e.preventDefault(); reset(); Pad.sound('clear'); } });
  return { state: s, reset };
}

/* ── progress: a file that loads, and a hold to confirm ────── */
(() => {
  const root = $('#progress');
  if (!root) return;
  const tiles = $$('[data-tile]', root);
  const indStatus = $('[data-ind-status]', root), detStatus = $('[data-det-status]', root);
  const holdEl = $('[data-hold]', root), holdLabel = $('[data-hold-label]', root), num = $('[data-num]', root);
  const ind = { state: 'zero', tile: 1, timer: 0 };   // loading: nothing open, one file opening, one file open

  function paintInd() {
    const name = `File 0${ind.tile + 1}`;
    tiles.forEach((t, k) => {
      const active = k === ind.tile && ind.state !== 'zero';
      Pad.busy(t, active && ind.state === 'progress');
      Pad.done(t, active && ind.state === 'complete', null);
      // while one file opens, the others cannot take focus: one thing at a time
      if (ind.state === 'progress' && !active) t.setAttribute('aria-disabled', 'true'); else t.removeAttribute('aria-disabled');
      t.dataset.a = !active ? 'Open' : ind.state === 'complete' ? 'Close' : 'Opening';
      if (active) t.dataset.b = 'Close'; else delete t.dataset.b;
    });
    const text = ind.state === 'zero' ? 'Choose a file.' : ind.state === 'progress' ? `Opening ${name}. Stand by.` : `${name} is open.`;
    indStatus.textContent = text;
    indStatus.setAttribute('aria-valuetext', text);
    indStatus.setAttribute('aria-busy', String(ind.state === 'progress'));
    Pad.hud();
  }
  function finish() { if (ind.state !== 'progress') return; ind.state = 'complete'; paintInd(); Pad.flash(tiles[ind.tile], 'complete'); }
  function open(k, ms) {
    clearTimeout(ind.timer);
    ind.state = 'progress'; ind.tile = k;
    paintInd();
    ind.timer = setTimeout(finish, ms);
  }
  function close() { clearTimeout(ind.timer); ind.state = 'zero'; paintInd(); }
  tiles.forEach((t, k) => {
    t.addEventListener('click', () => {
      if (ind.state === 'progress') return;
      if (ind.state === 'complete' && k === ind.tile) { close(); Pad.sound('clear'); } else open(k, rand(2600, 4600));
    });
    t.addEventListener('pad:back', e => { if (ind.state !== 'zero' && k === ind.tile) { e.preventDefault(); close(); Pad.sound('clear'); } });
  });

  function paintDet() {
    const s = hold.state, v = Math.round(s.v);
    num.textContent = s.done ? 100 : v;
    holdLabel.textContent = s.done ? 'Confirmed' : 'Hold to confirm';
    const text = s.done ? 'Confirmed.' : s.v <= 0 ? 'Hold, and mean it.' : s.holding ? 'Don’t let go.' : 'Slipping away.';
    detStatus.textContent = text;
    detStatus.setAttribute('aria-valuenow', String(s.done ? 100 : v));
    detStatus.setAttribute('aria-valuetext', `${s.done ? 100 : v}%, ${text}`);
    const a = s.done ? 'Reset' : 'Hold';
    if (holdEl.dataset.a !== a) { holdEl.dataset.a = a; Pad.hud(); }
  }
  const hold = makeHold(holdEl, { seconds: 1.8, onChange: paintDet });
  paintInd(); paintDet();
})();

/* ── 02 badges and tooltips ────────────────────────────────── */
$$('[data-badge]').forEach(b => b.addEventListener('click', () => {
  const on = b.classList.toggle('has-badge');
  $('[data-badge-text]', b).textContent = on ? `, ${b.dataset.badge || 'new activity'}` : '';
  if (on) Pad.flash(b, 'notify'); else Pad.sound('clear');   // a badge arriving is a notification; one going is a small sweep
}));
document.addEventListener('pad:focus', e => $$('.tip').forEach(w => {
  const on = w.contains(e.target);
  if (on && !w.classList.contains('is-open')) Pad.sound('tip');
  w.classList.toggle('is-open', on);
}));
/* the two buttons the tooltips belong to are buttons in their own right: a press turns each on or off, and it
   stays marked, as every pressed button does */
$$('#badges .tip > [data-f]').forEach(b => b.addEventListener('click', () => {
  const on = b.getAttribute('aria-pressed') !== 'true';
  b.setAttribute('aria-pressed', String(on));
  b.dataset.a = on ? 'Turn off' : 'Turn on';
  Pad.done(b, on, null);
  Pad.flash(b, on ? 'toggleOn' : 'toggleOff');
  Pad.hud();
}));
$$('.tip').forEach(w => w.addEventListener('pad:back', e => {
  const anchor = $('[data-f]', w);
  if (Pad.cur() !== anchor) { e.preventDefault(); Pad.focus(anchor, { dom: true }); }
}));
(() => {
  const action = $('[data-tip-action]'), hudEl = $('[data-hud]');
  if (!action) return;
  action.addEventListener('click', () => {
    hudEl.classList.add('is-pulse');
    setTimeout(() => hudEl.classList.remove('is-pulse'), 1500);
    Pad.focus($('[data-tip-anchor]'), { dom: true });
  });
})();

/* ── 03 selectors ──────────────────────────────────────────── */
$$('.sel[role="switch"],.sel[role="checkbox"]').forEach(el => el.addEventListener('click', () => {
  const on = el.getAttribute('aria-checked') !== 'true';
  el.setAttribute('aria-checked', String(on));
  el.dataset.a = el.matches('[role="switch"]') ? (on ? 'Turn off' : 'Turn on') : (on ? 'Uncheck' : 'Check');
  Pad.hud();
  const sw = el.matches('[role="switch"]');   // a switch clacks over; a box takes a tick of the pen
  if (on) Pad.flash(el, sw ? 'switchOn' : 'checkOn'); else Pad.sound(sw ? 'switchOff' : 'checkOff');
}));
$$('[role="radiogroup"]').forEach(g => {
  const radios = $$('[role="radio"]', g);
  radios.forEach(r => r.addEventListener('click', () => {
    if (r.getAttribute('aria-checked') === 'true') return;
    radios.forEach(x => x.setAttribute('aria-checked', String(x === r)));
    Pad.flash(r, 'radio');
  }));
});

/* ── 04 sliders ────────────────────────────────────────────── */
$$('.slider').forEach(el => {
  const min = +el.dataset.min, max = +el.dataset.max, step = +el.dataset.step || 1;
  const labels = el.dataset.labels ? el.dataset.labels.split('|') : null;
  const unit = el.dataset.unit || '';
  const out = $('.slider__out', el), bubble = $('.slider__bubble', el), trackEl = $('.slider__track', el), scale = $('.slider__scale', el);
  /* what a step sounds like depends on what the slider is: one with named stops clicks into each stop; the
     volume one plays the same note every time, so the one thing that changes is how loud it is */
  const volume = el.dataset.effect === 'volume';
  const voice = volume ? 'level' : 'notch';
  let value = +el.dataset.value, grabbed = false, before = value, dragging = false, ticks = [], marks = [];

  if (labels) {
    labels.forEach((text, i) => {
      const t = document.createElement('i');
      t.className = 'slider__tick';
      t.style.left = `${i / (labels.length - 1) * 100}%`;
      trackEl.insertBefore(t, $('.slider__thumb', el));
      ticks.push(t);
      const m = document.createElement('span');
      m.textContent = text;
      scale.appendChild(m);
      marks.push(m);
    });
  }
  const text = v => labels ? labels[Math.round((v - min) / step)] : `${Math.round(v)}${unit}`;
  function set(v) {
    value = clamp(Math.round(v / step) * step, min, max);
    const p = (value - min) / (max - min);
    el.style.setProperty('--p', p.toFixed(4));
    out.textContent = bubble.textContent = text(value);
    el.setAttribute('aria-valuenow', String(value));
    el.setAttribute('aria-valuetext', text(value));
    const at = Math.round((value - min) / step);
    ticks.forEach((t, i) => t.classList.toggle('is-under', i < at));
    marks.forEach((m, i) => m.classList.toggle('is-at', i === at));
    if (volume) loud(p);   // the volume slider is real: it sets how loud everything on the page is
  }
  /* held: the ring turns white, left and right move it, B puts it back */
  function grab(on, revert) {
    if (on === grabbed) return;
    grabbed = on;
    el.classList.toggle('is-grabbed', on);
    Pad.done(el, on, 'grab');
    if (on) before = value; else { if (revert) set(before); Pad.sound(revert ? 'putBack' : 'set'); }
    el.dataset.a = on ? 'Set' : 'Grab';
    if (on) el.dataset.b = 'Put back'; else delete el.dataset.b;
    Pad.hud();
  }
  el.addEventListener('click', e => { if (e.detail === 0) grab(!grabbed); });   // A from keys or gamepad; pointer clicks have detail 1
  el.addEventListener('pad:dir', e => {
    if (!grabbed) return;
    e.preventDefault();
    if (e.detail.dx) { const was = value; set(value + e.detail.dx * step * (labels ? 1 : 1 + Math.min(4, Math.floor(e.detail.repeat / 5)))); if (value === was) Pad.bump(); else Pad.step(voice, (value - min) / (max - min)); }
  });
  el.addEventListener('pad:back', e => { if (grabbed) { e.preventDefault(); grab(false, true); } });
  el.addEventListener('pad:blur', () => grab(false));

  const fromX = x => { const r = trackEl.getBoundingClientRect(); return min + clamp((x - r.left) / r.width, 0, 1) * (max - min); };
  el.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    dragging = true;
    el.classList.add('is-dragging');
    try { el.setPointerCapture(e.pointerId); } catch (_) {}
    grab(true);
    set(fromX(e.clientX));
  });
  el.addEventListener('pointermove', e => { if (!dragging) return; const was = value; set(fromX(e.clientX)); if (value !== was) Pad.sound(voice, (value - min) / (max - min)); });
  const drop = () => { if (dragging) { dragging = false; el.classList.remove('is-dragging'); grab(false); } };
  el.addEventListener('pointerup', drop);
  el.addEventListener('pointercancel', drop);
  set(value);
});

/* ── 05 list ───────────────────────────────────────────────── */
(() => {
  const list = $('[data-list]');
  if (!list) return;
  const levels = $$('.list__level', list);
  let origin = null;
  function show(name, dir, target) {
    Pad.sound(dir === 'in' ? 'drillIn' : 'drillOut');
    levels.forEach(l => {
      const on = l.dataset.level === name;
      l.hidden = !on;
      if (on) { l.dataset.enter = dir; l.addEventListener('animationend', () => { delete l.dataset.enter; }, { once: true }); }
    });
    Pad.focus(target || $('[data-f]', levels.find(l => l.dataset.level === name)), { dom: true });
  }
  $$('[data-nav]', list).forEach(b => b.addEventListener('click', () => { origin = b; show(b.dataset.nav, 'in'); }));
  levels.filter(l => l.dataset.level !== 'root').forEach(l => {
    l.addEventListener('pad:back', e => { e.preventDefault(); show('root', 'out', origin); });
    $('[data-up]', l).addEventListener('click', () => show('root', 'out', origin));
  });
  /* a row with more than one value: A opens it and arrows appear either side of the value; left and right
     step through, A keeps the new value, B puts the old one back. The same model as a grabbed slider. */
  $$('[data-pick]', list).forEach(row => {
    const opts = row.dataset.pick.split('|'), out = $('[data-pick-value]', row), arrows = $$('[data-step]', row);
    let at = Math.max(0, opts.indexOf(out.textContent)), before = at, on = false;
    const paint = () => { out.textContent = opts[at]; arrows[0].classList.toggle('is-end', at === 0); arrows[1].classList.toggle('is-end', at === opts.length - 1); };
    function pick(open, revert) {
      if (open === on) return;
      on = open;
      row.classList.toggle('is-picking', on);
      Pad.done(row, on, 'grab');
      if (on) before = at; else { if (revert) { at = before; paint(); } Pad.sound(revert ? 'putBack' : 'set'); }
      row.dataset.a = on ? 'Set' : 'Change';
      if (on) row.dataset.b = 'Put back'; else delete row.dataset.b;
      Pad.hud();
    }
    function step(d) {
      const n = clamp(at + d, 0, opts.length - 1);
      if (n === at) { Pad.bump(); return; }
      Pad.step('notch', n / (opts.length - 1));
      at = n; paint();
      const arrow = arrows[d < 0 ? 0 : 1];
      if (arrow.animate && !reduceMotion) arrow.animate([{ transform: `translateX(${d * 4}px)` }, { transform: 'none' }], { duration: 200, easing: 'ease-out' });
    }
    row.addEventListener('click', e => { const a = e.target.closest ? e.target.closest('[data-step]') : null; if (a && on) step(+a.dataset.step); else pick(!on); });
    row.addEventListener('pad:dir', e => { if (!on) return; e.preventDefault(); if (e.detail.dx) step(e.detail.dx); });
    row.addEventListener('pad:back', e => { if (on) { e.preventDefault(); e.stopPropagation(); pick(false, true); } });
    row.addEventListener('pad:blur', () => pick(false));
    paint();
  });
  /* rows that act where they stand. A press always leaves something to see: the player goes away or comes
     back, the gallery becomes a favourite, About checks for an update with the ring running and says what it
     found, and a save file is loaded and keeps the mark until another one is */
  const flip = b => { const on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', String(on)); return on; };
  $$('[data-presence]', list).forEach(b => b.addEventListener('click', () => {
    const on = flip(b);
    $('[data-presence-text]', b).textContent = on ? 'Online' : 'Away';
    b.dataset.a = on ? 'Set away' : 'Set online';
    Pad.flash(b, on ? 'toggleOn' : 'toggleOff');
    Pad.hud();
  }));
  $$('[data-fav-row]', list).forEach(b => b.addEventListener('click', () => {
    const on = flip(b);
    b.dataset.a = on ? 'Unfavorite' : 'Favorite';
    Pad.flash(b, on ? 'star' : 'unstar');
    Pad.hud();
  }));
  $$('[data-about]', list).forEach(b => b.addEventListener('click', () => {
    if (b.classList.contains('is-busy')) return;
    const text = $('[data-about-text]', b);
    text.textContent = 'Checking';
    Pad.busy(b, true);
    setTimeout(() => { Pad.busy(b, false); text.textContent = 'Up to date'; Pad.flash(b, 'complete'); }, reduceMotion ? 400 : 1500);
  }));
  const saves = $$('[data-save]', list);
  saves.forEach(b => b.addEventListener('click', () => {
    saves.forEach(x => { if (x === b) x.setAttribute('aria-current', 'true'); else x.removeAttribute('aria-current'); });
    Pad.flash(b, 'load');
  }));
  $$('[data-expand]', list).forEach(b => {
    const sub = document.getElementById(b.getAttribute('aria-controls'));
    const toggle = on => { Pad.sound(on ? 'unfold' : 'fold'); b.setAttribute('aria-expanded', String(on)); sub.hidden = !on; b.dataset.a = on ? 'Collapse' : 'Expand'; Pad.hud(); };
    b.addEventListener('click', () => toggle(b.getAttribute('aria-expanded') !== 'true'));
    b.addEventListener('pad:back', e => { if (b.getAttribute('aria-expanded') === 'true') { e.preventDefault(); toggle(false); } });
    sub.addEventListener('pad:back', e => { e.preventDefault(); toggle(false); Pad.focus(b, { dom: true }); });
  });
})();

/* ── 06 menu ───────────────────────────────────────────────── */
(() => {
  const demo = $('[data-menu-demo]');
  if (!demo) return;
  const trigger = $('[data-menu-trigger]', demo), menu = $('[data-menu]', demo), status = $('[data-menu-status]', demo);
  const parent = $('[data-sub]', menu), sub = $('[data-submenu]', menu), fav = $('[data-fav]', menu);
  const say = t => { status.textContent = t; };   // for screen readers only
  function openSub(on, focusFirst) {
    if (sub.hidden === on) Pad.sound(on ? 'flyOut' : 'flyIn');
    sub.hidden = !on;
    parent.setAttribute('aria-expanded', String(on));
    if (on && focusFirst) Pad.focus($('[data-f]', sub), { dom: true });
  }
  function open(on) {
    if (menu.hidden === on) Pad.sound(on ? 'menuOpen' : 'menuClose');
    menu.hidden = !on;
    trigger.setAttribute('aria-expanded', String(on));
    trigger.dataset.a = on ? 'Close' : 'Open';
    if (!on) openSub(false);
    Pad.hud();
  }
  trigger.addEventListener('click', () => { clearTimeout(closing); const on = menu.hidden; open(on); if (on) Pad.focus($('[data-f]', menu), { dom: true }); });
  parent.addEventListener('click', () => openSub(true, true));
  parent.addEventListener('pad:dir', e => { if (e.detail.dx > 0) { e.preventDefault(); openSub(true, true); } });
  const closeSub = e => { e.preventDefault(); e.stopPropagation(); openSub(false); Pad.focus(parent, { dom: true }); };
  sub.addEventListener('pad:dir', e => { if (e.detail.dx < 0) closeSub(e); });
  sub.addEventListener('pad:back', closeSub);
  menu.addEventListener('pad:back', e => { e.preventDefault(); open(false); Pad.focus(trigger, { dom: true }); });
  document.addEventListener('pad:focus', e => { if (!sub.hidden && !sub.contains(e.target) && e.target !== parent) openSub(false); });
  /* choosing a command lands on the row, then the menu puts itself away */
  let closing = 0;
  $$('[data-act]', menu).forEach(i => i.addEventListener('click', () => {
    say(i.dataset.act);
    Pad.flash(i, i.matches('.mi--danger') ? 'danger' : 'choose');
    const badge = $('.badge', i);
    if (badge) badge.classList.add('is-cleared');
    clearTimeout(closing);
    closing = setTimeout(() => { open(false); Pad.focus(trigger, { dom: true }); }, reduceMotion ? 0 : 420);
  }));
  fav.addEventListener('click', () => {
    const on = fav.getAttribute('aria-checked') !== 'true';
    fav.setAttribute('aria-checked', String(on));
    say(on ? 'Marked as a favorite.' : 'No longer a favorite.');
    if (on) Pad.flash(fav, 'star'); else Pad.sound('unstar');
  });
  /* face-button shortcuts work while the menu has focus */
  demo.addEventListener('pad:key', e => {
    const item = $(`[data-key="${e.detail.key}"]`, menu);
    if (item && !menu.hidden) { Pad.focus(item, { dom: true }); item.click(); }
  });
})();

/* ── 07 toolbar ────────────────────────────────────────────── */
(() => {
  const bar = $('[data-toolbar]');
  if (!bar) return;
  const status = $('[data-tb-status]');
  const say = t => { status.textContent = t; };   // for screen readers only
  $$('[data-act]', bar).forEach(b => b.addEventListener('click', () => { say(b.dataset.act); Pad.flash(b, b.dataset.sound || 'choose'); }));
  $$('[data-group]', bar).forEach(b => b.addEventListener('click', () => {
    $$(`[data-group="${b.dataset.group}"]`, bar).forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    say(`${b.getAttribute('aria-label')}.`);
    Pad.flash(b, 'seg');
  }));
  $$('[data-toggle]', bar).forEach(b => b.addEventListener('click', () => {
    const on = b.getAttribute('aria-pressed') !== 'true';
    b.setAttribute('aria-pressed', String(on));
    say(`${b.getAttribute('aria-label')}: ${on ? 'on' : 'off'}.`);
    if (on) Pad.flash(b, 'toggleOn'); else Pad.sound('toggleOff');
  }));
})();

/* ── 08 buttons ────────────────────────────────────────────── */
(() => {
  const root = $('[data-buttons]');
  if (!root) return;
  const status = $('[data-btn-status]', root);
  const say = t => { if (status.textContent !== t) status.textContent = t; };   // for screen readers only
  /* a click leaves the button marked, so you can see it has been pressed: its icon becomes a check (or its
     own "on" icon), a text-only button gains a check, and the ring stays white. Pressing again clears it.
     The icon is drawn once with both states in it, so the change is one motion and never a swap: a button
     with only words carries a check that is folded away until it is needed. */
  $$('[data-say]', root).forEach(b => {
    let ico = $('.ico', b);
    if (!ico) { ico = document.createElement('span'); ico.className = 'ico ico--state'; b.prepend(ico); }
    const off = ico.dataset.icon || null, on = ico.dataset.on || 'check';
    if (off !== on) ico.innerHTML = morph(off, on);   // an icon that only fills in, like the star, stays as it is
  });
  $$('[data-say]', root).forEach(b => b.addEventListener('click', () => {
    const on = b.getAttribute('aria-pressed') !== 'true';
    b.setAttribute('aria-pressed', String(on));
    Pad.done(b, on, null);
    Pad.flash(b, on ? (b.dataset.sound || 'choose') : (b.dataset.soundOff || 'toggleOff'));   // each button says what it does
    say(`${b.dataset.say}: ${on ? 'on' : 'off'}.`);
  }));
  seg($('[data-seg="view"]', root), v => say(`View: ${v}.`));
  const del = $('[data-hold-delete]', root), label = $('[data-hold-delete-label]', root);
  let touched = false;
  makeHold(del, {
    seconds: 1.6,
    sound: 'delete',
    onChange: s => {
      label.textContent = s.done ? 'Deleted' : 'Hold to delete';
      const a = s.done ? 'Restore' : 'Hold';
      if (del.dataset.a !== a) { del.dataset.a = a; Pad.hud(); }
      if (s.done) say('Deleted. Press again to restore.');
      else if (s.v > 0) { touched = true; say(s.holding ? 'Keep holding to delete.' : 'Let go. Nothing deleted.'); }
      else if (touched) say('Nothing deleted.');
    },
  });
})();

/* ── 09 navigation: the quick-access deck ──────────────────────
   Focus here is the same travelling outline as everywhere, drawn round a row's
   icon rather than round the whole row. The place you are in keeps a filled box. Wi-Fi switches on and off
   (its icon draws both: the arcs come up one at a time, or fall away as a line cuts them),
   Accent Color flies out beside its row and recolours the focus across the whole
   site, Y jumps to the Library, and the same places lie flat as a tab bar. */
(() => {
  const side = $('[data-side]');
  if (!side) return;
  const card = side.closest('[data-card]');
  const toggle = $('[data-side-toggle]', side), dests = $$('[data-dest]', card), titles = $$('[data-app-title]', card);
  const wifi = $('[data-wifi]', side);
  const accent = $('[data-accent]', side), sub = $('[data-accent-menu]', side), colors = $$('[data-color]', sub);
  function go(name) {
    dests.forEach(d => {
      const on = d.dataset.dest === name;
      if (d.matches('.tab')) d.setAttribute('aria-selected', String(on));
      else if (on) d.setAttribute('aria-current', 'page'); else d.removeAttribute('aria-current');
    });
    titles.forEach(t => { t.textContent = name; });
  }
  dests.forEach(d => d.addEventListener('click', () => {
    const here = d.getAttribute('aria-current') === 'page' || d.getAttribute('aria-selected') === 'true';
    go(d.dataset.dest);
    if (here) Pad.flash(d, 'go'); else Pad.sound('go');   // already there: nothing moves, so the row itself answers
  }));

  wifi.addEventListener('click', () => {
    const on = wifi.getAttribute('aria-pressed') !== 'true';
    wifi.setAttribute('aria-pressed', String(on));
    wifi.dataset.a = on ? 'Turn off' : 'Turn on';
    Pad.sound(on ? 'connect' : 'disconnect');
    Pad.hud();
  });

  /* beside the row it flies out and closes when focus leaves; in a narrow card it opens in line and stays
     open until it is closed, so the rows do not jump under the pointer */
  const inline = () => getComputedStyle(sub).position !== 'absolute';
  function openSub(on, focusIn) {
    if (sub.hidden === on) Pad.sound(on ? 'flyOut' : 'flyIn');
    sub.hidden = !on;
    accent.setAttribute('aria-expanded', String(on));
    accent.dataset.a = on && inline() ? 'Close' : 'Open';
    if (on && focusIn) Pad.focus($('[aria-checked="true"]', sub) || $('[data-f]', sub), { dom: true });
    Pad.hud();
  }
  const closeSub = e => { e.preventDefault(); e.stopPropagation(); openSub(false); Pad.focus(accent, { dom: true }); };
  accent.addEventListener('click', () => { if (!sub.hidden && inline()) openSub(false); else openSub(true, true); });
  accent.addEventListener('pad:dir', e => { if (e.detail.dx > 0) { e.preventDefault(); openSub(true, true); } });
  sub.addEventListener('pad:dir', e => { if (e.detail.dx < 0) closeSub(e); });
  sub.addEventListener('pad:back', closeSub);
  /* the fly-out is put away once focus has left it */
  document.addEventListener('pad:focus', e => {
    if (!sub.hidden && !inline() && !sub.contains(e.target) && e.target !== accent) { sub.hidden = true; accent.setAttribute('aria-expanded', 'false'); accent.dataset.a = 'Open'; }
  });
  colors.forEach(o => o.addEventListener('click', () => {
    const same = o.getAttribute('aria-checked') === 'true';
    document.documentElement.style.setProperty('--glow', o.dataset.color);   // the focus colour, everywhere
    colors.forEach(x => x.setAttribute('aria-checked', String(x === o)));
    Pad.sound('paint', colors.indexOf(o) / (colors.length - 1));   // each colour has its own note
    if (same) Pad.flash(o, null);   // the colour already in use: nothing changes, so the row itself answers
  }));

  /* Y is the Library's shortcut while you are in this card */
  card.addEventListener('pad:key', e => {
    if (e.detail.key !== 'Y') return;
    const lib = $('[data-dest="Library"]', side), cap = $('[data-y]', side);
    Pad.focus(lib, { dom: true });
    lib.click();
    cap.classList.add('is-on');
    setTimeout(() => cap.classList.remove('is-on'), 220);
  });

  /* down from the last row drops onto the tab that is selected, as a tab bar expects; the nearest one by
     distance was the third tab, because the row above it is as wide as the whole sidebar */
  toggle.addEventListener('pad:dir', e => {
    if (e.detail.dy <= 0) return;
    const tab = $('.tab[aria-selected="true"]', card) || $('.tab', card);
    if (tab) { e.preventDefault(); Pad.focus(tab, { dom: true, scroll: true }); }
  });

  toggle.addEventListener('click', () => {
    const collapsed = side.dataset.collapsed !== 'true';
    side.dataset.collapsed = String(collapsed);
    toggle.setAttribute('aria-expanded', String(!collapsed));
    toggle.setAttribute('aria-label', collapsed ? 'Expand the sidebar' : 'Collapse the sidebar');
    toggle.dataset.a = collapsed ? 'Expand' : 'Collapse';
    $('.nv__t', toggle).textContent = collapsed ? 'Expand' : 'Collapse';
    Pad.sound(collapsed ? 'fold' : 'unfold');
    Pad.hud();
  });
})();

/* a field anywhere on the site can be given the on-screen keyboard: the text input card sets this up */
let fieldKit = null;

/* ── 10 text input ─────────────────────────────────────────── */
(() => {
  const c = $('[data-composer]');
  if (!c) return;
  const shell = $('[data-shell]', c), ta = $('textarea', c), field = ta.closest('[data-field]'), files = $('[data-files]', c), sendBtn = $('[data-send]', c), sent = $('[data-sent]');
  const addBtn = $('[data-add]', c), addPop = $('[data-pop="add"]', c), modelBtn = $('[data-model]', c), modelPop = $('[data-pop="model"]', c);
  const linkRow = $('[data-linkrow]', c), linkInput = $('[data-link-input]', c), fileInput = $('[data-file]', c), modelLabel = $('[data-model-label]', c);
  const items = [];
  let model = 'Balanced', sending = false;

  const refresh = () => { sendBtn.disabled = !sending && !ta.value.trim() && !items.length; files.hidden = !items.length; };
  const grow = () => { ta.style.height = 'auto'; ta.style.height = `${Math.min(ta.scrollHeight, 144)}px`; };   // one line up to six
  ta.addEventListener('input', () => { grow(); refresh(); });
  ta.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } });
  /* ── the keyboard, for a controller ──────────────────────────
     A on a field with a controller opens it under the composer. The field keeps the caret, so letters
     go in where it stands and a real keyboard still works alongside. The focus outline travels across
     the keys: A types, X deletes, Y is space, B or Done puts it away. */
  const osk = $('[data-osk]', c), oskKeys = $$('.osk__key', osk), shiftKey = $('[data-fn="shift"]', osk);
  let target = null, home = null, shifted = false, lastKey = null, how = '';
  const fire = () => target.dispatchEvent(new Event('input', { bubbles: true }));
  function put(text) {
    const s = target.selectionStart == null ? target.value.length : target.selectionStart, e = target.selectionEnd == null ? s : target.selectionEnd;
    target.setRangeText(text, s, e, 'end');
    fire();
  }
  function erase() {
    const s = target.selectionStart, e = target.selectionEnd;
    if (s !== e) target.setRangeText('', s, e, 'end'); else if (s > 0) target.setRangeText('', s - 1, s, 'end');
    fire();
  }
  function setShift(on) {
    shifted = on;
    shiftKey.setAttribute('aria-pressed', String(on));
    oskKeys.forEach(k => { if (k.dataset.k) k.firstElementChild.textContent = on ? (k.dataset.shift || k.dataset.k.toUpperCase()) : k.dataset.k; });
  }
  function openOsk(input, f) {
    target = input; home = f;
    osk.hidden = false;
    Pad.sound('kbdOpen');
    input.focus({ preventScroll: true });
    Pad.refit();
    Pad.focus((input === ta && lastKey) || oskKeys.find(k => k.dataset.k === 'g'), { scroll: true });   // the pad's focus, not the browser's: the caret stays in the field
  }
  function closeOsk(giveBack) {
    if (osk.hidden) return;
    const f = home, input = target;
    osk.hidden = true; target = home = null;
    Pad.sound('kbdClose');
    setShift(false);
    if (giveBack) { input.blur(); Pad.focus(f, { dom: true, scroll: true }); }
  }
  oskKeys.forEach(k => k.addEventListener('click', () => {
    if (!target) return;
    const fn = k.dataset.fn;
    if (fn !== 'done' && fn !== 'shift') lastKey = k;   // reopening on Done would close it again at the next A
    if (fn === 'shift') { setShift(!shifted); Pad.sound('shift'); }
    else if (fn === 'space') { put(' '); Pad.sound('space'); }
    else if (fn === 'delete') { erase(); Pad.sound('del'); }
    else if (fn === 'done') closeOsk(true);
    else { put(k.firstElementChild.textContent); Pad.sound('key'); if (shifted) setShift(false); }
  }));
  osk.addEventListener('mousedown', e => e.preventDefault());   // a click on a key must not take the caret out of the field
  osk.addEventListener('pad:back', e => { e.preventDefault(); e.stopPropagation(); closeOsk(true); });
  osk.addEventListener('pad:key', e => {
    if (!target) return;
    const k = $(`[data-fn="${e.detail.key === 'X' ? 'delete' : 'space'}"]`, osk);
    if (e.detail.key === 'X') erase(); else put(' ');
    Pad.flash(k, e.detail.key === 'X' ? 'del' : 'space');
  });
  /* the keys are a grid: left and right wrap along a row, up and down keep the column */
  osk.addEventListener('pad:dir', e => {
    e.preventDefault();
    const at = Pad.cur();
    if (!osk.contains(at)) return;
    const mid = k => k.offsetLeft + k.offsetWidth / 2, ax = mid(at);
    const tops = [...new Set(oskKeys.map(k => k.offsetTop))].sort((p, q) => p - q);
    const rowOf = k => tops.indexOf(k.offsetTop), r = rowOf(at);
    let next = null;
    if (e.detail.dx) {
      const row = oskKeys.filter(k => rowOf(k) === r).sort((p, q) => p.offsetLeft - q.offsetLeft);
      next = row[(row.indexOf(at) + e.detail.dx + row.length) % row.length];
    } else if (r + e.detail.dy >= 0 && r + e.detail.dy < tops.length) {
      const row = oskKeys.filter(k => rowOf(k) === r + e.detail.dy);
      next = row.find(k => k.offsetLeft <= ax && k.offsetLeft + k.offsetWidth >= ax) || row.reduce((best, k) => Math.abs(mid(k) - ax) < Math.abs(mid(best) - ax) ? k : best);
    }
    if (next) Pad.focus(next, { scroll: true }); else Pad.bump();
  });
  /* focus going anywhere else puts the keyboard away */
  document.addEventListener('pad:focus', e => { if (!osk.hidden && !osk.contains(e.target)) closeOsk(false); });

  /* There is one keyboard on the site. A field outside this card borrows it: it is moved to stand where that
     field's screen wants it, and comes back here when one of this card's own fields asks. */
  const oskHome = osk.parentNode, oskNext = osk.nextSibling;
  const bindField = (f, host) => {
    const input = $('textarea,input', f), frame = f.closest('[data-shell]') || f;
    f.addEventListener('pad:down', e => { how = e.detail.src; });
    f.addEventListener('click', () => {
      if (how === 'pad') { const to = host || oskHome; if (osk.parentNode !== to) to.insertBefore(osk, host ? null : oskNext); openOsk(input, f); }
      else input.focus();
      how = '';
    });
    input.addEventListener('focus', () => { frame.classList.add('is-editing'); f.dataset.a = 'Typing'; f.dataset.b = 'Done'; Pad.hud(); });
    input.addEventListener('blur', () => {
      frame.classList.remove('is-editing'); f.dataset.a = 'Type'; delete f.dataset.b; Pad.hud();
      if (!osk.hidden && target === input) { const back = home; closeOsk(false); Pad.focus(back, { scroll: true }); }   // Esc on a real keyboard, or the window losing focus
    });
  };
  $$('[data-field]', c).forEach(f => bindField(f));
  fieldKit = bindField;

  function pop(which, on) {
    const p = which === 'add' ? addPop : modelPop, b = which === 'add' ? addBtn : modelBtn;
    if (p.hidden === on) Pad.sound(on ? 'menuOpen' : 'menuClose');
    p.hidden = !on;
    b.setAttribute('aria-expanded', String(on));
    if (which === 'add' && !on) linkRow.hidden = true;
    if (on) Pad.focus(which === 'model' ? $('[aria-checked="true"]', p) : $('[data-f]', p), { dom: true });
  }
  addBtn.addEventListener('click', () => pop('add', addPop.hidden));
  modelBtn.addEventListener('click', () => pop('model', modelPop.hidden));
  [['add', addPop, addBtn], ['model', modelPop, modelBtn]].forEach(([which, p, b]) => {
    p.addEventListener('pad:back', e => { e.preventDefault(); e.stopPropagation(); pop(which, false); Pad.focus(b, { dom: true }); });
    document.addEventListener('pad:focus', e => { if (!p.hidden && !p.contains(e.target) && e.target !== b && !(target && p.contains(target) && osk.contains(e.target))) pop(which, false); });
  });

  function addItem(it) {
    items.push(it);
    const chip = document.createElement('span');
    chip.className = 'chip';
    if (it.kind === 'image') { const img = document.createElement('img'); img.alt = ''; img.src = it.url; chip.appendChild(img); }
    else { const i = document.createElement('span'); i.className = 'ico'; i.innerHTML = icon('link'); chip.appendChild(i); }
    const name = document.createElement('span');
    name.textContent = it.name;
    const x = document.createElement('button');
    x.type = 'button'; x.className = 'chip__x'; x.dataset.f = ''; x.dataset.a = 'Remove';
    x.setAttribute('aria-label', `Remove ${it.name}`);
    x.innerHTML = `<span class="ico">${icon('x')}</span>`;
    chip.append(name, x);
    Pad.adopt(x);
    x.addEventListener('click', () => {
      items.splice(items.indexOf(it), 1);
      chip.remove();
      Pad.sound('clear');
      if (it.kind === 'image') URL.revokeObjectURL(it.url);
      refresh();
      Pad.focus(field, { dom: true });
    });
    files.appendChild(chip);
    Pad.sound('attach');
    refresh();
  }
  $('[data-add-image]', c).addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', () => {
    const f = fileInput.files[0];
    if (f) addItem({ kind: 'image', name: f.name, url: URL.createObjectURL(f) });
    fileInput.value = '';
    pop('add', false);
    Pad.focus(field, { dom: true });
  });
  $('[data-add-link]', c).addEventListener('click', () => { linkRow.hidden = false; Pad.focus($('[data-f]', linkRow), { dom: true }); linkInput.focus(); });
  function addLink() {
    let v = linkInput.value.trim();
    if (!v) { Pad.bump(); linkInput.focus(); return; }   // nothing to add: say so
    if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(v)) v = `https://${v}`;
    let host;
    try { host = new URL(v).hostname.replace(/^www\./, ''); } catch (_) { linkInput.select(); return; }
    if (!host) { linkInput.select(); return; }
    addItem({ kind: 'link', name: host, url: v });
    linkInput.value = '';
    pop('add', false);
    Pad.focus(field, { dom: true });
  }
  $('[data-link-ok]', c).addEventListener('click', addLink);
  linkInput.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); addLink(); } });

  $$('[data-model-opt]', c).forEach(o => o.addEventListener('click', () => {
    Pad.sound('choose');
    model = o.dataset.modelOpt;
    modelLabel.textContent = model;
    $$('[data-model-opt]', c).forEach(x => x.setAttribute('aria-checked', String(x === o)));
    pop('model', false);
    Pad.focus(modelBtn, { dom: true });
  }));

  function send() {
    const text = ta.value.trim();
    if (sending || (!text && !items.length)) return;
    sending = true;
    const n = items.length;
    Pad.sound('send');
    Pad.busy(sendBtn, true);
    sendBtn.setAttribute('aria-busy', 'true');
    setTimeout(() => {
      sending = false;
      Pad.busy(sendBtn, false);
      sendBtn.removeAttribute('aria-busy');
      Pad.flash(sendBtn, 'sent');
      const note = document.createElement('div');
      note.className = 'note';
      if (text) note.append(text);
      if (n) {
        const row = document.createElement('div');
        row.className = 'note__files';
        items.forEach(it => {
          const chip = document.createElement('span');
          chip.innerHTML = `<span class="ico">${icon(it.kind === 'image' ? 'image' : 'link')}</span>`;
          chip.append(it.name);
          row.appendChild(chip);
        });
        note.appendChild(row);
      }
      sent.replaceChildren(note);
      items.splice(0).forEach(it => { if (it.kind === 'image') URL.revokeObjectURL(it.url); });
      files.replaceChildren();
      ta.value = '';
      grow(); refresh();
    }, reduceMotion ? 300 : 1700);
  }
  sendBtn.addEventListener('click', send);
  refresh();
})();

/* ── the scenario: every component at work on one list ─────────
   A console's save data. Nothing here is a new component: the places are the navigation rows, the bar is the
   toolbar with its tooltips, the files are list rows, the counts and NEW are badges, and so on. What is new is
   that they act on each other. Choosing a place, typing in the search field or changing the sort re-orders
   the same rows; a row chosen in the list is what the name field, the buttons, the menu, the checkbox and the
   hold-to-delete all work on; and Undo takes back whatever any of them did. The selectors, the slider and the
   tooltips are driven by the same code as on the first page, since that code goes by class. */
(() => {
  const root = $('[data-scene]');
  if (!root) return;
  const page = root.closest('.page');
  const list = $('[data-files]', root), none = $('[data-none]', root), status = $('[data-status]', root), title = $('[data-place-title]', root);
  const find = $('[data-find]', root), nameIn = $('[data-name]', root), nameField = nameIn.closest('[data-field]'), meta = $('[data-meta]', root), detail = $('[data-detail]', root);
  const loadBtn = $('[data-load]', root), shareBtn = $('[data-share]', root), moreBtn = $('[data-more]', root), menu = $('[data-options]', root), favItem = $('[data-do="fav"]', menu);
  const lock = $('[data-lock]', root), del = $('[data-del]', root), delLabel = $('[data-del-label]', root), loadLabel = $('[data-load-label]', root);
  const undoBtn = $('[data-undo]', root), redoBtn = $('[data-redo]', root), newBtn = $('[data-new]', root);
  const places = $$('[data-place]', root), PLACE = { all: 'All files', auto: 'Autosaves', fav: 'Favorites' }, MAX = 6;
  let files = [
    { id: 1, name: 'File 01', when: 'Autosave, 2 minutes ago', age: 1, mb: 12, auto: true },
    { id: 2, name: 'File 02', when: 'Saved yesterday', age: 2, mb: 9 },
    { id: 3, name: 'File 03', when: 'Saved last week', age: 3, mb: 14, fav: true },
    { id: 4, name: 'File 04', when: 'Saved in March', age: 4, mb: 21 },
  ];
  let sel = 2, place = 'all', sort = 'new', query = '', made = 4, loading = 0, shared = 0;
  const past = [], future = [], rows = new Map();
  const say = t => { status.textContent = t; };
  const file = () => files.find(f => f.id === sel);
  const inPlace = (f, p) => p === 'all' || (p === 'auto' ? !!f.auto : !!f.fav);
  const plural = n => `${n} ${n === 1 ? 'file' : 'files'}`;
  /* everything that changes the files can be taken back: the list and the choice are kept as they were */
  const snap = () => JSON.stringify({ files, sel });
  const keep = () => { past.push(snap()); if (past.length > 24) past.shift(); future.length = 0; };
  const restore = s => { const o = JSON.parse(s); files = o.files; sel = o.sel; paint(); };

  function rowFor(f) {
    let r = rows.get(f.id);
    if (r) return r;
    r = document.createElement('button');
    r.type = 'button'; r.className = 'row'; r.dataset.f = ''; r.dataset.a = 'Select'; r.dataset.id = f.id; r.dataset.press = 'none';
    r.innerHTML = `<span class="row__lead">${icon('file')}</span><span class="row__text"><span class="row__title"></span><span class="row__sub"></span></span><i class="badge" hidden>NEW</i><span class="row__trail ico" hidden>${icon('star')}</span><span class="row__meta"></span>`;
    r.addEventListener('click', () => { sel = +r.dataset.id; paint(); Pad.flash(r, 'load'); say(`${file().name} selected`); });
    Pad.adopt(r);
    rows.set(f.id, r);
    return r;
  }
  const shown = () => {
    const q = query.trim().toLowerCase();
    return files.filter(f => inPlace(f, place) && (!q || f.name.toLowerCase().includes(q)))
      .sort((a, b) => sort === 'name' ? a.name.localeCompare(b.name, undefined, { numeric: true }) : sort === 'size' ? b.mb - a.mb : a.age - b.age);
  };
  function paint() {
    const now = shown(), ids = now.map(f => f.id);
    rows.forEach((r, id) => { if (!files.some(f => f.id === id)) { r.remove(); rows.delete(id); } });
    files.forEach(f => {
      const r = rowFor(f);
      r.hidden = !ids.includes(f.id);
      $('.row__title', r).textContent = f.name || 'Untitled';
      $('.row__sub', r).textContent = [f.when, f.loaded && 'Loaded', f.locked && 'Locked'].filter(Boolean).join(' · ');
      $('.row__meta', r).textContent = `${f.mb} MB`;
      $('.badge', r).hidden = !f.fresh;
      $('.row__trail', r).hidden = !f.fav;
      if (f.id === sel) { r.setAttribute('aria-current', 'true'); r.dataset.start = ''; } else { r.removeAttribute('aria-current'); delete r.dataset.start; }
    });
    /* rows are only moved when their order has changed, so the one in focus is not lifted out from under it */
    const have = [...list.children].filter(r => !r.hidden).map(r => +r.dataset.id);
    if (have.join() !== ids.join()) now.forEach(f => list.appendChild(rows.get(f.id)));
    none.hidden = now.length > 0;
    Object.keys(PLACE).forEach(k => { $(`[data-count="${k}"]`, root).textContent = files.filter(f => inPlace(f, k)).length; });
    const f = file();
    detail.inert = !f;
    if (document.activeElement !== nameIn) nameIn.value = f ? f.name : '';
    meta.textContent = f ? `${f.when} · ${f.mb} MB` : 'No file selected';
    lock.setAttribute('aria-checked', String(!!(f && f.locked)));
    lock.dataset.a = f && f.locked ? 'Uncheck' : 'Check';
    favItem.setAttribute('aria-checked', String(!!(f && f.fav)));
    del.classList.toggle('is-locked', !!(f && f.locked));
    delText();
    undoBtn.classList.toggle('is-off', !past.length);
    redoBtn.classList.toggle('is-off', !future.length);
    Pad.hud();
  }

  /* the list and the panel are one thing in two halves: right from any row goes to the panel's first button,
     and B anywhere in the panel comes back to the row it is about */
  list.addEventListener('pad:dir', e => { if (e.detail.dx > 0 && !list.classList.contains('is-grid') && file()) { e.preventDefault(); Pad.focus(loadBtn, { dom: true, scroll: true }); } });
  detail.addEventListener('pad:back', e => { const r = rows.get(sel); if (e.defaultPrevented || !r || r.hidden) return; e.preventDefault(); Pad.sound('back'); Pad.focus(r, { dom: true, scroll: true }); });

  /* navigation: a place is a way of looking at the same files, and its badge counts them */
  places.forEach(p => p.addEventListener('click', () => {
    const same = place === p.dataset.place;
    place = p.dataset.place;
    places.forEach(x => { if (x === p) x.setAttribute('aria-current', 'page'); else x.removeAttribute('aria-current'); });
    title.textContent = PLACE[place];
    paint();
    say(plural(shown().length));
    if (same) Pad.flash(p, 'go'); else Pad.sound('go');
  }));
  /* selectors: the radios sort, the switch syncs (its ring runs while it does), the checkbox locks */
  $$('[role="radio"]', $('[data-sort]', root)).forEach(r => r.addEventListener('click', () => { sort = r.dataset.val; paint(); say(`Sorted by ${r.textContent.trim().toLowerCase()}`); }));
  const sync = $('[data-sync]', root);
  let syncing = 0;
  sync.addEventListener('click', () => {
    clearTimeout(syncing);
    Pad.busy(sync, false);
    if (sync.getAttribute('aria-checked') !== 'true') { say('Cloud sync is off'); return; }
    say('Syncing'); Pad.busy(sync, true);
    syncing = setTimeout(() => { Pad.busy(sync, false); say(`${plural(files.length)} synced`); }, reduceMotion ? 400 : 1500);
  });
  lock.addEventListener('click', () => {
    const f = file();
    if (!f) return;
    keep();
    f.locked = lock.getAttribute('aria-checked') === 'true';
    paint();
    say(f.locked ? `${f.name} is locked` : `${f.name} is unlocked`);
  });
  /* slider: it has no event of its own, so its spoken value is watched */
  const auto = $('[data-autosave]', root);
  new MutationObserver(() => { const v = auto.getAttribute('aria-valuetext'); say(v === 'Never' ? 'Auto-save is off' : `Auto-saves every ${v}`); }).observe(auto, { attributes: true, attributeFilter: ['aria-valuetext'] });

  /* toolbar: undo and redo, the two views, and New */
  undoBtn.addEventListener('click', () => { if (!past.length) { Pad.bump(); return; } future.push(snap()); restore(past.pop()); Pad.flash(undoBtn, 'undo'); say('Undone'); });
  redoBtn.addEventListener('click', () => { if (!future.length) { Pad.bump(); return; } past.push(snap()); restore(future.pop()); Pad.flash(redoBtn, 'redo'); say('Redone'); });
  const views = $$('[data-view]', root);
  views.forEach(b => b.addEventListener('click', () => {
    views.forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    list.classList.toggle('is-grid', b.dataset.view === 'grid');
    Pad.flash(b, 'seg');
    say(b.getAttribute('aria-label'));
  }));
  function add(f, from) {
    if (files.length >= MAX) { Pad.bump(); say(`${MAX} files is the most`); return false; }
    keep();
    files.forEach(x => { delete x.fresh; });
    files.push(Object.assign(f, { id: Date.now() + files.length, age: -(++made), fresh: true }));
    sel = f.id;
    paint();
    Pad.flash(from, 'create');
    say(`${f.name} made`);
    return true;
  }
  newBtn.addEventListener('click', () => add({ name: `File ${String(made + 1).padStart(2, '0')}`, when: 'Made just now', mb: 1 }, newBtn));

  /* text input: the search field narrows the list as it is typed in, and the name field renames the file */
  find.addEventListener('input', () => { query = find.value; paint(); say(query.trim() ? `${plural(shown().length)} found` : plural(shown().length)); });
  let renaming = false;
  nameIn.addEventListener('focus', () => { renaming = false; });
  nameIn.addEventListener('input', () => { const f = file(); if (!f) return; if (!renaming) { keep(); renaming = true; } f.name = nameIn.value; paint(); say('Renaming'); });
  nameIn.addEventListener('blur', () => { const f = file(); if (f && !f.name.trim()) { f.name = 'Untitled'; } if (renaming && f) say(`Renamed to ${f.name}`); paint(); });
  if (fieldKit) $$('[data-field]', root).forEach(f => fieldKit(f, $('[data-kbd]', root)));

  /* buttons and progress: Load runs the ring on the button and on the file it is loading; Share marks itself
     with a check for a moment */
  loadBtn.addEventListener('click', () => {
    const f = file();
    if (!f || loading) return;
    loading = f.id;
    Pad.busy(loadBtn, true);
    Pad.busy(rowFor(f), true);
    loadBtn.dataset.a = 'Loading'; loadLabel.textContent = 'Loading';
    say(`Loading ${f.name}`);
    Pad.hud();
    setTimeout(() => {
      loading = 0;
      Pad.busy(loadBtn, false);
      rows.forEach(r => Pad.busy(r, false));
      files.forEach(x => { if (x.id === f.id) x.loaded = true; else delete x.loaded; });
      loadBtn.dataset.a = 'Load'; loadLabel.textContent = 'Load';
      paint();
      Pad.flash(loadBtn, 'complete');
      say(`${f.name} is loaded`);
    }, reduceMotion ? 500 : 1900);
  });
  $('.ico', shareBtn).innerHTML = morph('share', 'check');
  shareBtn.addEventListener('click', () => {
    const f = file();
    if (!f) return;
    clearTimeout(shared);
    shareBtn.setAttribute('aria-pressed', 'true');
    Pad.flash(shareBtn, 'send');
    say(`${f.name} shared`);
    shared = setTimeout(() => shareBtn.setAttribute('aria-pressed', 'false'), 1700);
  });

  /* menu: the same file's other actions. Each one hands on to the part that does it: Rename to the name
     field, Delete to the hold, since deleting takes a hold and a menu row cannot be held */
  function openMenu(on) {
    if (menu.hidden === !on) return;
    Pad.sound(on ? 'menuOpen' : 'menuClose');
    menu.hidden = !on;
    moreBtn.setAttribute('aria-expanded', String(on));
    moreBtn.dataset.a = on ? 'Close' : 'Open';
    if (on) Pad.focus($('[data-f]', menu), { dom: true });
    Pad.hud();
  }
  moreBtn.addEventListener('click', () => openMenu(menu.hidden));
  menu.addEventListener('pad:back', e => { e.preventDefault(); openMenu(false); Pad.focus(moreBtn, { dom: true }); });
  document.addEventListener('pad:focus', e => { if (!menu.hidden && !menu.contains(e.target) && e.target !== moreBtn) openMenu(false); });
  $$('[data-do]', menu).forEach(i => i.addEventListener('click', () => {
    const f = file(), what = i.dataset.do;
    if (!f) return;
    if (what === 'fav') {   // a checkbox in a menu: it changes where it stands and the menu stays
      keep();
      f.fav = !f.fav;
      paint();
      if (f.fav) Pad.flash(i, 'star'); else Pad.sound('unstar');
      say(f.fav ? `${f.name} is a favorite` : `${f.name} is no longer a favorite`);
      return;
    }
    Pad.flash(i, what === 'delete' ? 'danger' : 'choose');
    setTimeout(() => {
      openMenu(false);
      if (what === 'rename') { Pad.focus(nameField, { dom: true }); say('Type a new name'); }
      else if (what === 'duplicate') { Pad.focus(moreBtn, { dom: true }); add({ name: `${f.name} copy`.slice(0, 22), when: 'Copied just now', mb: f.mb, fav: f.fav }, moreBtn); }
      else { Pad.focus(del, { dom: true }); say(f.locked ? `${f.name} is locked` : 'Hold to delete'); }
    }, reduceMotion ? 0 : 380);
  }));

  /* progress, the other kind: deleting is a hold. A locked file will not start one */
  const delText = () => { const f = file(); delLabel.textContent = hold && hold.state.done ? 'Deleted' : f && f.locked ? 'Locked' : 'Hold to delete'; };
  let hold = null;
  del.addEventListener('pad:down', e => { const f = file(); if (f && f.locked) { e.stopImmediatePropagation(); Pad.bump(); say(`${f.name} is locked`); } }, true);
  hold = makeHold(del, {
    seconds: 1.4, sound: 'delete',
    onChange: s => { delText(); const a = s.done ? 'Deleted' : 'Hold'; if (del.dataset.a !== a) { del.dataset.a = a; Pad.hud(); } },
    onDone: () => setTimeout(() => {
      const f = file();
      if (f) {
        keep();
        const order = shown().map(x => x.id), i = order.indexOf(f.id);
        files = files.filter(x => x.id !== f.id);
        sel = order[i + 1] || order[i - 1] || (files[0] ? files[0].id : 0);
        say(`${f.name} deleted. Undo brings it back`);
      }
      hold.reset();
      paint();
      if (!files.length) Pad.focus(newBtn, { dom: true });
    }, reduceMotion ? 200 : 620),
  });

  /* the right stick jumps a whole part of the screen at a time, back to where you last were in it */
  const regions = $$('[data-region]', root);
  const ok = el => el && el.isConnected && !el.disabled && !el.closest('[hidden],[inert]');
  document.addEventListener('pad:focus', e => { const r = regions.find(x => x.contains(e.target)); if (r) r._last = e.target; });
  document.addEventListener('pad:topic', e => {
    if (page.hidden) return;
    const cur = Pad.cur(), at = regions.findIndex(r => cur && r.contains(cur));
    for (let i = at + e.detail.dir; i >= 0 && i < regions.length; i += e.detail.dir) {
      const r = regions[i], t = ok(r._last) ? r._last : $$('[data-start],[data-f]', r).sort((a, b) => b.hasAttribute('data-start') - a.hasAttribute('data-start')).find(ok);
      if (t) { Pad.focus(t, { dom: true, scroll: true }); return; }
    }
    Pad.bump();
  });

  paint();
})();

/* ── design system: why the page answers in four ways ─────────
   One card each for focus, motion, sound and vibration. Each says why in a line, and its rows are live: A
   on a row plays that state of the ring, that motion, that voice or that vibration, so the page shows its
   reasons by doing them. The vibration rows are drawn from the same table the pad plays from. */
(() => {
  const root = $('[data-page="design"]');
  if (!root) return;
  const on = (sel, fn) => $$(sel, root).forEach(b => b.addEventListener('click', () => fn(b)));
  const flip = b => { const now = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', String(now)); return now; };

  /* focus: what the ring says */
  on('[data-ring="working"]', b => {
    if (b.classList.contains('is-busy')) return;
    Pad.busy(b, true);
    setTimeout(() => { Pad.busy(b, false); Pad.flash(b, 'complete'); }, reduceMotion ? 400 : 1600);
  });
  $$('[data-ring="holding"],[data-move="far"]', root).forEach(b => {
    const rest = b.dataset.a;
    makeHold(b, { seconds: 1.4, sound: b.dataset.move ? 'delete' : 'complete', onChange: s => {
      const a = s.done ? 'Reset' : rest;
      if (b.dataset.a !== a) { b.dataset.a = a; Pad.hud(); }
    } });
  });
  on('[data-ring="landing"]', b => Pad.flash(b));
  on('[data-ring="chosen"]', b => { const now = flip(b); Pad.done(b, now, null); if (now) Pad.flash(b, 'toggleOn'); else Pad.sound('toggleOff'); });

  /* motion: an icon that has something to say (the lid is the hold above) */
  on('[data-move="way"]', b => Pad.flash(b, 'undo'));
  on('[data-move="next"]', b => Pad.sound(flip(b) ? 'menuOpen' : 'menuClose'));
  on('[data-move="arrived"]', b => Pad.flash(b, 'notify'));

  /* sound: each kind of element in its own voice. The switch goes over and back; each colour is its own note */
  const NOTES = ['#8EA2FF', '#1A9FFF', '#A06BFF', '#2FD6A6'];
  let note = 0;
  on('[data-voice]', b => {
    const kind = b.dataset.voice;
    if (kind === 'switch') Pad.flash(b, flip(b) ? 'switchOn' : 'switchOff');
    else if (kind === 'paint') {
      note = (note + 1) % NOTES.length;
      $('.row__lead', b).style.color = NOTES[note];
      Pad.sound('paint', note / (NOTES.length - 1));
      Pad.flash(b, null);
    } else Pad.flash(b, kind);
  });

  /* vibration: the pad's own table, drawn to scale and played as it is */
  $$('[data-feel]', root).forEach(b => {
    const [strong, weak, ms] = Pad.feel[b.dataset.feel];
    const bars = $$('.pulse i', b), w = `${Math.round(clamp(ms / 9, 4, 14))}px`;
    [strong, weak].forEach((m, k) => { bars[k].style.setProperty('--m', m); bars[k].style.setProperty('--w', w); });
    $('.row__sub', b).textContent = `${ms} ms · ${Math.round(Math.max(strong, weak) * 100)}%`;
    b.addEventListener('click', () => {
      Pad.buzz(strong, weak, ms);
      b.classList.add('is-playing');
      setTimeout(() => b.classList.remove('is-playing'), Math.max(ms, 160));
    });
  });
})();

/* make a change to the layout with nothing moving: transitions are off while it is made and until the page
   has taken it in, and then they are back. Used when the page is first set out, and whenever it goes onto the
   stage or comes off it, so the cards are never all in view at once, swinging to their places. */
const still = fn => {
  const b = document.body, was = b.classList.contains('is-setting');
  b.classList.add('is-setting');
  fn();
  void b.offsetWidth;
  if (!was) b.classList.remove('is-setting');
};

/* ── the reel: the page's navigation ───────────────────────────
   Every card gets a place on a curved ruler at the left edge. Whichever card is
   in focus (or stepped into) sits on the middle line, and the wheel turns to
   bring it there. Scrolling the page rolls the wheel too. On a narrow screen the
   same list lies flat across the top. Each page has its own. */
function makeReel(page) {
  const reel = $('[data-reel]', page), flat = $('[data-flat]', page);
  const cards = $$('[data-card]', page);
  if (!cards.length) {   // a page that is one screen and not a set of cards has no wheel; it keeps the place you were at
    let last = null;
    document.addEventListener('pad:focus', e => { if (page.contains(e.target)) last = e.target; });
    return { page, layFlat() {}, settle() {}, current: () => (last && last.isConnected && !last.closest('[hidden],[inert]') ? last : $('[data-start]', page) || $('[data-f]', page)) };
  }
  const STEP = 12, MINOR = 3;
  const names = cards.map(c => c.getAttribute('aria-label'));
  /* the opening section is on the wheel but is not one of the numbered components */
  let count = 0;
  const numbers = cards.map(c => c.hasAttribute('data-intro') ? '' : String(++count).padStart(2, '0'));

  const wheel = document.createElement('div');
  wheel.className = 'reel__wheel';
  for (let a = -STEP * 3; a <= STEP * (cards.length + 2); a += MINOR) {
    const t = document.createElement('i');
    const major = a % STEP === 0 && a >= 0 && a <= STEP * (cards.length - 1);
    t.className = major ? 'reel__tick reel__tick--major' : 'reel__tick';
    t.style.setProperty('--a', `${a}deg`);
    wheel.appendChild(t);
  }
  const items = cards.map((card, i) => {
    const item = document.createElement('div');
    item.className = 'reel__item';
    item.style.setProperty('--i', i);
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'reel__label'; b.tabIndex = -1;
    const name = document.createElement('span'), no = document.createElement('small');
    name.textContent = names[i]; no.textContent = numbers[i];
    if (numbers[i]) b.append(name, no); else b.append(name);
    b.addEventListener('click', () => Pad.focus(card, { dom: true, scroll: true }));
    item.appendChild(b);
    wheel.appendChild(item);
    return item;
  });
  const mark = document.createElement('i');
  mark.className = 'reel__mark';
  const arrow = document.createElement('span');
  arrow.className = 'reel__arrow';
  arrow.innerHTML = '<svg viewBox="0 0 46 18" aria-hidden="true"><path d="M2 9h40M34 2l8 7-8 7"/></svg>';
  reel.append(wheel, mark, arrow);

  const track = document.createElement('div');
  track.className = 'flat__track';
  const spans = names.map(n => { const s = document.createElement('span'); s.textContent = n; track.appendChild(s); return s; });
  const down = document.createElement('span');
  down.className = 'flat__arrow';
  down.innerHTML = '<svg viewBox="0 0 14 14" aria-hidden="true"><path d="M7 1v11M2 7l5 5 5-5"/></svg>';
  flat.append(down, track);

  let at = -1;
  const layFlat = () => { const s = spans[Math.max(0, at)]; track.style.transform = `translateX(${(flat.clientWidth / 2 - (s.offsetLeft + s.offsetWidth / 2)).toFixed(1)}px)`; };
  function setCurrent(card) {
    const i = cards.indexOf(card);
    if (i < 0 || i === at) return;
    at = i;
    reel.style.setProperty('--at', i);
    page.style.setProperty('--at', i);
    items.forEach((it, k) => { it.classList.toggle('is-at', k === i); it.style.setProperty('--d', Math.abs(k - i)); });
    cards.forEach((c, k) => c.classList.toggle('is-current', k === i));
    spans.forEach((s, k) => s.classList.toggle('is-at', k === i));
    layFlat();
  }
  document.addEventListener('pad:focus', e => { if (page.contains(e.target)) setCurrent(e.target.closest('[data-card]')); });
  addEventListener('resize', layFlat);

  /* ── the stage ────────────────────────────────────────────────
     On a wide screen the page does not scroll. One component at a time takes the space beside the wheel,
     scaled to fill it, and every card is mounted on the wheel: each turns about the wheel's own centre,
     so rolling the wheel swings the next one into the middle. Being in the middle is the whole of
     "selected" for a card; nothing is blurred, dimmed or outlined to say it twice. */
  const stageable = page.dataset.page === 'components';
  const wide = matchMedia('(min-width:1001px)');
  const staged = () => stageable && wide.matches;
  cards.forEach((c, k) => c.style.setProperty('--i', k));
  /* going onto the stage, or coming off it, or coming back to a page that was put away, every card takes its
     place at once; a window that is only changing size lets them ease */
  let stale = true;
  function layout() {
    if (page.hidden) { stale = true; return; }   // a page that is put away has no sizes to measure
    if (stale || staged() !== page.classList.contains('is-staged')) { stale = false; still(place); } else place();
  }
  function place() {
    const on = staged();
    page.classList.toggle('is-staged', on);
    if (!on) { reel.style.removeProperty('--R'); reel.style.removeProperty('--cx'); reel.style.removeProperty('width'); document.documentElement.style.removeProperty('--ctl-h'); return; }
    const vw = innerWidth, vh = innerHeight;
    const R = Math.min(Math.max(440, vh * 0.6), 700), cx = -0.4 * R;     // the wheel grows with the window: it is the knob the page turns on
    const left = 0.6 * R + 116, w = Math.max(320, vw - 56 - left);       // the space beside it
    const W = Math.min(860, w);
    reel.style.setProperty('--R', `${R}px`);
    reel.style.setProperty('--cx', `${cx}px`);
    reel.style.width = `${0.6 * R + 110}px`;
    page.style.setProperty('--sx', `${left + w / 2}px`);
    page.style.setProperty('--sw', `${w}px`);
    page.style.setProperty('--dx', `${left + w / 2 - cx}px`);            // from the wheel's centre to the middle of the stage
    page.style.setProperty('--card-w', `${W}px`);
    /* the card sits on the wheel's line, the middle of the window, so the room it has is what is left above
       and below once a band is kept clear: at the bottom for the hints and the controller drawing, and the same
       at the top. The band deepens with the window; it is the depth the title took when it sat up there, before
       it had a section of its own, so every component keeps the size it had */
    const hudEl = $('[data-hud]');
    const band = vh * 0.055 + (vh < 800 ? 79.6 : 98.8);
    const head = Math.max(band, hudEl ? vh - hudEl.getBoundingClientRect().top + 18 : 0, 96);
    const room = Math.max(240, vh - head * 2);
    /* the controller drawing takes the band under the card, the same height as the band the title has above it */
    document.documentElement.style.setProperty('--ctl-h', `${Math.round(clamp(head - 22, 72, 140))}px`);
    /* each card is scaled to take the space: up to half as big again, or down until all of it fits */
    const fits = cards.map(c => Math.max(0.5, Math.min(1.5, w * 0.94 / W, room / Math.max(1, c.offsetHeight))));
    cards.forEach((c, k) => c.style.setProperty('--fit', fits[k].toFixed(3)));
    /* stepped into, the wheel shrinks towards the left edge and the card pushes in by the room that leaves:
       the wheel reaches as far as the tip of its arrow, 0.6R + 84 from the edge, and gives up the rest */
    const REEL_IN = 0.7;
    page.style.setProperty('--reel-in', String(REEL_IN));
    page.style.setProperty('--push', `${(-(1 - REEL_IN) * (0.6 * R + 84)).toFixed(1)}px`);
    cards.forEach(c => c.style.removeProperty('--fit-in'));
    /* how far one topic turns the cards: far enough that the card before and the card after are wholly off the
       window. A card then leaves by swinging out of sight, in view the whole way, and never has to be faded */
    const D = left + w / 2 - cx;
    let deg = 36;
    for (; deg < 88; deg += 2) {
      const a = deg * Math.PI / 180;
      if (cards.every((c, k) => vh / 2 - D * Math.sin(a) + (W * fits[k] / 2) * Math.sin(a) + (c.offsetHeight * fits[k] / 2) * Math.cos(a) < -24)) break;
    }
    page.style.setProperty('--turn', `${deg}deg`);
  }
  if (stageable) {
    addEventListener('resize', layout);
    if (wide.addEventListener) wide.addEventListener('change', layout);
    if ('ResizeObserver' in window) { const sizes = new ResizeObserver(layout); [...cards, $('[data-hud]')].filter(Boolean).forEach(el => sizes.observe(el)); }
    layout();
  }

  /* turning the wheel one topic: the right stick from anywhere; on the stage also up and down at the wheel,
     and a mouse wheel or trackpad, one topic to a flick */
  const turn = dir => {
    const i = Math.min(cards.length - 1, Math.max(0, Math.max(0, at) + dir));
    if (cards[i] !== Pad.cur()) Pad.focus(cards[i], { dom: true, scroll: true }); else Pad.bump();
  };
  document.addEventListener('pad:topic', e => { if (!page.hidden) turn(e.detail.dir); });
  cards.filter(c => c.hasAttribute('data-intro')).forEach(c => c.addEventListener('click', () => turn(1)));   // the opening section: A rolls on to the first component
  page.addEventListener('pad:dir', e => {
    if (!staged() || !e.target.hasAttribute('data-card')) return;
    e.preventDefault();
    if (e.detail.dy) turn(e.detail.dy); else if (e.detail.dx > 0) e.target.click(); else Pad.bump();   // right steps into the card the arrow points at
  });
  let spun = 0, rest = 0;
  addEventListener('wheel', e => {
    if (!staged() || page.hidden || booting || Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
    const now = performance.now();
    if (now < rest) return;
    spun += e.deltaY;
    if (Math.abs(spun) > 40) { ctl.flick('rs', 0, spun > 0 ? 1 : -1); turn(spun > 0 ? 1 : -1); spun = 0; rest = now + 380; }
  }, { passive: true });

  /* scrolling the page by hand rolls the wheel: the card nearest the middle takes the focus */
  let queued = 0;
  addEventListener('scroll', () => {
    if (queued) return;
    queued = requestAnimationFrame(() => {
      queued = 0;
      const cur = Pad.cur();
      if (page.hidden || performance.now() - Pad.movedAt() < 900 || Pad.typing() || (cur && !cur.hasAttribute('data-card'))) return;
      const mid = innerHeight / 2;
      let best = null, bestGap = Infinity;
      cards.forEach(c => {
        const r = c.getBoundingClientRect();
        const gap = r.top <= mid && r.bottom >= mid ? 0 : Math.min(Math.abs(r.top - mid), Math.abs(r.bottom - mid));
        if (gap < bestGap || (gap === bestGap && c === cur)) { bestGap = gap; best = c; }
      });
      if (best && best !== cur) Pad.focus(best);
    });
  }, { passive: true });

  setCurrent(cards[0]);
  return { page, layFlat, current: () => cards[Math.max(0, at)], settle: () => { if (stageable) { stale = true; layout(); } } };
}
const reels = $$('.page').map(makeReel);
document.body.classList.add('reel-on');

/* ── pages: L and R switch between them ────────────────────────
   Each page keeps its own wheel, its own place on the wheel and its own scroll
   position. The new page comes in from the side you turned towards. */
(() => {
  const pages = reels.map(r => r.page), bar = $('[data-pages]');
  if (pages.length < 2 || !bar) return;
  const scrolls = pages.map(() => 0);
  let at = Math.max(0, pages.findIndex(p => !p.hidden));
  const cap = text => { const k = document.createElement('span'); k.className = 'key'; k.textContent = text; k.setAttribute('aria-hidden', 'true'); return k; };
  const tabs = pages.map((p, i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = p.dataset.name;
    b.addEventListener('click', () => go(i));
    return b;
  });
  bar.append(cap('L1'), ...tabs, cap('R1'));
  const mark = () => tabs.forEach((t, k) => { if (k === at) t.setAttribute('aria-current', 'page'); else t.removeAttribute('aria-current'); });
  function go(i, quiet) {
    i = (i + pages.length) % pages.length;
    if (i === at) return;
    const dir = i > at ? 1 : -1;
    scrolls[at] = scrollY;
    pages.forEach((p, k) => { p.hidden = k !== i; });
    at = i;
    mark();
    const page = pages[i];
    if (!quiet) {
      sfx('page');
      page.style.setProperty('--from', dir);
      page.classList.remove('is-arriving'); void page.offsetWidth; page.classList.add('is-arriving');
    }
    scrollTo({ top: scrolls[i], behavior: 'instant' });
    Pad.refit();
    reels[i].settle();   // set out before it is seen, with nothing moving
    reels[i].layFlat();
    Pad.focus(reels[i].current(), { dom: true, scroll: true });
    history.replaceState(null, '', i ? `#${page.dataset.page}` : location.pathname + location.search);
  }
  document.addEventListener('pad:page', e => go(at + e.detail.dir));
  mark();
  const want = pages.findIndex(p => `#${p.dataset.page}` === location.hash);
  if (want > 0) go(want, true);
})();

/* ── loading: the first thing on landing ───────────────────────
   What the visitor waits on before the content shows. Loading is the whole page's doing, so the page carries
   the ring: a frame just inside the edges of the screen, in the same language as every control. There are
   two kinds, and they take turns, one each time the page is opened or refreshed:
     run    the ring only runs (indeterminate): the page says it is working, not how far along it is
     fill   the ring fills round the screen with a percentage (determinate)
   Either way it turns white (completed), and then the frame opens on the page. The wait is used to show the
   controller and what each button does, so it is unhurried: about four seconds, and the filling kind is
   staged, with one stall. The clock stops there until the name's typeface has arrived (for at most four
   seconds), so the page never opens in the wrong type. Add ?noload to the address to skip it while working,
   or ?load=run or ?load=fill to ask for one kind. */
(() => {
  const boot = $('[data-boot]');
  if (!boot) { booting = false; return; }
  if (/[?&]noload\b/.test(location.search)) { boot.remove(); booting = false; return; }
  const bar = $('[data-boot-bar]', boot), pct = $('[data-boot-pct]', boot), label = $('[data-boot-label]', boot), ring = $('.ring__fill', bar);
  Pad.fit(bar);   // the ring is drawn to the frame's size, as it is for anything that takes the focus

  /* whose turn it is: the other kind from last time. The browser keeps count; where it will not, either may come. */
  const KEY = 'focus-mode:loading';
  let kind = (location.search.match(/[?&]load=(run|fill)\b/) || [])[1];
  try {
    if (!kind) kind = localStorage.getItem(KEY) === 'run' ? 'fill' : 'run';
    localStorage.setItem(KEY, kind);
  } catch (err) { if (!kind) kind = Math.random() < 0.5 ? 'run' : 'fill'; }
  const running = kind === 'run';
  boot.dataset.kind = kind;

  const LEN = reduceMotion ? 1600 : 3900, HOLD = 500, OUT = 520;
  const pace = [[0, 0], [0.22, 0.31], [0.38, 0.36], [0.66, 0.82], [0.8, 0.86], [1, 1]];
  const at = u => { for (let i = 1; i < pace.length; i++) if (u <= pace[i][0]) { const [u0, p0] = pace[i - 1], [u1, p1] = pace[i]; return p0 + (p1 - p0) * ((u - u0) / (u1 - u0)); } return 1; };
  const set = p => {
    const n = Math.round(p * 100);
    bar.style.setProperty('--v', p.toFixed(4));
    ring.style.strokeDasharray = `${(p * 100).toFixed(2)} ${(100 - p * 100).toFixed(2)}`;
    pct.textContent = n;
    bar.setAttribute('aria-valuenow', String(n));
  };
  /* the page arrives with the ring running and no figure. The filling kind takes over from nought at once;
     the running kind leaves it exactly as it is */
  if (!running) { boot.classList.remove('is-waiting'); bar.classList.remove('is-busy'); bar.classList.add('is-filling'); set(0); }
  let t0 = 0, stage = 0, off = null;   // 0 running or filling · 1 done, held a moment · 2 opening · 3 gone
  let type = !(document.fonts && document.fonts.ready), held = 0, last = 0;
  if (!type) { document.fonts.ready.then(() => { type = true; }); setTimeout(() => { type = true; }, 4000); }
  const gone = () => { if (stage === 3) return; stage = 3; booting = false; boot.remove(); if (off) off(); };
  off = Pad.onFrame(t => {
    if (!t0) t0 = last = t;
    /* at the stall, the clock stops for as long as the typeface is still on its way */
    if (stage === 0 && !type && t - t0 - held >= LEN * 0.38) held += t - last;
    last = t;
    const e = t - t0 - held;
    if (stage === 0) {
      const u = Math.min(1, e / LEN);
      if (!running) set(at(u));
      if (u >= 1) {
        boot.classList.add('is-done'); bar.classList.remove('is-busy', 'is-filling'); bar.classList.add('is-done', 'is-flash');
        bar.style.setProperty('--v', '1'); bar.setAttribute('aria-valuenow', '100');
        label.textContent = 'Ready'; stage = 1;
      }
    } else if (stage === 1 && e >= LEN + HOLD) { boot.classList.add('is-out'); booting = false; stage = 2; }
    else if (stage === 2 && e >= LEN + HOLD + OUT) gone();
  });
  setTimeout(gone, LEN + HOLD + OUT + 3000);   // never leave the page covered if frames stop coming
})();

/* ── sound ─────────────────────────────────────────────────────
   Each kind of element has its own sound, made in the browser as it happens, with no audio file, and chosen
   for what the element is. A switch clacks over and a checkbox takes a tick of the pen; a radio pops; a new
   badge rings like a notification and a cleared one is swept away; a stepped slider clicks into each stop,
   while the volume slider plays one steady note that is only louder or quieter, and really does set how
   loud every sound on the page is; undo winds down and redo
   winds up; each accent colour is a different note; the keyboard's keys, space and delete each sound like
   themselves. Under them all the wheel clicks round like a ratchet and A lands with a soft thud.
   A page may not make sound until the visitor has pressed something, so the first
   press unlocks it. M, the Options button on the controller or the speaker at the top turns it off, and
   the choice is remembered. */
(() => {
  const pagesBar = $('[data-pages]');
  if (!(window.AudioContext || window.webkitAudioContext) || !pagesBar) return;
  const KEY = 'focus-mode-sound';
  let want = true;
  try { want = localStorage.getItem(KEY) !== 'off'; } catch (_) {}
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'pages__sound';
  btn.title = 'Sound: M, or the Options button';
  const paint = () => {
    btn.setAttribute('aria-pressed', String(want));
    btn.setAttribute('aria-label', want ? 'Sound is on. Turn it off' : 'Sound is off. Turn it on');
  };
  btn.innerHTML = '<span class="ico"><svg class="morph" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.5l5 4V5.5l-5 4z"/><path class="morph__on is-line" pathLength="1" d="M16 9a4.5 4.5 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/><path class="morph__off is-line" pathLength="1" d="M16.5 9.5l4.5 5M21 9.5l-4.5 5"/></svg></span>';
  paint();
  pagesBar.append(btn);

  /* how loud it all is: the Volume slider sets this, 0 to 1. Loudness is heard in ratios, so the gain follows
     the square of the setting, scaled so the slider's resting 80% is the level the sounds were tuned at */
  let level = 0.8;
  const gainAt = v => v * v * 1.25;
  /*<sound-synth>*/
  function wire(ctx) {
    const out = ctx.createGain(), comp = ctx.createDynamicsCompressor(), echo = ctx.createDelay(1), fb = ctx.createGain(), wet = ctx.createGain();
    out.gain.value = gainAt(level); echo.delayTime.value = 0.19; fb.gain.value = 0.28; wet.gain.value = 0.35;
    echo.connect(fb); fb.connect(echo); echo.connect(wet); wet.connect(out);
    out.connect(comp); comp.connect(ctx.destination);
    const len = Math.floor(ctx.sampleRate * 0.5), noise = ctx.createBuffer(1, len, ctx.sampleRate), d = noise.getChannelData(0);
    let s = 22222;
    for (let i = 0; i < len; i++) { s = (s * 16807) % 2147483647; d[i] = s / 1073741823.5 - 1; }
    return { ctx, out, echo, noise };
  }
  /* two building blocks: a pitched note that dies away (it can glide from one pitch to another), and a burst
     of filtered noise (it can sweep) */
  function tone(bus, t, f0, f1, dur, gain, type, echo) {
    const o = bus.ctx.createOscillator(), g = bus.ctx.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain, t + Math.min(0.008, dur / 4));
    g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
    o.connect(g); g.connect(bus.out);
    if (echo) g.connect(bus.echo);
    o.start(t); o.stop(t + dur + 0.02);
  }
  function hiss(bus, t, kind, f0, f1, q, dur, gain) {
    const src = bus.ctx.createBufferSource(), flt = bus.ctx.createBiquadFilter(), g = bus.ctx.createGain();
    src.buffer = bus.noise;
    flt.type = kind; flt.Q.value = q;
    flt.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) flt.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain, t + Math.min(0.004, dur / 4));
    g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
    src.connect(flt); flt.connect(g); g.connect(bus.out);
    src.start(t, (t * 7.3) % 0.3); src.stop(t + dur + 0.02);
  }
  const click = (bus, t, gain) => hiss(bus, t, 'highpass', 3000, 3000, 0.7, 0.007, gain);
  const PAINT = [523.25, 587.33, 659.25, 783.99];
  /* one sound for each thing an element can do, named for the element or the act */
  const SOUNDS = {
    /* getting about */
    roll(bus, t) { hiss(bus, t, 'highpass', 2400, 2400, 0.7, 0.022, 0.26); tone(bus, t, 210, 150, 0.06, 0.18, 'triangle'); },   // the wheel: a ratchet's click and its small knock
    move(bus, t) { hiss(bus, t, 'bandpass', 3400, 3400, 1.2, 0.014, 0.2); tone(bus, t, 920, 920, 0.02, 0.035); },             // the focus, moving inside a card
    enter(bus, t) { tone(bus, t, 196, 294, 0.11, 0.1); },                                                                      // stepping into a card: a small rise
    back(bus, t) { tone(bus, t, 294, 196, 0.12, 0.1); },                                                                       // and stepping back out: the same, falling
    bump(bus, t) { tone(bus, t, 115, 70, 0.13, 0.28); hiss(bus, t, 'lowpass', 320, 320, 0.5, 0.06, 0.14); },                   // an edge: a dull knock
    page(bus, t) { hiss(bus, t, 'bandpass', 380, 2600, 0.9, 0.3, 0.5); },                                                      // the page turning: air
    press(bus, t) { tone(bus, t, 180, 120, 0.07, 0.11); hiss(bus, t, 'lowpass', 900, 900, 0.5, 0.025, 0.04); },                // A going down, under everything else
    /* choosing */
    choose(bus, t) { tone(bus, t, 740, 740, 0.07, 0.11, 'triangle'); },                                                        // a plain choice: one note
    confirm(bus, t) { tone(bus, t, 660, 660, 0.07, 0.13, 'triangle', true); tone(bus, t + 0.06, 990, 990, 0.16, 0.13, 'triangle', true); },   // the main button: two notes up
    create(bus, t) { [784, 988, 1175].forEach((f, i) => tone(bus, t + i * 0.045, f, f, i === 2 ? 0.16 : 0.05, 0.1, 'triangle', i === 2)); },  // something new: three quick steps up
    seg(bus, t) { hiss(bus, t, 'bandpass', 1800, 1800, 1.4, 0.014, 0.24); tone(bus, t, 440, 440, 0.03, 0.11, 'triangle'); },   // a segment sliding across
    lock(bus, t) { tone(bus, t, 523, 523, 0.14, 0.115, 'sine', true); click(bus, t, 0.12); },
    /* selectors: three different mechanisms, three different sounds */
    switchOn(bus, t) { click(bus, t, 0.12); tone(bus, t, 300, 430, 0.05, 0.15, 'triangle'); click(bus, t + 0.04, 0.16); },      // a switch thrown over: tk-TOCK, rising
    switchOff(bus, t) { click(bus, t, 0.15); tone(bus, t, 430, 280, 0.06, 0.14, 'triangle'); click(bus, t + 0.045, 0.1); },   // and thrown back: falling
    checkOn(bus, t) { hiss(bus, t, 'bandpass', 1500, 5200, 2, 0.07, 0.44); tone(bus, t + 0.05, 1320, 1320, 0.04, 0.05); },      // a box ticked: the pen's upstroke
    checkOff(bus, t) { hiss(bus, t, 'bandpass', 4200, 1200, 2, 0.06, 0.3); },                                                  // and rubbed out: a downstroke
    radio(bus, t) { tone(bus, t, 480, 760, 0.045, 0.17); hiss(bus, t, 'bandpass', 2600, 2600, 1.2, 0.008, 0.08); },            // one of a set: a round pop
    toggleOn(bus, t) { click(bus, t, 0.14); tone(bus, t, 520, 700, 0.05, 0.1, 'triangle'); },                                  // a tool or button left on
    toggleOff(bus, t) { click(bus, t, 0.1); tone(bus, t, 700, 500, 0.05, 0.08, 'triangle'); },
    star(bus, t) { tone(bus, t, 1568, 1568, 0.06, 0.07, 'sine', true); tone(bus, t + 0.05, 2093, 2093, 0.18, 0.07, 'sine', true); },   // a favourite: two bright notes
    unstar(bus, t) { tone(bus, t, 1175, 880, 0.1, 0.1); },
    /* badges and tooltips */
    notify(bus, t) { [[1318.5, 0], [1760, 0.11]].forEach(([f, d]) => { tone(bus, t + d, f, f, 0.3, 0.1, 'sine', true); tone(bus, t + d, f * 2.76, f * 2.76, 0.12, 0.03); }); },   // a badge arriving: a small bell, twice
    clear(bus, t) { hiss(bus, t, 'bandpass', 3200, 700, 1.2, 0.1, 0.22); tone(bus, t, 880, 620, 0.08, 0.04); },                // a badge, a file or a hold cleared: swept away
    tip(bus, t) { tone(bus, t, 700, 1000, 0.035, 0.08); },                                                                     // a tooltip appearing: barely a pop
    /* sliders and rows of choices */
    grab(bus, t) { tone(bus, t, 240, 310, 0.07, 0.12); hiss(bus, t, 'lowpass', 700, 700, 0.6, 0.04, 0.1); },                   // taken hold of
    set(bus, t) { tone(bus, t, 310, 230, 0.08, 0.11); click(bus, t + 0.02, 0.12); },                                           // set down where it now is
    putBack(bus, t) { tone(bus, t, 330, 200, 0.15, 0.1); },                                                                    // put back where it was: a slide
    notch(bus, t) { hiss(bus, t, 'bandpass', 2000, 2000, 1.6, 0.01, 0.4); tone(bus, t, 320, 320, 0.025, 0.14, 'triangle'); },  // a stop on a stepped slider: the same firm click each time
    level(bus, t) { tone(bus, t, 660, 660, 0.1, 0.2, 'sine'); },                                                                // volume: the same note each step, so only its loudness tells you where you are
    /* list */
    drillIn(bus, t) { hiss(bus, t, 'bandpass', 500, 2600, 1, 0.16, 0.3); tone(bus, t, 196, 262, 0.12, 0.06); },                // going a level deeper
    drillOut(bus, t) { hiss(bus, t, 'bandpass', 2600, 500, 1, 0.16, 0.26); tone(bus, t, 262, 196, 0.12, 0.06); },              // and coming back up
    unfold(bus, t) { hiss(bus, t, 'bandpass', 600, 2000, 1.4, 0.09, 0.52); },                                                   // a section opening
    fold(bus, t) { hiss(bus, t, 'bandpass', 2000, 600, 1.4, 0.09, 0.4); },
    /* menus */
    menuOpen(bus, t) { tone(bus, t, 300, 520, 0.07, 0.11); click(bus, t, 0.1); },                                              // a menu popping open
    menuClose(bus, t) { tone(bus, t, 520, 300, 0.07, 0.1); },
    flyOut(bus, t) { hiss(bus, t, 'bandpass', 900, 3000, 1.2, 0.08, 0.42); },                                                  // a submenu flying out beside its row
    flyIn(bus, t) { hiss(bus, t, 'bandpass', 3000, 900, 1.2, 0.07, 0.3); },
    danger(bus, t) { tone(bus, t, 150, 110, 0.1, 0.18); tone(bus, t + 0.13, 150, 100, 0.14, 0.18); },                          // a row that would delete: two low warnings
    /* toolbar and buttons */
    undo(bus, t) { tone(bus, t, 520, 330, 0.11, 0.12); },                                                                      // undo winds back down
    redo(bus, t) { tone(bus, t, 330, 520, 0.11, 0.12); },                                                                      // redo winds forward
    play(bus, t) { tone(bus, t, 392, 392, 0.05, 0.11, 'triangle'); tone(bus, t + 0.05, 587, 587, 0.12, 0.11, 'triangle'); },
    pause(bus, t) { tone(bus, t, 587, 587, 0.05, 0.09, 'triangle'); tone(bus, t + 0.05, 392, 392, 0.12, 0.09, 'triangle'); },
    skip(bus, t) { tone(bus, t, 700, 1100, 0.045, 0.09); tone(bus, t + 0.06, 900, 1400, 0.05, 0.09); },                        // skip: two quick hops forward
    load(bus, t) { tone(bus, t, 330, 494, 0.18, 0.09, 'sine', true); },                                                        // load: one slow rise
    delete(bus, t) { hiss(bus, t, 'lowpass', 2400, 180, 0.7, 0.26, 0.34); tone(bus, t, 140, 60, 0.22, 0.22); },                 // deleted: it crumples and drops
    /* navigation */
    go(bus, t) { tone(bus, t, 392, 523, 0.09, 0.1); hiss(bus, t, 'bandpass', 1200, 2400, 1, 0.07, 0.1); },                     // arriving at a place
    connect(bus, t) { [660, 880, 1109].forEach((f, i) => tone(bus, t + i * 0.05, f, f, 0.05, 0.09, 'triangle')); },            // Wi-Fi on: three bars rising
    disconnect(bus, t) { tone(bus, t, 880, 880, 0.05, 0.08, 'triangle'); tone(bus, t + 0.06, 587, 587, 0.09, 0.08, 'triangle'); },
    paint(bus, t, v) { const f = PAINT[Math.round(Math.max(0, Math.min(1, v || 0)) * 3)]; tone(bus, t, f * 0.55, f, 0.05, 0.1); tone(bus, t + 0.04, f, f, 0.24, 0.09, 'sine', true); },   // a colour chosen: a drop, one note per colour
    /* text input */
    key(bus, t) { hiss(bus, t, 'bandpass', 2500, 2500, 1.2, 0.011, 0.26); tone(bus, t, 310, 310, 0.022, 0.06, 'triangle'); },  // a key
    space(bus, t) { hiss(bus, t, 'lowpass', 1100, 1100, 0.7, 0.022, 0.2); tone(bus, t, 170, 140, 0.04, 0.13); },               // the space bar: wider, lower
    del(bus, t) { tone(bus, t, 720, 420, 0.045, 0.12, 'triangle'); hiss(bus, t, 'bandpass', 1800, 1800, 1.2, 0.008, 0.12); },  // delete: a tick that falls
    shift(bus, t) { tone(bus, t, 500, 820, 0.05, 0.12, 'triangle'); },
    kbdOpen(bus, t) { hiss(bus, t, 'bandpass', 400, 1800, 1, 0.14, 0.26); tone(bus, t, 147, 196, 0.12, 0.09); },               // the keyboard rising
    kbdClose(bus, t) { hiss(bus, t, 'bandpass', 1800, 400, 1, 0.12, 0.22); tone(bus, t, 196, 147, 0.12, 0.08); },
    send(bus, t) { hiss(bus, t, 'bandpass', 600, 4200, 1, 0.22, 0.34); tone(bus, t, 440, 880, 0.18, 0.08); },                  // a note sent: off it goes
    sent(bus, t) { tone(bus, t, 880, 880, 0.07, 0.1, 'sine', true); tone(bus, t + 0.07, 1320, 1320, 0.24, 0.1, 'sine', true); },   // and delivered
    attach(bus, t) { tone(bus, t, 600, 900, 0.04, 0.09); click(bus, t, 0.1); },
    /* work in progress */
    busy(bus, t) { tone(bus, t, 196, 262, 0.35, 0.1, 'sine', true); },                                                         // something starting to work
    complete(bus, t) { [523.25, 659.25, 783.99].forEach((f, i) => tone(bus, t + i * 0.07, f, f, i === 2 ? 0.34 : 0.1, 0.11, 'sine', true)); },   // and finishing: three notes up
  };
  /*</sound-synth>*/

  const GAP = { roll: 0.02, move: 0.02, notch: 0.02, level: 0.03, key: 0.02, bump: 0.08, press: 0.02, tip: 0.05 };
  let ctx = null, bus = null, pending = null, tried = 0;
  const last = {};
  const live = () => !!ctx && ctx.state === 'running';
  /* the hum of a hold: one note that climbs as the ring fills, and falls away if the hold is let go */
  let hum = null, humGain = null, humEl = null;
  function fillTone(v, el) {
    if (v == null) {
      if (hum && el === humEl) { const t = ctx.currentTime; humGain.gain.cancelScheduledValues(t); humGain.gain.setTargetAtTime(0, t, 0.03); hum.stop(t + 0.25); hum = humGain = humEl = null; }
      return;
    }
    const t = ctx.currentTime, f = 150 * Math.pow(2, v * 1.8);
    if (!hum) {
      hum = ctx.createOscillator(); humGain = ctx.createGain(); humEl = el;
      hum.type = 'triangle'; hum.frequency.value = f; humGain.gain.value = 0;
      hum.connect(humGain); humGain.connect(bus.out);
      hum.start(t); humGain.gain.setTargetAtTime(0.07, t, 0.04);
    }
    if (el === humEl) hum.frequency.setTargetAtTime(f, t, 0.03);
  }
  function play(kind, v, el) {
    if (kind === 'fill') { fillTone(v, el); return; }
    const t = ctx.currentTime;
    if (GAP[kind] && t - (last[kind] === undefined ? -1 : last[kind]) < GAP[kind]) return;
    last[kind] = t;
    if (SOUNDS[kind]) SOUNDS[kind](bus, t, v);
  }
  loud = v => {
    level = clamp(v, 0, 1);
    if (bus) bus.out.gain.setTargetAtTime(gainAt(level), ctx.currentTime, 0.012);
  };
  sfx = (kind, v, el) => {
    if (!want) return;
    if (live()) play(kind, v, el);
    else if (kind !== 'fill') pending = [kind, v, performance.now()];   // the press that unlocks sound is heard as soon as it is allowed
  };
  /* only a press may start sound: a key, a click, a touch, or (where the browser counts it) a controller button */
  function unlock() {
    if (!want || live()) return;
    if (!ctx) { const AC = window.AudioContext || window.webkitAudioContext; ctx = new AC(); bus = wire(ctx); }
    const go = () => { if (live() && pending && performance.now() - pending[2] < 400) play(pending[0], pending[1]); pending = null; };
    const p = ctx.resume();
    if (p && p.then) p.then(go, () => {}); else go();
  }
  function set(v) {
    want = v;
    try { localStorage.setItem(KEY, v ? 'on' : 'off'); } catch (_) {}
    paint();
    if (v) { unlock(); sfx('choose'); }
    else if (ctx) { if (hum) fillTone(null, humEl); if (live()) ctx.suspend(); }
  }
  btn.addEventListener('click', () => set(!want));
  document.addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (/^m$/i.test(e.key) && !Pad.typing()) set(!want); else unlock();
  }, true);
  document.addEventListener('pointerdown', e => { if (!btn.contains(e.target)) unlock(); }, true);
  document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) ctx.suspend(); else if (want) ctx.resume(); });
  let wasOpt = false;
  Pad.onFrame(t => {
    const gp = navigator.getGamepads ? [...navigator.getGamepads()].find(Boolean) : null;
    if (!gp) return;
    const opt = !!(gp.buttons[9] && gp.buttons[9].pressed);
    if (opt && !wasOpt) set(!want);
    wasOpt = opt;
    if (want && !live() && t - tried > 500 && gp.buttons.some(b => b.pressed)) { tried = t; unlock(); }
  });
})();

/* something is always in focus: the first card of the page that is showing */
if (!Pad.cur()) Pad.focus($('.page:not([hidden]) [data-card]') || $('[data-card]'));

/* the page is set out: from here on things may move */
void document.body.offsetWidth;
document.body.classList.remove('is-setting');
})();
