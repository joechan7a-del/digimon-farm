// GBA Harvest Moon: Friends of Mineral Town Style Pixel Renderer
// Tiles, Farmhouse, Shipping Bin, Mailbox, Festive Banquet Table, Red Lanterns, Blossom Trees, Farmers & Farm Props

const TILE_SIZE = 48; // 16x16 logical pixels scaled 3x -> 48px crisp GBA tiles

const BUILDABLES = {
  fence: {
    id: 'fence', name: '木圍欄', icon: '🪵', cost: 15, solid: true, w: 1, h: 1,
    desc: '圍起牧場同菜田，令農場更整齊'
  },
  path: {
    id: 'path', name: '石板小路', icon: '🧱', cost: 10, solid: false, w: 1, h: 1,
    desc: '鋪靚靚小路，行上去仲會行快少少！'
  },
  lantern: {
    id: 'lantern', name: '節日紅燈籠', icon: '🏮', cost: 35, solid: true, w: 1, h: 1,
    desc: '礦石鎮慶典風格紅燈籠，夜晚會發暖光！'
  },
  flowerbed: {
    id: 'flowerbed', name: '彩色花圃', icon: '🌼', cost: 25, solid: false, w: 1, h: 1,
    desc: '種滿繽紛野花，數碼暴龍行過會開心啲'
  },
  blossom_tree: {
    id: 'blossom_tree', name: '喜慶桃花樹', icon: '🌸', cost: 80, solid: true, w: 1, h: 1,
    desc: '掛滿紅絲帶嘅花樹，充滿過節氣氛！'
  },
  table: {
    id: 'table', name: '慶典大餐桌', icon: '🍽️', cost: 120, solid: true, w: 2, h: 2,
    desc: '藍格仔桌布擺滿美食！附近數碼暴龍心情會自然上升'
  },
  training_dummy: {
    id: 'training_dummy', name: '訓練木樁', icon: '🥊', cost: 90, solid: true, w: 1, h: 1,
    desc: '點擊可隨時訓練數碼暴龍，令佢哋快啲進化！'
  },
  pendulum_gym: {
    id: 'pendulum_gym', name: '暴龍機訓練台', icon: '📟', cost: 180, solid: true, w: 1, h: 1,
    desc: '高級訓練設施！搖擺訓練獎勵雙倍戰力！'
  },
  meat_feeder: {
    id: 'meat_feeder', name: '自動餵肉機', icon: '🍗', cost: 150, solid: true, w: 1, h: 1,
    desc: '自動從背包拎數碼肉餵俾肚餓嘅數碼暴龍！'
  },
  digi_house: {
    id: 'digi_house', name: '數碼木屋', icon: '🏠', cost: 200, solid: true, w: 2, h: 2,
    desc: '暖笠笠原木小屋，全農場數碼暴龍體力恢復加快'
  },
  scarecrow: {
    id: 'scarecrow', name: '稻草人', icon: '🌾', cost: 70, solid: true, w: 1, h: 1,
    desc: '令周圍農作物成長速度提升 30%！'
  },
  egg_nest: {
    id: 'egg_nest', name: '保暖孵化巢', icon: '🪺', cost: 110, solid: false, w: 1, h: 1,
    desc: '令附近數碼蛋孵化速度加倍！'
  }
};

const FARMER_OUTFITS = {
  pete: {
    id: 'pete', name: '礦石藍帽仔', hat: '#2c8ae8', hatShade: '#1c5ea8',
    hair: '#8a4b22', shirt: '#ffffff', overalls: '#2e6bd1', overallShade: '#1b4799', skin: '#ffd5ad'
  },
  claire: {
    id: 'claire', name: '紅帽農莊妹', hat: '#e53935', hatShade: '#a61c1c',
    hair: '#f2c14e', shirt: '#fff5f7', overalls: '#e85d8c', overallShade: '#b53864', skin: '#ffd8b8'
  },
  green: {
    id: 'green', name: '森之小農夫', hat: '#2e9e4f', hatShade: '#1c6e34',
    hair: '#5c3824', shirt: '#fff9e6', overalls: '#4b7a38', overallShade: '#315423', skin: '#ffd5ad'
  },
  gold: {
    id: 'gold', name: '黃金牛仔', hat: '#e8b338', hatShade: '#b07e19',
    hair: '#3d281c', shirt: '#e04f3e', overalls: '#3a5fa0', overallShade: '#243f70', skin: '#f5c799'
  }
};

