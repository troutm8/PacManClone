// Moose on the Loose — pixel-art sprites and maze rendering.
(function () {
  const M = (window.MOOSE = window.MOOSE || {});

  // ---------- Pixel art (each char maps to a palette color; '.' = transparent) ----------
  const ART = {
    mooseSide0: [
      'a..a..a.........',
      'aa.a.aa.........',
      '.aaaaaa.........',
      '..aaaaA.........',
      '...AAbbd........',
      '....bbbbbb......',
      '...bbbbbbbbb....',
      '...bbbbkbbbbb...',
      '...bbbbbbbbbbbl.',
      '...dbbbbbbbbllll',
      '....dbbbbbblllkl',
      '.....dbbb.lllll.',
      '.....ddd...lll..',
      '......dd........',
      '......d.........',
      '................',
    ],
    mooseSide1: [
      'a..a..a.........',
      'aa.a.aa.........',
      '.aaaaaa.........',
      '..aaaaA.........',
      '...AAbbd........',
      '....bbbbbb......',
      '...bbbbbbbbb....',
      '...bbbbkbbbbb...',
      '...bbbbbbbbbbbl.',
      '...dbbbbbbbbllll',
      '....dbbbbbblllkl',
      '.....dbbb.kkk...',
      '.....ddd..llll..',
      '......dd...ll...',
      '......d.........',
      '................',
    ],
    mooseFront0: [
      'a.a.a......a.a.a',
      'aaaaa......aaaaa',
      '.aaaaA....Aaaaa.',
      '...AAAbbbbAAA...',
      '..dd.bbbbbb.dd..',
      '...ddbbbbbbdd...',
      '.....bbbbbb.....',
      '.....bkbbkb.....',
      '.....bbbbbb.....',
      '.....bbbbbb.....',
      '....bllllllb....',
      '....llkllkll....',
      '....llllllll....',
      '.....dlllld.....',
      '......dBBd......',
      '.......dd.......',
    ],
    mooseFront1: [
      'a.a.a......a.a.a',
      'aaaaa......aaaaa',
      '.aaaaA....Aaaaa.',
      '...AAAbbbbAAA...',
      '..dd.bbbbbb.dd..',
      '...ddbbbbbbdd...',
      '.....bbbbbb.....',
      '.....bkbbkb.....',
      '.....bbbbbb.....',
      '.....bbbbbb.....',
      '....bllllllb....',
      '....llkllkll....',
      '....lkkkkkkl....',
      '.....llllll.....',
      '......dBBd......',
      '.......dd.......',
    ],
    mooseBack0: [
      'a.a.a......a.a.a',
      'aaaaa......aaaaa',
      '.aaaaA....Aaaaa.',
      '...AAAbbbbAAA...',
      '..dd.bbbbbb.dd..',
      '...ddbbddbbdd...',
      '.....bbddbb.....',
      '.....bbddbb.....',
      '.....bbddbb.....',
      '.....bbbbbb.....',
      '.....bbbbbb.....',
      '.....dbbbbd.....',
      '......bbbb......',
      '......dddd......',
      '................',
      '................',
    ],
    mooseBack1: [
      '.a.a.a....a.a.a.',
      '.aaaaa....aaaaa.',
      '..aaaaA..Aaaaa..',
      '...AAAbbbbAAA...',
      '..dd.bbbbbb.dd..',
      '...ddbbddbbdd...',
      '.....bbddbb.....',
      '.....bbddbb.....',
      '.....bbddbb.....',
      '.....bbbbbb.....',
      '.....bbbbbb.....',
      '.....dbbbbd.....',
      '......bbbb......',
      '......dddd......',
      '................',
      '................',
    ],
    bear: [
      '................',
      '..dd........dd..',
      '.dbed......debd.',
      '.dbbbbbbbbbbbbd.',
      '..bbbbbbbbbbbb..',
      '.bbbbbbbbbbbbbb.',
      '.bbbbbbbbbbbbbb.',
      '.bbbbbbbbbbbbbb.',
      '.bbbbllllllbbbb.',
      '.bbbbllkkllbbbb.',
      '..bbbllllllbbb..',
      '..bbbbllllbbbb..',
      '...bbbbbbbbbb...',
      '....dbbbbbbd....',
      '................',
      '................',
    ],
    wolf: [
      '................',
      '.d............d.',
      '.dd..........dd.',
      '.dld........dld.',
      '.dlbd......dbld.',
      '.dbbbbbbbbbbbbd.',
      '..bbbbbbbbbbbb..',
      '..bbbbbbbbbbbb..',
      '..blbbbbbbbblb..',
      '..lllbbbbbblll..',
      '...llllkkllll...',
      '....llllllll....',
      '.....llllll.....',
      '......llll......',
      '.......ll.......',
      '................',
    ],
    star: ['..y..', '.yyy.', 'yyyyy', '.yyy.', '.y.y.'],
    salad: [
      '..gyg...',
      '.gyGgyg.',
      'gygGgGyg',
      'GgyrgyGg',
      'gGgygrgG',
      '.GgGyGg.',
      '..GgGg..',
      '........',
    ],
    apple: [
      '......k.....',
      '.....k.gg...',
      '..rrrkrrg...',
      '.rrwrrrrrr..',
      '.rwrrrrrrr..',
      '.rrrrrrrrr..',
      '.rrrrrrrrR..',
      '.rrrrrrrRR..',
      '..rrrrrRR...',
      '...rR.RR....',
    ],
    berries: [
      '.....gg.....',
      '....gg......',
      '..uuu.uuu...',
      '.uwuuuwuuu..',
      '.uuuUuuuuU..',
      '..uUU.uUU...',
      '...uuuu.....',
      '..uwuuuu....',
      '..uuuuuU....',
      '...uUUU.....',
    ],
    mushroom: [
      '....rrrr....',
      '..rrwrrrrr..',
      '.rrrrrrwwrr.',
      'rwwrrrrwwrrr',
      'rrrrrwrrrrrr',
      '.RRRRRRRRRR.',
      '....ssss....',
      '....ssss....',
      '....ssss....',
      '...ssssss...',
    ],
    bark: [
      '...wwwwww...',
      '..wkwwwwkw..',
      '..wwwwkkww..',
      '..wwwwwwww..',
      '..wkkwwwww..',
      '..wwwwwwkw..',
      '..wwwwwwww..',
      '..wwkwwwww..',
      '..wwwwwkkw..',
      '...tttttt...',
    ],
    lily: [
      '.....pp.....',
      '....pyyp....',
      '...pppppp...',
      '..gggppggg..',
      '.gggggggggg.',
      'gggggg.ggggg',
      'gggggg.ggggg',
      '.gggggggggG.',
      '..GgggggGG..',
      '....GGGG....',
    ],
    pinecone: [
      '.....gg.....',
      '....oOOo....',
      '...oOooOo...',
      '...OooOoO...',
      '..oOooOooO..',
      '..OoOooOoO..',
      '...oOooOo...',
      '...OooOoO...',
      '....oOOo....',
      '.....oo.....',
    ],
    salt: [
      '............',
      '............',
      '..wwwwwwww..',
      '.wwwwwwwwws.',
      '.wwwwwwwwss.',
      '.wwswwwwwss.',
      '.wwwwwwswss.',
      '.wwwwwwwwss.',
      '.ssssssssss.',
      '............',
    ],
    antler: [
      '.y.y.y.y....',
      '.yyyyyyy....',
      '..yyyyyy.y..',
      '...yyyyyyy..',
      '.....yyyY...',
      '......yY....',
      '......yY....',
      '.....YYY....',
      '............',
      '............',
    ],
  };

  const PAL = {
    moose: { a: '#efe0b0', A: '#b89c62', b: '#7a4822', d: '#4e2c12', l: '#b98a58', k: '#1a0e06', B: '#4e2c12' },
    grizzly: { b: '#a66a30', d: '#5e3a18', l: '#e2bf8a', e: '#d08a58', k: '#1a0e06' },
    blackbear: { b: '#33302e', d: '#161414', l: '#c9a06c', e: '#7a5a48', k: '#000000' },
    graywolf: { b: '#8f97a6', d: '#4c525e', l: '#e4e8ee', k: '#14161a' },
    redwolf: { b: '#c4642e', d: '#6a2e12', l: '#f3dcb4', k: '#1a0e06' },
    scared: { b: '#a99cf0', d: '#6a5cc4', l: '#d9d2ff', e: '#d9d2ff', k: '#3a2c8a' },
    scaredFlash: { b: '#f4f0ff', d: '#c8c0e8', l: '#ffffff', e: '#ffffff', k: '#e05050' },
    star: { y: '#ffe25a' },
    salad: { g: '#5fcf4a', G: '#2e8a2a', y: '#c8f080', r: '#e84040' },
    item: { r: '#e03a2a', R: '#9a1c12', w: '#ffffff', k: '#5a3a1a', g: '#4cb83c', G: '#2a7a28',
      u: '#4a64e0', U: '#2a3a9a', s: '#efe4d0', t: '#c8a878', p: '#ff8ac8', y: '#ffe25a', Y: '#c09018',
      o: '#a8642a', O: '#6a3a14' },
  };

  const cache = new Map();
  // Build a canvas for a sprite with a palette and optional 1px outline color.
  function sprite(name, palName, outline, flip) {
    const key = name + '|' + palName + '|' + outline + '|' + !!flip;
    if (cache.has(key)) return cache.get(key);
    const rows = ART[name];
    const pal = PAL[palName];
    const h = rows.length, w = rows[0].length;
    const pad = outline ? 1 : 0;
    const cv = document.createElement('canvas');
    cv.width = w + pad * 2; cv.height = h + pad * 2;
    const g = cv.getContext('2d');
    const on = (x, y) => y >= 0 && y < h && x >= 0 && x < w && rows[y][flip ? w - 1 - x : x] !== '.';
    if (outline) {
      g.fillStyle = outline;
      for (let y = -1; y <= h; y++) for (let x = -1; x <= w; x++) {
        if (on(x, y)) continue;
        if (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1)) g.fillRect(x + pad, y + pad, 1, 1);
      }
    }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const ch = rows[y][flip ? w - 1 - x : x];
      if (ch === '.') continue;
      g.fillStyle = pal[ch] || '#f0f';
      g.fillRect(x + pad, y + pad, 1, 1);
    }
    cache.set(key, cv);
    return cv;
  }
  M.sprite = sprite;

  function blit(ctx, cv, cx, cy) {
    ctx.drawImage(cv, Math.round(cx - cv.width / 2), Math.round(cy - cv.height / 2));
  }
  M.blit = blit;

  // ---------- Characters ----------
  M.CHASERS = [
    { name: 'BRUNO', kind: 'GRIZZLY', art: 'bear', pal: 'grizzly', outline: '#1a0e06', color: '#e0a060' },
    { name: 'LUPA', kind: 'GRAY WOLF', art: 'wolf', pal: 'graywolf', outline: '#101218', color: '#c4ccd8' },
    { name: 'RUSTY', kind: 'RED WOLF', art: 'wolf', pal: 'redwolf', outline: '#1a0e06', color: '#f08a48' },
    { name: 'BRAMBLE', kind: 'BLACK BEAR', art: 'bear', pal: 'blackbear', outline: '#9aa2b4', color: '#c9a06c' },
  ];

  // dir: {x,y}; frame: 0/1
  M.drawMoose = function (ctx, x, y, dir, frame) {
    let cv;
    if (dir.x > 0) cv = sprite('mooseSide' + frame, 'moose', '#120a04');
    else if (dir.x < 0) cv = sprite('mooseSide' + frame, 'moose', '#120a04', true);
    else if (dir.y < 0) cv = sprite('mooseBack' + frame, 'moose', '#120a04');
    else cv = sprite('mooseFront' + frame, 'moose', '#120a04');
    blit(ctx, cv, x, y);
  };

  function drawEyes(ctx, x, y, dir, art, scared) {
    // eyes are 3x3 whites with a 2x2 pupil looking toward travel direction
    const ex = art === 'bear' ? [-5, 2] : [-5, 2];
    const ey = art === 'bear' ? -3 : -2;
    for (let i = 0; i < 2; i++) {
      const bx = Math.round(x) + ex[i], by = Math.round(y) + ey;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(bx, by, 3, 3);
      ctx.fillStyle = scared ? '#3a2c8a' : '#101010';
      if (scared) { ctx.fillRect(bx + 1, by + 1, 1, 1); continue; }
      let px = i === 0 ? 1 : 0, py = 1;
      if (dir.x > 0) px = 1; else if (dir.x < 0) px = 0;
      if (dir.y < 0) py = 0; else if (dir.y > 0) py = 1;
      ctx.fillRect(bx + px, by + py, 2, 2);
    }
  }

  // mode: 'normal' | 'scared' | 'flash' | 'tossed'
  M.drawChaser = function (ctx, id, x, y, dir, mode, tick) {
    const C = M.CHASERS[id];
    if (mode === 'tossed') {
      // dizzy stars circling where the animal's head would be
      for (let i = 0; i < 3; i++) {
        const a = tick * 0.25 + (i * Math.PI * 2) / 3;
        blit(ctx, sprite('star', 'star'), x + Math.cos(a) * 5, y + Math.sin(a) * 3 - 1);
      }
      drawEyes(ctx, x, y + 2, dir, C.art, false);
      return;
    }
    const bob = (tick >> 3) & 1;
    let pal = C.pal, outline = C.outline;
    if (mode === 'scared') { pal = 'scared'; outline = '#1a1050'; }
    if (mode === 'flash') { pal = 'scaredFlash'; outline = '#6a5cc4'; }
    const shake = mode === 'scared' || mode === 'flash' ? ((tick >> 1) & 1) - 0.5 : 0;
    blit(ctx, sprite(C.art, pal, outline), x + shake, y + bob - 0.5);
    drawEyes(ctx, x + shake, y + bob - 0.5, dir, C.art, mode !== 'normal');
    if (mode !== 'normal') {
      // sweat drop
      ctx.fillStyle = '#8fd8ff';
      ctx.fillRect(Math.round(x) + 6, Math.round(y) - 6 + bob, 1, 2);
    }
  };

  M.ITEMS = {
    apple: { name: 'APPLE' }, berries: { name: 'BLUEBERRIES' }, mushroom: { name: 'MUSHROOM' },
    bark: { name: 'BIRCH BARK' }, lily: { name: 'LILY PAD' }, pinecone: { name: 'PINECONE' },
    salt: { name: 'SALT LICK' }, antler: { name: 'GOLDEN ANTLER' },
  };
  M.drawItem = function (ctx, kind, x, y) {
    blit(ctx, sprite(kind, 'item', '#0a0a0a'), x, y);
  };
  M.drawSalad = function (ctx, x, y) {
    blit(ctx, sprite('salad', 'salad', '#0a1a08'), x, y);
  };

  // ---------- Maze rendering ----------
  M.THEMES = {
    Summer: { ground: '#0d1a0c', base: '#2f6e2b', dark: '#1d4a1c', edge: '#7cc85a', speck: '#3f8c36', speck2: '#24561f', twig: '#d9ec7c', gate: '#c8955a' },
    Autumn: { ground: '#1b120a', base: '#b2541c', dark: '#7a3210', edge: '#f2b040', speck: '#d6782a', speck2: '#c0302a', twig: '#f2d27a', gate: '#d8a868' },
    Winter: { ground: '#101a2c', base: '#2a5c50', dark: '#173a34', edge: '#f2f8ff', speck: '#d6e6f4', speck2: '#3c7a68', twig: '#cfe8ff', gate: '#b88c60' },
  };

  function hash(x, y) {
    let h = (x * 374761393 + y * 668265263) | 0;
    h = (h ^ (h >>> 13)) * 1274126177;
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }

  // Returns { normal, flash } canvases (224 x 248) for the maze.
  M.renderMaze = function (grid, theme) {
    const W = 224, H = 248;
    const rows = grid.length, cols = grid[0].length;
    const tunnelRows = new Set();
    for (let r = 0; r < rows; r++) if (grid[r][0] !== '#' && grid[r][cols - 1] !== '#') tunnelRows.add(r);
    const isWallTile = (c, r) => {
      if (r < 0 || r >= rows) return true;
      if (c < 0 || c >= cols) return !tunnelRows.has(r);
      const ch = grid[r][c];
      return ch === '#' || ch === '=' || ch === '-';
    };
    const isWallPx = (x, y) => isWallTile(Math.floor(x / 8), Math.floor(y / 8));
    const offs = [];
    for (let dy = -6; dy <= 6; dy++) for (let dx = -6; dx <= 6; dx++) {
      const d = Math.hypot(dx, dy);
      if (d <= 6.01) offs.push([dx, dy, d]);
    }
    offs.sort((a, b) => a[2] - b[2]);
    const dist = new Float32Array(W * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (!isWallPx(x, y)) { dist[y * W + x] = 0; continue; }
      let d = 99;
      for (const [dx, dy, dd] of offs) if (!isWallPx(x + dx, y + dy)) { d = dd; break; }
      dist[y * W + x] = d;
    }
    function paint(flash) {
      const cv = document.createElement('canvas');
      cv.width = W; cv.height = H;
      const g = cv.getContext('2d');
      g.fillStyle = theme.ground;
      g.fillRect(0, 0, W, H);
      // subtle ground texture
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        if (dist[y * W + x] === 0 && hash(x, y) < 0.025) {
          g.fillStyle = 'rgba(255,255,255,0.05)';
          g.fillRect(x, y, 1, 1);
        }
      }
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const d = dist[y * W + x];
        if (d <= 2.5) continue;
        let col;
        if (flash) col = d <= 3.6 ? '#ffffff' : '#c8d0e0';
        else if (d <= 3.6) col = theme.edge;
        else if (d <= 4.7) col = theme.dark;
        else {
          const h = hash(x, y);
          col = h < 0.18 ? theme.speck : h > 0.86 ? theme.speck2 : theme.base;
        }
        g.fillStyle = col;
        g.fillRect(x, y, 1, 1);
      }
      // the den (a log cabin in the middle of the forest)
      let dr0 = 99, dr1 = -1, dc0 = 99, dc1 = -1;
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if (grid[r][c] === '=' || grid[r][c] === '-') {
        dr0 = Math.min(dr0, r); dr1 = Math.max(dr1, r); dc0 = Math.min(dc0, c); dc1 = Math.max(dc1, c);
      }
      const x0 = dc0 * 8 - 5, x1 = (dc1 + 1) * 8 + 5, y0 = dr0 * 8 + 3, y1 = (dr1 + 1) * 8 + 5;
      g.fillStyle = flash ? '#ffffff' : '#5a3a1e';
      g.fillRect(x0, y0, x1 - x0, y1 - y0);
      g.fillStyle = flash ? '#c8d0e0' : '#8a5a2e';
      for (let y = y0 + 1; y < y1; y += 3) g.fillRect(x0 + 1, y, x1 - x0 - 2, 2);
      g.fillStyle = '#0a0806';
      g.fillRect(x0 + 3, y0 + 7, x1 - x0 - 6, y1 - y0 - 10);
      // gate
      let gc0 = 99, gc1 = -1;
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if (grid[r][c] === '-') { gc0 = Math.min(gc0, c); gc1 = Math.max(gc1, c); }
      g.fillStyle = '#0a0806';
      g.fillRect(gc0 * 8, y0, (gc1 - gc0 + 1) * 8, 7);
      g.fillStyle = flash ? '#ffffff' : theme.gate;
      g.fillRect(gc0 * 8, y0 + 2, (gc1 - gc0 + 1) * 8, 2);
      return cv;
    }
    return { normal: paint(false), flash: paint(true) };
  };
})();
