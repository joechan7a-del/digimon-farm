// Upgraded Village Game Engine:
// - 4 Digimon per player with smooth Follow-The-Player trailing formation AI
// - Dedicated Village Egg Hatchery Building with interactive warm incubator slots
// - Two fun skill-based Training Minigames (Precision Timing Gauge + Dodge & Catch Arena — NO mindless mashing!)
// - Lush Mineral Town Village landmarks (Farmhouse, Hatchery, Market Stall, Training Arena, Koi Pond)
// - Pure Frontend 2P Same-Screen Co-op & BroadcastChannel Multi-Tab Sync

const MAP_W = 24;
const MAP_H = 17;
const MAX_DIGIMON_PER_PLAYER = 4;

// Village Landmarks
const FARMHOUSE_RECT = { x: 1, y: 0, w: 6, h: 3 };
const HATCHERY_RECT = { x: 9, y: 0, w: 4, h: 3 };
const MARKET_RECT = { x: 15, y: 1, w: 3, h: 2 };
const ARENA_RECT = { x: 19, y: 5, w: 3, h: 2 };
const POND_RECT = { x: 18, y: 11, w: 4, h: 3 };
const SHIPPING_BIN_TILE = { x: 7, y: 3 };
const MAILBOX_TILE = { x: 8, y: 3 };

// Egg varieties available inside the Village Hatchery!
const HATCHERY_EGGS = [
  { id: 'egg_vb', name: '病毒剋星黃金蛋', hatchTo: 'yukimibotamon', cost: 110, hatchSec: 20, desc: '孵出雪球獸 → 貓貓獸，可自由培養全部 33 隻路線！' },
  { id: 'egg_agumon', name: '勇氣赤炎數碼蛋', hatchTo: 'agumon', cost: 160, hatchSec: 24, desc: '孵出亞古獸 → 暴龍獸 → 戰鬥暴龍獸 → 奧米加獸！' },
  { id: 'egg_gabumon', name: '友情蒼藍數碼蛋', hatchTo: 'gabumon', cost: 160, hatchSec: 24, desc: '孵出加布獸 → 加魯魯獸 → 鋼鐵加魯魯 → 奧米加獸！' },
  { id: 'egg_plotmon', name: '光明聖潔數碼蛋', hatchTo: 'plotmon', cost: 160, hatchSec: 24, desc: '孵出小狗獸 → 迪路獸／天使獸 → 莫斯提獸！' },
  { id: 'egg_gammamon', name: '星辰伽馬數碼蛋', hatchTo: 'gammamon', cost: 180, hatchSec: 26, desc: '孵出伽馬獸 → 4 條分岐（含暗黑）→ 比鄰星獸！' }
];

const TOOLS = [
  { id: 'hand', name: '互動/摸摸', key: '1', icon: '✋', desc: '收割、執便便、摸數碼暴龍、進入村莊建築' },
  { id: 'hoe', name: '鋤頭', key: '2', icon: '⛏️', desc: '開墾草地變農田' },
  { id: 'seed', name: '播種', key: '3', icon: '🌱', desc: '喺農田種數碼肉同蔬果' },
  { id: 'water', name: '灑水壺', key: '4', icon: '💧', desc: '幫農作物淋水（去池塘或古井補水）' },
  { id: 'feed', name: '餵食/施肥', key: '5', icon: '🍖', desc: '餵數碼暴龍食嘢，或幫農田施便便肥' },
  { id: 'broom', name: '掃把執便便', key: '6', icon: '🧹', desc: '快速清理便便並收集有機肥料' },
  { id: 'build', name: '砌村莊', key: '7', icon: '🔨', desc: '建造孵化溫室、圍欄、櫻花樹、石路、古井等' },
  { id: 'train', name: '特訓場', key: '8', icon: '🏟️', desc: '點擊數碼暴龍開始節奏或閃避特訓（唔使狂撳！）' }
];

