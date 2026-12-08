// Moose on the Loose — synthesized sound effects and music (Web Audio, no files).
(function () {
  const M = (window.MOOSE = window.MOOSE || {});
  const NOTE = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };
  function freq(n) {
    const m = /^([A-G]#?)(\d)$/.exec(n);
    return 440 * Math.pow(2, (NOTE[m[1]] + (Number(m[2]) + 1) * 12 - 69) / 12);
  }

  const A = {
    ctx: null, master: null, noiseBuf: null,
    muted: localStorage.getItem('moose.muted') === '1',
    munchFlip: 0, loopClock: 0,
  };

  A.unlock = function () {
    if (!A.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      A.ctx = new AC();
      A.master = A.ctx.createGain();
      A.master.gain.value = A.muted ? 0 : 0.5;
      A.master.connect(A.ctx.destination);
      const len = A.ctx.sampleRate * 0.5;
      A.noiseBuf = A.ctx.createBuffer(1, len, A.ctx.sampleRate);
      const d = A.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    if (A.ctx.state === 'suspended') A.ctx.resume();
    // iOS: play a silent buffer inside the gesture to fully unlock
    const b = A.ctx.createBufferSource();
    b.buffer = A.ctx.createBuffer(1, 1, 22050);
    b.connect(A.master); b.start(0);
  };

  A.setMuted = function (m) {
    A.muted = m;
    localStorage.setItem('moose.muted', m ? '1' : '0');
    if (A.master) A.master.gain.setTargetAtTime(m ? 0 : 0.5, A.ctx.currentTime, 0.02);
  };

  function ready() { return A.ctx && A.ctx.state === 'running' && !A.muted; }

  function tone(f, t, dur, type, vol, f2) {
    const c = A.ctx;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type || 'square';
    o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol || 0.15, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(A.master);
    o.start(t); o.stop(t + dur + 0.02);
  }
  function noise(t, dur, fc, vol, q) {
    const c = A.ctx;
    const s = c.createBufferSource(); s.buffer = A.noiseBuf;
    const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = fc; f.Q.value = q || 2;
    const g = c.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(A.master);
    s.start(t, Math.random() * 0.3); s.stop(t + dur + 0.02);
  }

  function playSong(mel, bass, step, vol) {
    const t0 = A.ctx.currentTime + 0.05;
    let t = t0;
    for (const [n, len] of mel) {
      if (n) { tone(freq(n), t, step * len * 0.92, 'square', vol || 0.07); tone(freq(n) * 2, t, step * 0.5, 'triangle', 0.02); }
      t += step * len;
    }
    t = t0;
    for (const [n, len] of bass) {
      if (n) tone(freq(n), t, step * len * 0.8, 'triangle', 0.16);
      t += step * len;
    }
    return t - t0;
  }

  const SONGS = {
    start: {
      step: 0.13,
      mel: [['G4',1],['B4',1],['D5',1],['G5',2],['E5',1],['D5',2],
            ['C5',1],['E5',1],['D5',1],['B4',1],['A4',2],['G4',2],
            ['B4',1],['D5',1],['G5',1],['D5',1],['E5',1],['C5',1],['A4',1],['F#4',1],
            ['G4',2],['D5',1],['G5',3]],
      bass: [['G2',2],['D3',2],['G2',2],['D3',2],['C3',2],['G2',2],['D3',2],['D2',2],
             ['G2',2],['D3',2],['C3',2],['D3',2],['G2',2],['D3',1],['G2',3]],
    },
    inter: {
      step: 0.14,
      mel: [['E5',1],['G5',1],['E5',1],['C5',1],['D5',2],['G4',2],['E5',1],['G5',1],['A5',1],['G5',1],['E5',2],[null,2],
            ['F5',1],['E5',1],['D5',1],['C5',1],['D5',1],['E5',1],['C5',2],['G4',1],['A4',1],['C5',2],[null,2],
            ['E5',1],['G5',1],['E5',1],['C5',1],['D5',2],['G4',2],['A4',1],['C5',1],['D5',1],['E5',1],['C5',4]],
      bass: [['C3',2],['G2',2],['G2',2],['G2',2],['C3',2],['G2',2],['C3',2],['G2',2],
             ['F2',2],['F2',2],['C3',2],['C3',2],['F2',2],['G2',2],['C3',2],['G2',2],
             ['C3',2],['G2',2],['G2',2],['G2',2],['F2',2],['G2',2],['C3',4]],
    },
  };

  // Returns duration in seconds (or the nominal duration if silent).
  A.song = function (name) {
    const s = SONGS[name];
    const len = s.mel.reduce((a, n) => a + n[1], 0) * s.step;
    if (ready()) playSong(s.mel, s.bass, s.step);
    return len;
  };

  A.play = function (name) {
    if (!ready()) return;
    const t = A.ctx.currentTime + 0.005;
    switch (name) {
      case 'munch': { // crunchy leaf chomp, alternating pitch
        A.munchFlip ^= 1;
        noise(t, 0.05, A.munchFlip ? 2400 : 1600, 0.35, 1.5);
        tone(A.munchFlip ? 330 : 260, t, 0.05, 'square', 0.05, A.munchFlip ? 200 : 160);
        break;
      }
      case 'salad':
        [523, 659, 784, 1047].forEach((f, i) => tone(f, t + i * 0.04, 0.08, 'square', 0.08));
        noise(t, 0.15, 3000, 0.3, 1);
        break;
      case 'toss': // antler toss: whoosh up + boing
        tone(160, t, 0.3, 'square', 0.12, 1400);
        tone(900, t + 0.12, 0.25, 'triangle', 0.12, 300);
        noise(t, 0.2, 1200, 0.25, 0.8);
        break;
      case 'bonus':
        [784, 988, 1175, 1568].forEach((f, i) => tone(f, t + i * 0.05, 0.12, 'triangle', 0.15));
        break;
      case 'extra':
        for (let i = 0; i < 6; i++) tone(i % 2 ? 1568 : 1319, t + i * 0.09, 0.12, 'square', 0.07);
        break;
      case 'death': // a sad, wobbly moose call that sinks away
        {
          const c = A.ctx, o = c.createOscillator(), g = c.createGain(), lfo = c.createOscillator(), lg = c.createGain();
          o.type = 'sawtooth';
          o.frequency.setValueAtTime(420, t);
          o.frequency.exponentialRampToValueAtTime(70, t + 1.3);
          lfo.frequency.value = 9; lg.gain.value = 18;
          lfo.connect(lg); lg.connect(o.frequency);
          const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1200;
          g.gain.setValueAtTime(0.0001, t);
          g.gain.exponentialRampToValueAtTime(0.18, t + 0.05);
          g.gain.setValueAtTime(0.18, t + 1.0);
          g.gain.exponentialRampToValueAtTime(0.0001, t + 1.4);
          o.connect(f); f.connect(g); g.connect(A.master);
          o.start(t); lfo.start(t); o.stop(t + 1.45); lfo.stop(t + 1.45);
          tone(200, t + 1.5, 0.08, 'square', 0.12, 120);
          tone(200, t + 1.65, 0.08, 'square', 0.12, 120);
        }
        break;
      case 'trip':
        tone(600, t, 0.4, 'triangle', 0.15, 120);
        noise(t + 0.35, 0.15, 400, 0.5, 1);
        break;
    }
  };

  // Called once per frame (60 Hz) with what is happening, to drive background loops.
  // s = { ambient:bool, fright:bool, returning:bool, progress:0..1 }
  A.tick = function (s) {
    if (!ready()) return;
    A.loopClock++;
    const t = A.ctx.currentTime + 0.01;
    if (s.returning) {
      if (A.loopClock % 6 === 0) tone(1200 + (A.loopClock % 24) * 40, t, 0.05, 'square', 0.04, 600);
    } else if (s.fright) {
      if (A.loopClock % 10 === 0) tone(A.loopClock % 20 ? 196 : 247, t, 0.12, 'square', 0.05, A.loopClock % 20 ? 330 : 392);
    } else if (s.ambient) {
      // forest "heartbeat" that quickens as the twigs run out
      const period = Math.round(34 - 18 * s.progress);
      const ph = A.loopClock % period;
      if (ph === 0) tone(98 + 40 * s.progress, t, 0.12, 'triangle', 0.13, 70);
      else if (ph === 8) tone(82 + 40 * s.progress, t, 0.1, 'triangle', 0.09, 60);
    }
  };

  M.Audio = A;
})();
