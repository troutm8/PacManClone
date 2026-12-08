// Moose on the Loose — game rules, AI and screens.
(function () {
  const M = window.MOOSE;
  const D = M.DIR;
  const A = M.Audio;
  const I = M.Input;

  const COLS = 28, ROWS = 31, MY = 24; // maze is drawn 24px (3 rows) below the top of the screen
  const W = 224, H = 288;
  const BASE = 1.25;                    // pixels per frame at "100%" speed
  const DIRS = [D.UP, D.LEFT, D.DOWN, D.RIGHT]; // tie-break order for chaser decisions
  const DEN_X = 112, DEN_Y = 116, DOOR_Y = 92;
  const BONUS_Y = 17 * 8 + 4;
  const EXTRA_LIFE = 10000;
  const INTERMISSION_AFTER = (lv) => lv === 2 || lv === 5 || (lv >= 9 && (lv - 9) % 4 === 0);

  const opposite = (d) => (d === D.UP ? D.DOWN : d === D.DOWN ? D.UP : d === D.LEFT ? D.RIGHT : d === D.RIGHT ? D.LEFT : D.NONE);
  const mod = (a, n) => ((a % n) + n) % n;
  const sign = (v) => (v > 0 ? 1 : v < 0 ? -1 : 0);

  const BONUS = [['apple', 100], ['berries', 300], ['mushroom', 500], ['bark', 700], ['lily', 1000], ['pinecone', 2000], ['salt', 3000], ['antler', 5000]];

  function levelSpec(level) {
    const i = Math.min(level, 21) - 1;
    const fright = [6, 5, 4, 3, 2, 5, 2, 2, 1, 5, 2, 1, 1, 3, 1, 1, 0, 1, 0, 0, 0][i];
    const elroy = [20, 30, 40, 40, 40, 50, 50, 50, 60, 60, 60, 80, 80, 80, 100, 100, 100, 100, 120, 120, 120][i];
    let s;
    if (level === 1) s = { p: 0.8, pf: 0.9, g: 0.75, gf: 0.5, gt: 0.4, e1: 0.8, e2: 0.85 };
    else if (level <= 4) s = { p: 0.9, pf: 0.95, g: 0.85, gf: 0.55, gt: 0.45, e1: 0.9, e2: 0.95 };
    else if (level <= 20) s = { p: 1, pf: 1, g: 0.95, gf: 0.6, gt: 0.5, e1: 1, e2: 1.05 };
    else s = { p: 0.9, pf: 0.9, g: 0.95, gf: 0.6, gt: 0.5, e1: 1, e2: 1.05 };
    const modes = level === 1 ? [7, 20, 7, 20, 5, 20, 5, Infinity]
      : level <= 4 ? [7, 20, 7, 20, 5, 1033, 1 / 60, Infinity]
        : [5, 20, 5, 20, 5, 1037, 1 / 60, Infinity];
    const bonus = BONUS[[0, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7][Math.min(level, 13) - 1]];
    const dotLimits = level === 1 ? [0, 0, 30, 60] : level === 2 ? [0, 0, 0, 50] : [0, 0, 0, 0];
    return Object.assign(s, { fright, flashes: fright <= 1 ? 3 : 5, elroy, modes, bonus, dotLimits, idleRelease: level < 5 ? 240 : 180 });
  }
  const mazeIndexFor = (level) => (level <= 2 ? 0 : level <= 5 ? 1 : level <= 9 ? 2 : Math.floor((level - 10) / 4) % 3);

  const G = (M.Game = {
    state: 'title', t: 0, paused: false,
    score: 0, hi: Number(localStorage.getItem('moose.hi') || 0), lives: 3, level: 1,
    popups: [], itemsHistory: [],
  });
  const mazeArtCache = {};

  // ---------- level / actors ----------
  function loadLevel() {
    G.S = levelSpec(G.level);
    G.maze = M.MAZES[mazeIndexFor(G.level)];
    G.grid = M.buildGrid(G.maze);
    G.theme = M.THEMES[G.maze.name];
    if (!mazeArtCache[G.maze.name]) mazeArtCache[G.maze.name] = M.renderMaze(G.grid, G.theme);
    G.art = mazeArtCache[G.maze.name];
    G.dots = new Uint8Array(COLS * ROWS);
    G.dotsTotal = 0;
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const ch = G.grid[r][c];
      if (ch === '.') { G.dots[r * COLS + c] = 1; G.dotsTotal++; }
      if (ch === 'o') { G.dots[r * COLS + c] = 2; G.dotsTotal++; }
    }
    G.dotsEaten = 0;
    // slow "tunnel" tiles: open tiles in an edge-to-edge row that are walled above and below
    G.tunnel = new Uint8Array(COLS * ROWS);
    for (let r = 0; r < ROWS; r++) {
      if (G.grid[r][0] === '#' || G.grid[r][COLS - 1] === '#') continue;
      for (let c = 0; c < COLS && G.grid[r][c] !== '#' && wall(c, r - 1) && wall(c, r + 1); c++) G.tunnel[r * COLS + c] = 1;
      for (let c = COLS - 1; c >= 0 && G.grid[r][c] !== '#' && wall(c, r - 1) && wall(c, r + 1); c--) G.tunnel[r * COLS + c] = 1;
    }
    G.diedThisLevel = false;
    G.globalMode = false;
    G.itemsHistory.push(G.S.bonus[0]);
    if (G.itemsHistory.length > 7) G.itemsHistory.shift();
  }

  function tileChar(c, r) {
    if (r < 0 || r >= ROWS) return '#';
    return G.grid[r][mod(c, COLS)];
  }
  function wall(c, r) { const ch = tileChar(c, r); return ch === '#' || ch === '=' || ch === '-'; }

  function resetActors() {
    G.player = { x: 112, y: G.maze.playerRow * 8 + 4, dir: D.LEFT, face: D.LEFT, budget: 0, stall: 0, anim: 0, moving: false };
    const homes = [[112, DOOR_Y, 'active', D.LEFT], [112, DEN_Y, 'home', D.DOWN], [96, DEN_Y, 'home', D.UP], [128, DEN_Y, 'home', D.UP]];
    const scatter = [[25, -3], [2, -3], [27, ROWS + 1], [0, ROWS + 1]];
    G.chasers = homes.map(([x, y, state, dir], id) => ({
      id, x, y, state, dir, fright: false, budget: 0, dotCount: G.chasers ? G.chasers[id].dotCount : 0, scatter: scatter[id],
    }));
    G.modeIdx = 0; G.modeTime = 0; G.frightTimer = 0; G.combo = 0;
    G.bonus = null; G.noDotTimer = 0; G.freeze = 0; G.hideId = -1; G.hidePlayer = false;
    G.popups = G.popups.filter((p) => p.keep);
    I.dir = null;
  }

  function newGame() {
    G.score = 0; G.lives = 3; G.level = 1; G.extraGiven = false; G.itemsHistory = []; G.chasers = null;
    G.level = G.startLevel;
    loadLevel();
    resetActors();
    const len = A.song('start');
    setState('ready', Math.round(len * 60) + 30);
    G.firstReady = true;
  }

  // ?level=N in the page URL starts a new game at that level (handy for testing the seasons)
  G.startLevel = Math.max(1, parseInt(new URLSearchParams(location.search).get('level'), 10) || 1);

  function nextLevel() {
    G.level++;
    loadLevel();
    G.chasers = null;
    resetActors();
    setState('ready', 120);
  }

  function setState(s, timer) { G.state = s; G.timer = timer || 0; G.t = 0; }

  function addScore(n) {
    G.score += n;
    if (!G.extraGiven && G.score >= EXTRA_LIFE) { G.extraGiven = true; G.lives++; A.play('extra'); }
    if (G.score > G.hi) { G.hi = G.score; }
  }
  function saveHi() { localStorage.setItem('moose.hi', String(G.hi)); }

  // ---------- player ----------
  function playerSpeed() { return BASE * (G.frightTimer > 0 ? G.S.pf : G.S.p); }

  function stepPlayer(p) {
    const cx = mod(p.x, 8), cy = mod(p.y, 8);
    const col = Math.floor(p.x / 8), row = Math.floor(p.y / 8);
    const want = p.want;
    if (want && want !== p.dir) {
      if (want === opposite(p.dir)) p.dir = want;
      else if (!wall(col + want.x, row + want.y)) p.dir = want; // pre-turn / post-turn cornering
    }
    if (p.dir === D.NONE) return false;
    const atCenter = p.dir.x !== 0 ? cx === 4 : cy === 4;
    if (atCenter && wall(col + p.dir.x, row + p.dir.y)) return false;
    p.x += p.dir.x; p.y += p.dir.y;
    if (p.dir.x !== 0) p.y += sign(4 - cy); else p.x += sign(4 - cx);
    p.x = mod(p.x, W);
    p.face = p.dir;
    return true;
  }

  function updatePlayer() {
    const p = G.player;
    p.want = I.dir;
    p.moving = false;
    if (p.stall > 0) { p.stall--; return; }
    p.budget += playerSpeed();
    while (p.budget >= 1) {
      p.budget -= 1;
      if (!stepPlayer(p)) { p.budget = 0; break; }
      p.moving = true;
    }
    if (p.moving) p.anim++;
    // eat whatever is on the tile
    const col = mod(Math.floor(p.x / 8), COLS), row = Math.floor(p.y / 8);
    const k = row * COLS + col;
    const d = G.dots[k];
    if (d) {
      G.dots[k] = 0;
      G.dotsEaten++;
      G.noDotTimer = 0;
      if (d === 1) { addScore(10); p.stall = 1; A.play('munch'); }
      else { addScore(50); p.stall = 3; A.play('salad'); startFright(); }
      onDotEaten();
    }
    if (G.bonus && row === 17 && Math.abs(p.x - DEN_X) <= 6) {
      addScore(G.bonus.points);
      G.popups.push({ x: DEN_X, y: BONUS_Y, text: String(G.bonus.points), color: '#ff9ad8', t: 120 });
      G.bonus = null;
      A.play('bonus');
    }
  }

  function onDotEaten() {
    if (G.dotsEaten === 70 || G.dotsEaten === 170) {
      G.bonus = { kind: G.S.bonus[0], points: G.S.bonus[1], t: Math.round((9 + Math.random()) * 60) };
    }
    if (G.globalMode) {
      G.globalDots++;
      const ch = G.chasers;
      if (G.globalDots === 7 && ch[1].state === 'home') release(ch[1]);
      if (G.globalDots === 17 && ch[2].state === 'home') release(ch[2]);
      if (G.globalDots === 32 && ch[3].state === 'home') { release(ch[3]); G.globalMode = false; }
    } else {
      const g = preferredHome();
      if (g) g.dotCount++;
    }
    if (G.dotsEaten === G.dotsTotal) {
      setState('levelDone');
      G.frightTimer = 0;
    }
  }

  function startFright() {
    G.frightTimer = G.S.fright * 60;
    G.combo = 0;
    for (const g of G.chasers) {
      if (g.state === 'tossed' || g.state === 'entering') continue;
      if (G.S.fright > 0) g.fright = true;
      if (g.state === 'active') g.dir = opposite(g.dir);
    }
  }

  // ---------- chasers ----------
  function preferredHome() {
    for (const id of [1, 2, 3]) if (G.chasers[id].state === 'home') return G.chasers[id];
    return null;
  }
  function release(g) { g.state = 'leaving'; }

  function elroyLevel() {
    if (G.diedThisLevel && G.chasers[3].state === 'home') return 0;
    const left = G.dotsTotal - G.dotsEaten;
    return left <= G.S.elroy / 2 ? 2 : left <= G.S.elroy ? 1 : 0;
  }

  function chaserSpeed(g) {
    if (g.state === 'tossed' || g.state === 'entering') return 2;
    if (g.state === 'home' || g.state === 'leaving') return BASE * 0.5;
    const col = mod(Math.floor(g.x / 8), COLS), row = Math.floor(g.y / 8);
    if (G.tunnel[row * COLS + col]) return BASE * G.S.gt;
    if (g.fright) return BASE * G.S.gf;
    if (g.id === 0) { const e = elroyLevel(); if (e) return BASE * (e === 2 ? G.S.e2 : G.S.e1); }
    return BASE * G.S.g;
  }

  function scatterMode() { return G.modeIdx % 2 === 0; }

  function targetFor(g) {
    if (g.state === 'tossed') return [13, 11];
    const p = G.player;
    const pc = mod(Math.floor(p.x / 8), COLS), pr = Math.floor(p.y / 8);
    const pd = p.face;
    const chase = !scatterMode() || (g.id === 0 && elroyLevel() > 0);
    if (!chase) return g.scatter;
    switch (g.id) {
      case 0: return [pc, pr]; // Bruno the grizzly: straight at you
      case 1: { // Lupa: cuts you off, aiming 4 tiles ahead
        let tx = pc + pd.x * 4, ty = pr + pd.y * 4;
        if (pd === D.UP) tx -= 4;
        return [tx, ty];
      }
      case 2: { // Rusty: pincers with Bruno
        let ax = pc + pd.x * 2, ay = pr + pd.y * 2;
        if (pd === D.UP) ax -= 2;
        const b = G.chasers[0];
        const bc = Math.floor(b.x / 8), br = Math.floor(b.y / 8);
        return [ax * 2 - bc, ay * 2 - br];
      }
      default: { // Bramble: chases from afar, wanders off up close
        const gc = Math.floor(g.x / 8), gr = Math.floor(g.y / 8);
        const d2 = (gc - pc) ** 2 + (gr - pr) ** 2;
        return d2 > 64 ? [pc, pr] : g.scatter;
      }
    }
  }

  function chooseDir(g, col, row) {
    const back = opposite(g.dir);
    const opts = DIRS.filter((d) => d !== back && !wall(col + d.x, row + d.y));
    if (!opts.length) return back;
    if (g.fright && g.state === 'active') return opts[Math.floor(Math.random() * opts.length)];
    const [tx, ty] = targetFor(g);
    let best = opts[0], bestD = Infinity;
    for (const d of opts) {
      const dd = (col + d.x - tx) ** 2 + (row + d.y - ty) ** 2;
      if (dd < bestD) { bestD = dd; best = d; }
    }
    return best;
  }

  function stepChaser(g) {
    switch (g.state) {
      case 'home':
        g.y += g.dir.y;
        if (g.y <= DEN_Y - 4) g.dir = D.DOWN;
        if (g.y >= DEN_Y + 4) g.dir = D.UP;
        return;
      case 'leaving':
        if (g.x !== DEN_X) {
          if (g.y !== DEN_Y) { g.dir = g.y < DEN_Y ? D.DOWN : D.UP; g.y += g.dir.y; }
          else { g.dir = g.x < DEN_X ? D.RIGHT : D.LEFT; g.x += g.dir.x; }
        } else {
          g.dir = D.UP; g.y--;
          if (g.y <= DOOR_Y) { g.y = DOOR_Y; g.state = 'active'; g.dir = D.LEFT; g.budget = 0; }
        }
        return;
      case 'entering':
        if (g.x !== DEN_X) { g.dir = g.x < DEN_X ? D.RIGHT : D.LEFT; g.x += g.dir.x; }
        else {
          g.dir = D.DOWN; g.y++;
          if (g.y >= DEN_Y) { g.y = DEN_Y; g.state = 'leaving'; g.fright = false; }
        }
        return;
    }
    // active or tossed: travel the maze, deciding at tile centers
    if (mod(g.x, 8) === 4 && mod(g.y, 8) === 4) {
      const col = mod(Math.floor(g.x / 8), COLS), row = Math.floor(g.y / 8);
      if (g.state === 'tossed' && row === 11 && (col === 13 || col === 14)) { g.state = 'entering'; return; }
      g.dir = chooseDir(g, col, row);
    }
    g.x = mod(g.x + g.dir.x, W);
    g.y += g.dir.y;
  }

  function updateChasers(onlyReturning) {
    for (const g of G.chasers) {
      if (onlyReturning && g.state !== 'tossed' && g.state !== 'entering') continue;
      if (onlyReturning && g.id === G.hideId) continue;
      g.budget += chaserSpeed(g);
      while (g.budget >= 1) { g.budget -= 1; stepChaser(g); }
    }
  }

  function sameTile(a, b) {
    return mod(Math.floor(a.x / 8), COLS) === mod(Math.floor(b.x / 8), COLS) && Math.floor(a.y / 8) === Math.floor(b.y / 8);
  }

  function checkCollisions() {
    const p = G.player;
    for (const g of G.chasers) {
      if (g.state !== 'active' || !sameTile(p, g)) continue;
      if (g.fright) {
        const pts = 200 << G.combo;
        G.combo = Math.min(G.combo + 1, 3);
        addScore(pts);
        g.state = 'tossed'; g.fright = false;
        G.popups.push({ x: g.x, y: g.y, text: String(pts), color: '#7ff0ff', t: 60 });
        G.freeze = 60; G.hideId = g.id; G.hidePlayer = true;
        A.play('toss');
        return;
      } else {
        setState('dying');
        return;
      }
    }
  }

  // ---------- main update ----------
  function updatePlay() {
    if (G.freeze > 0) {
      G.freeze--;
      updateChasers(true);
      if (G.freeze === 0) { G.hideId = -1; G.hidePlayer = false; }
      return;
    }
    // release chasers from the den
    const h = preferredHome();
    if (h && !G.globalMode && h.dotCount >= G.S.dotLimits[h.id]) release(h);
    if (++G.noDotTimer >= G.S.idleRelease) { G.noDotTimer = 0; const g = preferredHome(); if (g) release(g); }

    // scatter / chase schedule (paused while the chasers are scared)
    if (G.frightTimer > 0) {
      if (--G.frightTimer === 0) for (const g of G.chasers) g.fright = false;
    } else if (++G.modeTime >= G.S.modes[G.modeIdx] * 60) {
      G.modeIdx++; G.modeTime = 0;
      for (const g of G.chasers) if (g.state === 'active') g.dir = opposite(g.dir);
    }

    if (G.bonus && --G.bonus.t <= 0) G.bonus = null;

    updatePlayer();
    if (G.state !== 'play') return;
    checkCollisions();
    if (G.state !== 'play' || G.freeze) return;
    updateChasers(false);
    checkCollisions();
  }

  G.update = function () {
    G.t++;
    for (const p of G.popups) p.t--;
    G.popups = G.popups.filter((p) => p.t > 0);
    const tapped = I.take('start') | I.take('tap');
    switch (G.state) {
      case 'title':
        if (tapped) newGame();
        break;
      case 'ready':
        if (G.t >= G.timer) setState('play');
        break;
      case 'play':
        updatePlay();
        break;
      case 'dying':
        if (G.t === 60) A.play('death');
        if (G.t === 180) {
          G.lives--;
          if (G.lives <= 0) { saveHi(); setState('gameover', 240); }
          else {
            resetActors();
            G.diedThisLevel = true;
            G.globalMode = true; G.globalDots = 0;
            setState('ready', 120);
          }
        }
        break;
      case 'levelDone':
        if (G.t === 60 + 12 * 8) {
          saveHi();
          if (INTERMISSION_AFTER(G.level)) { setState('intermission'); G.scene = G.level === 2 || ((G.level - 9) / 4) % 2 === 0 ? 0 : 1; G.sceneLen = startScene(); }
          else nextLevel();
        }
        break;
      case 'intermission':
        if (G.t >= G.sceneLen || tapped) nextLevel();
        break;
      case 'gameover':
        if (G.t >= G.timer || (G.t > 60 && tapped)) setState('title');
        break;
    }
    A.tick({
      ambient: G.state === 'play' && !G.freeze,
      fright: G.state === 'play' && G.frightTimer > 0,
      returning: G.state === 'play' && G.chasers.some((g) => g.state === 'tossed' || g.state === 'entering'),
      progress: G.dotsTotal ? G.dotsEaten / G.dotsTotal : 0,
    });
  };

  function startScene() {
    A.song('inter');
    return G.scene === 0 ? 560 : 470;
  }

  // ---------- rendering ----------
  const txt = M.drawText;

  function drawHud(ctx) {
    txt(ctx, 'SCORE', 8, 0, '#ffffff');
    txt(ctx, String(G.score).padStart(2, '0'), 64, 9, '#ffffff', 'right');
    txt(ctx, 'BEST', 112, 0, '#ffffff', 'center');
    txt(ctx, String(G.hi).padStart(2, '0'), 136, 9, '#ffffff', 'right');
    if (G.state !== 'title') {
      txt(ctx, 'LEVEL', 216, 0, '#ffffff', 'right');
      txt(ctx, String(G.level), 216, 9, '#ffffff', 'right');
    }
  }

  function drawBottom(ctx) {
    const lifeIcons = G.lives - 1;
    for (let i = 0; i < Math.min(lifeIcons, 6); i++) M.blit(ctx, M.sprite('mooseFront0', 'moose', '#120a04'), 18 + i * 17, 280);
    G.itemsHistory.forEach((k, i) => M.drawItem(ctx, k, 208 - (G.itemsHistory.length - 1 - i) * 16, 280));
  }

  function chaserMode(g) {
    if (g.state === 'tossed' || g.state === 'entering') return 'tossed';
    if (g.fright) {
      const flashStart = G.S.flashes * 28;
      if (G.frightTimer < flashStart && Math.floor(G.frightTimer / 14) % 2 === 0) return 'flash';
      return 'scared';
    }
    return 'normal';
  }

  function drawActorWrapped(fn, x) { fn(x); if (x < 16) fn(x + W); if (x > W - 16) fn(x - W); }

  function drawMaze(ctx) {
    const flashing = G.state === 'levelDone' && G.t >= 60 && Math.floor((G.t - 60) / 12) % 2 === 0;
    ctx.drawImage(flashing ? G.art.flash : G.art.normal, 0, 0);
    if (G.state === 'levelDone' && G.t >= 60) return;
    // twigs and Super Salads
    ctx.fillStyle = G.theme.twig;
    const blinkOn = G.state !== 'play' || Math.floor(G.t / 10) % 2 === 0;
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const d = G.dots[r * COLS + c];
      if (d === 1) { ctx.fillRect(c * 8 + 3, r * 8 + 3, 2, 2); }
      else if (d === 2 && blinkOn) { M.drawSalad(ctx, c * 8 + 4, r * 8 + 4); ctx.fillStyle = G.theme.twig; }
    }
  }

  function drawDeath(ctx) {
    const p = G.player;
    const t = G.t - 60;
    if (t < 0) { M.drawMoose(ctx, p.x, p.y, p.face, 0); return; }
    if (t < 80) {
      const cv = M.sprite('mooseFront0', 'moose', '#120a04');
      ctx.save();
      ctx.translate(Math.round(p.x), Math.round(p.y));
      ctx.rotate(t * 0.35);
      const s = Math.max(0.05, 1 - t / 80);
      ctx.scale(s, s);
      ctx.drawImage(cv, -cv.width / 2, -cv.height / 2);
      ctx.restore();
    } else if (t < 110) {
      const k = (t - 80) * 0.6;
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        M.blit(ctx, M.sprite('star', 'star'), p.x + Math.cos(a) * k, p.y + Math.sin(a) * k);
      }
    }
  }

  function drawGame(ctx) {
    ctx.save();
    ctx.translate(0, MY);
    drawMaze(ctx);
    const showActors = !(G.state === 'levelDone' && G.t >= 60);
    if (G.bonus && G.state === 'play') M.drawItem(ctx, G.bonus.kind, DEN_X, BONUS_Y);
    // player
    const p = G.player;
    if (G.state === 'dying') drawDeath(ctx);
    else if (!G.hidePlayer) {
      const frame = G.state === 'play' && p.moving ? (Math.floor(p.anim / 4) % 2) : 0;
      drawActorWrapped((x) => M.drawMoose(ctx, x, p.y, p.face, frame), p.x);
    }
    // chasers
    if (showActors && !(G.state === 'dying' && G.t >= 60)) {
      for (const g of G.chasers.slice().reverse()) {
        if (g.id === G.hideId) continue;
        drawActorWrapped((x) => M.drawChaser(ctx, g.id, x, g.y, g.dir, chaserMode(g), G.t + g.id * 3), g.x);
      }
    }
    // shade the tunnel mouths so actors slip out of sight
    for (let r = 0; r < ROWS; r++) {
      if (G.grid[r][0] === '#' || G.grid[r][COLS - 1] === '#') continue;
      ctx.fillStyle = '#000';
      ctx.fillRect(0, r * 8 - 4, 10, 16);
      ctx.fillRect(W - 10, r * 8 - 4, 10, 16);
    }
    for (const pp of G.popups) txt(ctx, pp.text, pp.x, pp.y - 4, pp.color, 'center');
    if (G.state === 'ready') txt(ctx, 'READY?', 112, BONUS_Y - 4, '#ffe25a', 'center');
    if (G.state === 'gameover') txt(ctx, 'GAME  OVER', 112, BONUS_Y - 4, '#ff4a3a', 'center');
    ctx.restore();
  }

  // ----- title / attract screen -----
  function drawTitle(ctx) {
    const t = G.t;
    // logo
    txt(ctx, 'MOOSE', 112, 30, '#efe0b0', 'center', 2);
    txt(ctx, 'ON THE', 112, 50, '#9ad06a', 'center');
    txt(ctx, 'LOOSE!', 112, 62, '#f2b040', 'center', 2);
    const big = M.sprite('mooseFront' + (Math.floor(t / 20) % 2), 'moose', '#120a04');
    ctx.drawImage(big, 112 - big.width, 84, big.width * 2, big.height * 2);
    // cast
    txt(ctx, 'THE PREDATORS', 112, 128, '#ffffff', 'center');
    M.CHASERS.forEach((c, i) => {
      if (t < 40 + i * 40) return;
      const y = 148 + i * 20;
      M.drawChaser(ctx, i, 36, y, D.RIGHT, 'normal', t);
      txt(ctx, c.kind, 52, y - 7, c.color);
      if (t >= 60 + i * 40) txt(ctx, '"' + c.name + '"', 52, y + 1, c.color);
    });
    if (t >= 220) {
      ctx.fillStyle = '#d9ec7c'; ctx.fillRect(43, 234, 2, 2);
      txt(ctx, '10 PTS  TWIG', 52, 231, '#ffffff');
      M.drawSalad(ctx, 44, 247);
      txt(ctx, '50 PTS  SUPER SALAD', 52, 243, '#ffffff');
    }
    if (Math.floor(t / 30) % 2 === 0) txt(ctx, 'TAP OR PRESS ENTER', 112, 262, '#ffe25a', 'center');
    txt(ctx, 'SWIPE OR ARROW KEYS TO MOVE', 112, 276, '#7a8a9a', 'center');
  }

  // ----- intermissions -----
  function drawIntermission(ctx) {
    const t = G.t;
    const gy = 150;
    ctx.fillStyle = '#0d1a0c';
    ctx.fillRect(0, gy + 12, W, 40);
    ctx.fillStyle = '#2f6e2b';
    for (let x = 0; x < W; x += 6) ctx.fillRect(x + (x % 12 ? 2 : 0), gy + 10, 3, 3);
    const bob = (k) => Math.floor(k / 6) % 2;
    if (G.scene === 0) {
      // A grizzly chases the moose off-screen... then a Super Salad turns the tables.
      if (t < 260) {
        const mx = 240 - t * 1.3, bx = mx + 34 + Math.sin(t / 10) * 2;
        M.drawMoose(ctx, mx, gy, D.LEFT, bob(t));
        M.drawChaser(ctx, 0, bx, gy, D.LEFT, 'normal', t);
      } else if (t < 300) {
        txt(ctx, 'CRUNCH!', 112, gy - 30, '#5fcf4a', 'center');
      } else {
        const k = t - 300;
        const bx = -20 + k * 1.15, mx = bx - 46;
        M.drawChaser(ctx, 0, bx, gy, D.RIGHT, 'scared', t);
        const cv = M.sprite('mooseSide' + bob(t), 'moose', '#120a04');
        ctx.drawImage(cv, Math.round(mx - cv.width), gy + 8 - cv.height * 2, cv.width * 2, cv.height * 2);
      }
    } else {
      // A wolf gives chase but trips over a log.
      const logX = 112;
      ctx.fillStyle = '#8a5a2e'; ctx.fillRect(logX - 6, gy + 3, 12, 6);
      ctx.fillStyle = '#c8955a'; ctx.fillRect(logX + 4, gy + 3, 2, 6);
      const mx = 240 - t * 1.3;
      M.drawMoose(ctx, mx, gy, D.LEFT, bob(t));
      const wx = Math.max(logX + 2, mx + 38);
      if (wx > logX + 2) M.drawChaser(ctx, 1, wx, gy, D.LEFT, 'normal', t);
      else {
        const k = t - Math.ceil((240 + 38 - logX - 2) / 1.3);
        if (k === 1) A.play('trip');
        const tumble = Math.min(k, 40);
        ctx.save();
        ctx.translate(logX - 10 - tumble * 0.6, gy + Math.min(0, -Math.sin(tumble / 40 * Math.PI) * 14) + 2);
        ctx.rotate(Math.min(tumble * 0.2, Math.PI));
        const cv = M.sprite('wolf', 'graywolf', '#101218');
        ctx.drawImage(cv, -cv.width / 2, -cv.height / 2);
        ctx.restore();
        if (k > 40) {
          for (let i = 0; i < 3; i++) {
            const a = t * 0.2 + (i * Math.PI * 2) / 3;
            M.blit(ctx, M.sprite('star', 'star'), logX - 34 + Math.cos(a) * 6, gy - 8 + Math.sin(a) * 2);
          }
          txt(ctx, 'OOPS!', 112, gy - 40, '#ffe25a', 'center');
        }
      }
    }
  }

  G.render = function (ctx) {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, W, H);
    drawHud(ctx);
    if (G.state === 'title') drawTitle(ctx);
    else if (G.state === 'intermission') drawIntermission(ctx);
    else { drawGame(ctx); drawBottom(ctx); }
    if (G.paused) {
      ctx.fillStyle = 'rgba(0,0,0,0.65)';
      ctx.fillRect(0, 0, W, H);
      txt(ctx, 'PAUSED', 112, 130, '#ffe25a', 'center', 2);
      txt(ctx, 'TAP OR PRESS P', 112, 160, '#ffffff', 'center');
    }
  };

  G.W = W; G.H = H;
})();
