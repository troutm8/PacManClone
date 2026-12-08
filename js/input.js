// Moose on the Loose — keyboard, swipe, on-screen D-pad and gamepad input.
(function () {
  const M = (window.MOOSE = window.MOOSE || {});
  const D = {
    UP: { x: 0, y: -1, name: 'UP' }, DOWN: { x: 0, y: 1, name: 'DOWN' },
    LEFT: { x: -1, y: 0, name: 'LEFT' }, RIGHT: { x: 1, y: 0, name: 'RIGHT' },
    NONE: { x: 0, y: 0, name: 'NONE' },
  };
  M.DIR = D;

  const I = {
    dir: null,          // last requested direction (sticky, like holding a joystick)
    pressed: new Set(), // one-shot actions: 'start', 'pause', 'mute'
    onFirstGesture: null,
  };
  function act(a) { I.pressed.add(a); }
  I.take = function (a) { const has = I.pressed.has(a); I.pressed.delete(a); return has; };
  I.clear = function () { I.dir = null; I.pressed.clear(); };

  function gesture() { if (I.onFirstGesture) I.onFirstGesture(); }

  // ---- keyboard ----
  const KEYS = {
    ArrowUp: D.UP, KeyW: D.UP, ArrowDown: D.DOWN, KeyS: D.DOWN,
    ArrowLeft: D.LEFT, KeyA: D.LEFT, ArrowRight: D.RIGHT, KeyD: D.RIGHT,
  };
  window.addEventListener('keydown', (e) => {
    gesture();
    if (KEYS[e.code]) { I.dir = KEYS[e.code]; e.preventDefault(); act('any'); return; }
    if (e.code === 'Enter' || e.code === 'Space') { act('start'); e.preventDefault(); }
    if (e.code === 'KeyP' || e.code === 'Escape') act('pause');
    if (e.code === 'KeyM') act('mute');
  });

  // ---- swipe (anywhere outside buttons) ----
  let sx = 0, sy = 0, tracking = false, swiped = false;
  const SWIPE = 14; // CSS pixels
  function isUI(t) { return t && t.closest && t.closest('button, .ui'); }
  document.addEventListener('touchstart', (e) => {
    gesture();
    if (isUI(e.target)) return;
    const t = e.changedTouches[0];
    sx = t.clientX; sy = t.clientY; tracking = true; swiped = false;
    e.preventDefault();
  }, { passive: false });
  document.addEventListener('touchmove', (e) => {
    if (isUI(e.target)) return;
    e.preventDefault();
    if (!tracking) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - sx, dy = t.clientY - sy;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < SWIPE) return;
    I.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? D.RIGHT : D.LEFT) : (dy > 0 ? D.DOWN : D.UP);
    act('any');
    swiped = true;
    // re-anchor so a single continuous drag can steer several turns
    sx = t.clientX; sy = t.clientY;
  }, { passive: false });
  document.addEventListener('touchend', (e) => {
    if (isUI(e.target)) return;
    if (tracking && !swiped) act('tap');
    tracking = false;
    e.preventDefault();
  }, { passive: false });
  document.addEventListener('mousedown', (e) => { gesture(); if (!isUI(e.target)) act('tap'); });
  // stop iOS pinch / double-tap zoom
  document.addEventListener('gesturestart', (e) => e.preventDefault());
  document.addEventListener('dblclick', (e) => e.preventDefault());

  // ---- on-screen D-pad ----
  I.bindDpad = function (root) {
    root.querySelectorAll('[data-dir]').forEach((b) => {
      const press = (e) => { e.preventDefault(); gesture(); I.dir = D[b.dataset.dir]; act('any'); b.classList.add('down'); };
      const release = () => b.classList.remove('down');
      b.addEventListener('pointerdown', press);
      b.addEventListener('pointerup', release);
      b.addEventListener('pointerleave', release);
      b.addEventListener('pointercancel', release);
      // sliding a thumb across the pad switches direction
      b.addEventListener('pointerenter', (e) => { if (e.pointerType === 'touch' && e.buttons) press(e); });
    });
    // let a thumb slide between D-pad arms
    root.addEventListener('touchmove', (e) => {
      const t = e.changedTouches[0];
      const el = document.elementFromPoint(t.clientX, t.clientY);
      const b = el && el.closest('[data-dir]');
      if (b) I.dir = D[b.dataset.dir];
      e.preventDefault();
    }, { passive: false });
  };

  // ---- gamepad (polled each frame) ----
  const padPrev = {};
  I.pollGamepads = function () {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    for (const p of pads) {
      if (!p) continue;
      const b = (i) => p.buttons[i] && p.buttons[i].pressed;
      const ax = p.axes[0] || 0, ay = p.axes[1] || 0;
      if (b(12) || ay < -0.5) I.dir = D.UP;
      else if (b(13) || ay > 0.5) I.dir = D.DOWN;
      else if (b(14) || ax < -0.5) I.dir = D.LEFT;
      else if (b(15) || ax > 0.5) I.dir = D.RIGHT;
      const prev = padPrev[p.index] || {};
      const now = { start: b(9) || b(0), pause: b(8) };
      if (now.start && !prev.start) act('start');
      if (now.pause && !prev.pause) act('pause');
      padPrev[p.index] = now;
    }
  };

  M.Input = I;
})();
