// High-Detail 16-bit GBA/SNES Mineral Town Village Art Engine
// Rich layered shading, volumetric trees, brick-chimney farmhouse, glass-domed Egg Hatchery,
// Village Market Stall, Training Arena, Koi & Lily-Pad Pond, beveled farmland, animated butterflies & smoke!

const TILE_SIZE = 48;

const BUILDABLES = {
  hatchery_mini: {
    id: 'hatchery_mini', name: '迷你孵化溫室', icon: '🏡', cost: 160, solid: true, w: 2, h: 2,
    desc: '起喺村莊入面用來孵數碼蛋！點佢可以新增孵化槽並加速孵蛋'
  },
  fence: {
    id: 'fence', name: '原木雕花圍欄', icon: '🪵', cost: 15, solid: true, w: 1, h: 1,
    desc: '立體圓柱木圍欄，自動連接成靚靚牧場柵欄'
  },
  path: {
    id: 'path', name: '鵝卵石小路', icon: '🧱', cost: 10, solid: false, w: 1, h: 1,
    desc: '鋪靚靚村莊石板小路，行上去移速加快！'
  },
  lantern: {
    id: 'lantern', name: '和風木柱燈籠', icon: '🏮', cost: 35, solid: true, w: 1, h: 1,
    desc: '精緻木架紅燈籠，黃昏同夜晚散發溫暖光暈'
  },
  flowerbed: {
    id: 'flowerbed', name: '鬱金香花圃', icon: '🌷', cost: 25, solid: false, w: 1, h: 1,
    desc: '立體紅黃藍鬱金香花叢，仲會吸引蝴蝶飛來飛去！'
  },
  blossom_tree: {
    id: 'blossom_tree', name: '盛開櫻花樹', icon: '🌸', cost: 85, solid: true, w: 1, h: 1,
    desc: '層次豐富嘅粉紅櫻花大樹，會隨風飄落花瓣！'
  },
  oak_tree: {
    id: 'oak_tree', name: '蘋果果樹', icon: '🍎', cost: 85, solid: true, w: 1, h: 1,
    desc: '濃密翠綠嘅蘋果大樹，令村莊更有真實自然氣息'
  },
  table: {
    id: 'table', name: '慶典野餐大餐桌', icon: '🍽️', cost: 120, solid: true, w: 2, h: 2,
    desc: '精緻格子餐布擺滿烤肉同甜品，附近數碼暴龍心情自然上升'
  },
  meat_feeder: {
    id: 'meat_feeder', name: '原木自動餵肉槽', icon: '🍗', cost: 140, solid: true, w: 1, h: 1,
    desc: '肚餓嘅數碼暴龍會自動行埋去食背包入面嘅數碼肉'
  },
  scarecrow: {
    id: 'scarecrow', name: '草帽稻草人', icon: '🌾', cost: 70, solid: true, w: 1, h: 1,
    desc: '守護周圍農作物，成長速度提升 30%！'
  },
  well: {
    id: 'well', name: '石砌古井', icon: '⛲', cost: 95, solid: true, w: 1, h: 1,
    desc: '精美石井，灑水壺隨時可以喺呢度裝滿水！'
  }
};

const FARMER_OUTFITS = {
  pete: {
    id: 'pete', name: '礦石藍帽仔', hat: '#2f8ae8', hatLight: '#68b6ff', hatShade: '#1a559e',
    hair: '#7d441f', hairLight: '#a66032', shirt: '#fffdf7', shirtShade: '#d9d3c3',
    overalls: '#2e64c7', overallLight: '#4e85e6', overallShade: '#1b3e82', skin: '#ffd6b0', skinShade: '#e3ac81'
  },
  claire: {
    id: 'claire', name: '紅帽農莊妹', hat: '#e03e49', hatLight: '#ff7882', hatShade: '#9c1c26',
    hair: '#f0bf4c', hairLight: '#ffe082', shirt: '#fff7fa', shirtShade: '#e8cfd9',
    overalls: '#d95382', overallLight: '#f57ba6', overallShade: '#962c53', skin: '#ffdbc0', skinShade: '#e3b28f'
  },
  green: {
    id: 'green', name: '森之旅人', hat: '#2f9650', hatLight: '#5ec97e', hatShade: '#195e2f',
    hair: '#543320', hairLight: '#7a4d32', shirt: '#fff9e6', shirtShade: '#dfd3b3',
    overalls: '#4b7a38', overallLight: '#6ca355', overallShade: '#2e5220', skin: '#ffd6b0', skinShade: '#e3ac81'
  },
  gold: {
    id: 'gold', name: '麥田牛仔', hat: '#e3ad36', hatLight: '#ffd978', hatShade: '#9c6e14',
    hair: '#3a2417', hairLight: '#61402c', shirt: '#d94d3b', shirtShade: '#9c2d1f',
    overalls: '#3b5d99', overallLight: '#5a80c2', overallShade: '#223a66', skin: '#f5c799', skinShade: '#d49d6a'
  }
};