const WorldSprites = (() => {
  // Helper to draw crisp pixel blocks on a 16x16 logical grid scaled by 3 (48x48)
  function makeCanvas(w, h, drawFn) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    drawFn(g, w, h);
    return c;
  }

  // Generate 4 organic Mineral Town meadow grass tile variations (16x16 logical px * 3)
  const grassTiles = [0, 1, 2, 3].map(variant =>
    makeCanvas(48, 48, g => {
      const S = 3;
      g.fillStyle = '#5bc418';
      g.fillRect(0, 0, 48, 48);
      // Warm sunny pixel dither
      const dots = [
        [2, 2, '#69d420'], [3, 2, '#69d420'], [10, 4, '#4eb012'], [11, 5, '#4eb012'],
        [5, 9, '#69d420'], [6, 10, '#4eb012'], [13, 12, '#69d420'], [1, 13, '#4eb012'],
        [8, 1, '#69d420'], [14, 7, '#4eb012']
      ];
      dots.forEach(([x, y, col]) => {
        g.fillStyle = col;
        g.fillRect(((x + variant * 5) % 16) * S, ((y + variant * 3) % 16) * S, S, S);
      });
      // Little grass blades
      if (variant === 1 || variant === 3) {
        const bx = variant === 1 ? 4 : 10;
        const by = variant === 1 ? 6 : 11;
        g.fillStyle = '#40990e';
        g.fillRect(bx * S, by * S, S, S * 2);
        g.fillRect((bx + 2) * S, (by + 1) * S, S, S);
        g.fillStyle = '#7de62e';
        g.fillRect((bx + 1) * S, (by - 1) * S, S, S * 2);
      }
      // Occasional tiny Mineral Town wildflowers or red petals (just like top-right of reference image!)
      if (variant === 2) {
        g.fillStyle = '#ffeb55';
        g.fillRect(11 * S, 4 * S, S, S);
        g.fillStyle = '#ffffff';
        g.fillRect(10 * S, 4 * S, S, S);
        g.fillRect(12 * S, 4 * S, S, S);
        g.fillRect(11 * S, 3 * S, S, S);
      }
      if (variant === 3) {
        g.fillStyle = '#d93829';
        g.fillRect(3 * S, 12 * S, S, S);
        g.fillStyle = '#f55a42';
        g.fillRect(5 * S, 10 * S, S, S);
      }
    })
  );

  // Tilled soil & watered soil (classic Mineral Town warm rich soil with furrows)
  const tilledTile = makeCanvas(48, 48, g => {
    const S = 3;
    g.fillStyle = '#5bc418';
    g.fillRect(0, 0, 48, 48);
    g.fillStyle = '#804c24';
    g.fillRect(S, S, 14 * S, 14 * S);
    g.fillStyle = '#a86b3a';
    g.fillRect(2 * S, 2 * S, 12 * S, 12 * S);
    // Horizontal plow ridges
    for (let row = 3; row <= 11; row += 3) {
      g.fillStyle = '#bd7d48';
      g.fillRect(2 * S, row * S, 12 * S, S);
      g.fillStyle = '#8a5228';
      g.fillRect(2 * S, (row + 1) * S, 12 * S, S);
    }
  });

  const wateredTile = makeCanvas(48, 48, g => {
    const S = 3;
    g.fillStyle = '#5bc418';
    g.fillRect(0, 0, 48, 48);
    g.fillStyle = '#472611';
    g.fillRect(S, S, 14 * S, 14 * S);
    g.fillStyle = '#633719';
    g.fillRect(2 * S, 2 * S, 12 * S, 12 * S);
    for (let row = 3; row <= 11; row += 3) {
      g.fillStyle = '#754320';
      g.fillRect(2 * S, row * S, 12 * S, S);
      g.fillStyle = '#4f2a12';
      g.fillRect(2 * S, (row + 1) * S, 12 * S, S);
    }
  });

  // Stone path tile
  const pathTile = makeCanvas(48, 48, g => {
    const S = 3;
    g.fillStyle = '#d4b886';
    g.fillRect(0, 0, 48, 48);
    const stones = [
      [1, 1, 6, 5, '#e8d4ad', '#b89664'],
      [8, 1, 7, 6, '#e2cba0', '#b89664'],
      [1, 7, 7, 7, '#e2cba0', '#b89664'],
      [9, 8, 6, 6, '#eddab6', '#b89664']
    ];
    stones.forEach(([x, y, w, h, top, bot]) => {
      g.fillStyle = bot;
      g.fillRect(x * S, y * S, w * S, h * S);
      g.fillStyle = top;
      g.fillRect(x * S, y * S, (w - 1) * S, (h - 1) * S);
    });
  });

  // Draw shimmering farm pond tile with cozy Mineral Town shoreline rim
  function drawWaterTile(ctx, px, py, time, edges = {}) {
    const S = 3;
    ctx.fillStyle = '#5bc418';
    ctx.fillRect(px, py, 48, 48);
    // Warm sandy bank outline on outer pond edges
    const l = edges.left ? S : 0;
    const r = edges.right ? S : 0;
    const t = edges.top ? S : 0;
    const b = edges.bottom ? S : 0;
    ctx.fillStyle = '#c9a96e';
    ctx.fillRect(px + l, py + t, 48 - l - r, 48 - t - b);
    ctx.fillStyle = '#257dc4';
    ctx.fillRect(px + l + (edges.left ? S : 0), py + t + (edges.top ? S : 0),
      48 - (edges.left ? 2 * S : 0) - (edges.right ? 2 * S : 0),
      48 - (edges.top ? 2 * S : 0) - (edges.bottom ? 2 * S : 0));
    ctx.fillStyle = '#42a8f5';
    ctx.fillRect(px + l + (edges.left ? 2 * S : 0), py + t + (edges.top ? 2 * S : 0),
      48 - (edges.left ? 3 * S : 0) - (edges.right ? 3 * S : 0),
      48 - (edges.top ? 3 * S : 0) - (edges.bottom ? 3 * S : 0));
    const shift = Math.floor(time * 2.2) % 4;
    ctx.fillStyle = '#a8e6ff';
    ctx.fillRect(px + (4 + shift) * S, py + 5 * S, 4 * S, S);
    ctx.fillRect(px + (8 - shift) * S, py + 11 * S, 4 * S, S);
  }

  // Draw the iconic Honey-Wood Mineral Town Farmhouse (top of the farm, 7x3 tiles)
  function drawFarmhouse(ctx, px, py, wTiles, hTiles) {
    const S = 3;
    const W = wTiles * TILE_SIZE;
    const H = hTiles * TILE_SIZE;

    // Ground shadow
    ctx.fillStyle = 'rgba(20, 48, 12, 0.28)';
    ctx.fillRect(px + 6, py + H - 6, W - 4, 14);

    // Main honey-wood wall
    ctx.fillStyle = '#e5be78';
    ctx.fillRect(px, py + 24, W, H - 24);

    // Vertical wood planks
    for (let x = px; x < px + W; x += 12) {
      ctx.fillStyle = '#cf9e52';
      ctx.fillRect(x, py + 24, 3, H - 24);
      ctx.fillStyle = '#f2d394';
      ctx.fillRect(x + 3, py + 24, 3, H - 24);
    }

    // Horizontal dark wood beams & base trim
    ctx.fillStyle = '#8f5928';
    ctx.fillRect(px, py + 24, W, 6);
    ctx.fillRect(px, py + H - 15, W, 6);
    ctx.fillStyle = '#a86e37';
    ctx.fillRect(px, py + H - 9, W, 9);
    ctx.fillStyle = '#5c3514';
    ctx.fillRect(px, py + H - 3, W, 3);

    // Warm pitched shingle roof strip at top
    ctx.fillStyle = '#c47b35';
    ctx.fillRect(px - 6, py, W + 12, 26);
    ctx.fillStyle = '#de974b';
    ctx.fillRect(px - 3, py + 3, W + 6, 10);
    for (let x = px; x < px + W; x += 18) {
      ctx.fillStyle = '#9e5c21';
      ctx.fillRect(x, py + 14, 15, 4);
      ctx.fillRect(x + 6, py + 20, 12, 4);
    }
    ctx.fillStyle = '#5c3514';
    ctx.fillRect(px - 6, py + 24, W + 12, 3);

    // Helper for Mineral Town framed windows
    function drawWindow(wx, wy) {
      ctx.fillStyle = '#7a481e';
      ctx.fillRect(wx - 3, wy - 3, 42, 42);
      ctx.fillStyle = '#c78942';
      ctx.fillRect(wx, wy, 36, 36);
      // Sky-blue/mint panes
      ctx.fillStyle = '#7bb8b0';
      ctx.fillRect(wx + 4, wy + 4, 28, 28);
      ctx.fillStyle = '#a7dbd3';
      ctx.fillRect(wx + 6, wy + 6, 10, 10);
      ctx.fillRect(wx + 20, wy + 6, 10, 10);
      // Cross mullions
      ctx.fillStyle = '#8f5928';
      ctx.fillRect(wx + 16, wy + 2, 4, 32);
      ctx.fillRect(wx + 2, wy + 16, 32, 4);
      // Sill
      ctx.fillStyle = '#a86e37';
      ctx.fillRect(wx - 5, wy + 36, 46, 6);
    }

    drawWindow(px + 26, py + 44);
    drawWindow(px + 136, py + 44);
    drawWindow(px + 270, py + 44);

    // Wooden ladder leaning between left & middle window (just like the reference image!)
    const lx = px + 88;
    ctx.fillStyle = '#7a481e';
    ctx.fillRect(lx, py + 26, 6, H - 30);
    ctx.fillRect(lx + 24, py + 26, 6, H - 30);
    for (let ly = py + 34; ly < py + H - 10; ly += 14) {
      ctx.fillStyle = '#9e622b';
      ctx.fillRect(lx + 4, ly, 22, 5);
    }

    // Front Door with festive red couplets & red 福 diamond (directly from user's reference image!)
    const dx = px + 202;
    const dy = py + 46;
    // Red side couplets
    ctx.fillStyle = '#d92626';
    ctx.fillRect(dx - 12, dy + 4, 9, 64);
    ctx.fillRect(dx + 49, dy + 4, 9, 64);
    ctx.fillStyle = '#ffd54f';
    for (let cy = dy + 12; cy < dy + 60; cy += 12) {
      ctx.fillRect(dx - 9, cy, 3, 5);
      ctx.fillRect(dx + 52, cy, 3, 5);
    }
    // Door frame & wood door
    ctx.fillStyle = '#6e3f18';
    ctx.fillRect(dx - 2, dy - 2, 50, 82);
    ctx.fillStyle = '#b87a3d';
    ctx.fillRect(dx + 2, dy + 2, 42, 78);
    ctx.fillStyle = '#9c622c';
    ctx.fillRect(dx + 8, dy + 8, 30, 32);
    ctx.fillRect(dx + 8, dy + 46, 30, 28);
    // Red festive 福 diamond on door
    ctx.fillStyle = '#e02424';
    ctx.fillRect(dx + 18, dy + 14, 10, 10);
    ctx.fillRect(dx + 15, dy + 17, 16, 4);
    ctx.fillRect(dx + 21, dy + 11, 4, 16);
    ctx.fillStyle = '#ffd54f';
    ctx.fillRect(dx + 21, dy + 17, 4, 4);
    // Brass doorknob
    ctx.fillStyle = '#ffd54f';
    ctx.fillRect(dx + 36, dy + 42, 4, 5);
  }

  // Shipping bin (Mineral Town curved wooden bin!)
  function drawShippingBin(ctx, px, py) {
    ctx.fillStyle = 'rgba(20, 48, 12, 0.30)';
    ctx.beginPath();
    ctx.ellipse(px + 24, py + 42, 20, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    // Base box
    ctx.fillStyle = '#7d4a1e';
    ctx.fillRect(px + 5, py + 12, 38, 30);
    ctx.fillStyle = '#d9a45b';
    ctx.fillRect(px + 8, py + 15, 32, 24);
    // Curved slatted lid
    ctx.fillStyle = '#f0c67d';
    ctx.fillRect(px + 7, py + 8, 34, 12);
    ctx.fillStyle = '#b37a36';
    for (let x = px + 12; x < px + 38; x += 7) {
      ctx.fillRect(x, py + 9, 3, 28);
    }
    // Iron clasp
    ctx.fillStyle = '#5c3514';
    ctx.fillRect(px + 20, py + 18, 8, 6);
    ctx.fillStyle = '#ffd54f';
    ctx.fillRect(px + 22, py + 20, 4, 3);
  }

  // Mailbox (Mineral Town yellow/wood mailbox!)
  function drawMailbox(ctx, px, py, hasMail = false) {
    ctx.fillStyle = 'rgba(20, 48, 12, 0.28)';
    ctx.beginPath();
    ctx.ellipse(px + 24, py + 42, 12, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Post
    ctx.fillStyle = '#855024';
    ctx.fillRect(px + 21, py + 24, 6, 18);
    // Box
    ctx.fillStyle = '#9e6828';
    ctx.fillRect(px + 10, py + 10, 28, 17);
    ctx.fillStyle = '#edd17b';
    ctx.fillRect(px + 13, py + 13, 22, 11);
    // Envelope mark
    ctx.fillStyle = '#b88635';
    ctx.fillRect(px + 16, py + 17, 16, 2);
    if (hasMail) {
      ctx.fillStyle = '#e53935';
      ctx.fillRect(px + 35, py + 6, 6, 10);
    }
  }

  // Draw buildable props
  function drawBuilding(ctx, b, time, gridLookup) {
    const px = b.x * TILE_SIZE;
    const py = b.y * TILE_SIZE;
    const def = BUILDABLES[b.type];
    if (!def) return;

    switch (b.type) {
      case 'path':
        ctx.drawImage(pathTile, px, py);
        break;

      case 'fence': {
        ctx.fillStyle = 'rgba(20,48,12,0.22)';
        ctx.fillRect(px + 6, py + 36, 36, 8);
        // Connecting rails
        const hasLeft = gridLookup && gridLookup(b.x - 1, b.y) === 'fence';
        const hasRight = gridLookup && gridLookup(b.x + 1, b.y) === 'fence';
        const hasUp = gridLookup && gridLookup(b.x, b.y - 1) === 'fence';
        const hasDown = gridLookup && gridLookup(b.x, b.y + 1) === 'fence';
        ctx.fillStyle = '#b3763b';
        if (hasLeft) { ctx.fillRect(px, py + 18, 22, 6); ctx.fillRect(px, py + 30, 22, 6); }
        if (hasRight) { ctx.fillRect(px + 26, py + 18, 22, 6); ctx.fillRect(px + 26, py + 30, 22, 6); }
        if (hasUp) { ctx.fillRect(px + 20, py, 8, 24); }
        if (hasDown) { ctx.fillRect(px + 20, py + 24, 8, 24); }
        // Center post
        ctx.fillStyle = '#6e3f18';
        ctx.fillRect(px + 16, py + 8, 16, 34);
        ctx.fillStyle = '#d99e57';
        ctx.fillRect(px + 19, py + 10, 10, 28);
        ctx.fillStyle = '#f2c985';
        ctx.fillRect(px + 19, py + 10, 10, 5);
        break;
      }

      case 'lantern': {
        // Festive red lantern on stand (inspired by reference image!)
        ctx.fillStyle = 'rgba(20,48,12,0.26)';
        ctx.beginPath();
        ctx.ellipse(px + 24, py + 42, 13, 5, 0, 0, Math.PI * 2);
        ctx.fill();
        // Stand
        ctx.fillStyle = '#c4962b';
        ctx.fillRect(px + 21, py + 28, 6, 14);
        ctx.fillStyle = '#f2d04e';
        ctx.fillRect(px + 19, py + 36, 10, 5);
        // Red lantern body
        const glow = 0.85 + Math.sin(time * 4 + b.x) * 0.15;
        ctx.fillStyle = '#8c1414';
        ctx.fillRect(px + 9, py + 10, 30, 20);
        ctx.fillStyle = '#e82e20';
        ctx.fillRect(px + 12, py + 12, 24, 16);
        ctx.fillStyle = `rgba(255, 220, 90, ${glow})`;
        ctx.fillRect(px + 18, py + 15, 12, 10);
        ctx.fillStyle = '#b81d18';
        ctx.fillRect(px + 23, py + 12, 2, 16);
        // Top cap
        ctx.fillStyle = '#ffd54f';
        ctx.fillRect(px + 18, py + 7, 12, 4);
        break;
      }

      case 'flowerbed': {
        const flowers = [
          [10, 12, '#ff6b9d'], [28, 10, '#ffd54f'], [18, 28, '#66b8ff'], [34, 28, '#ff7043']
        ];
        flowers.forEach(([fx, fy, col], i) => {
          const sway = Math.round(Math.sin(time * 2.5 + i + b.x) * 1.5);
          ctx.fillStyle = '#2c8c1d';
          ctx.fillRect(px + fx + 3, py + fy + 5, 3, 7);
          ctx.fillStyle = col;
          ctx.fillRect(px + fx + sway, py + fy, 9, 6);
          ctx.fillRect(px + fx + 2 + sway, py + fy - 2, 5, 10);
          ctx.fillStyle = '#fff9c4';
          ctx.fillRect(px + fx + 3 + sway, py + fy + 1, 3, 4);
        });
        break;
      }

      case 'blossom_tree': {
        // Mineral Town festive blossom tree (directly from bottom-right of user's image!)
        ctx.fillStyle = 'rgba(20,48,12,0.3)';
        ctx.beginPath();
        ctx.ellipse(px + 24, py + 43, 20, 7, 0, 0, Math.PI * 2);
        ctx.fill();
        // Trunk & dark spreading branches
        ctx.fillStyle = '#5c3618';
        ctx.fillRect(px + 19, py + 16, 10, 26);
        ctx.fillStyle = '#7d4d25';
        ctx.fillRect(px + 21, py + 18, 5, 22);
        // Branches
        ctx.fillStyle = '#4f2c12';
        ctx.fillRect(px + 8, py + 14, 32, 4);
        ctx.fillRect(px + 12, py + 6, 24, 4);
        ctx.fillRect(px + 6, py + 8, 5, 10);
        ctx.fillRect(px + 37, py + 8, 5, 10);
        // Festive green leaves & dangling red ribbons/blossoms!
        const spots = [
          [6, 4, '#2f8a1e'], [16, 0, '#3ca326'], [28, 2, '#2f8a1e'], [36, 6, '#3ca326'],
          [10, 12, '#3ca326'], [26, 12, '#2f8a1e'], [18, 6, '#50bd35']
        ];
        spots.forEach(([sx, sy, col]) => {
          ctx.fillStyle = col;
          ctx.fillRect(px + sx, py + sy, 9, 7);
        });
        const redCharms = [[7, 16], [15, 10], [31, 14], [38, 18], [22, 4]];
        redCharms.forEach(([rx, ry], idx) => {
          const sway = Math.round(Math.sin(time * 3 + idx) * 1);
          ctx.fillStyle = '#e52521';
          ctx.fillRect(px + rx + sway, py + ry, 5, 7);
          ctx.fillStyle = '#ffd54f';
          ctx.fillRect(px + rx + 1 + sway, py + ry + 1, 3, 2);
        });
        break;
      }

      case 'table': {
        // 2x2 Mineral Town Festive Picnic Banquet Table (from bottom-left of reference!)
        const W = TILE_SIZE * 2;
        const H = TILE_SIZE * 2;
        ctx.fillStyle = 'rgba(20,48,12,0.25)';
        ctx.fillRect(px + 6, py + 10, W - 12, H - 10);
        // Woven straw picnic mat underneath
        ctx.fillStyle = '#e3d5aa';
        ctx.fillRect(px + 2, py + 4, W - 4, H - 8);
        ctx.fillStyle = '#c4b17c';
        for (let y = py + 8; y < py + H - 8; y += 8) {
          ctx.fillRect(px + 4, y, W - 8, 2);
        }
        // Blue gingham tablecloth
        ctx.fillStyle = '#5c9cd6';
        ctx.fillRect(px + 12, py + 10, W - 24, H - 20);
        ctx.fillStyle = '#f2f7ff';
        for (let gx = px + 16; gx < px + W - 16; gx += 10) {
          for (let gy = py + 14; gy < py + H - 14; gy += 10) {
            ctx.fillRect(gx, gy, 6, 6);
          }
        }
        // Delicious dishes on the table!
        // Salad bowl
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(px + 20, py + 18, 18, 14);
        ctx.fillStyle = '#4caf50';
        ctx.fillRect(px + 22, py + 20, 14, 10);
        ctx.fillStyle = '#e53935';
        ctx.fillRect(px + 26, py + 22, 4, 4);
        // Roast meat / pie
        ctx.fillStyle = '#fff8e1';
        ctx.fillRect(px + 54, py + 18, 20, 14);
        ctx.fillStyle = '#d47c2a';
        ctx.fillRect(px + 56, py + 20, 16, 10);
        ctx.fillStyle = '#ffd54f';
        ctx.fillRect(px + 60, py + 22, 6, 4);
        // Cake & fruit
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(px + 20, py + 52, 18, 16);
        ctx.fillStyle = '#ff8a9e';
        ctx.fillRect(px + 23, py + 54, 12, 10);
        ctx.fillStyle = '#e53935';
        ctx.fillRect(px + 27, py + 52, 4, 4);
        // Sushi / pasta platter
        ctx.fillStyle = '#e3f2fd';
        ctx.fillRect(px + 54, py + 52, 20, 16);
        ctx.fillStyle = '#ffca28';
        ctx.fillRect(px + 57, py + 55, 14, 10);
        ctx.fillStyle = '#e53935';
        ctx.fillRect(px + 61, py + 57, 6, 4);
        break;
      }

      case 'training_dummy': {
        ctx.fillStyle = 'rgba(20,48,12,0.28)';
        ctx.beginPath();
        ctx.ellipse(px + 24, py + 42, 14, 6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#6e3f18';
        ctx.fillRect(px + 20, py + 22, 8, 20);
        // Crossbar arms
        ctx.fillStyle = '#9c622c';
        ctx.fillRect(px + 8, py + 16, 32, 7);
        // Straw target body
        ctx.fillStyle = '#d9a45b';
        ctx.fillRect(px + 14, py + 6, 20, 22);
        ctx.fillStyle = '#fff3d6';
        ctx.fillRect(px + 17, py + 10, 14, 14);
        // Red bullseye
        ctx.fillStyle = '#e53935';
        ctx.fillRect(px + 20, py + 13, 8, 8);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(px + 22, py + 15, 4, 4);
        break;
      }

      case 'pendulum_gym': {
        // Retro Color Digimon Pendulum Arcade Stand!
        ctx.fillStyle = 'rgba(20,48,12,0.3)';
        ctx.beginPath();
        ctx.ellipse(px + 24, py + 43, 18, 6, 0, 0, Math.PI * 2);
        ctx.fill();
        // Pedestal
        ctx.fillStyle = '#455a64';
        ctx.fillRect(px + 14, py + 32, 20, 11);
        // Pendulum shell (iconic blue & gold V-pet frame!)
        ctx.fillStyle = '#154385';
        ctx.fillRect(px + 6, py + 6, 36, 28);
        ctx.fillStyle = '#2b7de9';
        ctx.fillRect(px + 9, py + 9, 30, 22);
        // Brick bezel
        ctx.fillStyle = '#ffd54f';
        ctx.fillRect(px + 11, py + 11, 20, 18);
        // Animated backlit color LCD screen
        ctx.fillStyle = '#c8f7dc';
        ctx.fillRect(px + 13, py + 13, 16, 14);
        const pulse = Math.floor(time * 4) % 2;
        ctx.fillStyle = pulse ? '#ff5722' : '#2e7d32';
        ctx.fillRect(px + 17, py + 16, 8, 8);
        // 3 buttons A/B/C
        ctx.fillStyle = '#ff5252';
        ctx.fillRect(px + 33, py + 12, 4, 4);
        ctx.fillStyle = '#ffd54f';
        ctx.fillRect(px + 33, py + 18, 4, 4);
        ctx.fillStyle = '#69f0ae';
        ctx.fillRect(px + 33, py + 24, 4, 4);
        break;
      }

      case 'meat_feeder': {
        ctx.fillStyle = 'rgba(20,48,12,0.28)';
        ctx.beginPath();
        ctx.ellipse(px + 24, py + 42, 18, 6, 0, 0, Math.PI * 2);
        ctx.fill();
        // Wooden trough
        ctx.fillStyle = '#7a481e';
        ctx.fillRect(px + 6, py + 18, 36, 22);
        ctx.fillStyle = '#c98e49';
        ctx.fillRect(px + 9, py + 21, 30, 16);
        // Pile of Digi-Meat inside!
        ctx.fillStyle = '#d9534f';
        ctx.fillRect(px + 12, py + 12, 14, 12);
        ctx.fillRect(px + 24, py + 14, 12, 10);
        ctx.fillStyle = '#fff5e6';
        ctx.fillRect(px + 8, py + 16, 5, 4);
        ctx.fillRect(px + 35, py + 17, 5, 4);
        break;
      }

      case 'digi_house': {
        const W = TILE_SIZE * 2;
        const H = TILE_SIZE * 2;
        ctx.fillStyle = 'rgba(20,48,12,0.3)';
        ctx.fillRect(px + 6, py + H - 10, W - 12, 12);
        // Warm roof
        ctx.fillStyle = '#d9483b';
        ctx.fillRect(px + 4, py + 6, W - 8, 34);
        ctx.fillStyle = '#f26b5b';
        ctx.fillRect(px + 10, py + 10, W - 20, 14);
        // Wood walls
        ctx.fillStyle = '#e5be78';
        ctx.fillRect(px + 10, py + 40, W - 20, H - 46);
        ctx.fillStyle = '#8f5928';
        ctx.fillRect(px + 10, py + 40, W - 20, 5);
        // Cute arched Digimon doorway
        ctx.fillStyle = '#4a2b12';
        ctx.fillRect(px + 34, py + 56, 28, 34);
        ctx.fillStyle = '#6e421d';
        ctx.fillRect(px + 38, py + 60, 20, 30);
        // Paw emblem above door
        ctx.fillStyle = '#ffd54f';
        ctx.fillRect(px + 42, py + 20, 12, 10);
        ctx.fillRect(px + 44, py + 16, 8, 4);
        break;
      }

      case 'scarecrow': {
        ctx.fillStyle = 'rgba(20,48,12,0.25)';
        ctx.beginPath();
        ctx.ellipse(px + 24, py + 42, 12, 5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#7a481e';
        ctx.fillRect(px + 22, py + 20, 4, 22);
        ctx.fillRect(px + 10, py + 20, 28, 4);
        // Blue coat
        ctx.fillStyle = '#3b7bd6';
        ctx.fillRect(px + 16, py + 18, 16, 14);
        // Head & straw hat
        ctx.fillStyle = '#f5d79b';
        ctx.fillRect(px + 18, py + 8, 12, 11);
        ctx.fillStyle = '#241811';
        ctx.fillRect(px + 20, py + 12, 2, 2);
        ctx.fillRect(px + 26, py + 12, 2, 2);
        ctx.fillStyle = '#e8b638';
        ctx.fillRect(px + 12, py + 6, 24, 4);
        ctx.fillRect(px + 17, py + 2, 14, 5);
        break;
      }

      case 'egg_nest': {
        ctx.fillStyle = 'rgba(20,48,12,0.22)';
        ctx.beginPath();
        ctx.ellipse(px + 24, py + 34, 19, 10, 0, 0, Math.PI * 2);
        ctx.fill();
        // Golden straw nest
        ctx.fillStyle = '#c48f2b';
        ctx.beginPath();
        ctx.ellipse(px + 24, py + 29, 19, 12, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#f2cc63';
        ctx.beginPath();
        ctx.ellipse(px + 24, py + 27, 16, 9, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#9e6f1e';
        ctx.beginPath();
        ctx.ellipse(px + 24, py + 27, 10, 5, 0, 0, Math.PI * 2);
        ctx.fill();
        break;
      }
    }
  }

  // Draw growing crop on soil tile
  function drawCrop(ctx, px, py, crop, time) {
    const def = CROPS[crop.type];
    if (!def) return;
    const pct = Math.min(1, crop.growth / def.growSec);
    const sway = Math.sin(time * 3 + px) * 1.2;

    if (pct < 0.3) {
      // Seeds
      ctx.fillStyle = '#f5e0a3';
      ctx.fillRect(px + 14, py + 18, 4, 4);
      ctx.fillRect(px + 26, py + 22, 4, 4);
      ctx.fillRect(px + 18, py + 30, 4, 4);
    } else if (pct < 0.65) {
      // Cute green sprouts
      ctx.fillStyle = '#40b825';
      ctx.fillRect(px + 18, py + 24, 4, 10);
      ctx.fillRect(px + 12, py + 20, 7, 5);
      ctx.fillRect(px + 21, py + 20, 7, 5);
      ctx.fillStyle = '#8ef046';
      ctx.fillRect(px + 14, py + 21, 3, 2);
      ctx.fillRect(px + 23, py + 21, 3, 2);
    } else if (pct < 1) {
      // Growing leafy plant
      ctx.fillStyle = '#2d9619';
      ctx.fillRect(px + 14, py + 16, 20, 18);
      ctx.fillStyle = '#5cd936';
      ctx.fillRect(px + 16, py + 14, 16, 12);
      ctx.fillRect(px + 10, py + 20, 8, 8);
      ctx.fillRect(px + 30, py + 20, 8, 8);
    } else {
      // Ripe harvestable crop with gentle bounce + sparkle!
      const bob = Math.sin(time * 5 + px) * 2;
      if (crop.type === 'meat') {
        // Classic Digimon World growing Meat on a vine!!
        ctx.fillStyle = '#2e8c1e';
        ctx.fillRect(px + 21, py + 26, 6, 12);
        ctx.fillRect(px + 12, py + 30, 10, 5);
        ctx.fillRect(px + 26, py + 30, 10, 5);
        // Bone sticking out
        ctx.fillStyle = '#fff8eb';
        ctx.fillRect(px + 8, py + 15 + bob, 32, 6);
        ctx.fillRect(px + 7, py + 13 + bob, 4, 10);
        ctx.fillRect(px + 37, py + 13 + bob, 4, 10);
        // Juicy pink-brown meat hunk
        ctx.fillStyle = '#9e2a24';
        ctx.fillRect(px + 13, py + 9 + bob, 22, 18);
        ctx.fillStyle = '#e05a47';
        ctx.fillRect(px + 15, py + 11 + bob, 18, 14);
        ctx.fillStyle = '#ff9d8a';
        ctx.fillRect(px + 17, py + 13 + bob, 8, 4);
      } else if (crop.type === 'carrot') {
        ctx.fillStyle = '#3ab025';
        ctx.fillRect(px + 18 + sway, py + 6 + bob, 12, 12);
        ctx.fillStyle = '#f57c00';
        ctx.fillRect(px + 16, py + 17 + bob, 16, 16);
        ctx.fillRect(px + 19, py + 32 + bob, 10, 6);
        ctx.fillStyle = '#ffb74d';
        ctx.fillRect(px + 19, py + 19 + bob, 5, 10);
      } else if (crop.type === 'melon') {
        ctx.fillStyle = '#2e8c1e';
        ctx.fillRect(px + 20, py + 6 + bob, 8, 6);
        ctx.fillStyle = '#e0a016';
        ctx.fillRect(px + 11, py + 12 + bob, 26, 24);
        ctx.fillStyle = '#ffd54f';
        ctx.fillRect(px + 14, py + 14 + bob, 20, 18);
        ctx.fillStyle = '#fff59d';
        ctx.fillRect(px + 17, py + 16 + bob, 8, 6);
      } else if (crop.type === 'berry') {
        ctx.fillStyle = '#38a825';
        ctx.fillRect(px + 16, py + 9 + bob, 16, 6);
        ctx.fillStyle = '#d92644';
        ctx.fillRect(px + 14, py + 14 + bob, 20, 18);
        ctx.fillRect(px + 18, py + 31 + bob, 12, 5);
        ctx.fillStyle = '#ff8a9e';
        ctx.fillRect(px + 17, py + 17 + bob, 5, 6);
        ctx.fillStyle = '#fff176';
        ctx.fillRect(px + 18, py + 24 + bob, 3, 3);
        ctx.fillRect(px + 26, py + 20 + bob, 3, 3);
      }

      // Ready sparkle!
      if (Math.floor(time * 4 + px) % 2 === 0) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(px + 35, py + 6, 6, 2);
        ctx.fillRect(px + 37, py + 4, 2, 6);
      }
    }

    // Fertilizer sparkle indicator
    if (crop.fertilized && pct < 1) {
      ctx.fillStyle = '#ffe082';
      const fy = Math.floor((time * 12) % 8);
      ctx.fillRect(px + 9, py + 14 - fy, 3, 3);
      ctx.fillRect(px + 36, py + 34 - fy, 3, 3);
    }
  }

  // Draw pixel Poop (classic Digimon coiled poop!)
  function drawPoop(ctx, x, y, time) {
    ctx.fillStyle = 'rgba(20,48,12,0.28)';
    ctx.beginPath();
    ctx.ellipse(x, y + 8, 12, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    const wobble = Math.sin(time * 6 + x) * 1;
    // Dark outline + warm brown coils
    ctx.fillStyle = '#3b2110';
    ctx.fillRect(x - 11, y - 1, 22, 10);
    ctx.fillRect(x - 8, y - 7, 16, 7);
    ctx.fillRect(x - 4 + wobble, y - 12, 8, 6);
    ctx.fillStyle = '#8c5327';
    ctx.fillRect(x - 9, y + 1, 18, 6);
    ctx.fillRect(x - 6, y - 5, 12, 5);
    ctx.fillRect(x - 2 + wobble, y - 10, 4, 4);
    ctx.fillStyle = '#b8743d';
    ctx.fillRect(x - 6, y + 2, 6, 2);
    ctx.fillRect(x - 4, y - 4, 4, 2);
    // Animated stink squiggle
    ctx.fillStyle = 'rgba(180, 220, 90, 0.85)';
    const st = Math.floor(time * 4) % 4;
    ctx.fillRect(x - 6, y - 18 - st, 2, 5);
    ctx.fillRect(x + 5, y - 16 - ((st + 2) % 4), 2, 5);
  }

  // Draw GBA Mineral Town style chibi farmer!
  function drawFarmer(ctx, player, time) {
    const outfit = FARMER_OUTFITS[player.outfit] || FARMER_OUTFITS.pete;
    const x = Math.round(player.x);
    const y = Math.round(player.y);
    const moving = player.moving;
    const step = moving ? Math.floor(time * 10) % 4 : 0;
    const bob = moving && (step === 1 || step === 3) ? -2 : 0;
    const legL = step === 1 ? -3 : (step === 3 ? 2 : 0);
    const legR = step === 3 ? -3 : (step === 1 ? 2 : 0);

    // Classic Mineral Town soft oval shadow
    ctx.fillStyle = 'rgba(20, 48, 12, 0.35)';
    ctx.beginPath();
    ctx.ellipse(x, y + 14, 14, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Boots
    ctx.fillStyle = '#4f2c14';
    ctx.fillRect(x - 9, y + 7 + legL, 7, 6);
    ctx.fillRect(x + 2, y + 7 + legR, 7, 6);

    // Body (shirt + overalls)
    ctx.fillStyle = '#241811';
    ctx.fillRect(x - 11, y - 7 + bob, 22, 16);
    ctx.fillStyle = outfit.shirt;
    ctx.fillRect(x - 9, y - 5 + bob, 18, 12);
    ctx.fillStyle = outfit.overalls;
    ctx.fillRect(x - 8, y - 1 + bob, 16, 8);
    ctx.fillRect(x - 6, y - 5 + bob, 3, 5);
    ctx.fillRect(x + 3, y - 5 + bob, 3, 5);
    // Gold buttons
    ctx.fillStyle = '#ffd54f';
    ctx.fillRect(x - 6, y - 1 + bob, 2, 2);
    ctx.fillRect(x + 4, y - 1 + bob, 2, 2);

    // Arms
    const swing = player.swingTimer > 0 ? -6 : (moving ? legL : 0);
    ctx.fillStyle = outfit.shirt;
    ctx.fillRect(x - 13, y - 4 + bob + swing, 4, 8);
    ctx.fillRect(x + 9, y - 4 + bob - swing, 4, 8);
    ctx.fillStyle = outfit.skin;
    ctx.fillRect(x - 13, y + 2 + bob + swing, 4, 3);
    ctx.fillRect(x + 9, y + 2 + bob - swing, 4, 3);

    // Chibi Head (large expressive Mineral Town head!)
    ctx.fillStyle = '#241811';
    ctx.fillRect(x - 12, y - 26 + bob, 24, 21);
    ctx.fillStyle = outfit.skin;
    ctx.fillRect(x - 10, y - 21 + bob, 20, 14);

    // Hair & Face depending on direction
    if (player.dir === 'up') {
      ctx.fillStyle = outfit.hair;
      ctx.fillRect(x - 10, y - 21 + bob, 20, 14);
    } else {
      // Hair bangs
      ctx.fillStyle = outfit.hair;
      ctx.fillRect(x - 10, y - 22 + bob, 20, 5);
      ctx.fillRect(x - 10, y - 18 + bob, 4, 6);
      ctx.fillRect(x + 6, y - 18 + bob, 4, 6);
      // Eyes & rosy cheeks
      const ex = player.dir === 'left' ? -3 : (player.dir === 'right' ? 3 : 0);
      ctx.fillStyle = '#1f1612';
      ctx.fillRect(x - 6 + ex, y - 15 + bob, 3, 5);
      ctx.fillRect(x + 3 + ex, y - 15 + bob, 3, 5);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x - 6 + ex, y - 15 + bob, 1, 2);
      ctx.fillRect(x + 3 + ex, y - 15 + bob, 1, 2);
      ctx.fillStyle = '#ff9999';
      ctx.fillRect(x - 9 + ex, y - 11 + bob, 3, 2);
      ctx.fillRect(x + 6 + ex, y - 11 + bob, 3, 2);
    }

    // Iconic Mineral Town Cap!
    ctx.fillStyle = outfit.hat;
    ctx.fillRect(x - 11, y - 28 + bob, 22, 9);
    ctx.fillStyle = outfit.hatShade;
    ctx.fillRect(x - 11, y - 21 + bob, 22, 3);
    // Cap brim
    ctx.fillStyle = outfit.hat;
    if (player.dir === 'left') {
      ctx.fillRect(x - 15, y - 23 + bob, 6, 4);
    } else if (player.dir === 'right') {
      ctx.fillRect(x + 9, y - 23 + bob, 6, 4);
    } else {
      ctx.fillRect(x - 8, y - 23 + bob, 16, 3);
    }

    // Player name tag
    if (player.name) {
      ctx.font = 'bold 11px "PingFang HK", "Noto Sans TC", sans-serif';
      const tw = ctx.measureText(player.name).width;
      ctx.fillStyle = 'rgba(28, 22, 16, 0.72)';
      ctx.fillRect(x - tw / 2 - 5, y - 44 + bob, tw + 10, 15);
      ctx.fillStyle = player.isLocal ? '#ffe082' : '#80deea';
      ctx.textAlign = 'center';
      ctx.fillText(player.name, x, y - 33 + bob);
    }
  }

  return {
    grassTiles, tilledTile, wateredTile, pathTile,
    drawWaterTile, drawFarmhouse, drawShippingBin, drawMailbox,
    drawBuilding, drawCrop, drawPoop, drawFarmer
  };
})();
