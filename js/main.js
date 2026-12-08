// Moose on the Loose — boot, scaling and the main loop.
(function () {
  const M = window.MOOSE, G = M.Game, I = M.Input, A = M.Audio;
  const screen = document.getElementById('screen');
  const sctx = screen.getContext('2d');
  // the game draws into a 224x288 buffer, which is scaled up crisply to the screen
  const buf = document.createElement('canvas');
  buf.width = G.W; buf.height = G.H;
  const ctx = buf.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  // ---- layout ----
  const stage = document.getElementById('stage');
  function resize() {
    const r = stage.getBoundingClientRect();
    const s = Math.min(r.width / G.W, r.height / G.H);
    const k = s - Math.floor(s) < 0.1 && s >= 1 ? Math.floor(s) : s; // snap to whole-number scaling when close
    const cw = Math.floor(G.W * k), ch = Math.floor(G.H * k);
    const dpr = window.devicePixelRatio || 1;
    screen.style.width = cw + 'px';
    screen.style.height = ch + 'px';
    screen.width = Math.round(cw * dpr);
    screen.height = Math.round(ch * dpr);
    sctx.imageSmoothingEnabled = false;
  }
  window.addEventListener('resize', resize);
  window.addEventListener('orientationchange', () => setTimeout(resize, 200));

  // ---- toolbar / D-pad ----
  const isTouch = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
  const savedPad = localStorage.getItem('moose.dpad');
  const padOn = savedPad === null ? isTouch : savedPad === '1';
  document.body.classList.toggle('dpad-on', padOn);
  I.bindDpad(document.getElementById('dpad'));

  const bPause = document.getElementById('btn-pause');
  const bSound = document.getElementById('btn-sound');
  const bPad = document.getElementById('btn-dpad');
  function syncButtons() {
    bSound.classList.toggle('off', A.muted);
    bPad.classList.toggle('off', !document.body.classList.contains('dpad-on'));
  }
  bPause.addEventListener('click', () => togglePause());
  bSound.addEventListener('click', () => { A.unlock(); A.setMuted(!A.muted); syncButtons(); });
  bPad.addEventListener('click', () => {
    const on = !document.body.classList.contains('dpad-on');
    document.body.classList.toggle('dpad-on', on);
    localStorage.setItem('moose.dpad', on ? '1' : '0');
    syncButtons();
    resize();
  });
  syncButtons();

  function togglePause(force) {
    if (G.state === 'title') return;
    G.paused = force !== undefined ? force : !G.paused;
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) togglePause(true); });
  window.addEventListener('blur', () => togglePause(true));

  I.onFirstGesture = () => A.unlock();

  // ---- main loop: fixed 60 Hz simulation, render every display frame ----
  const STEP = 1000 / 60;
  let last = performance.now(), acc = 0;
  function frame(now) {
    acc += Math.min(now - last, 100);
    last = now;
    I.pollGamepads();
    if (I.take('mute')) { A.setMuted(!A.muted); syncButtons(); }
    if (I.take('pause')) togglePause();
    if (G.paused) {
      if (I.take('tap') || I.take('start')) togglePause(false);
      acc = 0;
    } else {
      while (acc >= STEP) { G.update(); acc -= STEP; }
    }
    G.render(ctx);
    sctx.imageSmoothingEnabled = false;
    sctx.drawImage(buf, 0, 0, screen.width, screen.height);
    requestAnimationFrame(frame);
  }
  resize();
  requestAnimationFrame(frame);

  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  }
})();