const WorldSprites = (() => {
  function makeCanvas(w, h, fn) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    fn(g, w, h);
    return c;
  }

  // Deterministic pseudo-random helper for lush organic tile textures
  function hash(x, y) {
    let n = (x * 374761393 + y * 668265263) ^ 0x5bf03635;
    n = (n ^ (n >> 13)) * 1274126177;
    return ((n ^ (n >> 16)) >>> 0) / 4294967295;
  }

  // 8 rich, organic, softly shaded GBA/Stardew-style meadow grass tiles (no harsh flat grid!)
  const grassTiles = Array.from({ length: 8 }, (_, v) =>
    makeCanvas(48, 48, g => {
      // Seamless lush GBA meadow base (zero horizontal tile seams!)
      g.fillStyle = '#62c130';
      g.fillRect(0, 0, 48, 48);

      // Subtle dappled sunlit & shaded organic blotches
      for (let i = 0; i < 14; i++) {
        const rx = Math.floor(hash(v * 31 + i, 1) * 44);
        const ry = Math.floor(hash(v * 31 + i, 2) * 44);
        const rw = 4 + Math.floor(hash(v * 31 + i, 3) * 6);
        const rh = 3 + Math.floor(hash(v * 31 + i, 4) * 4);
        g.fillStyle = i % 2 === 0 ? 'rgba(135, 224, 72, 0.34)' : 'rgba(62, 145, 28, 0.25)';
        g.beginPath();
        g.ellipse(rx + 2, ry + 2, rw, rh, 0, 0, Math.PI * 2);
        g.fill();
      }

      // Layered fine grass blades (3-tone pixel clusters)
      const bladeCount = 3 + (v % 3);
      for (let b = 0; b < bladeCount; b++) {
        const bx = 6 + Math.floor(hash(v * 17 + b, 9) * 34);
        const by = 8 + Math.floor(hash(v * 17 + b, 10) * 32);
        g.fillStyle = '#3d8f1b';
        g.fillRect(bx, by + 2, 2, 4);
        g.fillRect(bx + 3, by + 3, 2, 3);
        g.fillStyle = '#4ea624';
        g.fillRect(bx - 1, by + 1, 2, 3);
        g.fillRect(bx + 2, by, 2, 4);
        g.fillStyle = '#92e854';
        g.fillRect(bx + 2, by - 1, 2, 2);
      }

      // Tiny meadow clover / daisies on select variants
      if (v === 2 || v === 6) {
        const fx = v === 2 ? 32 : 12;
        const fy = v === 2 ? 16 : 30;
        g.fillStyle = '#3b8c1d';
        g.fillRect(fx, fy + 3, 2, 4);
        g.fillStyle = '#ffffff';
        g.fillRect(fx - 2, fy, 6, 2);
        g.fillRect(fx, fy - 2, 2, 6);
        g.fillStyle = '#ffd54f';
        g.fillRect(fx, fy, 2, 2);
      }
      if (v === 5) {
        g.fillStyle = '#ff9ebc';
        g.fillRect(14, 14, 3, 2);
        g.fillRect(20, 18, 2, 2);
      }
    })
  );

  // Rich beveled farmland soil (dry & deeply moist watered)
  const tilledTile = makeCanvas(48, 48, g => {
    g.drawImage(grassTiles[0], 0, 0);
    // Soft grassy rim & dark earth trench
    g.fillStyle = '#5c361a';
    roundRect(g, 2, 2, 44, 44, 6);
    g.fill();
    const grad = g.createLinearGradient(0, 4, 0, 44);
    grad.addColorStop(0, '#b57745');
    grad.addColorStop(1, '#965c2e');
    g.fillStyle = grad;
    roundRect(g, 4, 4, 40, 40, 4);
    g.fill();
    // 3D sunlit plow furrows
    for (let y = 9; y <= 35; y += 9) {
      g.fillStyle = '#cc8e58';
      g.fillRect(7, y, 34, 3);
      g.fillStyle = '#7d4a22';
      g.fillRect(7, y + 3, 34, 2);
      // Little pebbles / soil texture specks
      g.fillStyle = '#d9a473';
      g.fillRect(10 + (y % 13), y + 1, 2, 1);
      g.fillRect(30 - (y % 7), y + 1, 2, 1);
    }
  });

  const wateredTile = makeCanvas(48, 48, g => {
    g.drawImage(grassTiles[1], 0, 0);
    g.fillStyle = '#381e0c';
    roundRect(g, 2, 2, 44, 44, 6);
    g.fill();
    const grad = g.createLinearGradient(0, 4, 0, 44);
    grad.addColorStop(0, '#6b3e1f');
    grad.addColorStop(1, '#522c14');
    g.fillStyle = grad;
    roundRect(g, 4, 4, 40, 40, 4);
    g.fill();
    for (let y = 9; y <= 35; y += 9) {
      g.fillStyle = '#824f2a';
      g.fillRect(7, y, 34, 3);
      g.fillStyle = '#3d200e';
      g.fillRect(7, y + 3, 34, 2);
      // Moist sheen
      g.fillStyle = 'rgba(180, 225, 255, 0.22)';
      g.fillRect(12 + (y % 9), y, 6, 1);
    }
  });

  // Rounded cobblestone village path tile with mossy mortar joints
  const pathTile = makeCanvas(48, 48, g => {
    g.fillStyle = '#8f7d5b';
    g.fillRect(0, 0, 48, 48);
    // Warm mortar base
    g.fillStyle = '#b09b72';
    g.fillRect(1, 1, 46, 46);
    const stones = [
      [3, 3, 19, 17, '#e6d6b5', '#c9b48d', '#f5ebd6'],
      [25, 3, 20, 13, '#dfd0ae', '#bfaa82', '#f2e6ce'],
      [25, 19, 20, 12, '#ebe0c5', '#c7b28a', '#faf2e1'],
      [3, 23, 19, 22, '#dfd0ae', '#bfa980', '#f0e4cc'],
      [25, 34, 20, 11, '#e6d6b5', '#c4ae86', '#f7eedc']
    ];
    stones.forEach(([x, y, w, h, mid, shade, hi]) => {
      g.fillStyle = '#756343';
      roundRect(g, x, y + 1, w, h, 4);
      g.fill();
      g.fillStyle = shade;
      roundRect(g, x, y, w, h, 4);
      g.fill();
      g.fillStyle = mid;
      roundRect(g, x + 1, y + 1, w - 3, h - 3, 3);
      g.fill();
      g.fillStyle = hi;
      g.fillRect(x + 3, y + 2, Math.max(4, w - 8), 2);
    });
    // Tiny moss tufts in cracks
    g.fillStyle = '#68b030';
    g.fillRect(22, 16, 3, 3);
    g.fillRect(21, 32, 3, 2);
  });

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  // Realistic Shimmering Pond with stone rim, lily pads, lotus flower & swimming koi!
  function drawPond(ctx, px, py, wTiles, hTiles, time) {
    const W = wTiles * TILE_SIZE;
    const H = hTiles * TILE_SIZE;

    // Soft grassy bank shadow & sandy shore
    ctx.fillStyle = '#4c9e24';
    roundRect(ctx, px - 4, py - 4, W + 8, H + 8, 22);
    ctx.fill();
    ctx.fillStyle = '#d4b47c';
    roundRect(ctx, px, py, W, H, 18);
    ctx.fill();
    ctx.fillStyle = '#a88754';
    roundRect(ctx, px + 4, py + 4, W - 8, H - 8, 15);
    ctx.fill();

    // Deep to bright water gradient
    const wGrad = ctx.createLinearGradient(px, py + 6, px, py + H - 6);
    wGrad.addColorStop(0, '#1e6eb8');
    wGrad.addColorStop(0.28, '#2d93db');
    wGrad.addColorStop(0.75, '#42b4f5');
    wGrad.addColorStop(1, '#2a87cf');
    ctx.fillStyle = wGrad;
    roundRect(ctx, px + 7, py + 7, W - 14, H - 14, 13);
    ctx.fill();

    // Underwater bank shadow along top edge
    ctx.fillStyle = 'rgba(12, 46, 84, 0.28)';
    roundRect(ctx, px + 8, py + 8, W - 16, 14, 8);
    ctx.fill();

    // Swimming orange/white Koi fish silhouette!
    const koiX = px + W * 0.5 + Math.cos(time * 0.7) * (W * 0.22);
    const koiY = py + H * 0.55 + Math.sin(time * 1.1) * (H * 0.16);
    const koiDir = -Math.sin(time * 0.7) >= 0 ? 1 : -1;
    ctx.save();
    ctx.translate(koiX, koiY);
    ctx.scale(koiDir, 1);
    ctx.fillStyle = 'rgba(255, 118, 48, 0.78)';
    ctx.beginPath();
    ctx.ellipse(0, 0, 8, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 250, 240, 0.85)';
    ctx.fillRect(-2, -2, 4, 3);
    // Wiggling tail
    const wag = Math.sin(time * 8) * 2;
    ctx.fillStyle = 'rgba(255, 135, 65, 0.75)';
    ctx.beginPath();
    ctx.moveTo(-7, 0);
    ctx.lineTo(-13, -3 + wag);
    ctx.lineTo(-13, 3 + wag);
    ctx.fill();
    ctx.restore();

    // Animated sunlight ripples
    ctx.fillStyle = 'rgba(220, 248, 255, 0.55)';
    for (let i = 0; i < 6; i++) {
      const rx = px + 20 + ((i * 37 + Math.sin(time * 1.4 + i) * 8) % (W - 44));
      const ry = py + 22 + (i * 21) % (H - 36);
      const rw = 10 + Math.sin(time * 3 + i) * 4;
      ctx.fillRect(rx, ry, rw, 2);
    }

    // Floating Lily Pads + Pink Lotus Flower
    const pads = [[px + 28, py + 32, 11], [px + W - 34, py + H - 30, 12], [px + W - 46, py + 36, 8]];
    pads.forEach(([lx, ly, lr], idx) => {
      const bob = Math.sin(time * 2 + idx) * 1.2;
      ctx.fillStyle = 'rgba(12, 48, 72, 0.25)';
      ctx.beginPath(); ctx.ellipse(lx + 2, ly + 3 + bob, lr, lr * 0.72, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#389e28';
      ctx.beginPath(); ctx.ellipse(lx, ly + bob, lr, lr * 0.72, 0, 0.2, Math.PI * 1.9); ctx.lineTo(lx, ly + bob); ctx.fill();
      ctx.fillStyle = '#64cf44';
      ctx.beginPath(); ctx.ellipse(lx - 2, ly - 1 + bob, lr * 0.5, lr * 0.35, 0, 0, Math.PI * 2); ctx.fill();
      if (idx === 1) {
        // Pink lotus blossom
        ctx.fillStyle = '#ff85b3';
        ctx.beginPath(); ctx.arc(lx, ly - 2 + bob, 5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffd1e3';
        ctx.beginPath(); ctx.arc(lx, ly - 3 + bob, 3, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffd54f';
        ctx.fillRect(lx - 1, ly - 3 + bob, 2, 2);
      }
    });

    // Decorative shoreline boulders
    const rocks = [[px + 6, py + 12, 7], [px + W - 10, py + 14, 8], [px + 12, py + H - 8, 9], [px + W - 14, py + H - 10, 6]];
    rocks.forEach(([rx, ry, rr]) => {
      ctx.fillStyle = '#6c7378';
      ctx.beginPath(); ctx.ellipse(rx, ry, rr, rr * 0.7, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#9aa3a8';
      ctx.beginPath(); ctx.ellipse(rx - 1, ry - 1, rr * 0.65, rr * 0.45, 0, 0, Math.PI * 2); ctx.fill();
    });
  }

  // Landmark 1: Gorgeous Mineral Town Timber Farmhouse with Red-Shingle Roof, Brick Chimney Smoke & Flowerboxes!
  function drawFarmhouse(ctx, px, py, wTiles, hTiles, time) {
    const W = wTiles * TILE_SIZE;
    const H = hTiles * TILE_SIZE;

    // Soft cast shadow on meadow
    ctx.fillStyle = 'rgba(22, 46, 12, 0.32)';
    roundRect(ctx, px - 2, py + H - 10, W + 10, 18, 8);
    ctx.fill();

    // Stone masonry foundation
    ctx.fillStyle = '#7a7066';
    ctx.fillRect(px + 4, py + H - 18, W - 8, 18);
    ctx.fillStyle = '#a3998e';
    for (let sx = px + 8; sx < px + W - 16; sx += 18) {
      roundRect(ctx, sx, py + H - 15, 14, 10, 2);
      ctx.fill();
    }

    // Honey-oak timber walls with warm sunlit gradient
    const wallGrad = ctx.createLinearGradient(px, py + 44, px, py + H - 16);
    wallGrad.addColorStop(0, '#e8c480');
    wallGrad.addColorStop(1, '#d1a052');
    ctx.fillStyle = wallGrad;
    ctx.fillRect(px + 6, py + 44, W - 12, H - 60);

    // Individual timber clapboard & vertical beams
    for (let x = px + 6; x < px + W - 6; x += 14) {
      ctx.fillStyle = 'rgba(135, 82, 34, 0.35)';
      ctx.fillRect(x, py + 46, 2, H - 62);
      ctx.fillStyle = 'rgba(255, 240, 200, 0.35)';
      ctx.fillRect(x + 2, py + 46, 2, H - 62);
    }
    // Corner heavy oak posts
    ctx.fillStyle = '#78461c';
    ctx.fillRect(px + 4, py + 44, 10, H - 60);
    ctx.fillRect(px + W - 14, py + 44, 10, H - 60);
    // Under-eave cast shadow
    ctx.fillStyle = 'rgba(65, 32, 8, 0.34)';
    ctx.fillRect(px + 6, py + 44, W - 12, 9);

    // Brick Chimney on top-left with cozy animated smoke puffs!
    const chX = px + 36;
    const chY = py - 8;
    ctx.fillStyle = '#8f3926';
    ctx.fillRect(chX, chY, 24, 34);
    ctx.fillStyle = '#b85037';
    ctx.fillRect(chX + 2, chY + 2, 9, 6);
    ctx.fillRect(chX + 13, chY + 2, 9, 6);
    ctx.fillRect(chX + 6, chY + 10, 12, 6);
    ctx.fillStyle = '#5c2115';
    ctx.fillRect(chX - 3, chY - 3, 30, 6);
    // Rising smoke puffs
    for (let s = 0; s < 3; s++) {
      const p = ((time * 0.45 + s * 0.33) % 1);
      const sx = chX + 12 + Math.sin(time * 2 + s * 2) * 7 + p * 8;
      const sy = chY - 6 - p * 26;
      const sr = 5 + p * 7;
      ctx.fillStyle = `rgba(255, 250, 242, ${(1 - p) * 0.65})`;
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }

    // Lush Terracotta-Red Pitched Shingle Roof!
    const roofGrad = ctx.createLinearGradient(px, py + 2, px, py + 48);
    roofGrad.addColorStop(0, '#c94c2e');
    roofGrad.addColorStop(0.55, '#b03c21');
    roofGrad.addColorStop(1, '#8a2b16');
    ctx.fillStyle = roofGrad;
    ctx.beginPath();
    ctx.moveTo(px + 18, py + 4);
    ctx.lineTo(px + W - 18, py + 4);
    ctx.lineTo(px + W + 4, py + 48);
    ctx.lineTo(px - 4, py + 48);
    ctx.closePath();
    ctx.fill();
    // Shingle scalloped courses
    ctx.fillStyle = 'rgba(255, 195, 140, 0.28)';
    for (let ry = py + 12; ry < py + 44; ry += 8) {
      for (let rx = px + 14; rx < px + W - 14; rx += 16) {
        const off = ((ry / 8) % 2) * 8;
        ctx.fillRect(rx + off, ry, 10, 3);
      }
    }
    // Roof ridge timber & trim
    ctx.fillStyle = '#632010';
    ctx.fillRect(px + 16, py + 2, W - 32, 6);
    ctx.fillStyle = '#f2b777';
    ctx.fillRect(px - 4, py + 44, W + 8, 5);
    ctx.fillStyle = '#5c2d0e';
    ctx.fillRect(px - 4, py + 48, W + 8, 3);

    // Glazed Mineral Town Windows with Flowerboxes!
    function drawWindow(wx, wy) {
      ctx.fillStyle = '#6b3b14';
      roundRect(ctx, wx - 3, wy - 3, 42, 38, 3);
      ctx.fill();
      ctx.fillStyle = '#c48641';
      ctx.fillRect(wx, wy, 36, 32);
      const gl = ctx.createLinearGradient(wx, wy, wx + 32, wy + 28);
      gl.addColorStop(0, '#a3e4f0');
      gl.addColorStop(0.5, '#6ec3d9');
      gl.addColorStop(1, '#4c9cb5');
      ctx.fillStyle = gl;
      ctx.fillRect(wx + 3, wy + 3, 30, 26);
      // Diagonal glass shine
      ctx.fillStyle = 'rgba(255,255,255,0.48)';
      ctx.fillRect(wx + 5, wy + 5, 9, 4);
      ctx.fillRect(wx + 5, wy + 10, 5, 3);
      // Mullions
      ctx.fillStyle = '#754318';
      ctx.fillRect(wx + 17, wy + 2, 3, 28);
      ctx.fillRect(wx + 2, wy + 15, 32, 3);
      // Flowerbox under window!
      ctx.fillStyle = '#6e3d16';
      ctx.fillRect(wx - 4, wy + 30, 44, 10);
      ctx.fillStyle = '#9e5d28';
      ctx.fillRect(wx - 2, wy + 32, 40, 6);
      ctx.fillStyle = '#3ca326';
      ctx.fillRect(wx, wy + 27, 36, 5);
      ['#ff5c8a', '#ffd54f', '#ff7043', '#ff5c8a'].forEach((col, i) => {
        ctx.fillStyle = col;
        ctx.fillRect(wx + 3 + i * 9, wy + 25, 5, 4);
      });
    }

    drawWindow(px + 26, py + 60);
    drawWindow(px + 216, py + 60);

    // Arched Wooden Front Door with Red Festive Couplets + Porch Steps!
    const dx = px + 116;
    const dy = py + 58;
    // Festive red couplets (subtle tribute to user's original reference!)
    ctx.fillStyle = '#cf2525';
    ctx.fillRect(dx - 11, dy + 6, 8, 52);
    ctx.fillRect(dx + 51, dy + 6, 8, 52);
    ctx.fillStyle = '#ffd54f';
    for (let cy = dy + 12; cy < dy + 54; cy += 10) {
      ctx.fillRect(dx - 8, cy, 2, 4);
      ctx.fillRect(dx + 54, cy, 2, 4);
    }
    ctx.fillStyle = '#5c3110';
    roundRect(ctx, dx - 2, dy - 2, 52, 74, 6);
    ctx.fill();
    const dGrad = ctx.createLinearGradient(dx, dy, dx + 48, dy + 70);
    dGrad.addColorStop(0, '#ba7838');
    dGrad.addColorStop(1, '#8c521f');
    ctx.fillStyle = dGrad;
    roundRect(ctx, dx + 2, dy + 2, 44, 68, 4);
    ctx.fill();
    // Door panels & red 福 diamond
    ctx.fillStyle = '#6e3d16';
    ctx.fillRect(dx + 8, dy + 9, 32, 24);
    ctx.fillRect(dx + 8, dy + 38, 32, 24);
    ctx.fillStyle = '#e02424';
    ctx.save();
    ctx.translate(dx + 24, dy + 21);
    ctx.rotate(Math.PI / 4);
    ctx.fillRect(-6, -6, 12, 12);
    ctx.restore();
    ctx.fillStyle = '#ffd54f';
    ctx.fillRect(dx + 22, dy + 19, 4, 4);
    // Brass doorknob
    ctx.fillStyle = '#ffe082';
    ctx.beginPath(); ctx.arc(dx + 38, dy + 42, 3, 0, Math.PI * 2); ctx.fill();
    // Stone porch steps
    ctx.fillStyle = '#b5ab9e';
    roundRect(ctx, dx - 6, py + H - 10, 60, 12, 3);
    ctx.fill();
    ctx.fillStyle = '#d9d0c5';
    ctx.fillRect(dx - 4, py + H - 9, 56, 4);
  }

  // Landmark 2: VILLAGE EGG HATCHERY CONSERVATORY (村莊數碼孵化屋 — 4x3 tiles!)
  // Glowing glass-and-oak greenhouse dome where players incubate and hatch Digimon Eggs!
  function drawVillageHatchery(ctx, px, py, wTiles, hTiles, time, activeEggCount = 0) {
    const W = wTiles * TILE_SIZE;
    const H = hTiles * TILE_SIZE;

    // Cast shadow
    ctx.fillStyle = 'rgba(20, 48, 12, 0.34)';
    roundRect(ctx, px - 2, py + H - 10, W + 8, 18, 10);
    ctx.fill();

    // Cream stucco & oak timber lower wall
    ctx.fillStyle = '#6e4522';
    roundRect(ctx, px + 4, py + 48, W - 8, H - 50, 6);
    ctx.fill();
    const wallGrad = ctx.createLinearGradient(px, py + 50, px, py + H - 4);
    wallGrad.addColorStop(0, '#fff4d9');
    wallGrad.addColorStop(1, '#e6d2a8');
    ctx.fillStyle = wallGrad;
    roundRect(ctx, px + 8, py + 52, W - 16, H - 58, 4);
    ctx.fill();

    // Stone base wainscot
    ctx.fillStyle = '#8f8478';
    ctx.fillRect(px + 8, py + H - 22, W - 16, 16);
    ctx.fillStyle = '#b5aa9d';
    for (let sx = px + 12; sx < px + W - 20; sx += 18) {
      ctx.fillRect(sx, py + H - 19, 13, 10);
    }

    // Translucent Glass Conservatory Dome Roof!
    const domeGrad = ctx.createRadialGradient(px + W * 0.45, py + 24, 6, px + W * 0.5, py + 44, W * 0.55);
    domeGrad.addColorStop(0, '#e3fbff');
    domeGrad.addColorStop(0.5, '#7cd9eb');
    domeGrad.addColorStop(1, '#3b9eb8');
    ctx.fillStyle = domeGrad;
    ctx.beginPath();
    ctx.moveTo(px + 4, py + 54);
    ctx.quadraticCurveTo(px + W * 0.5, py - 18, px + W - 4, py + 54);
    ctx.closePath();
    ctx.fill();

    // Warm golden inner glow when eggs are incubating inside!
    if (activeEggCount > 0) {
      const pulse = 0.28 + Math.sin(time * 4) * 0.14;
      const gGlow = ctx.createRadialGradient(px + W * 0.5, py + 46, 4, px + W * 0.5, py + 46, 56);
      gGlow.addColorStop(0, `rgba(255, 224, 102, ${pulse + 0.25})`);
      gGlow.addColorStop(1, 'rgba(255, 190, 50, 0)');
      ctx.fillStyle = gGlow;
      ctx.beginPath();
      ctx.arc(px + W * 0.5, py + 46, 56, 0, Math.PI * 2);
      ctx.fill();
    }

    // Brass-and-oak glass dome ribs
    ctx.strokeStyle = '#75461b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(px + 4, py + 54);
    ctx.quadraticCurveTo(px + W * 0.5, py - 18, px + W - 4, py + 54);
    ctx.stroke();
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(117, 70, 27, 0.75)';
    [0.28, 0.5, 0.72].forEach(frac => {
      ctx.beginPath();
      ctx.moveTo(px + W * 0.5, py + 18);
      ctx.quadraticCurveTo(px + W * frac, py + 34, px + W * frac, py + 54);
      ctx.stroke();
    });
    // Specular glass highlight
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.beginPath();
    ctx.ellipse(px + W * 0.36, py + 28, 14, 6, -0.45, 0, Math.PI * 2);
    ctx.fill();

    // Golden Egg Emblem Finial on top of the Dome!
    const bob = activeEggCount > 0 ? Math.sin(time * 5) * 2 : 0;
    ctx.fillStyle = '#9c660e';
    ctx.beginPath(); ctx.ellipse(px + W * 0.5, py + 8 + bob, 9, 11, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffd54f';
    ctx.beginPath(); ctx.ellipse(px + W * 0.5, py + 7 + bob, 7, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff9c4';
    ctx.beginPath(); ctx.ellipse(px + W * 0.5 - 2, py + 5 + bob, 2.5, 4, -0.3, 0, Math.PI * 2); ctx.fill();

    // Eave timber banner
    ctx.fillStyle = '#854d1e';
    ctx.fillRect(px, py + 50, W, 7);
    ctx.fillStyle = '#ffd54f';
    ctx.fillRect(px + 4, py + 52, W - 8, 2);

    // Wide showcase glass windows showing warm straw nests inside!
    [px + 16, px + W - 56].forEach(wx => {
      ctx.fillStyle = '#6e4018';
      roundRect(ctx, wx - 2, py + 66, 42, 34, 4);
      ctx.fill();
      ctx.fillStyle = activeEggCount > 0 ? '#ffe9a3' : '#bfe8f2';
      roundRect(ctx, wx, py + 68, 38, 30, 3);
      ctx.fill();
      // Little nest + egg silhouette inside window
      ctx.fillStyle = '#c48f2b';
      ctx.beginPath(); ctx.ellipse(wx + 19, py + 92, 12, 4, 0, 0, Math.PI * 2); ctx.fill();
      if (activeEggCount > 0) {
        ctx.fillStyle = '#ffca28';
        ctx.beginPath(); ctx.ellipse(wx + 19, py + 84 + Math.sin(time * 6) * 1, 6, 8, 0, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = 'rgba(255,255,255,0.4)';
      ctx.fillRect(wx + 3, py + 70, 8, 12);
    });

    // Arched Hatchery Double Door
    const dx = px + W * 0.5 - 22;
    ctx.fillStyle = '#5c3110';
    roundRect(ctx, dx - 2, py + 66, 48, 66, 10);
    ctx.fill();
    ctx.fillStyle = '#c27f3a';
    roundRect(ctx, dx + 2, py + 70, 40, 60, 8);
    ctx.fill();
    ctx.fillStyle = '#754318';
    ctx.fillRect(dx + 21, py + 70, 2, 60);
    // Floating wooden sign label
    drawBuildingSign(ctx, px + W * 0.5, py + H + 8, activeEggCount > 0 ? `🥚 村莊孵化屋 (${activeEggCount}蛋孵緊)` : '🥚 村莊孵化屋 (點我孵蛋)');
  }

  // Landmark 3: VILLAGE MARKET STALL (村莊市集檔 — 3x2 tiles)
  function drawMarketStall(ctx, px, py, wTiles, hTiles, time) {
    const W = wTiles * TILE_SIZE;
    const H = hTiles * TILE_SIZE;
    ctx.fillStyle = 'rgba(20, 48, 12, 0.30)';
    roundRect(ctx, px + 2, py + H - 12, W - 4, 16, 6);
    ctx.fill();

    // Timber corner posts
    ctx.fillStyle = '#6e3d16';
    ctx.fillRect(px + 10, py + 24, 8, H - 30);
    ctx.fillRect(px + W - 18, py + 24, 8, H - 30);

    // Wooden counter loaded with fresh farm goods!
    ctx.fillStyle = '#7d4a1e';
    roundRect(ctx, px + 6, py + 52, W - 12, 34, 4);
    ctx.fill();
    ctx.fillStyle = '#d49a52';
    ctx.fillRect(px + 10, py + 55, W - 20, 26);
    ctx.fillStyle = '#f0c882';
    ctx.fillRect(px + 6, py + 50, W - 12, 7);

    // Crates of Digi-Meat, Carrots, Melons, Berries
    const goods = [
      [px + 18, '#e05a47', '#fff5e6'],
      [px + 48, '#f57c00', '#4caf50'],
      [px + 78, '#ffd54f', '#388e3c'],
      [px + 106, '#e91e63', '#66bb6a']
    ];
    goods.forEach(([gx, col, top]) => {
      ctx.fillStyle = '#8c5322';
      ctx.fillRect(gx, py + 39, 22, 13);
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.arc(gx + 7, py + 44, 5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(gx + 15, py + 44, 5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = top;
      ctx.fillRect(gx + 6, py + 37, 10, 3);
    });

    // Striped Red & Cream Canvas Awning!
    const stripeW = 16;
    for (let sx = px, i = 0; sx < px + W; sx += stripeW, i++) {
      const w = Math.min(stripeW, px + W - sx);
      ctx.fillStyle = i % 2 === 0 ? '#d93829' : '#fff7e0';
      ctx.fillRect(sx, py + 6, w, 24);
      // Scalloped bottom fringe
      ctx.fillStyle = i % 2 === 0 ? '#b32419' : '#e6d6b0';
      ctx.beginPath();
      ctx.arc(sx + w / 2, py + 30, w / 2, 0, Math.PI);
      ctx.fill();
    }
    ctx.fillStyle = '#632010';
    ctx.fillRect(px, py + 4, W, 4);

    drawBuildingSign(ctx, px + W * 0.5, py + H + 6, '🏪 村莊市集 (買蛋/種子)');
  }

  // Landmark 4: VILLAGE TRAINING ARENA (村莊數碼訓練場 — 3x2 tiles)
  function drawTrainingArena(ctx, px, py, wTiles, hTiles, time) {
    const W = wTiles * TILE_SIZE;
    const H = hTiles * TILE_SIZE;

    // Packed sandy arena ring with stone border
    ctx.fillStyle = '#8a7a60';
    roundRect(ctx, px + 2, py + 4, W - 4, H - 8, 22);
    ctx.fill();
    const sandGrad = ctx.createRadialGradient(px + W / 2, py + H / 2, 8, px + W / 2, py + H / 2, W * 0.55);
    sandGrad.addColorStop(0, '#f0d8a3');
    sandGrad.addColorStop(1, '#d1af6e');
    ctx.fillStyle = sandGrad;
    roundRect(ctx, px + 7, py + 9, W - 14, H - 18, 18);
    ctx.fill();

    // Glowing arena chalk circle & center emblem
    ctx.strokeStyle = 'rgba(255, 250, 230, 0.72)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(px + W / 2, py + H / 2, W * 0.36, H * 0.34, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Animated waving red & blue tournament pennants on corners
    const wave = Math.sin(time * 5) * 3;
    [[px + 12, '#e53935'], [px + W - 16, '#2b7de9']].forEach(([fx, col]) => {
      ctx.fillStyle = '#6e3d16';
      ctx.fillRect(fx, py - 8, 4, 34);
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(fx + 4, py - 6);
      ctx.lineTo(fx + 22, py - 1 + wave);
      ctx.lineTo(fx + 4, py + 8);
      ctx.closePath();
      ctx.fill();
    });

    // Center crystal target pillar
    const cx = px + W / 2;
    const cy = py + H / 2 - 4;
    ctx.fillStyle = 'rgba(60, 40, 15, 0.3)';
    ctx.beginPath(); ctx.ellipse(cx, cy + 16, 16, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#6e3d16';
    ctx.fillRect(cx - 5, cy - 2, 10, 18);
    ctx.fillStyle = '#e5b869';
    roundRect(ctx, cx - 12, cy - 18, 24, 20, 5);
    ctx.fill();
    // Bullseye target
    ctx.fillStyle = '#e53935';
    ctx.beginPath(); ctx.arc(cx, cy - 8, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(cx, cy - 8, 4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e53935';
    ctx.beginPath(); ctx.arc(cx, cy - 8, 2, 0, Math.PI * 2); ctx.fill();

    drawBuildingSign(ctx, px + W * 0.5, py + H + 4, '🏟️ 訓練場 (節奏/閃避特訓)');
  }

  function drawBuildingSign(ctx, cx, y, text) {
    ctx.font = 'bold 11.5px "PingFang HK", "Noto Sans TC", sans-serif';
    const tw = ctx.measureText(text).width;
    const bw = tw + 14;
    ctx.fillStyle = 'rgba(54, 30, 10, 0.86)';
    roundRect(ctx, cx - bw / 2, y - 14, bw, 19, 6);
    ctx.fill();
    ctx.strokeStyle = '#e5b869';
    ctx.lineWidth = 1.5;
    roundRect(ctx, cx - bw / 2, y - 14, bw, 19, 6);
    ctx.stroke();
    ctx.fillStyle = '#fff5d1';
    ctx.textAlign = 'center';
    ctx.fillText(text, cx, y - 1);
  }

  // Detailed Shipping Bin & Mailbox
  function drawShippingBin(ctx, px, py) {
    ctx.fillStyle = 'rgba(20, 48, 12, 0.30)';
    ctx.beginPath(); ctx.ellipse(px + 24, py + 42, 21, 7, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#5e3412';
    roundRect(ctx, px + 4, py + 11, 40, 31, 5);
    ctx.fill();
    const grad = ctx.createLinearGradient(px, py + 10, px, py + 40);
    grad.addColorStop(0, '#f2ca80');
    grad.addColorStop(0.45, '#d4984c');
    grad.addColorStop(1, '#a66a29');
    ctx.fillStyle = grad;
    roundRect(ctx, px + 7, py + 13, 34, 26, 4);
    ctx.fill();
    // Slatted barrel ribs
    ctx.fillStyle = 'rgba(92, 48, 14, 0.45)';
    for (let x = px + 13; x <= px + 34; x += 7) ctx.fillRect(x, py + 13, 2, 26);
    // Iron bands & brass lock
    ctx.fillStyle = '#4f3a2c';
    ctx.fillRect(px + 6, py + 22, 36, 3);
    ctx.fillStyle = '#ffd54f';
    roundRect(ctx, px + 20, py + 20, 8, 7, 2);
    ctx.fill();
  }

  function drawMailbox(ctx, px, py, hasMail = false) {
    ctx.fillStyle = 'rgba(20, 48, 12, 0.28)';
    ctx.beginPath(); ctx.ellipse(px + 24, py + 42, 12, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#6e3d16';
    ctx.fillRect(px + 21, py + 24, 6, 18);
    ctx.fillStyle = '#9c622b';
    ctx.fillRect(px + 22, py + 24, 3, 17);
    // Curved Mineral Town mailbox
    ctx.fillStyle = '#854c1e';
    roundRect(ctx, px + 9, py + 10, 30, 17, 6);
    ctx.fill();
    ctx.fillStyle = '#f2d37e';
    roundRect(ctx, px + 11, py + 12, 26, 13, 5);
    ctx.fill();
    ctx.fillStyle = '#b88332';
    ctx.fillRect(px + 15, py + 17, 16, 2);
    if (hasMail) {
      ctx.fillStyle = '#e53935';
      ctx.fillRect(px + 37, py + 5, 5, 12);
    }
  }

  // Lush Volumetric 4-Shade Trees (Sakura Blossom & Apple Oak!)
  function drawLushTree(ctx, px, py, isSakura, time) {
    // Rich dappled ground shadow
    ctx.fillStyle = 'rgba(18, 46, 12, 0.34)';
    ctx.beginPath(); ctx.ellipse(px + 24, py + 43, 23, 9, 0, 0, Math.PI * 2); ctx.fill();

    // Textured bark trunk with gnarled roots
    ctx.fillStyle = '#4f2c14';
    ctx.beginPath();
    ctx.moveTo(px + 17, py + 42);
    ctx.lineTo(px + 19, py + 18);
    ctx.lineTo(px + 29, py + 18);
    ctx.lineTo(px + 32, py + 42);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#7d4a26';
    ctx.fillRect(px + 21, py + 20, 5, 21);
    ctx.fillStyle = '#9e6238';
    ctx.fillRect(px + 22, py + 22, 2, 16);

    const sway = Math.sin(time * 1.8 + px * 0.1) * 1.5;
    const pal = isSakura
      ? ['#c9557e', '#eb7ba3', '#ffabc9', '#ffe0ec']
      : ['#236b1c', '#369428', '#5ec43d', '#98e864'];

    // 4-shade layered volumetric canopy clusters!
    const puffs = [
      [24, 14, 20, 15, pal[0]],
      [13, 15, 13, 11, pal[0]],
      [35, 16, 13, 11, pal[0]],
      [24, 10, 18, 13, pal[1]],
      [14, 12, 11, 9, pal[1]],
      [34, 12, 11, 9, pal[1]],
      [22, 6, 14, 9, pal[2]],
      [15, 8, 8, 6, pal[2]],
      [31, 9, 8, 6, pal[2]],
      [20, 3, 8, 5, pal[3]]
    ];
    puffs.forEach(([cx, cy, rx, ry, col]) => {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.ellipse(px + cx + sway, py + cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
    });

    // Hanging red apples or sakura blossoms
    if (!isSakura) {
      [[15, 16], [28, 12], [34, 18], [22, 20]].forEach(([ax, ay]) => {
        ctx.fillStyle = '#d92626';
        ctx.beginPath(); ctx.arc(px + ax + sway, py + ay, 3.2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ff9e9e';
        ctx.fillRect(px + ax - 1 + sway, py + ay - 2, 1.5, 1.5);
      });
    } else {
      // Drifting single blossom petal
      const fall = (time * 14 + px) % 28;
      ctx.fillStyle = '#ffd1e3';
      ctx.fillRect(px + 12 + Math.sin(time * 3 + px) * 8, py + 16 + fall, 3, 2);
    }
  }

  // Draw all buildable village props with high detail!
  function drawBuilding(ctx, b, time, gridLookup) {
    const px = b.x * TILE_SIZE;
    const py = b.y * TILE_SIZE;

    switch (b.type) {
      case 'path':
        ctx.drawImage(pathTile, px, py);
        break;

      case 'hatchery_mini': {
        // Cozy 2x2 player-built Mini Glass Hatchery!
        const W = TILE_SIZE * 2;
        const H = TILE_SIZE * 2;
        ctx.fillStyle = 'rgba(20, 48, 12, 0.30)';
        roundRect(ctx, px + 4, py + H - 10, W - 8, 14, 8);
        ctx.fill();
        ctx.fillStyle = '#75461b';
        roundRect(ctx, px + 8, py + 36, W - 16, H - 40, 6);
        ctx.fill();
        ctx.fillStyle = '#fff3d4';
        roundRect(ctx, px + 11, py + 39, W - 22, H - 46, 4);
        ctx.fill();
        // Mini glass dome
        const dg = ctx.createRadialGradient(px + W * 0.45, py + 18, 4, px + W * 0.5, py + 36, 44);
        dg.addColorStop(0, '#e3fbff');
        dg.addColorStop(1, '#4ab0c9');
        ctx.fillStyle = dg;
        ctx.beginPath();
        ctx.moveTo(px + 8, py + 40);
        ctx.quadraticCurveTo(px + W * 0.5, py - 4, px + W - 8, py + 40);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#75461b';
        ctx.lineWidth = 2.5;
        ctx.stroke();
        // Warm door & egg icon
        ctx.fillStyle = '#ba7838';
        roundRect(ctx, px + 34, py + 52, 28, 38, 6);
        ctx.fill();
        ctx.fillStyle = '#ffd54f';
        ctx.beginPath(); ctx.ellipse(px + 48, py + 24, 6, 8, 0, 0, Math.PI * 2); ctx.fill();
        break;
      }

      case 'fence': {
        ctx.fillStyle = 'rgba(20,48,12,0.22)';
        ctx.fillRect(px + 6, py + 36, 36, 8);
        const hasL = gridLookup && gridLookup(b.x - 1, b.y) === 'fence';
        const hasR = gridLookup && gridLookup(b.x + 1, b.y) === 'fence';
        const hasU = gridLookup && gridLookup(b.x, b.y - 1) === 'fence';
        const hasD = gridLookup && gridLookup(b.x, b.y + 1) === 'fence';
        if (hasL) {
          ctx.fillStyle = '#6e3d16'; ctx.fillRect(px, py + 17, 22, 8); ctx.fillRect(px, py + 29, 22, 8);
          ctx.fillStyle = '#cc904b'; ctx.fillRect(px, py + 18, 22, 5); ctx.fillRect(px, py + 30, 22, 5);
        }
        if (hasR) {
          ctx.fillStyle = '#6e3d16'; ctx.fillRect(px + 26, py + 17, 22, 8); ctx.fillRect(px + 26, py + 29, 22, 8);
          ctx.fillStyle = '#cc904b'; ctx.fillRect(px + 26, py + 18, 22, 5); ctx.fillRect(px + 26, py + 30, 22, 5);
        }
        if (hasU) { ctx.fillStyle = '#9e622b'; ctx.fillRect(px + 20, py, 8, 24); }
        if (hasD) { ctx.fillStyle = '#9e622b'; ctx.fillRect(px + 20, py + 24, 8, 24); }
        // Carved round oak post
        ctx.fillStyle = '#5c3110';
        roundRect(ctx, px + 16, py + 8, 16, 34, 4);
        ctx.fill();
        const pg = ctx.createLinearGradient(px + 18, py, px + 30, py);
        pg.addColorStop(0, '#f2cb85');
        pg.addColorStop(0.55, '#cf944e');
        pg.addColorStop(1, '#965e24');
        ctx.fillStyle = pg;
        roundRect(ctx, px + 18, py + 10, 12, 30, 3);
        ctx.fill();
        ctx.fillStyle = '#fff0c2';
        ctx.fillRect(px + 20, py + 11, 8, 3);
        break;
      }

      case 'lantern': {
        ctx.fillStyle = 'rgba(20,48,12,0.28)';
        ctx.beginPath(); ctx.ellipse(px + 24, py + 43, 13, 5, 0, 0, Math.PI * 2); ctx.fill();
        // Stone base + timber post + curved roof cap
        ctx.fillStyle = '#8a8278';
        roundRect(ctx, px + 15, py + 35, 18, 8, 3); ctx.fill();
        ctx.fillStyle = '#6e3d16';
        ctx.fillRect(px + 21, py + 24, 6, 13);
        // Glowing red lantern paper globe
        const glow = 0.85 + Math.sin(time * 4 + b.x) * 0.15;
        ctx.fillStyle = '#781414';
        roundRect(ctx, px + 11, py + 9, 26, 18, 8); ctx.fill();
        const lg = ctx.createRadialGradient(px + 24, py + 18, 2, px + 24, py + 18, 13);
        lg.addColorStop(0, `rgba(255, 240, 150, ${glow})`);
        lg.addColorStop(0.55, '#eb3b28');
        lg.addColorStop(1, '#a61c14');
        ctx.fillStyle = lg;
        roundRect(ctx, px + 13, py + 11, 22, 14, 6); ctx.fill();
        // Tiny roof cap
        ctx.fillStyle = '#5c3110';
        ctx.beginPath();
        ctx.moveTo(px + 8, py + 11); ctx.lineTo(px + 24, py + 3); ctx.lineTo(px + 40, py + 11); ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#ffd54f';
        ctx.fillRect(px + 22, py + 2, 4, 3);
        break;
      }

      case 'flowerbed': {
        // Soft soil mound + layered colorful tulips!
        ctx.fillStyle = 'rgba(65, 110, 28, 0.35)';
        ctx.beginPath(); ctx.ellipse(px + 24, py + 28, 20, 14, 0, 0, Math.PI * 2); ctx.fill();
        const tulips = [
          [12, 18, '#ff5c8a', '#ffa3bd'], [24, 14, '#ffd54f', '#fff3b0'],
          [35, 20, '#5ea8ff', '#a8d3ff'], [18, 30, '#ff7043', '#ffb399'], [31, 32, '#e066ff', '#f2b8ff']
        ];
        tulips.forEach(([fx, fy, col, hi], i) => {
          const sway = Math.sin(time * 2.5 + i + b.x) * 1.4;
          ctx.fillStyle = '#2e871d';
          ctx.fillRect(px + fx, py + fy, 2, 8);
          ctx.fillStyle = '#4cb832';
          ctx.fillRect(px + fx - 3, py + fy + 3, 3, 2);
          ctx.fillRect(px + fx + 2, py + fy + 4, 3, 2);
          ctx.fillStyle = col;
          ctx.beginPath(); ctx.arc(px + fx + 1 + sway, py + fy - 1, 4.2, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = hi;
          ctx.beginPath(); ctx.arc(px + fx + sway, py + fy - 2, 2, 0, Math.PI * 2); ctx.fill();
        });
        break;
      }

      case 'blossom_tree':
        drawLushTree(ctx, px, py, true, time);
        break;

      case 'oak_tree':
        drawLushTree(ctx, px, py, false, time);
        break;

      case 'table': {
        const W = TILE_SIZE * 2;
        const H = TILE_SIZE * 2;
        ctx.fillStyle = 'rgba(20,48,12,0.26)';
        roundRect(ctx, px + 4, py + 8, W - 6, H - 8, 8); ctx.fill();
        // Woven straw mat
        ctx.fillStyle = '#e6d6a8';
        roundRect(ctx, px + 2, py + 4, W - 4, H - 8, 6); ctx.fill();
        ctx.fillStyle = 'rgba(180, 152, 92, 0.45)';
        for (let y = py + 8; y < py + H - 8; y += 6) ctx.fillRect(px + 5, y, W - 10, 2);
        // Blue gingham banquet cloth with shaded folds
        ctx.fillStyle = '#4e8bc9';
        roundRect(ctx, px + 11, py + 10, W - 22, H - 20, 5); ctx.fill();
        ctx.fillStyle = '#f5f9ff';
        for (let gx = px + 15; gx < px + W - 16; gx += 10) {
          for (let gy = py + 14; gy < py + H - 15; gy += 10) ctx.fillRect(gx, gy, 5, 5);
        }
        // Rich shaded dishes!
        const drawPlate = (cx, cy, mainCol, accentCol) => {
          ctx.fillStyle = 'rgba(30, 50, 80, 0.25)';
          ctx.beginPath(); ctx.ellipse(cx, cy + 2, 11, 8, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath(); ctx.ellipse(cx, cy, 10, 7.5, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = mainCol;
          ctx.beginPath(); ctx.ellipse(cx, cy - 1, 7, 5, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = accentCol;
          ctx.beginPath(); ctx.arc(cx - 2, cy - 2, 2.5, 0, Math.PI * 2); ctx.fill();
        };
        drawPlate(px + 30, py + 28, '#4caf50', '#ff5252');
        drawPlate(px + 65, py + 28, '#d96b27', '#ffd54f');
        drawPlate(px + 30, py + 62, '#ff85a2', '#fff59d');
        drawPlate(px + 65, py + 62, '#ffca28', '#e53935');
        break;
      }

      case 'meat_feeder': {
        ctx.fillStyle = 'rgba(20,48,12,0.28)';
        ctx.beginPath(); ctx.ellipse(px + 24, py + 42, 19, 6, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#5e3412';
        roundRect(ctx, px + 5, py + 17, 38, 24, 5); ctx.fill();
        ctx.fillStyle = '#cc8e47';
        roundRect(ctx, px + 8, py + 20, 32, 18, 4); ctx.fill();
        // Juicy Digi-Meat stacked inside!
        ctx.fillStyle = '#fff5e6';
        ctx.fillRect(px + 8, py + 16, 32, 5);
        ctx.fillStyle = '#b53126';
        roundRect(ctx, px + 12, py + 11, 24, 14, 6); ctx.fill();
        ctx.fillStyle = '#e85d4a';
        roundRect(ctx, px + 14, py + 12, 20, 10, 5); ctx.fill();
        ctx.fillStyle = '#ffa394';
        ctx.fillRect(px + 17, py + 14, 8, 3);
        break;
      }

      case 'scarecrow': {
        ctx.fillStyle = 'rgba(20,48,12,0.25)';
        ctx.beginPath(); ctx.ellipse(px + 24, py + 43, 13, 5, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#6e3d16';
        ctx.fillRect(px + 22, py + 18, 4, 24);
        ctx.fillRect(px + 9, py + 19, 30, 4);
        // Shaded denim tunic & red scarf
        ctx.fillStyle = '#2d68bd';
        roundRect(ctx, px + 15, py + 17, 18, 16, 4); ctx.fill();
        ctx.fillStyle = '#e53935';
        ctx.fillRect(px + 17, py + 17, 14, 4);
        // Burlap head & woven straw hat
        ctx.fillStyle = '#edd095';
        ctx.beginPath(); ctx.arc(px + 24, py + 12, 6, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#2b1a10';
        ctx.fillRect(px + 21, py + 11, 2, 2);
        ctx.fillRect(px + 26, py + 11, 2, 2);
        ctx.fillStyle = '#d9a12b';
        ctx.beginPath(); ctx.ellipse(px + 24, py + 7, 13, 4, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#f2c75c';
        roundRect(ctx, px + 17, py + 1, 14, 7, 3); ctx.fill();
        break;
      }

      case 'well': {
        ctx.fillStyle = 'rgba(20,48,12,0.3)';
        ctx.beginPath(); ctx.ellipse(px + 24, py + 43, 18, 6, 0, 0, Math.PI * 2); ctx.fill();
        // Stone well cylinder
        ctx.fillStyle = '#70777d';
        roundRect(ctx, px + 8, py + 24, 32, 18, 6); ctx.fill();
        ctx.fillStyle = '#9fa8b0';
        roundRect(ctx, px + 10, py + 24, 28, 13, 5); ctx.fill();
        ctx.fillStyle = '#2b8ae3';
        ctx.beginPath(); ctx.ellipse(px + 24, py + 26, 11, 4, 0, 0, Math.PI * 2); ctx.fill();
        // Wooden canopy posts & shingle roof
        ctx.fillStyle = '#6e3d16';
        ctx.fillRect(px + 10, py + 10, 4, 16);
        ctx.fillRect(px + 34, py + 10, 4, 16);
        ctx.fillStyle = '#c44b2d';
        ctx.beginPath();
        ctx.moveTo(px + 4, py + 13); ctx.lineTo(px + 24, py + 2); ctx.lineTo(px + 44, py + 13); ctx.closePath();
        ctx.fill();
        break;
      }
    }
  }

  // Detailed Multi-Stage Shaded Crops!
  function drawCrop(ctx, px, py, crop, time) {
    const def = CROPS[crop.type];
    if (!def) return;
    const pct = Math.min(1, crop.growth / def.growSec);
    const sway = Math.sin(time * 2.8 + px) * 1.3;

    if (pct < 0.3) {
      [[15, 20], [28, 23], [20, 32]].forEach(([sx, sy]) => {
        ctx.fillStyle = '#7a5220';
        ctx.beginPath(); ctx.ellipse(px + sx, py + sy + 1, 3, 2, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#f5e0a3';
        ctx.beginPath(); ctx.ellipse(px + sx, py + sy, 2.5, 1.8, 0, 0, Math.PI * 2); ctx.fill();
      });
    } else if (pct < 0.65) {
      ctx.fillStyle = '#2e8c1e';
      ctx.fillRect(px + 22, py + 22, 4, 12);
      ctx.fillStyle = '#52c732';
      ctx.beginPath(); ctx.ellipse(px + 17 + sway, py + 22, 6, 3.5, -0.4, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(px + 31 + sway, py + 22, 6, 3.5, 0.4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#9cf56e';
      ctx.fillRect(px + 15 + sway, py + 20, 4, 2);
    } else if (pct < 1) {
      ctx.fillStyle = '#247818';
      ctx.beginPath(); ctx.ellipse(px + 24, py + 26, 14, 10, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#4cc42d';
      ctx.beginPath(); ctx.ellipse(px + 24 + sway, py + 22, 12, 9, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#8ef056';
      ctx.beginPath(); ctx.ellipse(px + 21 + sway, py + 19, 6, 4, 0, 0, Math.PI * 2); ctx.fill();
    } else {
      const bob = Math.sin(time * 4.5 + px) * 1.8;
      // Lush leafy base
      ctx.fillStyle = '#2d8c1d';
      ctx.beginPath(); ctx.ellipse(px + 24, py + 32, 13, 6, 0, 0, Math.PI * 2); ctx.fill();
      if (crop.type === 'meat') {
        // Juicy shaded Digimon World Meat on Bone!
        ctx.fillStyle = '#fff5e4';
        roundRect(ctx, px + 7, py + 16 + bob, 34, 7, 3); ctx.fill();
        ctx.beginPath(); ctx.arc(px + 8, py + 17 + bob, 3.5, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(px + 8, py + 22 + bob, 3.5, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(px + 40, py + 17 + bob, 3.5, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(px + 40, py + 22 + bob, 3.5, 0, Math.PI * 2); ctx.fill();
        const mg = ctx.createLinearGradient(px, py + 8, px, py + 28);
        mg.addColorStop(0, '#f26b55'); mg.addColorStop(1, '#a82c22');
        ctx.fillStyle = mg;
        roundRect(ctx, px + 13, py + 9 + bob, 22, 19, 8); ctx.fill();
        ctx.fillStyle = '#ffb0a0';
        ctx.beginPath(); ctx.ellipse(px + 21, py + 14 + bob, 5, 2.5, -0.2, 0, Math.PI * 2); ctx.fill();
      } else if (crop.type === 'carrot') {
        ctx.fillStyle = '#3cb828';
        ctx.beginPath(); ctx.ellipse(px + 24 + sway, py + 11 + bob, 9, 6, 0, 0, Math.PI * 2); ctx.fill();
        const cg = ctx.createLinearGradient(px + 16, py + 14, px + 32, py + 34);
        cg.addColorStop(0, '#ff9800'); cg.addColorStop(1, '#d84315');
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.moveTo(px + 16, py + 16 + bob); ctx.lineTo(px + 32, py + 16 + bob); ctx.lineTo(px + 24, py + 37 + bob); ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#ffcc80';
        ctx.fillRect(px + 19, py + 19 + bob, 3, 9);
      } else if (crop.type === 'melon') {
        const mg = ctx.createRadialGradient(px + 20, py + 18 + bob, 2, px + 24, py + 23 + bob, 14);
        mg.addColorStop(0, '#fff59d'); mg.addColorStop(0.6, '#ffca28'); mg.addColorStop(1, '#cc8800');
        ctx.fillStyle = mg;
        ctx.beginPath(); ctx.arc(px + 24, py + 23 + bob, 12, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(180, 115, 0, 0.35)';
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.ellipse(px + 24, py + 23 + bob, 5, 11, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = '#388e3c';
        ctx.fillRect(px + 22, py + 7 + bob, 4, 6);
      } else {
        const bg = ctx.createRadialGradient(px + 20, py + 18 + bob, 2, px + 24, py + 24 + bob, 13);
        bg.addColorStop(0, '#ff7096'); bg.addColorStop(0.6, '#e5254e'); bg.addColorStop(1, '#9c0d2c');
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.moveTo(px + 14, py + 17 + bob); ctx.quadraticCurveTo(px + 24, py + 10 + bob, px + 34, py + 17 + bob);
        ctx.quadraticCurveTo(px + 32, py + 33 + bob, px + 24, py + 36 + bob);
        ctx.quadraticCurveTo(px + 16, py + 33 + bob, px + 14, py + 17 + bob);
        ctx.fill();
        ctx.fillStyle = '#3cb828';
        ctx.beginPath(); ctx.ellipse(px + 24, py + 14 + bob, 9, 4, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fff59d';
        [[19, 22], [27, 21], [23, 28]].forEach(([sx, sy]) => ctx.fillRect(px + sx, py + sy + bob, 2, 2));
      }

      // Golden ready sparkle
      if (Math.floor(time * 4 + px) % 2 === 0) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(px + 34, py + 7, 7, 2);
        ctx.fillRect(px + 36.5, py + 4.5, 2, 7);
      }
    }

    if (crop.fertilized && pct < 1) {
      ctx.fillStyle = '#ffe082';
      const fy = Math.floor((time * 12) % 9);
      ctx.fillRect(px + 9, py + 15 - fy, 3, 3);
      ctx.fillRect(px + 36, py + 33 - fy, 3, 3);
    }
  }

  // Shaded cute coiled Poop
  function drawPoop(ctx, x, y, time) {
    ctx.fillStyle = 'rgba(20,48,12,0.28)';
    ctx.beginPath(); ctx.ellipse(x, y + 7, 12, 4.5, 0, 0, Math.PI * 2); ctx.fill();
    const w = Math.sin(time * 5 + x) * 0.8;
    ctx.fillStyle = '#4a2a12';
    ctx.beginPath(); ctx.ellipse(x, y + 3, 11, 5.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(x, y - 3, 8, 4.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x + w, y - 8, 4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#9c5e2c';
    ctx.beginPath(); ctx.ellipse(x, y + 2.5, 9, 4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(x, y - 3, 6.5, 3.2, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#c9864d';
    ctx.fillRect(x - 5, y + 1, 5, 2);
    ctx.fillRect(x - 3, y - 4, 4, 1.5);
    ctx.fillStyle = 'rgba(180, 230, 95, 0.85)';
    const st = Math.floor(time * 4) % 4;
    ctx.fillRect(x - 6, y - 16 - st, 2, 5);
    ctx.fillRect(x + 5, y - 14 - ((st + 2) % 4), 2, 5);
  }

  // Lushly Shaded Mineral Town Chibi Farmer (smooth rounded sprite with blinking & cap shading!)
  function drawFarmer(ctx, player, time) {
    const o = FARMER_OUTFITS[player.outfit] || FARMER_OUTFITS.pete;
    const x = Math.round(player.x);
    const y = Math.round(player.y);
    const moving = player.moving;
    const step = moving ? Math.floor(time * 10) % 4 : 0;
    const bob = moving && (step === 1 || step === 3) ? -2 : 0;
    const legL = step === 1 ? -3 : (step === 3 ? 2 : 0);
    const legR = step === 3 ? -3 : (step === 1 ? 2 : 0);

    // Soft oval drop shadow
    ctx.fillStyle = 'rgba(18, 46, 12, 0.36)';
    ctx.beginPath(); ctx.ellipse(x, y + 14, 14, 5.5, 0, 0, Math.PI * 2); ctx.fill();

    // Rounded leather boots
    ctx.fillStyle = '#47250f';
    roundRect(ctx, x - 9, y + 6 + legL, 7, 7, 2); ctx.fill();
    roundRect(ctx, x + 2, y + 6 + legR, 7, 7, 2); ctx.fill();
    ctx.fillStyle = '#7a4522';
    ctx.fillRect(x - 8, y + 7 + legL, 5, 3);
    ctx.fillRect(x + 3, y + 7 + legR, 5, 3);

    // Body (shirt + shaded denim overalls)
    ctx.fillStyle = '#29170d';
    roundRect(ctx, x - 11, y - 8 + bob, 22, 17, 5); ctx.fill();
    ctx.fillStyle = o.shirt;
    roundRect(ctx, x - 9, y - 6 + bob, 18, 13, 4); ctx.fill();
    ctx.fillStyle = o.overallShade;
    roundRect(ctx, x - 9, y - 1 + bob, 18, 8, 3); ctx.fill();
    ctx.fillStyle = o.overalls;
    roundRect(ctx, x - 8, y - 2 + bob, 16, 7, 2); ctx.fill();
    ctx.fillRect(x - 6, y - 6 + bob, 3, 6);
    ctx.fillRect(x + 3, y - 6 + bob, 3, 6);
    ctx.fillStyle = '#ffe082';
    ctx.fillRect(x - 6, y - 1 + bob, 2, 2);
    ctx.fillRect(x + 4, y - 1 + bob, 2, 2);

    // Swinging arms
    const swing = player.swingTimer > 0 ? -7 : (moving ? legL : 0);
    ctx.fillStyle = o.shirtShade;
    roundRect(ctx, x - 13, y - 4 + bob + swing, 4, 8, 2); ctx.fill();
    roundRect(ctx, x + 9, y - 4 + bob - swing, 4, 8, 2); ctx.fill();
    ctx.fillStyle = o.skin;
    ctx.beginPath(); ctx.arc(x - 11, y + 4 + bob + swing, 2.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 11, y + 4 + bob - swing, 2.5, 0, Math.PI * 2); ctx.fill();

    // Expressive rounded chibi head!
    ctx.fillStyle = '#29170d';
    ctx.beginPath(); ctx.arc(x, y - 16 + bob, 12, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = o.skinShade;
    ctx.beginPath(); ctx.arc(x, y - 15 + bob, 10.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = o.skin;
    ctx.beginPath(); ctx.arc(x, y - 16.5 + bob, 9.8, 0, Math.PI * 2); ctx.fill();

    if (player.dir === 'up') {
      ctx.fillStyle = o.hair;
      ctx.beginPath(); ctx.arc(x, y - 16 + bob, 10.5, 0, Math.PI * 2); ctx.fill();
    } else {
      // Layered hair bangs
      ctx.fillStyle = o.hair;
      ctx.beginPath(); ctx.arc(x, y - 19 + bob, 10.2, Math.PI, Math.PI * 2); ctx.fill();
      ctx.fillRect(x - 10, y - 20 + bob, 4, 7);
      ctx.fillRect(x + 6, y - 20 + bob, 4, 7);
      ctx.fillStyle = o.hairLight;
      ctx.fillRect(x - 5, y - 23 + bob, 6, 3);

      // Expressive blinking eyes & rosy cheeks
      const ex = player.dir === 'left' ? -3 : (player.dir === 'right' ? 3 : 0);
      const blink = (Math.floor(time * 1.4) % 7 === 0) && ((time * 1.4) % 1 < 0.14);
      ctx.fillStyle = '#1f140d';
      if (blink) {
        ctx.fillRect(x - 6 + ex, y - 14 + bob, 3, 1.5);
        ctx.fillRect(x + 3 + ex, y - 14 + bob, 3, 1.5);
      } else {
        roundRect(ctx, x - 6 + ex, y - 17 + bob, 3.2, 5, 1); ctx.fill();
        roundRect(ctx, x + 2.8 + ex, y - 17 + bob, 3.2, 5, 1); ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(x - 5.5 + ex, y - 16.5 + bob, 1.4, 2);
        ctx.fillRect(x + 3.3 + ex, y - 16.5 + bob, 1.4, 2);
      }
      ctx.fillStyle = 'rgba(255, 128, 138, 0.72)';
      ctx.beginPath(); ctx.ellipse(x - 7.5 + ex, y - 11.5 + bob, 2.2, 1.4, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(x + 7.5 + ex, y - 11.5 + bob, 2.2, 1.4, 0, 0, Math.PI * 2); ctx.fill();
    }

    // Shaded Mineral Town Cap
    ctx.fillStyle = o.hatShade;
    ctx.beginPath(); ctx.ellipse(x, y - 23 + bob, 11.5, 6.5, 0, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillStyle = o.hat;
    ctx.beginPath(); ctx.ellipse(x, y - 24 + bob, 10.5, 6, 0, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillRect(x - 10, y - 25 + bob, 20, 4);
    ctx.fillStyle = o.hatLight;
    ctx.beginPath(); ctx.ellipse(x - 3, y - 27 + bob, 4.5, 2, -0.2, 0, Math.PI * 2); ctx.fill();
    // Brim
    ctx.fillStyle = o.hatShade;
    if (player.dir === 'left') roundRect(ctx, x - 15, y - 23 + bob, 7, 4, 2);
    else if (player.dir === 'right') roundRect(ctx, x + 8, y - 23 + bob, 7, 4, 2);
    else roundRect(ctx, x - 9, y - 23 + bob, 18, 3.5, 2);
    ctx.fill();

    // Nameplate
    if (player.name) {
      ctx.font = 'bold 11px "PingFang HK", "Noto Sans TC", sans-serif';
      const tw = ctx.measureText(player.name).width;
      ctx.fillStyle = 'rgba(34, 20, 10, 0.78)';
      roundRect(ctx, x - tw / 2 - 6, y - 46 + bob, tw + 12, 16, 5);
      ctx.fill();
      ctx.fillStyle = player.isLocal ? '#ffe082' : '#80deea';
      ctx.textAlign = 'center';
      ctx.fillText(player.name, x, y - 34 + bob);
    }
  }

  // Ambient drifting butterflies & fireflies for magical village life!
  function drawAmbientCritters(ctx, worldW, worldH, time, isNight) {
    for (let i = 0; i < 6; i++) {
      const bx = ((i * 197 + time * (16 + i * 3)) % (worldW - 80)) + 40;
      const by = 180 + ((i * 131) % (worldH - 240)) + Math.sin(time * 2.5 + i * 1.7) * 24;
      if (isNight) {
        // Twinkling fireflies!
        const alpha = 0.35 + Math.sin(time * 5 + i * 2) * 0.35;
        ctx.fillStyle = `rgba(255, 245, 130, ${alpha})`;
        ctx.beginPath(); ctx.arc(bx, by, 4, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(bx - 1, by - 1, 2, 2);
      } else {
        // Flapping pastel butterflies!
        const wing = Math.abs(Math.sin(time * 12 + i)) * 4 + 1;
        ctx.fillStyle = i % 2 === 0 ? '#fff59d' : '#ffabc9';
        ctx.fillRect(bx - wing, by - 2, wing, 4);
        ctx.fillRect(bx + 1, by - 2, wing, 4);
        ctx.fillStyle = '#3d2410';
        ctx.fillRect(bx, by - 1, 1, 3);
      }
    }
  }

  return {
    grassTiles, tilledTile, wateredTile, pathTile,
    drawPond, drawFarmhouse, drawVillageHatchery, drawMarketStall, drawTrainingArena,
    drawShippingBin, drawMailbox, drawBuilding, drawCrop, drawPoop, drawFarmer, drawAmbientCritters
  };
})();
