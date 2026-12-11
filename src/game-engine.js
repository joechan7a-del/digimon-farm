// Core Game Engine: Digimon Raising, Evolution, Pendulum Training, Harvest Moon Farming, Building & Pure-Frontend Co-op Sync

const MAP_W = 22;
const MAP_H = 16;

// Farmhouse occupies tiles x: 2..8, y: 0..2 (7x3)
const FARMHOUSE_RECT = { x: 2, y: 0, w: 7, h: 3 };
// Pond occupies tiles x: 16..18, y: 11..13 (3x3)
const POND_RECT = { x: 16, y: 11, w: 3, h: 3 };
// Shipping bin & mailbox fixed cozy Mineral Town props
const SHIPPING_BIN_TILE = { x: 11, y: 3 };
const MAILBOX_TILE = { x: 10, y: 3 };

const TOOLS = [
  { id: 'hand', name: '互動/摸摸', key: '1', icon: '✋', desc: '收割、執便便、摸數碼暴龍、點擊設施' },
  { id: 'hoe', name: '鋤頭', key: '2', icon: '⛏️', desc: '開墾草地變農田' },
  { id: 'seed', name: '播種', key: '3', icon: '🌱', desc: '喺農田種數碼肉同蔬果' },
  { id: 'water', name: '灑水壺', key: '4', icon: '💧', desc: '幫農作物淋水（池塘補水）' },
  { id: 'feed', name: '餵食/施肥', key: '5', icon: '🍖', desc: '餵數碼暴龍食嘢，或幫農田施便便肥' },
  { id: 'broom', name: '掃把執便便', key: '6', icon: '🧹', desc: '快速清理便便並收集有機肥料' },
  { id: 'build', name: '砌農場', key: '7', icon: '🔨', desc: '起圍欄、紅燈籠、大餐桌、訓練台等設施' },
  { id: 'train', name: '搖擺訓練', key: '8', icon: '📟', desc: '點擊數碼暴龍進行暴龍機搖擺訓練' }
];