const GameEngine = (() => {
  let canvas, ctx;
  let rafId = null;
  let lastTs = 0;
  let worldTime = 0;
  let dayTime = 9.0;
  let dayCount = 1;
  let saveTimer = 0;

  const peerId = 'P_' + Math.random().toString(36).slice(2, 8);
  let roomCode = 'MINERAL-01';
  let channel = null;
  let syncBroadcastTimer = 0;
  const remotePlayers = {};

  const cam = { x: 0, y: 0 };
  const keys = {};
  const mouse = { x: 0, y: 0, tileX: 0, tileY: 0, inside: false };

  let state = null;
  let followMode = true; // All 4 Digimon follow the player by default!

  function makePlayer(id, name, outfit, x, y, active = true) {
    return {
      id, name, outfit, isLocal: true, active,
      x, y, dir: 'down', moving: false, swingTimer: 0,
      tool: 'hand', seedType: 'meat', foodType: 'meat', buildType: 'fence', demolishMode: false,
      chatText: '', chatTimer: 0,
      trail: Array.from({ length: 36 }, (_, i) => ({ x: x - i * 4, y: y + 6 }))
    };
  }

  const p1 = makePlayer('p1', '阿明', 'pete', 5 * TILE_SIZE + 24, 5 * TILE_SIZE + 24, true);
  const p2 = makePlayer('p2', '阿詩 (2P)', 'claire', 7 * TILE_SIZE + 24, 5 * TILE_SIZE + 24, false);

  const particles = [];
  const floatTexts = [];
  let selectedDigimonId = null;
  let evoCutscene = null;

  // Skill-based Training State (Mode A: 'timing' 3-round precision gauge | Mode B: 'dodge' 10s action arena)
  let training = null;
  let uiCallbacks = {};

  function uid(prefix = 'id') {
    return prefix + '_' + Math.random().toString(36).slice(2, 9);
  }

  function createDefaultState() {
    const plots = {};
    for (let y = 7; y <= 9; y++) {
      for (let x = 4; x <= 7; x++) {
        plots[`${x},${y}`] = { watered: y === 7, crop: null };
      }
    }
    plots['4,7'] = { watered: true, crop: { type: 'meat', growth: 22, fertilized: false } };
    plots['5,7'] = { watered: true, crop: { type: 'meat', growth: 15, fertilized: false } };
    plots['6,7'] = { watered: true, crop: { type: 'carrot', growth: 18, fertilized: false } };
    plots['7,7'] = { watered: false, crop: { type: 'berry', growth: 10, fertilized: false } };

    // Richly arranged Mineral Town Village Plaza!
    const buildings = [
      // Cobblestone road connecting Farmhouse -> Hatchery -> Market -> Arena
      ...Array.from({ length: 16 }, (_, i) => ({ id: uid('b'), type: 'path', x: 3 + i, y: 4 })),
      { id: uid('b'), type: 'path', x: 3, y: 3 },
      { id: uid('b'), type: 'path', x: 10, y: 3 },
      { id: uid('b'), type: 'path', x: 11, y: 3 },
      { id: uid('b'), type: 'path', x: 16, y: 3 },
      { id: uid('b'), type: 'path', x: 18, y: 5 },
      { id: uid('b'), type: 'path', x: 10, y: 5 },
      { id: uid('b'), type: 'path', x: 10, y: 6 },
      { id: uid('b'), type: 'path', x: 10, y: 7 },
      // Warm lanterns along the main village lane
      { id: uid('b'), type: 'lantern', x: 2, y: 4 },
      { id: uid('b'), type: 'lantern', x: 9, y: 5 },
      { id: uid('b'), type: 'lantern', x: 14, y: 3 },
      { id: uid('b'), type: 'lantern', x: 18, y: 3 },
      // Lush Sakura & Apple Trees framing the village
      { id: uid('b'), type: 'blossom_tree', x: 0, y: 3 },
      { id: uid('b'), type: 'blossom_tree', x: 13, y: 1 },
      { id: uid('b'), type: 'oak_tree', x: 20, y: 1 },
      { id: uid('b'), type: 'blossom_tree', x: 22, y: 3 },
      { id: uid('b'), type: 'oak_tree', x: 1, y: 10 },
      { id: uid('b'), type: 'blossom_tree', x: 15, y: 11 },
      { id: uid('b'), type: 'oak_tree', x: 22, y: 9 },
      // Cozy picnic banquet plaza & tulips
      { id: uid('b'), type: 'table', x: 2, y: 12 },
      { id: uid('b'), type: 'flowerbed', x: 1, y: 6 },
      { id: uid('b'), type: 'flowerbed', x: 8, y: 12 },
      { id: uid('b'), type: 'flowerbed', x: 14, y: 7 },
      // Farmland decorative fence & village well
      { id: uid('b'), type: 'fence', x: 3, y: 6 },
      { id: uid('b'), type: 'fence', x: 4, y: 6 },
      { id: uid('b'), type: 'fence', x: 5, y: 6 },
      { id: uid('b'), type: 'fence', x: 6, y: 6 },
      { id: uid('b'), type: 'fence', x: 7, y: 6 },
      { id: uid('b'), type: 'fence', x: 8, y: 6 },
      { id: uid('b'), type: 'well', x: 12, y: 9 }
    ];

    // P1 starts with 3 Virus Busters Digimon following them + 1 Golden Egg already warming in the Village Hatchery (ready to become their 4th Digimon!)
    const digimon = [
      makeDigimon('agumon', 4 * TILE_SIZE + 20, 5 * TILE_SIZE + 34, {
        ownerId: 'p1', nickname: '小亞古', hunger: 86, mood: 88, age: 18, trainCount: 2, feedCount: 1, power: 30
      }),
      makeDigimon('gammamon', 3 * TILE_SIZE + 28, 5 * TILE_SIZE + 38, {
        ownerId: 'p1', nickname: '伽馬仔', hunger: 82, mood: 90, age: 20, trainCount: 2, feedCount: 2, power: 32
      }),
      makeDigimon('plotmon', 4 * TILE_SIZE + 44, 6 * TILE_SIZE + 10, {
        ownerId: 'p1', nickname: '小狗仔', hunger: 84, mood: 92, age: 15, trainCount: 1, feedCount: 2, power: 26
      })
    ];

    // Village Hatchery Incubator Slots (starts with 1 Golden Egg already halfway warmed!)
    const incubators = [
      { id: uid('inc'), eggId: 'egg_vb', ownerId: 'p1', progress: 12, maxProgress: 20, warmCooldown: 0 }
    ];

    return {
      bits: 420,
      dayCount: 1,
      waterCan: 20,
      maxWaterCan: 20,
      inventory: {
        meat: 6, carrot: 4, melon: 2, berry: 3,
        fertilizer: 3, medicine: 2
      },
      seeds: {
        meat: 5, carrot: 5, melon: 3, berry: 3
      },
      plots,
      buildings,
      digimon,
      incubators,
      poops: [
        { id: uid('poop'), x: 11 * TILE_SIZE + 16, y: 7 * TILE_SIZE + 28 }
      ],
      discovered: ['egg_vb', 'agumon', 'gammamon', 'plotmon'],
      totalCleaned: 0,
      totalEvolved: 0
    };
  }

  function makeDigimon(speciesId, x, y, overrides = {}) {
    const sp = DIGIMON_SPECIES[speciesId] || DIGIMON_SPECIES.agumon;
    return {
      id: uid('digi'),
      ownerId: overrides.ownerId || 'p1',
      species: sp.id,
      nickname: overrides.nickname || sp.name,
      x, y,
      facingLeft: true,
      state: 'idle',
      animOverride: null,
      animTimer: 0,
      stateTimer: 1 + Math.random() * 2,
      targetX: x, targetY: y,
      hunger: overrides.hunger ?? 88,
      mood: overrides.mood ?? 85,
      energy: overrides.energy ?? 100,
      age: overrides.age ?? 0,
      trainCount: overrides.trainCount ?? 0,
      feedCount: overrides.feedCount ?? 0,
      careMistakes: overrides.careMistakes ?? 0,
      power: overrides.power ?? (DIGIMON_STAGES[sp.stage].order * 15 + 8),
      poopTimer: 55 + Math.random() * 40,
      starveTimer: 0,
      sick: false,
      helpTimer: 12 + Math.random() * 10,
      speech: '',
      speechTimer: 0
    };
  }

  function getMaxIncubatorSlots() {
    const miniCount = state.buildings.filter(b => b.type === 'hatchery_mini').length;
    return Math.min(6, 3 + miniCount);
  }

  function getHatchSpeedMultiplier() {
    const miniCount = state.buildings.filter(b => b.type === 'hatchery_mini').length;
    return 1 + miniCount * 0.35;
  }

  function getPlayerDigimon(ownerId = 'p1') {
    return state.digimon.filter(d => (d.ownerId || 'p1') === ownerId);
  }

  function storageKey() {
    return `digifarm_village_v3_${roomCode}`;
  }

  function saveGame(silent = false) {
    if (!state) return;
    try {
      state.dayCount = dayCount;
      localStorage.setItem(storageKey(), JSON.stringify(state));
      if (!silent) addFloatText(p1.x, p1.y - 38, '💾 村莊進度已儲存！', '#ffe082');
    } catch (e) {}
  }

  function loadGame() {
    try {
      const raw = localStorage.getItem(storageKey());
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.digimon) && parsed.plots) {
          if (!Array.isArray(parsed.incubators)) parsed.incubators = [];
          parsed.digimon.forEach(d => {
            if (!DIGIMON_SPECIES[d.species]) d.species = 'agumon';
            if (!d.ownerId) d.ownerId = 'p1';
          });
          state = parsed;
          dayCount = state.dayCount || 1;
          return true;
        }
      }
    } catch (e) {}
    state = createDefaultState();
    dayCount = 1;
    return false;
  }

  function resetFarm() {
    state = createDefaultState();
    dayCount = 1;
    dayTime = 9.0;
    selectedDigimonId = state.digimon[0]?.id || null;
    saveGame(true);
    broadcastStatePatch('full', state);
    if (uiCallbacks.onStateChange) uiCallbacks.onStateChange();
    addFloatText(p1.x, p1.y - 42, '🌱 村莊已重設！', '#a5f56e');
  }

  // BroadcastChannel Multi-Tab Room Sync
  function connectRoom(code) {
    roomCode = (code || 'MINERAL-01').trim().toUpperCase().slice(0, 16) || 'MINERAL-01';
    if (channel) {
      try { channel.close(); } catch (e) {}
      channel = null;
    }
    Object.keys(remotePlayers).forEach(k => delete remotePlayers[k]);
    loadGame();
    if (typeof BroadcastChannel !== 'undefined') {
      channel = new BroadcastChannel('digifarm_village_' + roomCode);
      channel.onmessage = ev => handleRoomMessage(ev.data);
      channel.postMessage({ type: 'hello', peerId, name: p1.name, outfit: p1.outfit });
    }
    if (uiCallbacks.onRoomChange) uiCallbacks.onRoomChange(roomCode);
    if (uiCallbacks.onStateChange) uiCallbacks.onStateChange();
  }

  function broadcastStatePatch(kind, payload) {
    if (!channel) return;
    try { channel.postMessage({ type: 'patch', peerId, kind, payload }); } catch (e) {}
  }

  function handleRoomMessage(msg) {
    if (!msg || msg.peerId === peerId) return;
    if (msg.type === 'hello') {
      channel.postMessage({ type: 'sync_full', peerId, state, dayTime, dayCount });
      addFloatText(p1.x, p1.y - 45, `👋 ${msg.name || '朋友'} 嚟咗村莊！`, '#80deea');
      AudioFX.coin();
    } else if (msg.type === 'sync_full' && msg.state) {
      state = msg.state;
      dayTime = msg.dayTime ?? dayTime;
      dayCount = msg.dayCount ?? dayCount;
      if (uiCallbacks.onStateChange) uiCallbacks.onStateChange();
    } else if (msg.type === 'player_pos') {
      remotePlayers[msg.peerId] = {
        id: msg.peerId, name: msg.name, outfit: msg.outfit,
        x: msg.x, y: msg.y, dir: msg.dir, moving: msg.moving,
        swingTimer: msg.swingTimer || 0,
        chatText: msg.chatText || '', chatTimer: msg.chatTimer || 0,
        lastSeen: performance.now(), isLocal: false
      };
    } else if (msg.type === 'patch') {
      if (msg.kind === 'full') state = msg.payload;
      else if (msg.kind === 'plots') state.plots = msg.payload;
      else if (msg.kind === 'buildings') state.buildings = msg.payload;
      else if (msg.kind === 'digimon_all') {
        state.digimon = msg.payload.digimon;
        state.poops = msg.payload.poops;
        state.incubators = msg.payload.incubators || state.incubators;
        state.bits = msg.payload.bits;
      }
      if (uiCallbacks.onStateChange) uiCallbacks.onStateChange();
    } else if (msg.type === 'chat') {
      const rp = remotePlayers[msg.peerId];
      if (rp) { rp.chatText = msg.text; rp.chatTimer = 4.5; }
      if (uiCallbacks.onChatMessage) uiCallbacks.onChatMessage(msg.name, msg.text, false);
    }
  }

  function sendChat(text) {
    const clean = (text || '').trim().slice(0, 40);
    if (!clean) return;
    p1.chatText = clean;
    p1.chatTimer = 4.5;
    AudioFX.click();
    if (channel) channel.postMessage({ type: 'chat', peerId, name: p1.name, text: clean });
    if (uiCallbacks.onChatMessage) uiCallbacks.onChatMessage(p1.name, clean, true);
  }

  function addParticles(x, y, color, count = 8, spread = 45) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 15 + Math.random() * spread;
      particles.push({
        x, y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 20,
        size: 3 + Math.random() * 4, color,
        life: 0.45 + Math.random() * 0.4, maxLife: 0.85
      });
    }
  }

  function addFloatText(x, y, text, color = '#ffffff') {
    floatTexts.push({ x, y, text, color, life: 1.7, vy: -26 });
  }

  // Tile & Collision Helpers
  function inRect(tx, ty, r) {
    return tx >= r.x && tx < r.x + r.w && ty >= r.y && ty < r.y + r.h;
  }

  function isWaterTile(tx, ty) {
    return inRect(tx, ty, POND_RECT);
  }

  function getBuildingAt(tx, ty) {
    for (const b of state.buildings) {
      const def = BUILDABLES[b.type];
      if (!def) continue;
      if (tx >= b.x && tx < b.x + def.w && ty >= b.y && ty < b.y + def.h) return b;
    }
    return null;
  }

  function isTileBlockedForWalk(tx, ty) {
    if (tx < 0 || ty < 0 || tx >= MAP_W || ty >= MAP_H) return true;
    if (inRect(tx, ty, FARMHOUSE_RECT)) return true;
    if (inRect(tx, ty, HATCHERY_RECT)) return true;
    if (inRect(tx, ty, MARKET_RECT)) return true;
    if (isWaterTile(tx, ty)) return true;
    if (tx === SHIPPING_BIN_TILE.x && ty === SHIPPING_BIN_TILE.y) return true;
    if (tx === MAILBOX_TILE.x && ty === MAILBOX_TILE.y) return true;
    const b = getBuildingAt(tx, ty);
    if (b && BUILDABLES[b.type]?.solid) return true;
    return false;
  }

  function countNearbyBuilding(type, px, py, radiusTiles = 4) {
    const r = radiusTiles * TILE_SIZE;
    let c = 0;
    for (const b of state.buildings) {
      if (b.type !== type) continue;
      if (Math.hypot(b.x * TILE_SIZE + 24 - px, b.y * TILE_SIZE + 24 - py) <= r) c++;
    }
    return c;
  }

  // Village Egg Hatchery System!
  function placeEggInHatchery(eggId, ownerId = 'p1') {
    const eggDef = HATCHERY_EGGS.find(e => e.id === eggId);
    if (!eggDef) return false;
    if (state.incubators.length >= getMaxIncubatorSlots()) {
      AudioFX.error();
      addFloatText(p1.x, p1.y - 36, '孵化屋槽位滿咗！起多座迷你孵化溫室可以擴充！', '#ff8a80');
      return false;
    }
    if (state.bits < eggDef.cost) {
      AudioFX.error();
      addFloatText(p1.x, p1.y - 36, `唔夠金幣（需要 ${eggDef.cost} Bits）！`, '#ff8a80');
      return false;
    }
    state.bits -= eggDef.cost;
    state.incubators.push({
      id: uid('inc'),
      eggId: eggDef.id,
      ownerId,
      progress: 0,
      maxProgress: eggDef.hatchSec,
      warmCooldown: 0
    });
    AudioFX.hatch();
    addParticles((HATCHERY_RECT.x + 2) * TILE_SIZE, (HATCHERY_RECT.y + 2) * TILE_SIZE, '#ffe082', 16, 60);
    addFloatText((HATCHERY_RECT.x + 2) * TILE_SIZE, HATCHERY_RECT.y * TILE_SIZE + 20, `🥚 放入孵化屋：${eggDef.name}！`, '#ffe082');
    saveGame(true);
    broadcastStatePatch('digimon_all', { digimon: state.digimon, poops: state.poops, incubators: state.incubators, bits: state.bits });
    if (uiCallbacks.onStateChange) uiCallbacks.onStateChange();
    return true;
  }

  function warmIncubator(incId) {
    const inc = state.incubators.find(i => i.id === incId);
    if (!inc || inc.progress >= inc.maxProgress) return false;
    if (inc.warmCooldown > 0) {
      AudioFX.click();
      return false;
    }
    inc.progress = Math.min(inc.maxProgress, inc.progress + inc.maxProgress * 0.28);
    inc.warmCooldown = 3.5;
    AudioFX.pet();
    addParticles((HATCHERY_RECT.x + 2) * TILE_SIZE, (HATCHERY_RECT.y + 2) * TILE_SIZE, '#ffab40', 12, 45);
    if (uiCallbacks.onStateChange) uiCallbacks.onStateChange();
    return true;
  }

  function hatchFromIncubator(incId) {
    const idx = state.incubators.findIndex(i => i.id === incId);
    if (idx === -1) return false;
    const inc = state.incubators[idx];
    if (inc.progress < inc.maxProgress) return false;

    const ownerId = inc.ownerId || 'p1';
    const currentTeam = getPlayerDigimon(ownerId);
    if (currentTeam.length >= MAX_DIGIMON_PER_PLAYER) {
      AudioFX.error();
      addFloatText(p1.x, p1.y - 38, `每位玩家最多養 ${MAX_DIGIMON_PER_PLAYER} 隻數碼暴龍！請先放生一隻再孵化`, '#ff8a80');
      return false;
    }

    const eggDef = HATCHERY_EGGS.find(e => e.id === inc.eggId) || HATCHERY_EGGS[0];
    const sp = DIGIMON_SPECIES[eggDef.hatchTo] || DIGIMON_SPECIES.yukimibotamon;
    const spawnX = (HATCHERY_RECT.x + 2) * TILE_SIZE;
    const spawnY = (HATCHERY_RECT.y + HATCHERY_RECT.h) * TILE_SIZE + 28;
    const newDigi = makeDigimon(sp.id, spawnX, spawnY, { ownerId });
    newDigi.animOverride = 'happy';
    newDigi.animTimer = 3.2;
    newDigi.speech = `破殼而出！我係${sp.name}，以後跟住你行！✨`;
    newDigi.speechTimer = 4.5;

    state.digimon.push(newDigi);
    state.incubators.splice(idx, 1);
    if (!state.discovered.includes(sp.id)) state.discovered.push(sp.id);
    selectedDigimonId = newDigi.id;

    AudioFX.evolve();
    addParticles(spawnX, spawnY - 12, '#ffe082', 24, 85);
    addParticles(spawnX, spawnY - 12, '#69f0ae', 16, 70);
    addFloatText(spawnX, spawnY - 40, `🐣 孵化成功！獲得 ${sp.name}（${currentTeam.length + 1}/${MAX_DIGIMON_PER_PLAYER}）`, '#fff176');

    saveGame(true);
    broadcastStatePatch('digimon_all', { digimon: state.digimon, poops: state.poops, incubators: state.incubators, bits: state.bits });
    if (uiCallbacks.onStateChange) uiCallbacks.onStateChange();
    return true;
  }

  function releaseDigimon(digiId) {
    const idx = state.digimon.findIndex(d => d.id === digiId);
    if (idx === -1) return false;
    const d = state.digimon[idx];
    if (getPlayerDigimon(d.ownerId || 'p1').length <= 1) {
      AudioFX.error();
      addFloatText(p1.x, p1.y - 36, '最少要留 1 隻數碼暴龍陪住你呀！', '#ffcc80');
      return false;
    }
    state.digimon.splice(idx, 1);
    if (selectedDigimonId === digiId) selectedDigimonId = state.digimon[0]?.id || null;
    AudioFX.click();
    addFloatText(d.x, d.y - 24, `🌿 ${d.nickname} 返咗去數碼草原自由生活啦～`, '#a5f56e');
    saveGame(true);
    broadcastStatePatch('digimon_all', { digimon: state.digimon, poops: state.poops, incubators: state.incubators, bits: state.bits });
    if (uiCallbacks.onStateChange) uiCallbacks.onStateChange();
    return true;
  }

  // Evolution Logic
  function getAvailableEvolution(digi) {
    const sp = DIGIMON_SPECIES[digi.species];
    if (!sp || !sp.evolvesTo || !sp.evolvesTo.length) return null;
    for (const rule of sp.evolvesTo) {
      if (digi.age < rule.reqAge) continue;
      if (rule.minMistakes !== undefined && digi.careMistakes < rule.minMistakes) continue;
      if (rule.maxMistakes !== undefined && digi.careMistakes > rule.maxMistakes) continue;
      if (digi.trainCount >= (rule.reqTrain || 0) && digi.feedCount >= (rule.reqFeed || 0)) return rule;
    }
    return null;
  }

  function triggerEvolution(digiId) {
    const digi = state.digimon.find(d => d.id === digiId);
    if (!digi) return false;
    const rule = getAvailableEvolution(digi);
    if (!rule) return false;
    const oldSp = DIGIMON_SPECIES[digi.species];
    const newSp = DIGIMON_SPECIES[rule.id];
    if (!newSp) return false;

    evoCutscene = { digiId: digi.id, timer: 2.2 };
    AudioFX.evolve();

    digi.species = rule.id;
    if (digi.nickname === oldSp.name) digi.nickname = newSp.name;
    digi.age = 0;
    digi.hunger = Math.min(100, digi.hunger + 35);
    digi.mood = 100;
    digi.energy = 100;
    digi.sick = false;
    digi.power += DIGIMON_STAGES[newSp.stage].order * 25;
    if (!state.discovered.includes(rule.id)) state.discovered.push(rule.id);
    state.totalEvolved = (state.totalEvolved || 0) + 1;
    digi.animOverride = 'happy';
    digi.animTimer = 3.0;
    digi.speech = `進化成功！我係${newSp.name}！✨`;
    digi.speechTimer = 5;

    addParticles(digi.x, digi.y - 12, '#ffe082', 26, 95);
    addParticles(digi.x, digi.y - 12, '#69f0ae', 16, 75);
    addFloatText(digi.x, digi.y - 44, `✨ 進化成 ${newSp.name}！！`, '#fff176');

    saveGame(true);
    broadcastStatePatch('digimon_all', { digimon: state.digimon, poops: state.poops, incubators: state.incubators, bits: state.bits });
    if (uiCallbacks.onStateChange) uiCallbacks.onStateChange();
    return true;
  }

  function buyItem(category, itemId, qty = 1, price = 20) {
    const total = price * qty;
    if (state.bits < total) { AudioFX.error(); return false; }
    state.bits -= total;
    if (category === 'seed') state.seeds[itemId] = (state.seeds[itemId] || 0) + qty;
    else state.inventory[itemId] = (state.inventory[itemId] || 0) + qty;
    AudioFX.coin();
    saveGame(true);
    if (uiCallbacks.onStateChange) uiCallbacks.onStateChange();
    return true;
  }

  function sellAllCrops() {
    let earned = 0, soldCount = 0;
    const bonusMult = state.digimon.some(d => ['omegamon', 'proximamon', 'quantumon'].includes(d.species)) ? 1.5
      : state.digimon.some(d => ['angewomon', 'tailmon', 'metalgreymon', 'metalmamemon'].includes(d.species)) ? 1.25 : 1.0;

    for (const [cropId, def] of Object.entries(CROPS)) {
      const qty = state.inventory[cropId] || 0;
      const sellQty = cropId === 'meat' ? Math.max(0, qty - 2) : qty;
      if (sellQty > 0) {
        earned += Math.round(sellQty * def.sellPrice * bonusMult);
        state.inventory[cropId] -= sellQty;
        soldCount += sellQty;
      }
    }
    if (soldCount === 0) {
      AudioFX.error();
      addFloatText(SHIPPING_BIN_TILE.x * TILE_SIZE + 24, SHIPPING_BIN_TILE.y * TILE_SIZE, '冇多餘農作物可以出貨（留咗少少數碼肉餵暴龍）', '#ffcc80');
      return 0;
    }
    state.bits += earned;
    AudioFX.coin();
    addParticles(SHIPPING_BIN_TILE.x * TILE_SIZE + 24, SHIPPING_BIN_TILE.y * TILE_SIZE + 12, '#ffd54f', 16, 65);
    addFloatText(SHIPPING_BIN_TILE.x * TILE_SIZE + 24, SHIPPING_BIN_TILE.y * TILE_SIZE - 12, `💰 出貨賺咗 +${earned} Bits！`, '#ffe082');
    saveGame(true);
    if (uiCallbacks.onStateChange) uiCallbacks.onStateChange();
    return earned;
  }

  function feedDigimon(digi, foodId = null) {
    const sp = DIGIMON_SPECIES[digi.species];
    if (digi.hunger >= 98) {
      digi.animOverride = 'refuse';
      digi.animTimer = 1.6;
      digi.speech = '好飽喇食唔落呀～😆';
      digi.speechTimer = 2.5;
      AudioFX.click();
      return false;
    }
    let actualFood = foodId || p1.foodType || 'meat';
    if (!state.inventory[actualFood] || state.inventory[actualFood] <= 0) {
      actualFood = Object.keys(CROPS).find(k => (state.inventory[k] || 0) > 0);
    }
    if (!actualFood) {
      AudioFX.error();
      addFloatText(digi.x, digi.y - 32, '背包冇食物啦！去村莊市集買或者種田啦', '#ff8a80');
      return false;
    }
    const crop = CROPS[actualFood];
    state.inventory[actualFood]--;
    const isFav = sp.favCrop === actualFood;
    const hGain = Math.round(crop.hungerRestore * (isFav ? 1.3 : 1));
    const mGain = Math.round(crop.moodRestore * (isFav ? 1.4 : 1));
    digi.hunger = Math.min(100, digi.hunger + hGain);
    digi.mood = Math.min(100, digi.mood + mGain);
    digi.energy = Math.min(100, digi.energy + 15);
    digi.feedCount++;
    digi.power += isFav ? 4 : 2;
    digi.poopTimer = Math.max(15, digi.poopTimer - 6);
    digi.animOverride = 'eat';
    digi.animTimer = 2.4;
    digi.speech = isFav ? `好味到飛起！我最鍾意${crop.icon}！❤️` : `多謝餵食${crop.icon}！好飽呀～`;
    digi.speechTimer = 3.5;

    AudioFX.feed();
    addParticles(digi.x, digi.y - 10, '#ff8a9e', 10, 40);
    addFloatText(digi.x, digi.y - 36, `${crop.icon} 飽食+${hGain}${isFav ? ' 最愛！' : ''}`, '#a5f56e');
    saveGame(true);
    broadcastStatePatch('digimon_all', { digimon: state.digimon, poops: state.poops, incubators: state.incubators, bits: state.bits });
    if (uiCallbacks.onStateChange) uiCallbacks.onStateChange();
    return true;
  }

  function cureDigimon(digi) {
    if (!digi.sick) return false;
    if ((state.inventory.medicine || 0) <= 0) {
      if (state.bits >= 30) state.bits -= 30;
      else { AudioFX.error(); addFloatText(digi.x, digi.y - 30, '唔夠急救藥（市集 30 Bits）！', '#ff8a80'); return false; }
    } else {
      state.inventory.medicine--;
    }
    digi.sick = false;
    digi.mood = Math.min(100, digi.mood + 25);
    digi.animOverride = 'happy';
    digi.animTimer = 2.5;
    digi.speech = '精神晒喇！多謝你醫好我！💊';
    digi.speechTimer = 4;
    AudioFX.pet();
    addParticles(digi.x, digi.y - 12, '#69f0ae', 14, 50);
    addFloatText(digi.x, digi.y - 36, '💊 康復晒！', '#69f0ae');
    saveGame(true);
    if (uiCallbacks.onStateChange) uiCallbacks.onStateChange();
    return true;
  }

  function petDigimon(digi) {
    const sp = DIGIMON_SPECIES[digi.species];
    if (digi.sick) return cureDigimon(digi);
    digi.mood = Math.min(100, digi.mood + 12);
    digi.animOverride = 'happy';
    digi.animTimer = 2.0;
    const q = sp.quotes[Math.floor(Math.random() * sp.quotes.length)];
    digi.speech = q;
    digi.speechTimer = 3.5;
    addFloatText(digi.x, digi.y - 34, '❤️ 心情 +12', '#ff8a9e');
    AudioFX.pet();
    addParticles(digi.x, digi.y - 14, '#ff8a9e', 8, 35);
    if (uiCallbacks.onStateChange) uiCallbacks.onStateChange();
    return true;
  }

  // =========================================================================
  // SKILL-BASED TRAINING SYSTEM (NO MINDLESS MASHING!)
  // Mode A ('timing'): 3-Round Precision Timing Pendulum Shot (1 crisp press per round!)
  // Mode B ('dodge'):  10-Second Interactive Dodge & Catch Power Orbs Mini-Arena!
  // =========================================================================
  function openTraining(digiId, mode = 'timing') {
    const digi = state.digimon.find(d => d.id === digiId) || state.digimon[0];
    if (!digi) return;
    if (digi.hunger < 15) {
      AudioFX.error();
      addFloatText(digi.x, digi.y - 34, `${digi.nickname} 太肚餓，餵飽啲先特訓啦！`, '#ff8a80');
      return;
    }
    selectedDigimonId = digi.id;
    if (mode === 'dodge') {
      training = {
        mode: 'dodge',
        digiId: digi.id,
        phase: 'play', // 'play' | 'result'
        timeLeft: 10.0,
        maxTime: 10.0,
        playerX: 160, // 0..320 arena width
        targetX: null, // pointer target
        facingLeft: false,
        items: [], // { x, y, vy, kind: 'orb'|'star'|'rock' }
        spawnTimer: 0.25,
        score: 0,
        orbsCaught: 0,
        hitsTaken: 0,
        hitFlash: 0,
        tier: '',
        resultText: ''
      };
    } else {
      training = {
        mode: 'timing',
        digiId: digi.id,
        phase: 'play', // 'play' | 'round_fx' | 'result'
        round: 1,
        maxRounds: 3,
        cursor: 10, // 0..100
        dir: 1,
        speed: 92, // increases each round
        targetCenter: 50,
        perfectHalf: 7,
        greatHalf: 17,
        score: 0,
        combo: 0,
        roundLog: [],
        lastJudgement: '',
        fxTimer: 0,
        tier: '',
        resultText: ''
      };
    }
    AudioFX.pendulumBeep();
    if (uiCallbacks.onTrainingUpdate) uiCallbacks.onTrainingUpdate(training, digi);
  }

  function triggerTimingLock() {
    if (!training || training.mode !== 'timing' || training.phase !== 'play') return;
    const dist = Math.abs(training.cursor - training.targetCenter);
    let judge = 'GOOD';
    let pts = 15;
    if (dist <= training.perfectHalf) {
      judge = '🌟 PERFECT!!';
      training.combo++;
      pts = 40 + training.combo * 10;
      AudioFX.harvest();
    } else if (dist <= training.greatHalf) {
      judge = '⚡ GREAT!';
      training.combo++;
      pts = 25 + training.combo * 5;
      AudioFX.pendulumShoot();
    } else {
      judge = '💨 GOOD';
      training.combo = 0;
      AudioFX.click();
    }
    training.score += pts;
    training.lastJudgement = `${judge} (+${pts})`;
    training.roundLog.push(judge);
    training.phase = 'round_fx';
    training.fxTimer = 0.72;
    const digi = state.digimon.find(d => d.id === training.digiId);
    if (uiCallbacks.onTrainingUpdate) uiCallbacks.onTrainingUpdate(training, digi);
  }

  function setDodgePointerX(normX) {
    if (!training || training.mode !== 'dodge' || training.phase !== 'play') return;
    training.targetX = Math.max(24, Math.min(296, normX * 320));
  }

  function finalizeTraining() {
    if (!training) return;
    const digi = state.digimon.find(d => d.id === training.digiId);
    if (!digi) { training = null; return; }

    let tier = '💨 基礎特訓完成';
    let trainGain = 1;
    let powerGain = 10;
    let bitsGain = 18;

    if (training.score >= 120) {
      tier = '🏆 S 級完美特訓！！';
      trainGain = 3;
      powerGain = 26;
      bitsGain = 48;
    } else if (training.score >= 75) {
      tier = '⚡ A 級優秀特訓！';
      trainGain = 2;
      powerGain = 17;
      bitsGain = 30;
    }

    digi.trainCount += trainGain;
    digi.power += powerGain;
    digi.hunger = Math.max(0, digi.hunger - 10);
    digi.mood = Math.min(100, digi.mood + 18);
    digi.age += 8;
    state.bits += bitsGain;

    training.phase = 'result';
    training.tier = tier;
    training.resultText = `總分 ${training.score} ｜ 訓練次數 +${trainGain} ｜ 戰力 +${powerGain} ｜ 金幣 +${bitsGain}`;

    AudioFX.evolve();
    digi.animOverride = 'attack';
    digi.animTimer = 2.8;
    digi.speech = `${DIGIMON_SPECIES[digi.species].attackName}！特訓大成功！💪`;
    digi.speechTimer = 4;
    addParticles(digi.x, digi.y - 12, DIGIMON_SPECIES[digi.species].attackColor, 20, 75);
    addFloatText(digi.x, digi.y - 42, `${tier} 戰力+${powerGain}`, '#ffe082');

    saveGame(true);
    broadcastStatePatch('digimon_all', { digimon: state.digimon, poops: state.poops, incubators: state.incubators, bits: state.bits });
    if (uiCallbacks.onTrainingUpdate) uiCallbacks.onTrainingUpdate(training, digi);
    if (uiCallbacks.onStateChange) uiCallbacks.onStateChange();
  }

  function updateTraining(dt) {
    if (!training || training.phase === 'result') return;
    const digi = state.digimon.find(d => d.id === training.digiId);

    if (training.mode === 'timing') {
      if (training.phase === 'play') {
        training.cursor += training.dir * training.speed * dt;
        if (training.cursor >= 98) { training.cursor = 98; training.dir = -1; }
        if (training.cursor <= 2) { training.cursor = 2; training.dir = 1; }
      } else if (training.phase === 'round_fx') {
        training.fxTimer -= dt;
        if (training.fxTimer <= 0) {
          if (training.round >= training.maxRounds) {
            finalizeTraining();
            return;
          }
          training.round++;
          training.speed += 28;
          training.targetCenter = 28 + Math.random() * 44;
          training.phase = 'play';
        }
      }
    } else if (training.mode === 'dodge' && training.phase === 'play') {
      training.timeLeft -= dt;
      training.hitFlash = Math.max(0, training.hitFlash - dt);

      // Keyboard OR Pointer movement in mini-arena
      let mv = 0;
      if (keys['KeyA'] || keys['ArrowLeft']) mv -= 1;
      if (keys['KeyD'] || keys['ArrowRight']) mv += 1;
      if (mv !== 0) {
        training.targetX = null;
        training.playerX = Math.max(24, Math.min(296, training.playerX + mv * 230 * dt));
        training.facingLeft = mv < 0;
      } else if (training.targetX !== null) {
        const diff = training.targetX - training.playerX;
        if (Math.abs(diff) > 2) {
          training.playerX += Math.sign(diff) * Math.min(Math.abs(diff), 280 * dt);
          training.facingLeft = diff < 0;
        }
      }

      // Spawn orbs, stars, boulders
      training.spawnTimer -= dt;
      if (training.spawnTimer <= 0) {
        training.spawnTimer = 0.42;
        const r = Math.random();
        const kind = r < 0.36 ? 'rock' : (r < 0.80 ? 'orb' : 'star');
        training.items.push({
          x: 24 + Math.random() * 272,
          y: -12,
          vy: kind === 'star' ? 145 : (kind === 'rock' ? 125 + Math.random() * 40 : 115 + Math.random() * 35),
          kind
        });
      }

      for (let i = training.items.length - 1; i >= 0; i--) {
        const it = training.items[i];
        it.y += it.vy * dt;
        if (Math.abs(it.x - training.playerX) < 24 && Math.abs(it.y - 134) < 24) {
          if (it.kind === 'rock') {
            training.score = Math.max(0, training.score - 15);
            training.hitsTaken++;
            training.hitFlash = 0.4;
            AudioFX.error();
          } else {
            training.score += it.kind === 'star' ? 28 : 16;
            training.orbsCaught++;
            AudioFX.coin();
          }
          training.items.splice(i, 1);
          continue;
        }
        if (it.y > 180) training.items.splice(i, 1);
      }

      if (training.timeLeft <= 0) {
        training.timeLeft = 0;
        finalizeTraining();
        return;
      }
    }

    if (uiCallbacks.onTrainingRender) uiCallbacks.onTrainingRender(training, digi);
  }

  function closeTraining() {
    training = null;
    if (uiCallbacks.onTrainingUpdate) uiCallbacks.onTrainingUpdate(null, null);
  }

  function cleanPoopAt(wx, wy) {
    const idx = state.poops.findIndex(p => Math.hypot(p.x - wx, p.y - wy) < 38);
    if (idx === -1) return false;
    const p = state.poops[idx];
    state.poops.splice(idx, 1);
    const hasDarkBonus = state.digimon.some(d => ['gulusgammamon', 'regulusmon', 'arcturusmon', 'proximamon'].includes(d.species));
    const fertGain = hasDarkBonus ? 2 : 1;
    const bitGain = hasDarkBonus ? 20 : 10;
    state.inventory.fertilizer = (state.inventory.fertilizer || 0) + fertGain;
    state.bits += bitGain;
    state.totalCleaned = (state.totalCleaned || 0) + 1;
    AudioFX.clean();
    addParticles(p.x, p.y, '#a5f56e', 12, 45);
    addFloatText(p.x, p.y - 20, `🧹 執便便！肥料+${fertGain} ＋${bitGain}Bits`, '#c5ff80');
    saveGame(true);
    broadcastStatePatch('digimon_all', { digimon: state.digimon, poops: state.poops, incubators: state.incubators, bits: state.bits });
    if (uiCallbacks.onStateChange) uiCallbacks.onStateChange();
    return true;
  }

  // Main World Interaction at (wx, wy)
  function performAction(actor, wx, wy) {
    actor.swingTimer = 0.22;
    const tx = Math.floor(wx / TILE_SIZE);
    const ty = Math.floor(wy / TILE_SIZE);
    if (tx < 0 || ty < 0 || tx >= MAP_W || ty >= MAP_H) return;

    // Clicking a Digimon
    const hitDigi = state.digimon.find(d => Math.hypot(d.x - wx, d.y - wy) < 34);
    if (hitDigi) {
      selectedDigimonId = hitDigi.id;
      if (uiCallbacks.onSelectDigimon) uiCallbacks.onSelectDigimon(hitDigi.id);
      if (actor.tool === 'feed') { feedDigimon(hitDigi, actor.foodType); return; }
      if (actor.tool === 'train') { openTraining(hitDigi.id, 'timing'); return; }
      if (actor.tool === 'hand' || actor.tool === 'broom') {
        if (getAvailableEvolution(hitDigi)) { triggerEvolution(hitDigi.id); return; }
        petDigimon(hitDigi);
        return;
      }
    }

    if (actor.tool === 'broom' || actor.tool === 'hand') {
      if (cleanPoopAt(wx, wy)) return;
    }

    // Village Landmark Building Interactions!
    if (actor.tool === 'hand' || actor.tool === 'train') {
      if (inRect(tx, ty, HATCHERY_RECT)) {
        if (uiCallbacks.onOpenModal) uiCallbacks.onOpenModal('hatchery');
        return;
      }
      if (inRect(tx, ty, MARKET_RECT)) {
        if (uiCallbacks.onOpenModal) uiCallbacks.onOpenModal('shop');
        return;
      }
      if (inRect(tx, ty, ARENA_RECT)) {
        openTraining(selectedDigimonId, 'timing');
        return;
      }
      if (inRect(tx, ty, FARMHOUSE_RECT)) {
        saveGame(false);
        return;
      }
      const b = getBuildingAt(tx, ty);
      if (b && b.type === 'hatchery_mini') {
        if (uiCallbacks.onOpenModal) uiCallbacks.onOpenModal('hatchery');
        return;
      }
      if (tx === SHIPPING_BIN_TILE.x && ty === SHIPPING_BIN_TILE.y) { sellAllCrops(); return; }
      if (tx === MAILBOX_TILE.x && ty === MAILBOX_TILE.y) {
        AudioFX.click();
        addFloatText(wx, wy - 20, '📬 村莊告示：點孵化屋孵蛋、點訓練場玩節奏/閃避特訓！', '#fff176');
        return;
      }
    }

    const key = `${tx},${ty}`;
    const plot = state.plots[key];

    // Watering can refill at pond OR stone well!
    const bAtTile = getBuildingAt(tx, ty);
    if (actor.tool === 'water' && (isWaterTile(tx, ty) || (bAtTile && bAtTile.type === 'well'))) {
      state.waterCan = state.maxWaterCan;
      AudioFX.water();
      addParticles(wx, wy, '#80deea', 12, 40);
      addFloatText(wx, wy - 16, '💧 灑水壺裝滿水啦！', '#80deea');
      if (uiCallbacks.onStateChange) uiCallbacks.onStateChange();
      return;
    }

    // Harvest ripe crop
    if (actor.tool === 'hand' && plot && plot.crop) {
      const def = CROPS[plot.crop.type];
      if (plot.crop.growth >= def.growSec) {
        const yieldQty = plot.crop.fertilized ? 2 : 1;
        state.inventory[plot.crop.type] = (state.inventory[plot.crop.type] || 0) + yieldQty;
        plot.crop = null;
        AudioFX.harvest();
        addParticles(tx * TILE_SIZE + 24, ty * TILE_SIZE + 24, '#ffe082', 14, 55);
        addFloatText(tx * TILE_SIZE + 24, ty * TILE_SIZE, `收成 ${def.icon} ×${yieldQty}！`, '#ffe082');
        saveGame(true);
        broadcastStatePatch('plots', state.plots);
        if (uiCallbacks.onStateChange) uiCallbacks.onStateChange();
        return;
      }
    }

    // Hoe
    if (actor.tool === 'hoe') {
      if (inRect(tx, ty, FARMHOUSE_RECT) || inRect(tx, ty, HATCHERY_RECT) || inRect(tx, ty, MARKET_RECT) || inRect(tx, ty, ARENA_RECT) ||
        isWaterTile(tx, ty) || bAtTile ||
        (tx === SHIPPING_BIN_TILE.x && ty === SHIPPING_BIN_TILE.y) ||
        (tx === MAILBOX_TILE.x && ty === MAILBOX_TILE.y)) {
        AudioFX.error();
        return;
      }
      if (!state.plots[key]) {
        state.plots[key] = { watered: false, crop: null };
        AudioFX.till();
        addParticles(tx * TILE_SIZE + 24, ty * TILE_SIZE + 24, '#a86b3a', 8, 35);
        broadcastStatePatch('plots', state.plots);
        saveGame(true);
      }
      return;
    }

    // Seed
    if (actor.tool === 'seed') {
      if (!state.plots[key]) {
        if (!inRect(tx, ty, FARMHOUSE_RECT) && !inRect(tx, ty, HATCHERY_RECT) && !inRect(tx, ty, MARKET_RECT) && !inRect(tx, ty, ARENA_RECT) && !isWaterTile(tx, ty) && !bAtTile) {
          state.plots[key] = { watered: false, crop: null };
        } else { AudioFX.error(); return; }
      }
      if (state.plots[key].crop) { AudioFX.error(); addFloatText(wx, wy - 14, '呢格種咗嘢啦！', '#ffcc80'); return; }
      const sType = actor.seedType || 'meat';
      if ((state.seeds[sType] || 0) <= 0) {
        AudioFX.error();
        addFloatText(wx, wy - 16, `冇 ${CROPS[sType].name} 種子！去村莊市集買啲啦`, '#ff8a80');
        return;
      }
      state.seeds[sType]--;
      state.plots[key].crop = { type: sType, growth: 0, fertilized: false };
      AudioFX.plant();
      addParticles(tx * TILE_SIZE + 24, ty * TILE_SIZE + 24, '#8ef046', 8, 30);
      broadcastStatePatch('plots', state.plots);
      saveGame(true);
      if (uiCallbacks.onStateChange) uiCallbacks.onStateChange();
      return;
    }

    // Water
    if (actor.tool === 'water') {
      if (!plot) { AudioFX.error(); return; }
      if (state.waterCan <= 0) { AudioFX.error(); addFloatText(wx, wy - 16, '灑水壺冇水！去錦鯉池塘或古井裝水💧', '#80deea'); return; }
      state.waterCan--;
      plot.watered = true;
      AudioFX.water();
      addParticles(tx * TILE_SIZE + 24, ty * TILE_SIZE + 24, '#4fc3f7', 10, 35);
      broadcastStatePatch('plots', state.plots);
      if (uiCallbacks.onStateChange) uiCallbacks.onStateChange();
      return;
    }

    // Fertilizer on crop
    if (actor.tool === 'feed' && plot && plot.crop && !plot.crop.fertilized) {
      if ((state.inventory.fertilizer || 0) <= 0) { AudioFX.error(); addFloatText(wx, wy - 16, '冇有機肥料！幫數碼暴龍執便便就有💩', '#ffcc80'); return; }
      state.inventory.fertilizer--;
      plot.crop.fertilized = true;
      plot.crop.growth += CROPS[plot.crop.type].growSec * 0.35;
      AudioFX.clean();
      addParticles(tx * TILE_SIZE + 24, ty * TILE_SIZE + 24, '#ffe082', 14, 45);
      addFloatText(tx * TILE_SIZE + 24, ty * TILE_SIZE, '✨ 施咗有機肥！雙倍收成＋加速！', '#ffe082');
      broadcastStatePatch('plots', state.plots);
      saveGame(true);
      if (uiCallbacks.onStateChange) uiCallbacks.onStateChange();
      return;
    }

    // Build / Demolish in the Village!
    if (actor.tool === 'build') {
      if (actor.demolishMode) {
        if (bAtTile) {
          const def = BUILDABLES[bAtTile.type];
          const refund = Math.round((def?.cost || 10) * 0.6);
          state.buildings = state.buildings.filter(b => b.id !== bAtTile.id);
          state.bits += refund;
          AudioFX.till();
          addParticles(tx * TILE_SIZE + 24, ty * TILE_SIZE + 24, '#e5be78', 12, 45);
          addFloatText(wx, wy - 16, `🔨 拆除退回 +${refund} Bits`, '#ffe082');
          broadcastStatePatch('buildings', state.buildings);
          saveGame(true);
          if (uiCallbacks.onStateChange) uiCallbacks.onStateChange();
        }
        return;
      }

      const bDef = BUILDABLES[actor.buildType || 'fence'];
      if (!bDef) return;
      for (let dy = 0; dy < bDef.h; dy++) {
        for (let dx = 0; dx < bDef.w; dx++) {
          const cx = tx + dx, cy = ty + dy;
          if (cx < 0 || cy < 0 || cx >= MAP_W || cy >= MAP_H ||
            inRect(cx, cy, FARMHOUSE_RECT) || inRect(cx, cy, HATCHERY_RECT) ||
            inRect(cx, cy, MARKET_RECT) || inRect(cx, cy, ARENA_RECT) ||
            isWaterTile(cx, cy) || getBuildingAt(cx, cy) ||
            (cx === SHIPPING_BIN_TILE.x && cy === SHIPPING_BIN_TILE.y) ||
            (cx === MAILBOX_TILE.x && cy === MAILBOX_TILE.y)) {
            AudioFX.error();
            addFloatText(wx, wy - 16, '呢度唔擺得呀！', '#ff8a80');
            return;
          }
        }
      }
      if (state.bits < bDef.cost) { AudioFX.error(); addFloatText(wx, wy - 16, `需要 ${bDef.cost} Bits！`, '#ff8a80'); return; }
      state.bits -= bDef.cost;
      for (let dy = 0; dy < bDef.h; dy++) {
        for (let dx = 0; dx < bDef.w; dx++) {
          const k = `${tx + dx},${ty + dy}`;
          if (state.plots[k] && !state.plots[k].crop) delete state.plots[k];
        }
      }
      state.buildings.push({ id: uid('b'), type: bDef.id, x: tx, y: ty });
      AudioFX.build();
      addParticles(tx * TILE_SIZE + bDef.w * 24, ty * TILE_SIZE + bDef.h * 24, '#ffe082', 14, 55);
      addFloatText(tx * TILE_SIZE + 24, ty * TILE_SIZE, `${bDef.icon} 起好 ${bDef.name}！`, '#a5f56e');
      broadcastStatePatch('buildings', state.buildings);
      saveGame(true);
      if (uiCallbacks.onStateChange) uiCallbacks.onStateChange();
    }
  }

  // Player Movement + Breadcrumb Trail Recording (for 4 Digimon to follow!)
  function movePlayer(player, dx, dy, dt) {
    player.swingTimer = Math.max(0, player.swingTimer - dt);
    if (player.chatTimer > 0) player.chatTimer = Math.max(0, player.chatTimer - dt);
    if (dx === 0 && dy === 0) { player.moving = false; return; }

    const len = Math.hypot(dx, dy);
    dx /= len; dy /= len;
    if (Math.abs(dx) > Math.abs(dy)) player.dir = dx < 0 ? 'left' : 'right';
    else player.dir = dy < 0 ? 'up' : 'down';
    player.moving = true;

    const curB = getBuildingAt(Math.floor(player.x / TILE_SIZE), Math.floor(player.y / TILE_SIZE));
    const speed = (curB && curB.type === 'path') ? 215 : 172;
    const nx = player.x + dx * speed * dt;
    const ny = player.y + dy * speed * dt;

    if (!isTileBlockedForWalk(Math.floor(nx / TILE_SIZE), Math.floor(player.y / TILE_SIZE))) {
      player.x = Math.max(22, Math.min(MAP_W * TILE_SIZE - 22, nx));
    }
    if (!isTileBlockedForWalk(Math.floor(player.x / TILE_SIZE), Math.floor(ny / TILE_SIZE))) {
      player.y = Math.max(22, Math.min(MAP_H * TILE_SIZE - 22, ny));
    }

    // Record smooth breadcrumb trail every 10px walked!
    const head = player.trail[0];
    if (!head || Math.hypot(player.x - head.x, player.y - head.y) >= 10) {
      player.trail.unshift({ x: player.x, y: player.y });
      if (player.trail.length > 48) player.trail.pop();
    }
  }

  function getFacingPoint(player) {
    const dist = 38;
    if (player.dir === 'up') return [player.x, player.y - dist];
    if (player.dir === 'down') return [player.x, player.y + dist];
    if (player.dir === 'left') return [player.x - dist, player.y];
    return [player.x + dist, player.y];
  }

  // Main Simulation Tick
  function update(dt) {
    worldTime += dt;

    // Update skill training minigame if active
    if (training) {
      updateTraining(dt);
      return; // Pause village world stress while enjoying training minigame!
    }

    dayTime += dt * 0.055;
    if (dayTime >= 24) {
      dayTime -= 24;
      dayCount++;
      addFloatText(p1.x, p1.y - 44, `🌅 第 ${dayCount} 日 早安！`, '#ffe082');
      if (uiCallbacks.onStateChange) uiCallbacks.onStateChange();
    }

    if (evoCutscene) {
      evoCutscene.timer -= dt;
      if (evoCutscene.timer <= 0) evoCutscene = null;
    }

    // Update Village Hatchery Incubators!
    const hatchMult = getHatchSpeedMultiplier();
    for (const inc of state.incubators) {
      if (inc.warmCooldown > 0) inc.warmCooldown = Math.max(0, inc.warmCooldown - dt);
      if (inc.progress < inc.maxProgress) {
        const before = inc.progress;
        inc.progress = Math.min(inc.maxProgress, inc.progress + dt * hatchMult);
        if (before < inc.maxProgress && inc.progress >= inc.maxProgress) {
          AudioFX.hatch();
          addFloatText((HATCHERY_RECT.x + 2) * TILE_SIZE, HATCHERY_RECT.y * TILE_SIZE + 40, '🐣 孵化屋有數碼蛋孵好啦！快啲去接佢！', '#fff176');
          if (uiCallbacks.onStateChange) uiCallbacks.onStateChange();
        }
      }
    }

    // Local Player movement
    let p1dx = 0, p1dy = 0;
    if (keys['KeyW'] || (!p2.active && keys['ArrowUp'])) p1dy -= 1;
    if (keys['KeyS'] || (!p2.active && keys['ArrowDown'])) p1dy += 1;
    if (keys['KeyA'] || (!p2.active && keys['ArrowLeft'])) p1dx -= 1;
    if (keys['KeyD'] || (!p2.active && keys['ArrowRight'])) p1dx += 1;
    movePlayer(p1, p1dx, p1dy, dt);

    if (p2.active) {
      let p2dx = 0, p2dy = 0;
      if (keys['ArrowUp']) p2dy -= 1;
      if (keys['ArrowDown']) p2dy += 1;
      if (keys['ArrowLeft']) p2dx -= 1;
      if (keys['ArrowRight']) p2dx += 1;
      movePlayer(p2, p2dx, p2dy, dt);
    }

    // Crop Growth
    const hasGaruru = state.digimon.some(d => ['garurumon', 'weregarurumon', 'metalgarurumon', 'proximamon'].includes(d.species));
    for (const [k, plot] of Object.entries(state.plots)) {
      if (!plot.crop) continue;
      const def = CROPS[plot.crop.type];
      if (!def || plot.crop.growth >= def.growSec) continue;
      const [tx, ty] = k.split(',').map(Number);
      let rate = plot.watered ? 1.0 : 0.22;
      if (plot.crop.fertilized) rate *= 1.65;
      if (countNearbyBuilding('scarecrow', tx * TILE_SIZE + 24, ty * TILE_SIZE + 24, 4) > 0) rate *= 1.3;
      if (hasGaruru) rate *= 1.25;
      plot.crop.growth = Math.min(def.growSec, plot.crop.growth + dt * rate);
    }

    // Digimon Raising + FOLLOW-THE-PLAYER AI!
    const hasAngel = state.digimon.some(d => ['angemon', 'holyangemon', 'dominimon', 'mastemon'].includes(d.species));
    const feeder = state.buildings.find(b => b.type === 'meat_feeder');
    const isNight = dayTime >= 21 || dayTime < 5.5;

    // Group Digimon by owner so each player's 4 Digimon follow their own player in tidy formation!
    const teamCounters = { p1: 0, p2: 0 };

    for (const d of state.digimon) {
      const sp = DIGIMON_SPECIES[d.species] || DIGIMON_SPECIES.agumon;
      const st = DIGIMON_STAGES[sp.stage];
      const ownerId = (d.ownerId === 'p2' && p2.active) ? 'p2' : 'p1';
      const slotIdx = teamCounters[ownerId]++;
      const owner = ownerId === 'p2' ? p2 : p1;

      if (d.speechTimer > 0) d.speechTimer = Math.max(0, d.speechTimer - dt);
      if (d.animTimer > 0) {
        d.animTimer = Math.max(0, d.animTimer - dt);
        if (d.animTimer <= 0) d.animOverride = null;
      }

      d.age += dt;
      const hungerDrain = st.drainRate * (hasAngel ? 0.45 : 0.7) * (isNight ? 0.35 : 1) * dt * 0.14;
      d.hunger = Math.max(0, d.hunger - hungerDrain);
      if (countNearbyBuilding('table', d.x, d.y, 3.5) > 0 || sp.id === 'mastemon' || sp.id === 'holyangemon') {
        d.mood = Math.min(100, d.mood + dt * 0.7);
      }

      // Auto-Feeder check
      if (feeder && d.hunger < 45 && (state.inventory.meat || 0) > 0) {
        const fx = feeder.x * TILE_SIZE + 24, fy = feeder.y * TILE_SIZE + 24;
        if (Math.hypot(d.x - fx, d.y - fy) < 120) feedDigimon(d, 'meat');
      }

      if (d.hunger <= 5) {
        d.starveTimer += dt;
        d.mood = Math.max(0, d.mood - dt * 0.9);
        if (d.starveTimer > 38) {
          d.starveTimer = 0; d.careMistakes++; d.sick = true;
          d.speech = '好肚餓呀…冇晒力氣…😵'; d.speechTimer = 4;
        }
      } else d.starveTimer = 0;

      // Poop timer
      d.poopTimer -= dt;
      if (d.poopTimer <= 0 && state.poops.length < 6) {
        d.poopTimer = 62 + Math.random() * 42;
        state.poops.push({ id: uid('poop'), x: d.x + (Math.random() * 18 - 9), y: d.y + 10 });
        AudioFX.poop();
        d.speech = '哎呀，屙咗便便💩 幫手執下啦！'; d.speechTimer = 3.5;
        if (state.poops.length >= 5) {
          d.careMistakes++;
          if (Math.random() < 0.3) d.sick = true;
        }
      }

      // Helpful Farm AI (water nearby dry crop or dig bonus Bits!)
      d.helpTimer -= dt;
      if (d.helpTimer <= 0 && !d.sick && d.mood >= 60 && d.hunger >= 35) {
        d.helpTimer = 15 + Math.random() * 12;
        const dryEntry = Object.entries(state.plots).find(([, pl]) => pl.crop && !pl.watered);
        if (dryEntry) {
          const [k, pl] = dryEntry;
          const [tx, ty] = k.split(',').map(Number);
          pl.watered = true;
          addParticles(tx * TILE_SIZE + 24, ty * TILE_SIZE + 24, '#4fc3f7', 8, 30);
          d.speech = '我幫手幫農田淋咗水！💧'; d.speechTimer = 3;
        } else if (Math.random() < 0.35) {
          const found = 6 + DIGIMON_STAGES[sp.stage].order * 5;
          state.bits += found;
          addFloatText(d.x, d.y - 28, `✨ ${d.nickname} 掘到 +${found} Bits！`, '#ffe082');
        }
      }

      // Movement AI: FOLLOW THE PLAYER smoothly!
      if (isNight && !owner.moving && !d.sick) {
        d.state = 'sleep';
        continue;
      }

      if (followMode) {
        // Compute charming staggered breadcrumb target behind the player!
        const trailIdx = Math.min(owner.trail.length - 1, (slotIdx + 1) * 5);
        const anchor = owner.trail[trailIdx] || { x: owner.x, y: owner.y };
        // Generous semicircle formation when stopped so all 4 Digimon stand cleanly visible!
        const fanOffsets = [
          [-48, 18], [48, 18], [-78, 46], [78, 46]
        ];
        const off = fanOffsets[slotIdx % 4];
        const goalX = owner.moving ? anchor.x + (slotIdx % 2 === 0 ? -18 : 18) : owner.x + off[0];
        const goalY = owner.moving ? anchor.y + (slotIdx >= 2 ? 16 : -4) : owner.y + off[1];

        const dx = goalX - d.x;
        const dy = goalY - d.y;
        const dist = Math.hypot(dx, dy);

        if (dist > 14) {
          d.state = 'walk';
          d.facingLeft = dx < 0;
          // Catch up faster when further behind so your 4 Digimon never fall behind!
          const spd = dist > 110 ? 185 : (dist > 45 ? 148 : 96);
          const nx = Math.max(20, Math.min(MAP_W * TILE_SIZE - 20, d.x + (dx / dist) * spd * dt));
          const ny = Math.max(20, Math.min(MAP_H * TILE_SIZE - 20, d.y + (dy / dist) * spd * dt));
          d.x = nx;
          d.y = ny;
        } else {
          d.state = 'idle';
          // Face same direction as owner when paused
          if (owner.dir === 'left') d.facingLeft = true;
          else if (owner.dir === 'right') d.facingLeft = false;
        }
      } else {
        // Free roam mode (optional toggle)
        d.stateTimer -= dt;
        if (d.stateTimer <= 0) {
          if (d.state === 'walk') {
            d.state = 'idle'; d.stateTimer = 1.6 + Math.random() * 2.4;
          } else {
            d.state = 'walk'; d.stateTimer = 2 + Math.random() * 3;
            const rx = Math.max(2, Math.min(MAP_W - 3, Math.floor(d.x / TILE_SIZE) + Math.floor(Math.random() * 7 - 3)));
            const ry = Math.max(4, Math.min(MAP_H - 2, Math.floor(d.y / TILE_SIZE) + Math.floor(Math.random() * 7 - 3)));
            if (!isTileBlockedForWalk(rx, ry)) {
              d.targetX = rx * TILE_SIZE + 24;
              d.targetY = ry * TILE_SIZE + 24;
            }
          }
        }
        if (d.state === 'walk') {
          const dx = d.targetX - d.x, dy = d.targetY - d.y;
          const dist = Math.hypot(dx, dy);
          if (dist > 6) {
            const spd = d.sick ? 26 : 56;
            const nx = d.x + (dx / dist) * spd * dt;
            const ny = d.y + (dy / dist) * spd * dt;
            d.facingLeft = dx < 0;
            if (!isTileBlockedForWalk(Math.floor(nx / TILE_SIZE), Math.floor(ny / TILE_SIZE))) {
              d.x = nx; d.y = ny;
            } else d.state = 'idle';
          } else d.state = 'idle';
        }
      }
    }

    // Particles & floating text
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 90 * dt; p.life -= dt;
      if (p.life <= 0) particles.splice(i, 1);
    }
    for (let i = floatTexts.length - 1; i >= 0; i--) {
      const f = floatTexts[i];
      f.y += f.vy * dt; f.life -= dt;
      if (f.life <= 0) floatTexts.splice(i, 1);
    }

    // Room Sync Broadcast
    syncBroadcastTimer += dt;
    if (channel && syncBroadcastTimer >= 0.066) {
      syncBroadcastTimer = 0;
      channel.postMessage({
        type: 'player_pos', peerId, name: p1.name, outfit: p1.outfit,
        x: p1.x, y: p1.y, dir: p1.dir, moving: p1.moving,
        swingTimer: p1.swingTimer, chatText: p1.chatText, chatTimer: p1.chatTimer
      });
    }
    const now = performance.now();
    for (const [k, rp] of Object.entries(remotePlayers)) {
      if (now - rp.lastSeen > 5000) delete remotePlayers[k];
      else if (rp.chatTimer > 0) rp.chatTimer = Math.max(0, rp.chatTimer - dt);
    }

    saveTimer += dt;
    if (saveTimer >= 5) {
      saveTimer = 0;
      saveGame(true);
      if (uiCallbacks.onTickHud) uiCallbacks.onTickHud();
    }
  }

  // Render Village World!
  function render() {
    if (!ctx || !canvas) return;
    const W = canvas.width, H = canvas.height;
    ctx.imageSmoothingEnabled = false;

    const focusX = p2.active ? (p1.x + p2.x) * 0.5 : p1.x;
    const focusY = p2.active ? (p1.y + p2.y) * 0.5 : p1.y;
    const worldW = MAP_W * TILE_SIZE;
    const worldH = MAP_H * TILE_SIZE;

    const targetCamX = worldW <= W ? -(W - worldW) * 0.5 : Math.max(0, Math.min(worldW - W, focusX - W * 0.5));
    const targetCamY = worldH <= H ? -(H - worldH) * 0.5 : Math.max(0, Math.min(worldH - H, focusY - H * 0.5));
    cam.x += (targetCamX - cam.x) * 0.14;
    cam.y += (targetCamY - cam.y) * 0.14;

    ctx.fillStyle = '#4ea624';
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    ctx.translate(-Math.round(cam.x), -Math.round(cam.y));

    // 1. Lush Organic Ground Tiles + Farmland Plots
    for (let y = 0; y < MAP_H; y++) {
      for (let x = 0; x < MAP_W; x++) {
        const px = x * TILE_SIZE, py = y * TILE_SIZE;
        const plot = state.plots[`${x},${y}`];
        if (plot) {
          ctx.drawImage(plot.watered ? WorldSprites.wateredTile : WorldSprites.tilledTile, px, py);
          if (plot.crop) WorldSprites.drawCrop(ctx, px, py, plot.crop, worldTime);
        } else {
          const variant = Math.abs((x * 13 + y * 29 + x * y * 7)) & 7;
          ctx.drawImage(WorldSprites.grassTiles[variant], px, py);
        }
      }
    }

    // 2. Koi & Lily-Pad Pond + Training Arena floor + Flat Paths/Flowerbeds
    WorldSprites.drawPond(ctx, POND_RECT.x * TILE_SIZE, POND_RECT.y * TILE_SIZE, POND_RECT.w, POND_RECT.h, worldTime);
    WorldSprites.drawTrainingArena(ctx, ARENA_RECT.x * TILE_SIZE, ARENA_RECT.y * TILE_SIZE, ARENA_RECT.w, ARENA_RECT.h, worldTime);

    const gridLookup = (tx, ty) => getBuildingAt(tx, ty)?.type || null;
    for (const b of state.buildings) {
      if (b.type === 'path' || b.type === 'flowerbed') {
        WorldSprites.drawBuilding(ctx, b, worldTime, gridLookup);
      }
    }

    // 3. Mouse Hover / Build Blueprint Preview
    if (mouse.inside && mouse.tileX >= 0 && mouse.tileY >= 0 && mouse.tileX < MAP_W && mouse.tileY < MAP_H) {
      const hx = mouse.tileX * TILE_SIZE, hy = mouse.tileY * TILE_SIZE;
      if (p1.tool === 'build' && !p1.demolishMode) {
        const bDef = BUILDABLES[p1.buildType || 'fence'];
        ctx.fillStyle = 'rgba(255, 241, 118, 0.28)';
        ctx.fillRect(hx, hy, bDef.w * TILE_SIZE, bDef.h * TILE_SIZE);
        ctx.strokeStyle = '#ffe082';
        ctx.lineWidth = 3;
        ctx.strokeRect(hx + 1.5, hy + 1.5, bDef.w * TILE_SIZE - 3, bDef.h * TILE_SIZE - 3);
      } else {
        ctx.strokeStyle = p1.demolishMode && p1.tool === 'build' ? '#ff5252' : 'rgba(255, 255, 255, 0.65)';
        ctx.lineWidth = 2;
        ctx.strokeRect(hx + 2, hy + 2, TILE_SIZE - 4, TILE_SIZE - 4);
      }
    }

    // 4. Y-Sorted World Entities (Village Landmarks, Props, Poops, Digimon, Farmers!)
    const drawList = [];

    // Village Landmarks
    drawList.push({
      y: (FARMHOUSE_RECT.y + FARMHOUSE_RECT.h) * TILE_SIZE,
      draw: () => WorldSprites.drawFarmhouse(ctx, FARMHOUSE_RECT.x * TILE_SIZE, FARMHOUSE_RECT.y * TILE_SIZE, FARMHOUSE_RECT.w, FARMHOUSE_RECT.h, worldTime)
    });
    drawList.push({
      y: (HATCHERY_RECT.y + HATCHERY_RECT.h) * TILE_SIZE,
      draw: () => WorldSprites.drawVillageHatchery(ctx, HATCHERY_RECT.x * TILE_SIZE, HATCHERY_RECT.y * TILE_SIZE, HATCHERY_RECT.w, HATCHERY_RECT.h, worldTime, state.incubators.length)
    });
    drawList.push({
      y: (MARKET_RECT.y + MARKET_RECT.h) * TILE_SIZE,
      draw: () => WorldSprites.drawMarketStall(ctx, MARKET_RECT.x * TILE_SIZE, MARKET_RECT.y * TILE_SIZE, MARKET_RECT.w, MARKET_RECT.h, worldTime)
    });
    drawList.push({
      y: (SHIPPING_BIN_TILE.y + 1) * TILE_SIZE,
      draw: () => WorldSprites.drawShippingBin(ctx, SHIPPING_BIN_TILE.x * TILE_SIZE, SHIPPING_BIN_TILE.y * TILE_SIZE)
    });
    drawList.push({
      y: (MAILBOX_TILE.y + 1) * TILE_SIZE,
      draw: () => WorldSprites.drawMailbox(ctx, MAILBOX_TILE.x * TILE_SIZE, MAILBOX_TILE.y * TILE_SIZE, true)
    });

    for (const b of state.buildings) {
      if (b.type === 'path' || b.type === 'flowerbed') continue;
      const def = BUILDABLES[b.type];
      drawList.push({
        y: (b.y + (def?.h || 1)) * TILE_SIZE - 4,
        draw: () => WorldSprites.drawBuilding(ctx, b, worldTime, gridLookup)
      });
    }

    for (const poop of state.poops) {
      drawList.push({ y: poop.y, draw: () => WorldSprites.drawPoop(ctx, poop.x, poop.y, worldTime) });
    }
    for (const d of state.digimon) {
      drawList.push({ y: d.y + 8, draw: () => drawDigimonEntity(ctx, d) });
    }

    drawList.push({ y: p1.y + 12, draw: () => drawPlayerWithChat(ctx, p1) });
    if (p2.active) drawList.push({ y: p2.y + 12, draw: () => drawPlayerWithChat(ctx, p2) });
    for (const rp of Object.values(remotePlayers)) {
      drawList.push({ y: rp.y + 12, draw: () => drawPlayerWithChat(ctx, rp) });
    }

    drawList.sort((a, b) => a.y - b.y);
    for (const item of drawList) item.draw();

    // 5. Ambient Butterflies / Fireflies + Particles + Floating Text
    const isNight = dayTime >= 20 || dayTime < 5.5;
    WorldSprites.drawAmbientCritters(ctx, worldW, worldH, worldTime, isNight);

    for (const p of particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
    }
    ctx.globalAlpha = 1;

    for (const f of floatTexts) {
      ctx.globalAlpha = Math.min(1, f.life * 1.2);
      ctx.font = 'bold 13px "PingFang HK", "Noto Sans TC", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(20, 14, 10, 0.85)';
      ctx.fillText(f.text, Math.round(f.x) + 1, Math.round(f.y) + 1);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, Math.round(f.x), Math.round(f.y));
    }
    ctx.globalAlpha = 1;

    // 6. Atmospheric Golden Sunset & Cozy Lantern Night Lighting!
    let nightAlpha = 0, tint = '20, 32, 72';
    if (dayTime >= 17.5 && dayTime < 20) {
      nightAlpha = ((dayTime - 17.5) / 2.5) * 0.22;
      tint = '225, 110, 42';
    } else if (dayTime >= 20 || dayTime < 5) {
      nightAlpha = 0.34;
      tint = '16, 26, 66';
    } else if (dayTime >= 5 && dayTime < 6.5) {
      nightAlpha = (1 - (dayTime - 5) / 1.5) * 0.34;
      tint = '45, 55, 110';
    }
    if (nightAlpha > 0.01) {
      ctx.fillStyle = `rgba(${tint}, ${nightAlpha})`;
      ctx.fillRect(0, 0, worldW, worldH);
      for (const b of state.buildings) {
        if (b.type === 'lantern') {
          const lx = b.x * TILE_SIZE + 24, ly = b.y * TILE_SIZE + 20;
          const grad = ctx.createRadialGradient(lx, ly, 6, lx, ly, 92);
          grad.addColorStop(0, 'rgba(255, 220, 110, 0.45)');
          grad.addColorStop(1, 'rgba(255, 180, 50, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath(); ctx.arc(lx, ly, 92, 0, Math.PI * 2); ctx.fill();
        }
      }
    }

    ctx.restore();
  }

  function drawPlayerWithChat(ctx, pl) {
    WorldSprites.drawFarmer(ctx, pl, worldTime);
    if (pl.chatText && pl.chatTimer > 0) {
      drawSpeechBubble(ctx, pl.x, pl.y - 54, pl.chatText, '#ffffff', '#2c1e12');
    }
  }

  function drawDigimonEntity(ctx, d) {
    const sp = DIGIMON_SPECIES[d.species] || DIGIMON_SPECIES.agumon;
    const st = DIGIMON_STAGES[sp.stage];
    const isEvo = evoCutscene && evoCutscene.digiId === d.id;

    if (d.id === selectedDigimonId) {
      ctx.strokeStyle = '#ffe082';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(d.x, d.y + 12, 20, 9, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.fillStyle = 'rgba(18, 46, 12, 0.36)';
    ctx.beginPath();
    ctx.ellipse(d.x, d.y + 12, 16, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();

    let anim = 'idle';
    if (d.animOverride && d.animTimer > 0) anim = d.animOverride;
    else if (d.sick) anim = 'hurt';
    else if (d.state === 'sleep') anim = 'sleep';
    else if (d.hunger < 25) anim = 'angry';

    const animSpeed = anim === 'eat' ? 5.5 : (anim === 'sleep' ? 1.6 : (d.state === 'walk' ? 6 : 2.3));
    const frameIdx = Math.floor(worldTime * animSpeed + d.x) % 2;
    const spriteCanvas = DigimonSpriteBank.getFrame(d.species, frameIdx, anim);
    const drawSize = Math.round(16 * st.scale);
    const bob = (anim === 'sleep' || anim === 'hurt') ? 0 : (frameIdx === 1 ? -2 : 0);

    if (spriteCanvas) {
      ctx.save();
      ctx.translate(Math.round(d.x), Math.round(d.y + 12 + bob));
      if (!d.facingLeft) ctx.scale(-1, 1);
      if (isEvo && Math.floor(worldTime * 16) % 2 === 0) ctx.filter = 'brightness(400%)';
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(spriteCanvas, -drawSize / 2, -drawSize, drawSize, drawSize);
      ctx.restore();
    }

    const topY = d.y - drawSize + 2;
    const canEvo = getAvailableEvolution(d);
    if (canEvo) {
      const pulse = Math.sin(worldTime * 7) * 3;
      drawSpeechBubble(ctx, d.x, topY - 10 + pulse, '✨ 可進化！點我', '#fff59d', '#7a3e00');
    } else if (d.sick) {
      drawSpeechBubble(ctx, d.x, topY - 8, '🤒 唔舒服！點我食藥', '#ffcdd2', '#8c1d18');
    } else if (d.hunger < 30) {
      drawSpeechBubble(ctx, d.x, topY - 8, '🍖 好肚餓！', '#ffe0b2', '#7a3e00');
    } else if (d.state === 'sleep') {
      const zShift = Math.sin(worldTime * 2) * 3;
      ctx.font = 'bold 12px sans-serif';
      ctx.fillStyle = '#e3f2fd';
      ctx.textAlign = 'center';
      ctx.fillText('Zzz', d.x + 14, topY + zShift);
    } else if (d.speech && d.speechTimer > 0) {
      drawSpeechBubble(ctx, d.x, topY - 10, d.speech, '#fffdf5', '#3d2814');
    }

    if (d.id === selectedDigimonId) {
      ctx.font = 'bold 11px "PingFang HK", "Noto Sans TC", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(34, 20, 10, 0.8)';
      ctx.fillRect(d.x - 28, d.y + 16, 56, 15);
      ctx.fillStyle = '#fff59d';
      ctx.fillText(d.nickname, d.x, d.y + 27);
    }
  }

  function drawSpeechBubble(ctx, x, y, text, bg, fg) {
    ctx.font = 'bold 11px "PingFang HK", "Noto Sans TC", sans-serif';
    const tw = ctx.measureText(text).width;
    const bw = tw + 14, bh = 20;
    const bx = Math.round(x - bw / 2), by = Math.round(y - bh);
    ctx.fillStyle = 'rgba(40, 24, 12, 0.9)';
    ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
    ctx.fillStyle = bg;
    ctx.fillRect(bx, by, bw, bh);
    ctx.fillRect(Math.round(x - 3), by + bh, 6, 4);
    ctx.fillStyle = fg;
    ctx.textAlign = 'center';
    ctx.fillText(text, Math.round(x), by + 14);
  }

  function loop(ts) {
    const dt = Math.min(0.05, (ts - lastTs) / 1000 || 0.016);
    lastTs = ts;
    update(dt);
    render();
    rafId = requestAnimationFrame(loop);
  }

  function resizeCanvas() {
    if (!canvas || !canvas.parentElement) return;
    canvas.width = canvas.parentElement.clientWidth;
    canvas.height = canvas.parentElement.clientHeight;
  }

  function init(canvasEl, callbacks = {}) {
    canvas = canvasEl;
    ctx = canvas.getContext('2d');
    uiCallbacks = callbacks;
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    connectRoom(roomCode);
    selectedDigimonId = state.digimon[0]?.id || null;

    window.addEventListener('keydown', e => {
      if (document.activeElement && ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)) return;

      // Timing training: 1 crisp press of Space locks the energy cursor!
      if (training && training.mode === 'timing' && training.phase === 'play' && e.code === 'Space') {
        e.preventDefault();
        triggerTimingLock();
        return;
      }

      keys[e.code] = true;

      if (training) return;

      if (e.key >= '1' && e.key <= '8') {
        const t = TOOLS[Number(e.key) - 1];
        if (t) setP1Tool(t.id);
      }
      if (e.code === 'Space' || e.code === 'KeyE') {
        e.preventDefault();
        const [fx, fy] = getFacingPoint(p1);
        performAction(p1, fx, fy);
      }
      if (p2.active) {
        if (e.code === 'Enter' || e.code === 'ShiftRight') {
          e.preventDefault();
          const [fx, fy] = getFacingPoint(p2);
          performAction(p2, fx, fy);
        }
        if (e.code === 'BracketLeft' || e.code === 'BracketRight') {
          const idx = TOOLS.findIndex(t => t.id === p2.tool);
          const next = (idx + (e.code === 'BracketRight' ? 1 : -1) + TOOLS.length) % TOOLS.length;
          p2.tool = TOOLS[next].id;
          addFloatText(p2.x, p2.y - 36, `2P 工具：${TOOLS[next].icon}${TOOLS[next].name}`, '#ffb3c6');
          AudioFX.click();
          if (uiCallbacks.onStateChange) uiCallbacks.onStateChange();
        }
      }
    });

    window.addEventListener('keyup', e => { keys[e.code] = false; });

    canvas.addEventListener('mousemove', e => {
      const rect = canvas.getBoundingClientRect();
      mouse.x = e.clientX - rect.left + cam.x;
      mouse.y = e.clientY - rect.top + cam.y;
      mouse.tileX = Math.floor(mouse.x / TILE_SIZE);
      mouse.tileY = Math.floor(mouse.y / TILE_SIZE);
      mouse.inside = true;
    });
    canvas.addEventListener('mouseleave', () => { mouse.inside = false; });
    canvas.addEventListener('mousedown', e => {
      if (e.button !== 0) return;
      const rect = canvas.getBoundingClientRect();
      performAction(p1, e.clientX - rect.left + cam.x, e.clientY - rect.top + cam.y);
    });
    canvas.addEventListener('touchstart', e => {
      if (e.touches.length === 1) {
        const rect = canvas.getBoundingClientRect();
        performAction(p1, e.touches[0].clientX - rect.left + cam.x, e.touches[0].clientY - rect.top + cam.y);
      }
    }, { passive: true });

    lastTs = performance.now();
    rafId = requestAnimationFrame(loop);
  }

  function setP1Tool(toolId) {
    p1.tool = toolId;
    p1.demolishMode = false;
    AudioFX.click();
    if (uiCallbacks.onStateChange) uiCallbacks.onStateChange();
  }

  function toggleFollowMode() {
    followMode = !followMode;
    AudioFX.click();
    addFloatText(p1.x, p1.y - 40, followMode ? '🐾 數碼暴龍全員跟住你行！' : '🌿 數碼暴龍喺村莊自由散步', '#ffe082');
    if (uiCallbacks.onStateChange) uiCallbacks.onStateChange();
  }

  function toggleP2() {
    p2.active = !p2.active;
    if (p2.active) {
      p2.x = Math.min(MAP_W * TILE_SIZE - 48, p1.x + 48);
      p2.y = p1.y;
      p2.trail = Array.from({ length: 36 }, (_, i) => ({ x: p2.x - i * 4, y: p2.y + 6 }));
      // Gift P2 a starter Gabumon if P2 has 0 Digimon so P2 also has a Digimon following them!
      if (getPlayerDigimon('p2').length === 0) {
        const g = makeDigimon('gabumon', p2.x + 24, p2.y + 20, { ownerId: 'p2', nickname: '2P加布獸' });
        state.digimon.push(g);
        if (!state.discovered.includes('gabumon')) state.discovered.push('gabumon');
      }
      AudioFX.hatch();
      addFloatText(p2.x, p2.y - 36, '🎉 2P 夥伴加入村莊（各自最多養4隻暴龍！）', '#ff8a9e');
    } else AudioFX.click();
    if (uiCallbacks.onStateChange) uiCallbacks.onStateChange();
  }

  return {
    init,
    getState: () => state,
    getP1: () => p1,
    getP2: () => p2,
    getFollowMode: () => followMode,
    toggleFollowMode,
    getPlayerDigimon,
    getMaxIncubatorSlots,
    getHatchSpeedMultiplier,
    getRoomCode: () => roomCode,
    getRemoteCount: () => Object.keys(remotePlayers).length,
    getDayInfo: () => ({ dayCount, dayTime }),
    getSelectedDigimonId: () => selectedDigimonId,
    selectDigimon: id => { selectedDigimonId = id; if (uiCallbacks.onSelectDigimon) uiCallbacks.onSelectDigimon(id); },
    setP1Tool,
    toggleP2,
    connectRoom,
    sendChat,
    saveGame,
    resetFarm,
    placeEggInHatchery,
    warmIncubator,
    hatchFromIncubator,
    releaseDigimon,
    getAvailableEvolution,
    triggerEvolution,
    feedDigimon,
    petDigimon,
    cureDigimon,
    openTraining,
    triggerTimingLock,
    setDodgePointerX,
    closeTraining,
    buyItem,
    sellAllCrops
  };
})();