const GameEngine = (() => {
  let canvas, ctx;
  let rafId = null;
  let lastTs = 0;
  let worldTime = 0;
  let dayTime = 8.5; // Starts at bright 8:30 AM Mineral Town morning! (0..24)
  let dayCount = 1;
  let saveTimer = 0;

  // Unique local peer id for BroadcastChannel multi-tab co-op
  const peerId = 'P_' + Math.random().toString(36).slice(2, 8);
  let roomCode = 'MINERAL-01';
  let channel = null;
  let syncBroadcastTimer = 0;
  const remotePlayers = {}; // peerId -> { id, name, outfit, x, y, dir, moving, chatText, chatTimer, lastSeen }

  // Camera
  const cam = { x: 0, y: 0 };

  // Input
  const keys = {};
  const mouse = { x: 0, y: 0, tileX: 0, tileY: 0, inside: false };

  // Game State (serialized for save & room sync)
  let state = null;

  // Local Players (P1 always active; P2 can toggle on for same-screen co-op!)
  const p1 = {
    id: 'p1', name: '阿明', outfit: 'pete', isLocal: true,
    x: 6 * TILE_SIZE + 24, y: 5 * TILE_SIZE + 24,
    dir: 'down', moving: false, swingTimer: 0,
    tool: 'hand', seedType: 'meat', foodType: 'meat', buildType: 'fence', demolishMode: false,
    chatText: '', chatTimer: 0
  };
  const p2 = {
    id: 'p2', name: '阿詩 (2P)', outfit: 'claire', isLocal: true, active: false,
    x: 8 * TILE_SIZE + 24, y: 5 * TILE_SIZE + 24,
    dir: 'down', moving: false, swingTimer: 0,
    tool: 'hand', seedType: 'meat', foodType: 'meat', buildType: 'fence',
    chatText: '', chatTimer: 0
  };

  // Visual effects (particles, floating texts, evolution cutscene, training projectiles)
  const particles = [];
  const floatTexts = [];
  let selectedDigimonId = null;
  let evoCutscene = null; // { digiId, oldSpecies, newSpecies, timer, phase }
  let activeTraining = null; // { digiId, phase, timeLeft, shakes, maxTime, gymBonus, resultText }

  // UI callback hooks
  let uiCallbacks = {};

  function uid(prefix = 'id') {
    return prefix + '_' + Math.random().toString(36).slice(2, 9);
  }

  function createDefaultState() {
    // Starter farmland plots (center-left)
    const plots = {};
    for (let y = 7; y <= 9; y++) {
      for (let x = 5; x <= 8; x++) {
        const key = `${x},${y}`;
        plots[key] = { watered: y === 7, crop: null };
      }
    }
    // Pre-plant a couple starter crops so farm feels alive immediately!
    plots['5,7'] = { watered: true, crop: { type: 'meat', growth: 22, fertilized: false } }; // Ripe meat!
    plots['6,7'] = { watered: true, crop: { type: 'meat', growth: 14, fertilized: false } };
    plots['7,7'] = { watered: true, crop: { type: 'carrot', growth: 18, fertilized: false } }; // Ripe carrot!
    plots['8,7'] = { watered: false, crop: { type: 'berry', growth: 8, fertilized: false } };

    // Starter buildings inspired directly by the Mineral Town screenshot!
    const buildings = [
      // Red festive lanterns lining the front yard!
      { id: uid('b'), type: 'lantern', x: 1, y: 4 },
      { id: uid('b'), type: 'lantern', x: 3, y: 4 },
      { id: uid('b'), type: 'lantern', x: 13, y: 4 },
      { id: uid('b'), type: 'lantern', x: 15, y: 4 },
      { id: uid('b'), type: 'lantern', x: 17, y: 4 },
      // Blossom trees on the right (matching reference screenshot!)
      { id: uid('b'), type: 'blossom_tree', x: 18, y: 6 },
      { id: uid('b'), type: 'blossom_tree', x: 19, y: 8 },
      { id: uid('b'), type: 'blossom_tree', x: 1, y: 11 },
      // Festive Blue-Gingham Banquet Table on bottom-left (matching reference screenshot!)
      { id: uid('b'), type: 'table', x: 2, y: 11 },
      // Cobblestone path from farmhouse door
      { id: uid('b'), type: 'path', x: 6, y: 3 },
      { id: uid('b'), type: 'path', x: 6, y: 4 },
      { id: uid('b'), type: 'path', x: 7, y: 4 },
      { id: uid('b'), type: 'path', x: 8, y: 4 },
      { id: uid('b'), type: 'path', x: 9, y: 4 },
      // Starter Digimon facilities
      { id: uid('b'), type: 'pendulum_gym', x: 14, y: 6 },
      { id: uid('b'), type: 'training_dummy', x: 15, y: 6 },
      { id: uid('b'), type: 'egg_nest', x: 12, y: 7 },
      // Cozy flowerbeds & fence corner
      { id: uid('b'), type: 'flowerbed', x: 1, y: 6 },
      { id: uid('b'), type: 'flowerbed', x: 13, y: 9 },
      { id: uid('b'), type: 'fence', x: 4, y: 6 },
      { id: uid('b'), type: 'fence', x: 5, y: 6 },
      { id: uid('b'), type: 'fence', x: 6, y: 6 },
      { id: uid('b'), type: 'fence', x: 7, y: 6 },
      { id: uid('b'), type: 'fence', x: 8, y: 6 },
      { id: uid('b'), type: 'fence', x: 9, y: 6 }
    ];

    // Starter Virus Busters Digimon: Agumon, Gammamon, Plotmon + Official Golden Egg in Nest!
    const digimon = [
      makeDigimon('agumon', 10 * TILE_SIZE + 24, 6 * TILE_SIZE + 24, {
        nickname: '小亞古', hunger: 82, mood: 86, age: 18, trainCount: 2, feedCount: 1, power: 28
      }),
      makeDigimon('gammamon', 9 * TILE_SIZE + 24, 8 * TILE_SIZE + 24, {
        nickname: '伽馬仔', hunger: 78, mood: 88, age: 20, trainCount: 2, feedCount: 2, power: 30
      }),
      makeDigimon('plotmon', 13 * TILE_SIZE + 24, 8 * TILE_SIZE + 24, {
        nickname: '小狗仔', hunger: 80, mood: 90, age: 15, trainCount: 1, feedCount: 2, power: 24
      }),
      makeDigimon('egg_vb', 12 * TILE_SIZE + 24, 7 * TILE_SIZE + 24, {
        nickname: '病毒剋星蛋', hunger: 100, mood: 100, age: 3
      })
    ];

    return {
      bits: 400,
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
      poops: [
        { id: uid('poop'), x: 11 * TILE_SIZE + 12, y: 8 * TILE_SIZE + 26 }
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
      species: sp.id,
      nickname: overrides.nickname || sp.name,
      x, y,
      vx: 0, vy: 0,
      facingLeft: true,
      state: 'idle', // idle, walk, sleep
      animOverride: null, // 'eat' | 'happy' | 'refuse' | 'attack'
      animTimer: 0,
      stateTimer: 1 + Math.random() * 2,
      targetX: x, targetY: y,
      hunger: overrides.hunger ?? 85,
      mood: overrides.mood ?? 80,
      energy: overrides.energy ?? 100,
      age: overrides.age ?? 0,
      trainCount: overrides.trainCount ?? 0,
      feedCount: overrides.feedCount ?? 0,
      careMistakes: overrides.careMistakes ?? 0,
      power: overrides.power ?? (DIGIMON_STAGES[sp.stage].order * 15 + 5),
      poopTimer: 45 + Math.random() * 35,
      starveTimer: 0,
      sick: false,
      helpTimer: 10 + Math.random() * 10,
      speech: '',
      speechTimer: 0
    };
  }

  // Storage helpers
  function storageKey() {
    return `digifarm_vb_v2_${roomCode}`;
  }

  function saveGame(silent = false) {
    if (!state) return;
    try {
      state.dayCount = dayCount;
      localStorage.setItem(storageKey(), JSON.stringify(state));
      if (!silent) {
        addFloatText(p1.x, p1.y - 36, '💾 已自動存檔！', '#ffe082');
      }
    } catch (e) {}
  }

  function loadGame() {
    try {
      const raw = localStorage.getItem(storageKey());
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.digimon && parsed.plots) {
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
    dayTime = 8.5;
    selectedDigimonId = state.digimon[0]?.id || null;
    saveGame(true);
    broadcastStatePatch('full', state);
    if (uiCallbacks.onStateChange) uiCallbacks.onStateChange();
    addFloatText(p1.x, p1.y - 40, '🌱 農場已重設！', '#a5f56e');
  }

  // BroadcastChannel Multi-Tab Room Sync (Pure Frontend Co-op!)
  function connectRoom(code) {
    roomCode = (code || 'MINERAL-01').trim().toUpperCase().slice(0, 16) || 'MINERAL-01';
    if (channel) {
      try { channel.close(); } catch (e) {}
      channel = null;
    }
    Object.keys(remotePlayers).forEach(k => delete remotePlayers[k]);
    loadGame();
    if (typeof BroadcastChannel !== 'undefined') {
      channel = new BroadcastChannel('digifarm_room_' + roomCode);
      channel.onmessage = ev => handleRoomMessage(ev.data);
      // Announce join & ask peers for latest state
      channel.postMessage({ type: 'hello', peerId, name: p1.name, outfit: p1.outfit });
    }
    if (uiCallbacks.onRoomChange) uiCallbacks.onRoomChange(roomCode);
    if (uiCallbacks.onStateChange) uiCallbacks.onStateChange();
  }

  function broadcastStatePatch(kind, payload) {
    if (!channel) return;
    try {
      channel.postMessage({ type: 'patch', peerId, kind, payload });
    } catch (e) {}
  }

  function handleRoomMessage(msg) {
    if (!msg || msg.peerId === peerId) return;
    if (msg.type === 'hello') {
      // Send our current world snapshot so joining tab starts in sync!
      channel.postMessage({ type: 'sync_full', peerId, state, dayTime, dayCount });
      addFloatText(p1.x, p1.y - 45, `👋 ${msg.name || '朋友'} 加入咗農場！`, '#80deea');
      AudioFX.coin();
    } else if (msg.type === 'sync_full' && msg.state) {
      state = msg.state;
      dayTime = msg.dayTime ?? dayTime;
      dayCount = msg.dayCount ?? dayCount;
      if (uiCallbacks.onStateChange) uiCallbacks.onStateChange();
    } else if (msg.type === 'player_pos') {
      remotePlayers[msg.peerId] = {
        id: msg.peerId,
        name: msg.name,
        outfit: msg.outfit,
        x: msg.x, y: msg.y,
        dir: msg.dir, moving: msg.moving,
        swingTimer: msg.swingTimer || 0,
        chatText: msg.chatText || '',
        chatTimer: msg.chatTimer || 0,
        lastSeen: performance.now(),
        isLocal: false
      };
    } else if (msg.type === 'patch') {
      if (msg.kind === 'full') {
        state = msg.payload;
      } else if (msg.kind === 'plots') {
        state.plots = msg.payload;
      } else if (msg.kind === 'buildings') {
        state.buildings = msg.payload;
      } else if (msg.kind === 'digimon_all') {
        state.digimon = msg.payload.digimon;
        state.poops = msg.payload.poops;
        state.bits = msg.payload.bits;
      }
      if (uiCallbacks.onStateChange) uiCallbacks.onStateChange();
    } else if (msg.type === 'chat') {
      const rp = remotePlayers[msg.peerId];
      if (rp) {
        rp.chatText = msg.text;
        rp.chatTimer = 4.5;
      }
      if (uiCallbacks.onChatMessage) uiCallbacks.onChatMessage(msg.name, msg.text, false);
    }
  }

  function sendChat(text) {
    const clean = (text || '').trim().slice(0, 40);
    if (!clean) return;
    p1.chatText = clean;
    p1.chatTimer = 4.5;
    AudioFX.click();
    if (channel) {
      channel.postMessage({ type: 'chat', peerId, name: p1.name, text: clean });
    }
    if (uiCallbacks.onChatMessage) uiCallbacks.onChatMessage(p1.name, clean, true);
  }

  // Visual Particles & Floating Text
  function addParticles(x, y, color, count = 8, spread = 45) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 15 + Math.random() * spread;
      particles.push({
        x, y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 20,
        size: 3 + Math.random() * 4,
        color,
        life: 0.45 + Math.random() * 0.4,
        maxLife: 0.85
      });
    }
  }

  function addFloatText(x, y, text, color = '#ffffff') {
    floatTexts.push({ x, y, text, color, life: 1.5, vy: -28 });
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
      if (tx >= b.x && tx < b.x + def.w && ty >= b.y && ty < b.y + def.h) {
        return b;
      }
    }
    return null;
  }

  function isTileBlockedForWalk(tx, ty) {
    if (tx < 0 || ty < 0 || tx >= MAP_W || ty >= MAP_H) return true;
    if (inRect(tx, ty, FARMHOUSE_RECT)) return true;
    if (isWaterTile(tx, ty)) return true;
    if (tx === SHIPPING_BIN_TILE.x && ty === SHIPPING_BIN_TILE.y) return true;
    if (tx === MAILBOX_TILE.x && ty === MAILBOX_TILE.y) return true;
    const b = getBuildingAt(tx, ty);
    if (b && BUILDABLES[b.type]?.solid) return true;
    return false;
  }

  function hasBuildingType(type) {
    return state.buildings.some(b => b.type === type);
  }

  function countNearbyBuilding(type, px, py, radiusTiles = 4) {
    const r = radiusTiles * TILE_SIZE;
    let c = 0;
    for (const b of state.buildings) {
      if (b.type !== type) continue;
      const bx = b.x * TILE_SIZE + 24;
      const by = b.y * TILE_SIZE + 24;
      if (Math.hypot(bx - px, by - py) <= r) c++;
    }
    return c;
  }

  // Evolution Requirement Checker
  function getAvailableEvolution(digi) {
    const sp = DIGIMON_SPECIES[digi.species];
    if (!sp || !sp.evolvesTo || !sp.evolvesTo.length) return null;
    for (const rule of sp.evolvesTo) {
      if (digi.age < rule.reqAge) continue;
      if (rule.minMistakes !== undefined && digi.careMistakes < rule.minMistakes) continue;
      if (rule.maxMistakes !== undefined && digi.careMistakes > rule.maxMistakes) continue;
      if (digi.trainCount >= (rule.reqTrain || 0) && digi.feedCount >= (rule.reqFeed || 0)) {
        return rule;
      }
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

    evoCutscene = {
      digiId: digi.id,
      oldSpecies: digi.species,
      newSpecies: rule.id,
      timer: 2.2,
      isHatch: oldSp.stage === 'egg'
    };

    if (oldSp.stage === 'egg') {
      AudioFX.hatch();
    } else {
      AudioFX.evolve();
    }

    // Apply species immediately after flash completes (or now for simplicity while cutscene draws flash)
    digi.species = rule.id;
    if (digi.nickname === oldSp.name) {
      digi.nickname = newSp.name;
    }
    digi.age = 0;
    digi.hunger = Math.min(100, digi.hunger + 35);
    digi.mood = 100;
    digi.energy = 100;
    digi.sick = false;
    digi.power += DIGIMON_STAGES[newSp.stage].order * 25;
    if (!state.discovered.includes(rule.id)) {
      state.discovered.push(rule.id);
    }
    state.totalEvolved = (state.totalEvolved || 0) + 1;
    digi.animOverride = 'happy';
    digi.animTimer = 3.0;
    digi.speech = oldSp.stage === 'egg' ? `我係${newSp.name}，初次見面！` : `進化成功！我係${newSp.name}！✨`;
    digi.speechTimer = 5;

    addParticles(digi.x, digi.y - 12, '#ffe082', 26, 95);
    addParticles(digi.x, digi.y - 12, '#69f0ae', 16, 75);
    addFloatText(digi.x, digi.y - 44, oldSp.stage === 'egg' ? `🐣 孵化出 ${newSp.name}！` : `✨ 進化成 ${newSp.name}！！`, '#fff176');

    saveGame(true);
    broadcastStatePatch('digimon_all', { digimon: state.digimon, poops: state.poops, bits: state.bits });
    if (uiCallbacks.onStateChange) uiCallbacks.onStateChange();
    return true;
  }

  // Buy Egg or Starter Digimon from Hatchery Shop
  function buyEgg(speciesId, cost) {
    if (state.digimon.length >= 8) {
      AudioFX.error();
      addFloatText(p1.x, p1.y - 36, '農場最多同時養 8 隻數碼暴龍！', '#ff8a80');
      return false;
    }
    if (state.bits < cost) {
      AudioFX.error();
      addFloatText(p1.x, p1.y - 36, '數碼金幣唔夠呀！賣啲農作物先～', '#ff8a80');
      return false;
    }
    const sp = DIGIMON_SPECIES[speciesId];
    if (!sp) return false;
    state.bits -= cost;
    // Place on egg_nest if egg, otherwise near player
    const nest = sp.stage === 'egg' ? state.buildings.find(b => b.type === 'egg_nest') : null;
    const ex = nest ? nest.x * TILE_SIZE + 24 : p1.x + 28;
    const ey = nest ? nest.y * TILE_SIZE + 24 : p1.y;
    const d = makeDigimon(speciesId, ex, ey);
    d.animOverride = 'happy';
    d.animTimer = 2.5;
    state.digimon.push(d);
    if (!state.discovered.includes(speciesId)) state.discovered.push(speciesId);
    selectedDigimonId = d.id;
    AudioFX.hatch();
    addParticles(ex, ey, '#ffe082', 14, 55);
    addFloatText(ex, ey - 32, `${sp.stage === 'egg' ? '🥚' : '🐾'} 獲得 ${sp.name}！`, '#ffe082');
    saveGame(true);
    broadcastStatePatch('digimon_all', { digimon: state.digimon, poops: state.poops, bits: state.bits });
    if (uiCallbacks.onStateChange) uiCallbacks.onStateChange();
    return true;
  }

  function buyItem(category, itemId, qty = 1, price = 20) {
    const total = price * qty;
    if (state.bits < total) {
      AudioFX.error();
      return false;
    }
    state.bits -= total;
    if (category === 'seed') {
      state.seeds[itemId] = (state.seeds[itemId] || 0) + qty;
    } else {
      state.inventory[itemId] = (state.inventory[itemId] || 0) + qty;
    }
    AudioFX.coin();
    saveGame(true);
    if (uiCallbacks.onStateChange) uiCallbacks.onStateChange();
    return true;
  }

  function sellAllCrops() {
    let earned = 0;
    let soldCount = 0;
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

  // Feed a specific Digimon
  function feedDigimon(digi, foodId = null) {
    const sp = DIGIMON_SPECIES[digi.species];
    if (sp.stage === 'egg') {
      addFloatText(digi.x, digi.y - 30, '數碼蛋仲未孵化呀，等陣先！', '#fff176');
      return false;
    }
    if (digi.hunger >= 98) {
      digi.animOverride = 'refuse';
      digi.animTimer = 1.6;
      digi.speech = '好飽喇食唔落呀～😆';
      digi.speechTimer = 2.5;
      AudioFX.click();
      return false;
    }
    const chosen = foodId || p1.foodType || 'meat';
    let actualFood = chosen;
    if (!state.inventory[actualFood] || state.inventory[actualFood] <= 0) {
      actualFood = Object.keys(CROPS).find(k => (state.inventory[k] || 0) > 0);
    }
    if (!actualFood) {
      AudioFX.error();
      addFloatText(digi.x, digi.y - 32, '背包冇食物啦！去種田或者商店買啦', '#ff8a80');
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
    digi.poopTimer = Math.max(12, digi.poopTimer - 6);
    digi.animOverride = 'eat';
    digi.animTimer = 2.4;
    digi.speech = isFav ? `好味到飛起！我最鍾意${crop.icon}！❤️` : `多謝餵食${crop.icon}！好飽呀～`;
    digi.speechTimer = 3.5;

    AudioFX.feed();
    addParticles(digi.x, digi.y - 10, '#ff8a9e', 10, 40);
    addFloatText(digi.x, digi.y - 36, `${crop.icon} 飽食+${hGain}${isFav ? ' 最愛！' : ''}`, '#a5f56e');

    saveGame(true);
    broadcastStatePatch('digimon_all', { digimon: state.digimon, poops: state.poops, bits: state.bits });
    if (uiCallbacks.onStateChange) uiCallbacks.onStateChange();
    return true;
  }

  function cureDigimon(digi) {
    if (!digi.sick) return false;
    if ((state.inventory.medicine || 0) <= 0) {
      if (state.bits >= 30) {
        state.bits -= 30;
      } else {
        AudioFX.error();
        addFloatText(digi.x, digi.y - 30, '唔夠急救藥（商店 30 Bits）！', '#ff8a80');
        return false;
      }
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
    if (sp.stage === 'egg') {
      digi.age += 2.5;
      addFloatText(digi.x, digi.y - 30, '🥚 摸摸蛋殼，暖笠笠！', '#ffe082');
    } else {
      const q = sp.quotes[Math.floor(Math.random() * sp.quotes.length)];
      digi.speech = q;
      digi.speechTimer = 3.5;
      addFloatText(digi.x, digi.y - 34, '❤️ 心情 +12', '#ff8a9e');
    }
    AudioFX.pet();
    addParticles(digi.x, digi.y - 14, '#ff8a9e', 8, 35);
    if (uiCallbacks.onStateChange) uiCallbacks.onStateChange();
    return true;
  }

  // Pendulum Shake Training Minigame!
  function startPendulumTraining(digiId) {
    const digi = state.digimon.find(d => d.id === digiId) || state.digimon.find(d => DIGIMON_SPECIES[d.species].stage !== 'egg');
    if (!digi) {
      AudioFX.error();
      addFloatText(p1.x, p1.y - 32, '仲未有孵出嚟嘅數碼暴龍可以訓練呀！', '#ffcc80');
      return;
    }
    const sp = DIGIMON_SPECIES[digi.species];
    if (sp.stage === 'egg') {
      AudioFX.error();
      addFloatText(digi.x, digi.y - 30, '數碼蛋唔可以訓練住呀！', '#ffcc80');
      return;
    }
    if (digi.hunger < 15) {
      AudioFX.error();
      addFloatText(digi.x, digi.y - 32, `${digi.nickname} 太肚餓，餵飽先訓練啦！`, '#ff8a80');
      return;
    }
    selectedDigimonId = digi.id;
    const gymBonus = hasBuildingType('pendulum_gym');
    activeTraining = {
      digiId: digi.id,
      phase: 'shake', // 'shake' -> 'attack' -> 'done'
      timeLeft: 3.5,
      maxTime: 3.5,
      shakes: 0,
      gymBonus,
      tier: '',
      resultText: ''
    };
    AudioFX.pendulumBeep();
    if (uiCallbacks.onTrainingUpdate) uiCallbacks.onTrainingUpdate(activeTraining, digi);
  }

  function shakePendulum() {
    if (!activeTraining || activeTraining.phase !== 'shake') return;
    activeTraining.shakes++;
    AudioFX.pendulumBeep();
    const digi = state.digimon.find(d => d.id === activeTraining.digiId);
    if (uiCallbacks.onTrainingUpdate) uiCallbacks.onTrainingUpdate(activeTraining, digi);
  }

  function finishPendulumTraining() {
    if (!activeTraining) return;
    const digi = state.digimon.find(d => d.id === activeTraining.digiId);
    if (!digi) {
      activeTraining = null;
      return;
    }
    const mult = activeTraining.gymBonus ? 1.5 : 1;
    let trainGain = 1;
    let powerGain = Math.round(7 * mult);
    let bitsGain = Math.round(12 * mult);
    let tier = 'GOOD HIT!';
    if (activeTraining.shakes >= 18) {
      tier = '🔥 MEGA HIT!!';
      trainGain = 2;
      powerGain = Math.round(18 * mult);
      bitsGain = Math.round(35 * mult);
    } else if (activeTraining.shakes >= 10) {
      tier = '⚡ SUPER HIT!';
      trainGain = 1;
      powerGain = Math.round(12 * mult);
      bitsGain = Math.round(20 * mult);
    }

    digi.trainCount += trainGain;
    digi.power += powerGain;
    digi.hunger = Math.max(0, digi.hunger - 12);
    digi.mood = Math.min(100, digi.mood + 15);
    digi.age += 6;
    state.bits += bitsGain;

    activeTraining.phase = 'result';
    activeTraining.tier = tier;
    activeTraining.resultText = `訓練次數 +${trainGain} ｜ 戰力 +${powerGain} ｜ 金幣 +${bitsGain}${activeTraining.gymBonus ? '（暴龍機台×1.5！）' : ''}`;
    AudioFX.pendulumShoot();
    addParticles(digi.x, digi.y - 12, DIGIMON_SPECIES[digi.species].attackColor, 18, 70);
    addFloatText(digi.x, digi.y - 40, `${tier} 戰力+${powerGain}`, '#ffe082');

    digi.animOverride = 'attack';
    digi.animTimer = 2.6;
    digi.speech = `${DIGIMON_SPECIES[digi.species].attackName}！訓練好爽！💪`;
    digi.speechTimer = 4;

    saveGame(true);
    broadcastStatePatch('digimon_all', { digimon: state.digimon, poops: state.poops, bits: state.bits });
    if (uiCallbacks.onTrainingUpdate) uiCallbacks.onTrainingUpdate(activeTraining, digi);
    if (uiCallbacks.onStateChange) uiCallbacks.onStateChange();
  }

  function closeTraining() {
    activeTraining = null;
    if (uiCallbacks.onTrainingUpdate) uiCallbacks.onTrainingUpdate(null, null);
  }

  // Clean poop -> Turns into Organic Digi-Fertilizer!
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
    broadcastStatePatch('digimon_all', { digimon: state.digimon, poops: state.poops, bits: state.bits });
    if (uiCallbacks.onStateChange) uiCallbacks.onStateChange();
    return true;
  }

  // Main World Action at (wx, wy) by a player (P1 mouse/keyboard or P2 keyboard!)
  function performAction(actor, wx, wy) {
    actor.swingTimer = 0.22;
    const tx = Math.floor(wx / TILE_SIZE);
    const ty = Math.floor(wy / TILE_SIZE);
    if (tx < 0 || ty < 0 || tx >= MAP_W || ty >= MAP_H) return;

    // Always allow clicking a Digimon with hand/feed/train
    const hitDigi = state.digimon.find(d => Math.hypot(d.x - wx, d.y - wy) < 34);
    if (hitDigi) {
      selectedDigimonId = hitDigi.id;
      if (uiCallbacks.onSelectDigimon) uiCallbacks.onSelectDigimon(hitDigi.id);
      if (actor.tool === 'feed') {
        feedDigimon(hitDigi, actor.foodType);
        return;
      }
      if (actor.tool === 'train') {
        startPendulumTraining(hitDigi.id);
        return;
      }
      if (actor.tool === 'hand' || actor.tool === 'broom') {
        // Check if ready to evolve!
        if (getAvailableEvolution(hitDigi)) {
          triggerEvolution(hitDigi.id);
          return;
        }
        petDigimon(hitDigi);
        return;
      }
    }

    // Broom or Hand cleans poop directly!
    if (actor.tool === 'broom' || actor.tool === 'hand') {
      if (cleanPoopAt(wx, wy)) return;
    }

    // Check fixed interactive props: Shipping Bin & Mailbox
    if (actor.tool === 'hand') {
      if (tx === SHIPPING_BIN_TILE.x && ty === SHIPPING_BIN_TILE.y) {
        sellAllCrops();
        return;
      }
      if (tx === MAILBOX_TILE.x && ty === MAILBOX_TILE.y) {
        AudioFX.click();
        addFloatText(wx, wy - 20, '📬 礦石數碼報：執便便送肥料，搖擺訓練快啲進化！', '#fff176');
        return;
      }
      // Check clicking training buildings
      const b = getBuildingAt(tx, ty);
      if (b && (b.type === 'pendulum_gym' || b.type === 'training_dummy')) {
        startPendulumTraining(selectedDigimonId);
        return;
      }
    }

    const key = `${tx},${ty}`;
    const plot = state.plots[key];

    // Watering can refill at pond!
    if (actor.tool === 'water' && isWaterTile(tx, ty)) {
      state.waterCan = state.maxWaterCan;
      AudioFX.water();
      addParticles(wx, wy, '#80deea', 12, 40);
      addFloatText(wx, wy - 16, '💧 灑水壺裝滿水啦！', '#80deea');
      if (uiCallbacks.onStateChange) uiCallbacks.onStateChange();
      return;
    }

    // Harvest ripe crop with hand!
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

    // Hoe: till soil
    if (actor.tool === 'hoe') {
      if (inRect(tx, ty, FARMHOUSE_RECT) || isWaterTile(tx, ty) || getBuildingAt(tx, ty) ||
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

    // Seed: plant crop
    if (actor.tool === 'seed') {
      if (!state.plots[key]) {
        // Convenient Mineral Town assist: auto-till if grass is clear!
        if (!inRect(tx, ty, FARMHOUSE_RECT) && !isWaterTile(tx, ty) && !getBuildingAt(tx, ty)) {
          state.plots[key] = { watered: false, crop: null };
        } else {
          AudioFX.error();
          return;
        }
      }
      if (state.plots[key].crop) {
        AudioFX.error();
        addFloatText(wx, wy - 14, '呢格種咗嘢啦！', '#ffcc80');
        return;
      }
      const sType = actor.seedType || 'meat';
      if ((state.seeds[sType] || 0) <= 0) {
        AudioFX.error();
        addFloatText(wx, wy - 16, `冇 ${CROPS[sType].name} 種子！去商店買啲啦`, '#ff8a80');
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

    // Water: water plot
    if (actor.tool === 'water') {
      if (!plot) {
        AudioFX.error();
        return;
      }
      if (state.waterCan <= 0) {
        AudioFX.error();
        addFloatText(wx, wy - 16, '灑水壺冇水啦！去右下角池塘裝水💧', '#80deea');
        return;
      }
      state.waterCan--;
      plot.watered = true;
      AudioFX.water();
      addParticles(tx * TILE_SIZE + 24, ty * TILE_SIZE + 24, '#4fc3f7', 10, 35);
      broadcastStatePatch('plots', state.plots);
      if (uiCallbacks.onStateChange) uiCallbacks.onStateChange();
      return;
    }

    // Feed/Fertilizer tool on crop -> Apply Poop Fertilizer!
    if (actor.tool === 'feed' && plot && plot.crop && !plot.crop.fertilized) {
      if ((state.inventory.fertilizer || 0) <= 0) {
        AudioFX.error();
        addFloatText(wx, wy - 16, '冇有機肥料！幫數碼暴龍執便便就有💩', '#ffcc80');
        return;
      }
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

    // Build / Demolish Mode ("一齊砌野"!)
    if (actor.tool === 'build') {
      if (actor.demolishMode) {
        const existing = getBuildingAt(tx, ty);
        if (existing) {
          const def = BUILDABLES[existing.type];
          const refund = Math.round((def?.cost || 10) * 0.6);
          state.buildings = state.buildings.filter(b => b.id !== existing.id);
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
      // Check bounds & overlap
      for (let dy = 0; dy < bDef.h; dy++) {
        for (let dx = 0; dx < bDef.w; dx++) {
          const cx = tx + dx;
          const cy = ty + dy;
          if (cx < 0 || cy < 0 || cx >= MAP_W || cy >= MAP_H ||
            inRect(cx, cy, FARMHOUSE_RECT) || isWaterTile(cx, cy) ||
            getBuildingAt(cx, cy) ||
            (cx === SHIPPING_BIN_TILE.x && cy === SHIPPING_BIN_TILE.y) ||
            (cx === MAILBOX_TILE.x && cy === MAILBOX_TILE.y)) {
            AudioFX.error();
            addFloatText(wx, wy - 16, '呢度唔擺得呀！', '#ff8a80');
            return;
          }
        }
      }
      if (state.bits < bDef.cost) {
        AudioFX.error();
        addFloatText(wx, wy - 16, `需要 ${bDef.cost} Bits！`, '#ff8a80');
        return;
      }
      state.bits -= bDef.cost;
      // Remove soil if placing solid structure on empty tilled tile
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
      return;
    }
  }

  // Movement helper for local players
  function movePlayer(player, dx, dy, dt) {
    player.swingTimer = Math.max(0, player.swingTimer - dt);
    if (player.chatTimer > 0) player.chatTimer = Math.max(0, player.chatTimer - dt);

    if (dx === 0 && dy === 0) {
      player.moving = false;
      return;
    }
    const len = Math.hypot(dx, dy);
    dx /= len;
    dy /= len;
    if (Math.abs(dx) > Math.abs(dy)) {
      player.dir = dx < 0 ? 'left' : 'right';
    } else {
      player.dir = dy < 0 ? 'up' : 'down';
    }
    player.moving = true;

    // Slight speed boost when walking on stone paths!
    const curB = getBuildingAt(Math.floor(player.x / TILE_SIZE), Math.floor(player.y / TILE_SIZE));
    const speed = (curB && curB.type === 'path') ? 210 : 168;

    const nx = player.x + dx * speed * dt;
    const ny = player.y + dy * speed * dt;

    if (!isTileBlockedForWalk(Math.floor(nx / TILE_SIZE), Math.floor(player.y / TILE_SIZE))) {
      player.x = Math.max(20, Math.min(MAP_W * TILE_SIZE - 20, nx));
    }
    if (!isTileBlockedForWalk(Math.floor(player.x / TILE_SIZE), Math.floor(ny / TILE_SIZE))) {
      player.y = Math.max(20, Math.min(MAP_H * TILE_SIZE - 20, ny));
    }
  }

  function getFacingPoint(player) {
    const dist = 38;
    if (player.dir === 'up') return [player.x, player.y - dist];
    if (player.dir === 'down') return [player.x, player.y + dist];
    if (player.dir === 'left') return [player.x - dist, player.y];
    return [player.x + dist, player.y];
  }

  // Update Simulation
  function update(dt) {
    worldTime += dt;

    // Gentle Mineral Town Day Cycle (1 full day ~ 6 real minutes, mostly bright daytime!)
    dayTime += dt * 0.065;
    if (dayTime >= 24) {
      dayTime -= 24;
      dayCount++;
      addFloatText(p1.x, p1.y - 44, `🌅 第 ${dayCount} 日 早安！`, '#ffe082');
      if (uiCallbacks.onStateChange) uiCallbacks.onStateChange();
    }

    // Update Pendulum Training timer
    if (activeTraining && activeTraining.phase === 'shake') {
      activeTraining.timeLeft -= dt;
      if (activeTraining.timeLeft <= 0) {
        activeTraining.timeLeft = 0;
        finishPendulumTraining();
      } else if (uiCallbacks.onTrainingUpdate) {
        uiCallbacks.onTrainingUpdate(activeTraining, state.digimon.find(d => d.id === activeTraining.digiId));
      }
    }

    // Update Evolution cutscene
    if (evoCutscene) {
      evoCutscene.timer -= dt;
      if (evoCutscene.timer <= 0) evoCutscene = null;
    }

    // Player 1 movement (WASD always; Arrow keys also control P1 when 2P is off)
    let p1dx = 0, p1dy = 0;
    if (keys['KeyW'] || (!p2.active && keys['ArrowUp'])) p1dy -= 1;
    if (keys['KeyS'] || (!p2.active && keys['ArrowDown'])) p1dy += 1;
    if (keys['KeyA'] || (!p2.active && keys['ArrowLeft'])) p1dx -= 1;
    if (keys['KeyD'] || (!p2.active && keys['ArrowRight'])) p1dx += 1;
    movePlayer(p1, p1dx, p1dy, dt);

    // Player 2 same-screen co-op movement (Arrow keys)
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
      const px = tx * TILE_SIZE + 24;
      const py = ty * TILE_SIZE + 24;
      let rate = plot.watered ? 1.0 : 0.22;
      if (plot.crop.fertilized) rate *= 1.65;
      if (countNearbyBuilding('scarecrow', px, py, 4) > 0) rate *= 1.3;
      if (hasGaruru) rate *= 1.25;
      plot.crop.growth = Math.min(def.growSec, plot.crop.growth + dt * rate);
    }

    // Digimon AI, Needs, Poop, Auto-Feeder & Farm Helping!
    const hasAngel = state.digimon.some(d => ['angemon', 'holyangemon', 'dominimon', 'mastemon'].includes(d.species));
    const hasHouse = hasBuildingType('digi_house');
    const feeder = state.buildings.find(b => b.type === 'meat_feeder');
    const isNight = dayTime >= 21 || dayTime < 5.5;

    for (const d of state.digimon) {
      const sp = DIGIMON_SPECIES[d.species] || DIGIMON_SPECIES.agumon;
      const st = DIGIMON_STAGES[sp.stage];
      if (d.speechTimer > 0) d.speechTimer = Math.max(0, d.speechTimer - dt);
      if (d.animTimer > 0) {
        d.animTimer = Math.max(0, d.animTimer - dt);
        if (d.animTimer <= 0) d.animOverride = null;
      }

      // Eggs warm up & auto-hatch!
      if (sp.stage === 'egg') {
        const nearNest = countNearbyBuilding('egg_nest', d.x, d.y, 1.5) > 0;
        d.age += dt * (nearNest ? 2.0 : 1.0);
        if (getAvailableEvolution(d)) {
          triggerEvolution(d.id);
        }
        continue;
      }

      d.age += dt;
      // Cozy, relaxed hunger & mood drain so players can enjoy building & modals without panic
      const hungerDrain = st.drainRate * (hasAngel ? 0.45 : 0.7) * (isNight ? 0.35 : 1) * dt * 0.16;
      d.hunger = Math.max(0, d.hunger - hungerDrain);
      if (hasHouse) d.energy = Math.min(100, d.energy + dt * 1.2);
      if (countNearbyBuilding('table', d.x, d.y, 3.5) > 0 || sp.id === 'mastemon' || sp.id === 'holyangemon') {
        d.mood = Math.min(100, d.mood + dt * 0.7);
      }

      // Auto-Feeder synergy!
      if (feeder && d.hunger < 45 && (state.inventory.meat || 0) > 0) {
        const fx = feeder.x * TILE_SIZE + 24;
        const fy = feeder.y * TILE_SIZE + 24;
        if (Math.hypot(d.x - fx, d.y - fy) < 90) {
          feedDigimon(d, 'meat');
        } else {
          d.targetX = fx;
          d.targetY = fy + 24;
          d.state = 'walk';
        }
      }

      // Starvation / Poop pileup -> Care mistake & sickness
      if (d.hunger <= 5) {
        d.starveTimer += dt;
        d.mood = Math.max(0, d.mood - dt * 1.0);
        if (d.starveTimer > 35) {
          d.starveTimer = 0;
          d.careMistakes++;
          d.sick = true;
          d.speech = '好肚餓呀…冇晒力氣…😵';
          d.speechTimer = 4;
        }
      } else {
        d.starveTimer = 0;
      }

      // Poop timer (relaxed cozy pace, capped at 6 on farm)
      d.poopTimer -= dt;
      if (d.poopTimer <= 0 && state.poops.length < 6) {
        d.poopTimer = 58 + Math.random() * 40;
        state.poops.push({ id: uid('poop'), x: d.x + (Math.random() * 18 - 9), y: d.y + 10 });
        AudioFX.poop();
        d.speech = '哎呀，屙咗便便💩 幫手執下啦！';
        d.speechTimer = 3.5;
        if (state.poops.length >= 5) {
          d.careMistakes++;
          if (Math.random() < 0.35) d.sick = true;
        }
      }

      // Helpful Farm AI when happy!
      d.helpTimer -= dt;
      if (d.helpTimer <= 0 && !d.sick && d.mood >= 60 && d.hunger >= 35) {
        d.helpTimer = 14 + Math.random() * 10;
        // Find a dry planted crop and water it!
        const dryEntry = Object.entries(state.plots).find(([, pl]) => pl.crop && !pl.watered);
        if (dryEntry) {
          const [k, pl] = dryEntry;
          const [tx, ty] = k.split(',').map(Number);
          pl.watered = true;
          addParticles(tx * TILE_SIZE + 24, ty * TILE_SIZE + 24, '#4fc3f7', 8, 30);
          d.speech = '我幫手幫農田淋咗水！💧';
          d.speechTimer = 3;
        } else if (Math.random() < 0.35) {
          const found = 5 + DIGIMON_STAGES[sp.stage].order * 5;
          state.bits += found;
          addFloatText(d.x, d.y - 28, `✨ ${d.nickname} 掘到 +${found} Bits！`, '#ffe082');
        }
      }

      // Movement & wandering AI
      if (isNight && !d.sick) {
        d.state = 'sleep';
        continue;
      }
      d.stateTimer -= dt;
      if (d.stateTimer <= 0) {
        if (d.state === 'walk') {
          d.state = 'idle';
          d.stateTimer = 1.5 + Math.random() * 2.5;
        } else {
          d.state = 'walk';
          d.stateTimer = 2 + Math.random() * 3;
          const rx = Math.max(2, Math.min(MAP_W - 3, Math.floor(d.x / TILE_SIZE) + Math.floor(Math.random() * 7 - 3)));
          const ry = Math.max(4, Math.min(MAP_H - 2, Math.floor(d.y / TILE_SIZE) + Math.floor(Math.random() * 7 - 3)));
          if (!isTileBlockedForWalk(rx, ry)) {
            d.targetX = rx * TILE_SIZE + 24;
            d.targetY = ry * TILE_SIZE + 24;
          }
        }
      }
      if (d.state === 'walk') {
        const dx = d.targetX - d.x;
        const dy = d.targetY - d.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 6) {
          const spd = d.sick ? 24 : 52;
          const nx = d.x + (dx / dist) * spd * dt;
          const ny = d.y + (dy / dist) * spd * dt;
          d.facingLeft = dx < 0;
          if (!isTileBlockedForWalk(Math.floor(nx / TILE_SIZE), Math.floor(ny / TILE_SIZE))) {
            d.x = nx;
            d.y = ny;
          } else {
            d.state = 'idle';
          }
        } else {
          d.state = 'idle';
        }
      }
    }

    // Update particles & float texts
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 90 * dt;
      p.life -= dt;
      if (p.life <= 0) particles.splice(i, 1);
    }
    for (let i = floatTexts.length - 1; i >= 0; i--) {
      const f = floatTexts[i];
      f.y += f.vy * dt;
      f.life -= dt;
      if (f.life <= 0) floatTexts.splice(i, 1);
    }

    // Broadcast local player position to other tabs in room (~15Hz)
    syncBroadcastTimer += dt;
    if (channel && syncBroadcastTimer >= 0.066) {
      syncBroadcastTimer = 0;
      channel.postMessage({
        type: 'player_pos',
        peerId,
        name: p1.name,
        outfit: p1.outfit,
        x: p1.x, y: p1.y,
        dir: p1.dir, moving: p1.moving,
        swingTimer: p1.swingTimer,
        chatText: p1.chatText,
        chatTimer: p1.chatTimer
      });
    }
    // Prune timed-out remote peers
    const now = performance.now();
    for (const [k, rp] of Object.entries(remotePlayers)) {
      if (now - rp.lastSeen > 5000) delete remotePlayers[k];
      else if (rp.chatTimer > 0) rp.chatTimer = Math.max(0, rp.chatTimer - dt);
    }

    // Periodic autosave + light HUD refresh
    saveTimer += dt;
    if (saveTimer >= 5) {
      saveTimer = 0;
      saveGame(true);
      if (uiCallbacks.onTickHud) uiCallbacks.onTickHud();
    }
  }

  // Render World!
  function render() {
    if (!ctx || !canvas) return;
    const W = canvas.width;
    const H = canvas.height;
    ctx.imageSmoothingEnabled = false;

    // Camera smoothly follows P1 (or midpoint of P1 & P2 in 2P mode)
    const focusX = p2.active ? (p1.x + p2.x) * 0.5 : p1.x;
    const focusY = p2.active ? (p1.y + p2.y) * 0.5 : p1.y;
    const worldW = MAP_W * TILE_SIZE;
    const worldH = MAP_H * TILE_SIZE;

    const targetCamX = worldW <= W ? -(W - worldW) * 0.5 : Math.max(0, Math.min(worldW - W, focusX - W * 0.5));
    const targetCamY = worldH <= H ? -(H - worldH) * 0.5 : Math.max(0, Math.min(worldH - H, focusY - H * 0.5));
    cam.x += (targetCamX - cam.x) * 0.14;
    cam.y += (targetCamY - cam.y) * 0.14;

    // Backdrop meadow green
    ctx.fillStyle = '#47a114';
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    ctx.translate(-Math.round(cam.x), -Math.round(cam.y));

    // 1. Ground Tiles (Grass, Pond, Tilled/Watered Soil, Stone Paths, Flowerbeds, Egg Nest)
    for (let y = 0; y < MAP_H; y++) {
      for (let x = 0; x < MAP_W; x++) {
        const px = x * TILE_SIZE;
        const py = y * TILE_SIZE;
        if (isWaterTile(x, y)) {
          WorldSprites.drawWaterTile(ctx, px, py, worldTime, {
            left: x === POND_RECT.x,
            right: x === POND_RECT.x + POND_RECT.w - 1,
            top: y === POND_RECT.y,
            bottom: y === POND_RECT.y + POND_RECT.h - 1
          });
          continue;
        }
        const plot = state.plots[`${x},${y}`];
        if (plot) {
          ctx.drawImage(plot.watered ? WorldSprites.wateredTile : WorldSprites.tilledTile, px, py);
          if (plot.crop) {
            WorldSprites.drawCrop(ctx, px, py, plot.crop, worldTime);
          }
        } else {
          const variant = (x * 7 + y * 13) & 3;
          ctx.drawImage(WorldSprites.grassTiles[variant], px, py);
        }
      }
    }

    // Flat floor buildings (paths, flowerbeds, egg nests)
    const gridLookup = (tx, ty) => getBuildingAt(tx, ty)?.type || null;
    for (const b of state.buildings) {
      if (b.type === 'path' || b.type === 'flowerbed' || b.type === 'egg_nest') {
        WorldSprites.drawBuilding(ctx, b, worldTime, gridLookup);
      }
    }

    // 2. Farmhouse at top
    WorldSprites.drawFarmhouse(
      ctx,
      FARMHOUSE_RECT.x * TILE_SIZE,
      FARMHOUSE_RECT.y * TILE_SIZE,
      FARMHOUSE_RECT.w,
      FARMHOUSE_RECT.h
    );

    // 3. Mouse Hover Tile Highlight / Build Blueprint Ghost!
    if (mouse.inside && mouse.tileX >= 0 && mouse.tileY >= 0 && mouse.tileX < MAP_W && mouse.tileY < MAP_H) {
      const hx = mouse.tileX * TILE_SIZE;
      const hy = mouse.tileY * TILE_SIZE;
      if (p1.tool === 'build' && !p1.demolishMode) {
        const bDef = BUILDABLES[p1.buildType || 'fence'];
        ctx.fillStyle = 'rgba(255, 241, 118, 0.28)';
        ctx.fillRect(hx, hy, bDef.w * TILE_SIZE, bDef.h * TILE_SIZE);
        ctx.strokeStyle = '#ffe082';
        ctx.lineWidth = 3;
        ctx.strokeRect(hx + 1.5, hy + 1.5, bDef.w * TILE_SIZE - 3, bDef.h * TILE_SIZE - 3);
      } else {
        ctx.strokeStyle = p1.demolishMode && p1.tool === 'build' ? '#ff5252' : 'rgba(255, 255, 255, 0.72)';
        ctx.lineWidth = 2;
        ctx.strokeRect(hx + 2, hy + 2, TILE_SIZE - 4, TILE_SIZE - 4);
      }
    }

    // 4. Y-Sorted Renderables (Buildings, Shipping Bin, Mailbox, Poops, Digimon, Players!)
    const drawList = [];

    // Shipping bin & Mailbox
    drawList.push({
      y: (SHIPPING_BIN_TILE.y + 1) * TILE_SIZE,
      draw: () => WorldSprites.drawShippingBin(ctx, SHIPPING_BIN_TILE.x * TILE_SIZE, SHIPPING_BIN_TILE.y * TILE_SIZE)
    });
    drawList.push({
      y: (MAILBOX_TILE.y + 1) * TILE_SIZE,
      draw: () => WorldSprites.drawMailbox(ctx, MAILBOX_TILE.x * TILE_SIZE, MAILBOX_TILE.y * TILE_SIZE, true)
    });

    // Solid / tall buildings
    for (const b of state.buildings) {
      if (b.type === 'path' || b.type === 'flowerbed' || b.type === 'egg_nest') continue;
      const def = BUILDABLES[b.type];
      drawList.push({
        y: (b.y + (def?.h || 1)) * TILE_SIZE - 4,
        draw: () => WorldSprites.drawBuilding(ctx, b, worldTime, gridLookup)
      });
    }

    // Poops
    for (const poop of state.poops) {
      drawList.push({
        y: poop.y,
        draw: () => WorldSprites.drawPoop(ctx, poop.x, poop.y, worldTime)
      });
    }

    // Digimon!
    for (const d of state.digimon) {
      drawList.push({
        y: d.y + 8,
        draw: () => drawDigimonEntity(ctx, d)
      });
    }

    // Local & Remote Players
    drawList.push({ y: p1.y + 12, draw: () => drawPlayerWithChat(ctx, p1) });
    if (p2.active) {
      drawList.push({ y: p2.y + 12, draw: () => drawPlayerWithChat(ctx, p2) });
    }
    for (const rp of Object.values(remotePlayers)) {
      drawList.push({ y: rp.y + 12, draw: () => drawPlayerWithChat(ctx, rp) });
    }

    drawList.sort((a, b) => a.y - b.y);
    for (const item of drawList) item.draw();

    // 5. Particles & Floating Texts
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

    // 6. Warm Dusk / Night Cozy Lighting Overlay + Lantern Glow!
    let nightAlpha = 0;
    let tint = '20, 32, 72';
    if (dayTime >= 17.5 && dayTime < 20) {
      // Warm sunset golden hour
      const t = (dayTime - 17.5) / 2.5;
      nightAlpha = t * 0.24;
      tint = '210, 95, 35';
    } else if (dayTime >= 20 || dayTime < 5) {
      nightAlpha = 0.36;
      tint = '18, 28, 68';
    } else if (dayTime >= 5 && dayTime < 6.5) {
      nightAlpha = (1 - (dayTime - 5) / 1.5) * 0.36;
      tint = '45, 55, 110';
    }
    if (nightAlpha > 0.01) {
      ctx.fillStyle = `rgba(${tint}, ${nightAlpha})`;
      ctx.fillRect(0, 0, worldW, worldH);

      // Warm lantern halos!
      for (const b of state.buildings) {
        if (b.type === 'lantern') {
          const lx = b.x * TILE_SIZE + 24;
          const ly = b.y * TILE_SIZE + 20;
          const grad = ctx.createRadialGradient(lx, ly, 6, lx, ly, 84);
          grad.addColorStop(0, 'rgba(255, 215, 100, 0.42)');
          grad.addColorStop(1, 'rgba(255, 180, 50, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(lx, ly, 84, 0, Math.PI * 2);
          ctx.fill();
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

    // Selection ring if selected
    if (d.id === selectedDigimonId) {
      ctx.strokeStyle = '#ffe082';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(d.x, d.y + 12, 20, 9, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Soft GBA oval drop shadow
    ctx.fillStyle = 'rgba(20, 48, 12, 0.36)';
    ctx.beginPath();
    ctx.ellipse(d.x, d.y + 12, 16, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    // Pick authentic Pendulum COLOR 12-state animation!
    let anim = 'idle';
    if (d.animOverride && d.animTimer > 0) anim = d.animOverride;
    else if (d.sick) anim = 'hurt';
    else if (d.state === 'sleep') anim = 'sleep';
    else if (d.hunger < 25 && sp.stage !== 'egg') anim = 'angry';

    const animSpeed = anim === 'eat' ? 5.5 : (anim === 'sleep' ? 1.6 : (d.state === 'walk' ? 5 : 2.3));
    const frameIdx = Math.floor(worldTime * animSpeed + d.x) % 2;
    const spriteCanvas = DigimonSpriteBank.getFrame(d.species, frameIdx, anim);
    const drawSize = Math.round(16 * st.scale);
    const bob = (anim === 'sleep' || anim === 'hurt') ? 0 : (frameIdx === 1 ? -2 : 0);

    if (spriteCanvas) {
      ctx.save();
      ctx.translate(Math.round(d.x), Math.round(d.y + 12 + bob));
      // Official Pendulum COLOR sprites face LEFT by default -> flip horizontally when walking RIGHT!
      if (!d.facingLeft && sp.stage !== 'egg') ctx.scale(-1, 1);

      // Evolution white flash aura!
      if (isEvo && Math.floor(worldTime * 16) % 2 === 0) {
        ctx.filter = 'brightness(400%)';
      }
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(spriteCanvas, -drawSize / 2, -drawSize, drawSize, drawSize);
      ctx.restore();
    }

    // Status Badges above Digimon
    const topY = d.y - drawSize + 2;
    const canEvo = getAvailableEvolution(d);
    if (canEvo && sp.stage !== 'egg') {
      const pulse = Math.sin(worldTime * 7) * 3;
      drawSpeechBubble(ctx, d.x, topY - 12 + pulse, '✨ 可進化！點我', '#fff59d', '#7a3e00');
    } else if (d.sick) {
      drawSpeechBubble(ctx, d.x, topY - 10, '🤒 唔舒服！點我食藥', '#ffcdd2', '#8c1d18');
    } else if (d.hunger < 30 && sp.stage !== 'egg') {
      drawSpeechBubble(ctx, d.x, topY - 10, '🍖 好肚餓！', '#ffe0b2', '#7a3e00');
    } else if (d.state === 'sleep') {
      const zShift = Math.sin(worldTime * 2) * 3;
      ctx.font = 'bold 12px sans-serif';
      ctx.fillStyle = '#e3f2fd';
      ctx.textAlign = 'center';
      ctx.fillText('Zzz', d.x + 14, topY + zShift);
    } else if (d.speech && d.speechTimer > 0) {
      drawSpeechBubble(ctx, d.x, topY - 12, d.speech, '#fffdf5', '#3d2814');
    }

    // Mini name + hunger bar under Digimon if selected or hovered
    if (d.id === selectedDigimonId) {
      ctx.font = 'bold 11px "PingFang HK", "Noto Sans TC", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(28, 20, 12, 0.78)';
      ctx.fillRect(d.x - 28, d.y + 16, 56, 15);
      ctx.fillStyle = '#fff59d';
      ctx.fillText(d.nickname, d.x, d.y + 27);
    }
  }

  function drawSpeechBubble(ctx, x, y, text, bg, fg) {
    ctx.font = 'bold 11px "PingFang HK", "Noto Sans TC", sans-serif';
    const tw = ctx.measureText(text).width;
    const bw = tw + 14;
    const bh = 20;
    const bx = Math.round(x - bw / 2);
    const by = Math.round(y - bh);
    ctx.fillStyle = 'rgba(40, 24, 12, 0.9)';
    ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
    ctx.fillStyle = bg;
    ctx.fillRect(bx, by, bw, bh);
    // Tail
    ctx.fillRect(Math.round(x - 3), by + bh, 6, 4);
    ctx.fillStyle = fg;
    ctx.textAlign = 'center';
    ctx.fillText(text, Math.round(x), by + 14);
  }

  // Main Loop
  function loop(ts) {
    const dt = Math.min(0.05, (ts - lastTs) / 1000 || 0.016);
    lastTs = ts;
    update(dt);
    render();
    rafId = requestAnimationFrame(loop);
  }

  function resizeCanvas() {
    if (!canvas) return;
    const parent = canvas.parentElement;
    if (!parent) return;
    canvas.width = parent.clientWidth;
    canvas.height = parent.clientHeight;
  }

  function init(canvasEl, callbacks = {}) {
    canvas = canvasEl;
    ctx = canvas.getContext('2d');
    uiCallbacks = callbacks;
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    // Connect default room & load save
    connectRoom(roomCode);
    selectedDigimonId = state.digimon[0]?.id || null;

    // Keyboard listeners
    window.addEventListener('keydown', e => {
      if (document.activeElement && ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)) return;

      // Pendulum training rapid tap!
      if (activeTraining && activeTraining.phase === 'shake' && e.code === 'Space') {
        e.preventDefault();
        shakePendulum();
        return;
      }

      keys[e.code] = true;

      // Tool hotkeys 1..8
      if (e.key >= '1' && e.key <= '8') {
        const t = TOOLS[Number(e.key) - 1];
        if (t) setP1Tool(t.id);
      }

      // P1 action key
      if (e.code === 'Space' || e.code === 'KeyE') {
        e.preventDefault();
        const [fx, fy] = getFacingPoint(p1);
        performAction(p1, fx, fy);
      }

      // P2 action & tool cycling!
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

    window.addEventListener('keyup', e => {
      keys[e.code] = false;
    });

    // Mouse interaction on canvas
    canvas.addEventListener('mousemove', e => {
      const rect = canvas.getBoundingClientRect();
      mouse.x = e.clientX - rect.left + cam.x;
      mouse.y = e.clientY - rect.top + cam.y;
      mouse.tileX = Math.floor(mouse.x / TILE_SIZE);
      mouse.tileY = Math.floor(mouse.y / TILE_SIZE);
      mouse.inside = true;
    });

    canvas.addEventListener('mouseleave', () => {
      mouse.inside = false;
    });

    canvas.addEventListener('mousedown', e => {
      if (e.button !== 0) return;
      const rect = canvas.getBoundingClientRect();
      const wx = e.clientX - rect.left + cam.x;
      const wy = e.clientY - rect.top + cam.y;
      performAction(p1, wx, wy);
    });

    // Touch support for mobile / tablet!
    canvas.addEventListener('touchstart', e => {
      if (e.touches.length === 1) {
        const rect = canvas.getBoundingClientRect();
        const wx = e.touches[0].clientX - rect.left + cam.x;
        const wy = e.touches[0].clientY - rect.top + cam.y;
        performAction(p1, wx, wy);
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

  function toggleP2() {
    p2.active = !p2.active;
    if (p2.active) {
      p2.x = Math.min(MAP_W * TILE_SIZE - 48, p1.x + 48);
      p2.y = p1.y;
      AudioFX.hatch();
      addFloatText(p2.x, p2.y - 36, '🎉 2P 夥伴加入農場！（方向鍵移動＋Enter互動）', '#ff8a9e');
    } else {
      AudioFX.click();
    }
    if (uiCallbacks.onStateChange) uiCallbacks.onStateChange();
  }

  return {
    init,
    getState: () => state,
    getP1: () => p1,
    getP2: () => p2,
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
    getAvailableEvolution,
    triggerEvolution,
    feedDigimon,
    petDigimon,
    cureDigimon,
    startPendulumTraining,
    shakePendulum,
    closeTraining,
    buyEgg,
    buyItem,
    sellAllCrops
  };
})();
