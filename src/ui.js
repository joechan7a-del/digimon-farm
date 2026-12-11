// UI Controller: Mineral Town HUD, Digimon Raising Sidebar, Build Tray, Pendulum Training, Shop, Codex, Co-op Room & Spriters Resource Importer

const GameUI = (() => {
  let portraitAnimFrame = 0;
  let activeModal = null; // 'shop' | 'codex' | 'coop' | 'importer' | null
  let importerStatusMsg = '請拖放或選擇從 Spriters Resource 下載嘅 Digimon Pendulum COLOR PNG 圖表！';
  let importerTargetSpecies = 'agumon';
  const chatLog = [
    { name: '系統', text: '歡迎嚟到礦石數碼牧場！WASD 行路，滑鼠點擊種田、砌設施、執便便同餵暴龍～', self: false }
  ];

  function $(id) { return document.getElementById(id); }

  function formatClock(dayTime) {
    const h = Math.floor(dayTime) % 24;
    const m = Math.floor((dayTime - Math.floor(dayTime)) * 60);
    const icon = (h >= 6 && h < 17) ? '☀️' : (h >= 17 && h < 20) ? '🌇' : '🌙';
    return `${icon} ${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }

  function renderHudTop() {
    const st = GameEngine.getState();
    const p2 = GameEngine.getP2();
    const { dayCount, dayTime } = GameEngine.getDayInfo();
    const remotes = GameEngine.getRemoteCount();

    $('hud-day').textContent = `第${dayCount}日 ${formatClock(dayTime)}`;
    $('hud-bits').textContent = `🪙 ${st.bits} Bits`;
    $('hud-water').textContent = `💧 ${st.waterCan}/${st.maxWaterCan}`;

    const poopEl = $('hud-poop');
    if (st.poops.length > 0) {
      poopEl.style.display = 'inline-flex';
      poopEl.textContent = `💩 便便 ×${st.poops.length}`;
      poopEl.className = st.poops.length >= 3 ? 'wood-pill alert' : 'wood-pill';
    } else {
      poopEl.style.display = 'none';
    }

    const p2Btn = $('btn-toggle-p2');
    p2Btn.textContent = p2.active ? '👥 2P已加入 (方向鍵)' : '👥 加入2P同屏';
    p2Btn.classList.toggle('active', p2.active);

    const roomBtn = $('btn-open-coop');
    roomBtn.textContent = `🌐 房號 ${GameEngine.getRoomCode()}${remotes > 0 ? ` (${remotes + 1}人)` : ''}`;

    $('btn-mute').textContent = AudioFX.muted ? '🔇' : '🔊';
  }

  function renderToolbar() {
    const p1 = GameEngine.getP1();
    const st = GameEngine.getState();
    const bar = $('toolbar');
    bar.innerHTML = '';

    for (const t of TOOLS) {
      const btn = document.createElement('button');
      btn.id = `tool-${t.id}`;
      btn.className = `tool-slot ${p1.tool === t.id ? 'active' : ''}`;
      btn.title = `${t.name} (快捷鍵 ${t.key})：${t.desc}`;
      btn.innerHTML = `<span class="tool-key">${t.key}</span><span class="tool-icon">${t.icon}</span><span class="tool-name">${t.name}</span>`;
      btn.onclick = () => GameEngine.setP1Tool(t.id);
      bar.appendChild(btn);
    }

    // Contextual Sub-Tray (Seeds / Food+Fertilizer / Buildings)
    const tray = $('sub-tray');
    tray.innerHTML = '';

    if (p1.tool === 'seed') {
      tray.classList.remove('hidden');
      for (const crop of Object.values(CROPS)) {
        const qty = st.seeds[crop.id] || 0;
        const b = document.createElement('button');
        b.className = `sub-item ${p1.seedType === crop.id ? 'selected' : ''}`;
        b.innerHTML = `${crop.icon} ${crop.name} <b>×${qty}</b>`;
        b.onclick = () => { p1.seedType = crop.id; AudioFX.click(); renderToolbar(); };
        tray.appendChild(b);
      }
    } else if (p1.tool === 'feed') {
      tray.classList.remove('hidden');
      for (const crop of Object.values(CROPS)) {
        const qty = st.inventory[crop.id] || 0;
        const b = document.createElement('button');
        b.className = `sub-item ${p1.foodType === crop.id ? 'selected' : ''}`;
        b.innerHTML = `${crop.icon} ${crop.name.replace('樹苗', '')} <b>×${qty}</b>`;
        b.onclick = () => { p1.foodType = crop.id; AudioFX.click(); renderToolbar(); };
        tray.appendChild(b);
      }
      const fertInfo = document.createElement('span');
      fertInfo.className = 'wood-pill';
      fertInfo.innerHTML = `✨ 有機便便肥 <b>×${st.inventory.fertilizer || 0}</b>（直接點農作物施肥！）`;
      tray.appendChild(fertInfo);
    } else if (p1.tool === 'build') {
      tray.classList.remove('hidden');
      const dem = document.createElement('button');
      dem.id = 'build-demolish';
      dem.className = `sub-item ${p1.demolishMode ? 'selected' : ''}`;
      dem.style.borderColor = '#b52a20';
      dem.innerHTML = `🗑️ 拆除模式 (退60%)`;
      dem.onclick = () => { p1.demolishMode = !p1.demolishMode; AudioFX.click(); renderToolbar(); };
      tray.appendChild(dem);

      for (const bDef of Object.values(BUILDABLES)) {
        const b = document.createElement('button');
        b.id = `build-item-${bDef.id}`;
        b.className = `sub-item ${(!p1.demolishMode && p1.buildType === bDef.id) ? 'selected' : ''}`;
        b.title = bDef.desc;
        b.innerHTML = `${bDef.icon} ${bDef.name} <span style="color:#9e530c">${bDef.cost}B</span>`;
        b.onclick = () => {
          p1.demolishMode = false;
          p1.buildType = bDef.id;
          AudioFX.click();
          renderToolbar();
        };
        tray.appendChild(b);
      }
    } else {
      tray.classList.add('hidden');
    }
  }

  function renderSidePanel() {
    const st = GameEngine.getState();
    const selId = GameEngine.getSelectedDigimonId();

    // 1. Digimon Roster Chips
    const roster = $('digi-roster');
    roster.innerHTML = '';
    $('digi-count-label').textContent = `${st.digimon.length} / 8 隻`;

    for (const d of st.digimon) {
      const sp = DIGIMON_SPECIES[d.species];
      const canEvo = GameEngine.getAvailableEvolution(d);
      const chip = document.createElement('div');
      chip.className = `digi-chip ${d.id === selId ? 'selected' : ''}`;
      chip.onclick = () => {
        GameEngine.selectDigimon(d.id);
        AudioFX.click();
        renderSidePanel();
      };
      const cv = document.createElement('canvas');
      cv.width = 32;
      cv.height = 32;
      cv.dataset.species = d.species;
      const g = cv.getContext('2d');
      g.imageSmoothingEnabled = false;
      const fr = DigimonSpriteBank.getFrame(d.species, portraitAnimFrame);
      if (fr) g.drawImage(fr, 0, 0, 32, 32);

      const label = document.createElement('span');
      label.textContent = d.nickname;

      chip.appendChild(cv);
      chip.appendChild(label);

      if (canEvo && sp.stage !== 'egg') {
        const dot = document.createElement('span');
        dot.className = 'dot-alert';
        dot.textContent = '✨';
        chip.appendChild(dot);
      } else if (d.sick) {
        const dot = document.createElement('span');
        dot.className = 'dot-alert';
        dot.textContent = '🤒';
        chip.appendChild(dot);
      } else if (d.hunger < 30 && sp.stage !== 'egg') {
        const dot = document.createElement('span');
        dot.className = 'dot-alert';
        dot.textContent = '🍖';
        chip.appendChild(dot);
      }
      roster.appendChild(chip);
    }

    // 2. Selected Digimon Inspector
    const box = $('digi-inspector');
    const digi = st.digimon.find(d => d.id === selId) || st.digimon[0];
    if (!digi) {
      box.innerHTML = '<div style="text-align:center;padding:12px;color:#7a552a">農場仲未有數碼暴龍，去商店買粒數碼蛋啦！</div>';
      return;
    }
    const sp = DIGIMON_SPECIES[digi.species];
    const stageInfo = DIGIMON_STAGES[sp.stage];
    const canEvo = GameEngine.getAvailableEvolution(digi);

    let evoHtml = '';
    if (sp.evolvesTo && sp.evolvesTo.length > 0) {
      const lines = sp.evolvesTo.map(r => {
        const target = DIGIMON_SPECIES[r.id];
        const ageLeft = Math.max(0, Math.ceil(r.reqAge - digi.age));
        return `<div>• <b>${target.name}</b>：${r.desc}${ageLeft > 0 ? `（仲需 ${ageLeft}s）` : ' ✅'}</div>`;
      }).join('');
      evoHtml = `<div class="evo-box"><div style="font-weight:800;margin-bottom:3px">🧬 進化路線提示</div>${lines}</div>`;
    } else {
      evoHtml = `<div class="evo-box">🏆 已達最強<b>完全體</b>！農場守護神！<br/>特性：${sp.helperBonus}</div>`;
    }

    const favDef = CROPS[sp.favCrop];

    box.innerHTML = `
      <div class="digi-header">
        <div class="digi-portrait-box"><canvas id="inspector-portrait" data-species="${digi.species}" width="48" height="48"></canvas></div>
        <div style="flex:1;min-width:0">
          <div style="font-size:15px;font-weight:900;color:#4a2508;display:flex;align-items:center;gap:4px">
            ${digi.nickname}
            ${DigimonSpriteBank.hasCustom(digi.species) ? '<span title="已套用自訂 Spriters Resource 精靈" style="font-size:11px;background:#ffe082;padding:1px 4px;border-radius:4px">自訂圖</span>' : ''}
          </div>
          <div style="font-size:11.5px;color:#7a4d22;font-weight:700">${sp.name} · ${stageInfo.label} · ${sp.attr}</div>
          <div style="font-size:11.5px;color:#9e530c;font-weight:800;margin-top:2px;white-space:nowrap">⚔️戰力${digi.power} · 訓練${digi.trainCount} · 失誤${digi.careMistakes}</div>
          <div style="font-size:11px;color:#634321">最愛：${favDef ? favDef.icon + favDef.name.replace('樹苗', '') : '無'}</div>
        </div>
      </div>

      ${sp.stage === 'egg' ? `
        <div class="stat-row">
          <div class="stat-label"><span>🥚 孵化進度</span><span>${Math.min(100, Math.round((digi.age / sp.evolvesTo[0].reqAge) * 100))}%</span></div>
          <div class="stat-bar"><div class="stat-fill" style="width:${Math.min(100, (digi.age / sp.evolvesTo[0].reqAge) * 100)}%;background:#ffca28"></div></div>
        </div>
      ` : `
        <div class="stat-row">
          <div class="stat-label"><span>🍖 飽食度</span><span>${Math.round(digi.hunger)}%</span></div>
          <div class="stat-bar"><div class="stat-fill" style="width:${digi.hunger}%;background:${digi.hunger < 30 ? '#e53935' : '#66bb6a'}"></div></div>
        </div>
        <div class="stat-row">
          <div class="stat-label"><span>❤️ 心情親密</span><span>${Math.round(digi.mood)}%</span></div>
          <div class="stat-bar"><div class="stat-fill" style="width:${digi.mood}%;background:#ff7096"></div></div>
        </div>
      `}

      ${canEvo && sp.stage !== 'egg' ? `
        <button id="btn-evolve-now" class="wood-btn evo-glow" style="width:100%;justify-content:center;padding:7px;font-size:14px;margin-top:6px">
          ✨ 立即進化成 ${DIGIMON_SPECIES[canEvo.id].name}！！
        </button>
      ` : ''}

      <div class="care-actions">
        <button id="btn-care-feed" class="wood-btn" style="justify-content:center">🍖 餵食物 (${st.inventory[GameEngine.getP1().foodType] || 0})</button>
        <button id="btn-care-train" class="wood-btn" style="justify-content:center">📟 搖擺訓練</button>
        <button id="btn-care-pet" class="wood-btn" style="justify-content:center">${digi.sick ? '💊 餵急救藥' : '✋ 摸摸頭'}</button>
        <button id="btn-care-sell" class="wood-btn" style="justify-content:center">📦 出貨賣菜</button>
      </div>
      ${evoHtml}
    `;

    // Draw crisp portrait
    const pc = $('inspector-portrait');
    if (pc) {
      const g = pc.getContext('2d');
      g.imageSmoothingEnabled = false;
      const fr = DigimonSpriteBank.getFrame(digi.species, portraitAnimFrame);
      if (fr) g.drawImage(fr, 0, 0, 48, 48);
    }

    // Bind quick care buttons
    const evoBtn = $('btn-evolve-now');
    if (evoBtn) evoBtn.onclick = () => GameEngine.triggerEvolution(digi.id);
    $('btn-care-feed').onclick = () => GameEngine.feedDigimon(digi);
    $('btn-care-train').onclick = () => GameEngine.startPendulumTraining(digi.id);
    $('btn-care-pet').onclick = () => GameEngine.petDigimon(digi);
    $('btn-care-sell').onclick = () => GameEngine.sellAllCrops();

    // Update inventory summary
    $('inv-summary').innerHTML = `
      <span>🍖肉:${st.inventory.meat || 0}</span>
      <span>🥕蘿蔔:${st.inventory.carrot || 0}</span>
      <span>🍈金瓜:${st.inventory.melon || 0}</span>
      <span>🍓士多啤梨:${st.inventory.berry || 0}</span>
      <span>✨便便肥:${st.inventory.fertilizer || 0}</span>
      <span>💊藥:${st.inventory.medicine || 0}</span>
    `;
  }

  // Pendulum COLOR Training Modal Overlay
  function renderTrainingOverlay(training, digi) {
    const backdrop = $('training-backdrop');
    if (!training || !digi) {
      backdrop.classList.add('hidden');
      return;
    }
    backdrop.classList.remove('hidden');
    const sp = DIGIMON_SPECIES[digi.species];
    const pct = Math.max(0, Math.min(100, (training.timeLeft / training.maxTime) * 100));

    $('training-title').textContent = `📟 Digimon Pendulum COLOR 搖擺訓練 — ${digi.nickname}`;
    $('training-lcd').className = `pendulum-lcd ${training.phase === 'shake' && training.shakes > 0 ? 'shaking' : ''}`;

    const cv = $('training-sprite');
    const g = cv.getContext('2d');
    g.imageSmoothingEnabled = false;
    g.clearRect(0, 0, cv.width, cv.height);
    const animState = training.phase === 'result' ? 'attack' : (training.shakes % 2 === 0 ? 'idle' : 'happy');
    const fr = DigimonSpriteBank.getFrame(digi.species, training.shakes % 2, animState);
    if (fr) {
      g.save();
      // Flip horizontally so Digimon faces right toward the attack blast!
      g.translate(80, 10);
      g.scale(-1, 1);
      g.drawImage(fr, 0, 0, 64, 64);
      g.restore();
    }

    // Draw attack burst in result phase!
    if (training.phase === 'result') {
      g.fillStyle = sp.attackColor;
      g.beginPath();
      g.arc(106, 42, 16, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#ffffff';
      g.beginPath();
      g.arc(106, 42, 8, 0, Math.PI * 2);
      g.fill();
    }

    if (training.phase === 'shake') {
      $('training-status').innerHTML = `
        <div style="font-size:22px;font-weight:900">SHAKE COUNT: ${training.shakes}</div>
        <div style="font-size:12px;font-weight:700;margin-top:2px">剩餘 ${training.timeLeft.toFixed(1)} 秒！狂撳空白鍵或者下面個掣！</div>
        <div class="stat-bar" style="margin-top:6px"><div class="stat-fill" style="width:${pct}%;background:#ff7043"></div></div>
      `;
      $('btn-pendulum-shake').style.display = 'inline-block';
      $('btn-pendulum-close').style.display = 'none';
    } else {
      $('training-status').innerHTML = `
        <div style="font-size:22px;font-weight:900;color:#b83200">${training.tier}</div>
        <div style="font-size:13px;font-weight:800;margin-top:4px">${sp.name} 使出「${sp.attackName}」！</div>
        <div style="font-size:12.5px;font-weight:700;margin-top:4px;color:#1b4d2e">${training.resultText}</div>
      `;
      $('btn-pendulum-shake').style.display = 'none';
      $('btn-pendulum-close').style.display = 'inline-block';
    }
  }

  let codexRevealAll = false;

  // Generic Modal Opener
  function openModal(type) {
    activeModal = type;
    AudioFX.click();
    SpriteImporter.stopPreviewLoop();
    $('modal-backdrop').classList.remove('hidden');
    renderModalContent();
  }

  function closeModal() {
    activeModal = null;
    SpriteImporter.stopPreviewLoop();
    $('modal-backdrop').classList.add('hidden');
  }

  function renderModalContent() {
    if (!activeModal) return;
    const st = GameEngine.getState();
    const titleEl = $('modal-title');
    const bodyEl = $('modal-body');

    if (activeModal === 'shop') {
      titleEl.textContent = `🥚 Pendulum Color 0 病毒剋星雜貨店（持有 🪙 ${st.bits} Bits）`;
      bodyEl.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;gap:8px;flex-wrap:wrap">
          <div style="font-weight:700;color:#6b3e14">領養病毒剋星數碼蛋或成長期夥伴，種田賺大錢培育奧米加獸／莫斯提獸／比鄰星獸！</div>
          <button id="shop-sell-all" class="wood-btn primary">📦 一鍵出貨賣出多餘農作物</button>
        </div>

        <h4 style="margin:6px 0 8px 0">🥚 數碼蛋 &amp; 成長期夥伴領養（Virus Busters 全路線）</h4>
        <div class="grid-cards" style="margin-bottom:14px">
          ${[
            ['egg_vb', 120, '由雪球獸 → 貓貓獸起全路線自由培育！'],
            ['agumon', 180, '暴龍獸 → 機械暴龍獸 → 戰鬥暴龍獸 → 奧米加獸'],
            ['gabumon', 180, '加魯魯獸 → 獸人加魯魯 → 鋼鐵加魯魯 → 奧米加獸'],
            ['plotmon', 180, '迪路獸／天使獸 → 天女獸／神聖天使獸 → 莫斯提獸'],
            ['gammamon', 200, '4 條分岐成熟期（含暗黑軒轅十四）→ 天狼星／大角星 → 比鄰星獸']
          ].map(([id, cost, desc]) => `
            <div class="shop-card">
              <div style="display:flex;gap:8px;align-items:center">
                <canvas class="shop-digi-icon" data-species="${id}" width="36" height="36" style="width:36px;height:36px;image-rendering:pixelated;flex-shrink:0"></canvas>
                <div>
                  <div style="font-weight:800;font-size:13.5px">${DIGIMON_SPECIES[id].name}</div>
                  <div style="font-size:11.5px;color:#6e4b28;margin-top:2px">${desc}</div>
                </div>
              </div>
              <button class="wood-btn primary buy-egg-btn" data-id="${id}" data-cost="${cost}" style="justify-content:center">領養 (${cost} Bits)</button>
            </div>
          `).join('')}
        </div>

        <h4 style="margin:6px 0 8px 0">🌱 農作物種子 &amp; 育成補給</h4>
        <div class="grid-cards">
          ${Object.values(CROPS).map(c => `
            <div class="shop-card">
              <div>
                <div style="font-weight:800">${c.icon} ${c.name} <span style="color:#8a5624">(現有 ${st.seeds[c.id] || 0})</span></div>
                <div style="font-size:11.5px;color:#6e4b28;margin-top:2px">${c.desc}｜收成賣 ${c.sellPrice}B</div>
              </div>
              <button class="wood-btn buy-item-btn" data-cat="seed" data-id="${c.id}" data-qty="3" data-price="${c.seedCost}" style="justify-content:center">買 3 包 (${c.seedCost * 3} Bits)</button>
            </div>
          `).join('')}
          <div class="shop-card">
            <div>
              <div style="font-weight:800">🍖 即食數碼肉塊 <span style="color:#8a5624">(現有 ${st.inventory.meat || 0})</span></div>
              <div style="font-size:11.5px;color:#6e4b28;margin-top:2px">緊急肚餓可以直接買嚟餵數碼暴龍！</div>
            </div>
            <button class="wood-btn buy-item-btn" data-cat="inv" data-id="meat" data-qty="3" data-price="35" style="justify-content:center">買 3 塊 (105 Bits)</button>
          </div>
          <div class="shop-card">
            <div>
              <div style="font-weight:800">💊 數碼急救藥 <span style="color:#8a5624">(現有 ${st.inventory.medicine || 0})</span></div>
              <div style="font-size:11.5px;color:#6e4b28;margin-top:2px">醫好生病嘅數碼暴龍</div>
            </div>
            <button class="wood-btn buy-item-btn" data-cat="inv" data-id="medicine" data-qty="2" data-price="30" style="justify-content:center">買 2 份 (60 Bits)</button>
          </div>
        </div>
      `;

      bodyEl.querySelectorAll('.shop-digi-icon').forEach(cv => {
        const fr = DigimonSpriteBank.getFrame(cv.dataset.species, 0, 'idle');
        if (fr) {
          const g = cv.getContext('2d');
          g.imageSmoothingEnabled = false;
          g.drawImage(fr, 0, 0, 36, 36);
        }
      });

      $('shop-sell-all').onclick = () => { GameEngine.sellAllCrops(); renderModalContent(); };
      bodyEl.querySelectorAll('.buy-egg-btn').forEach(btn => {
        btn.onclick = () => {
          if (GameEngine.buyEgg(btn.dataset.id, Number(btn.dataset.cost))) renderModalContent();
        };
      });
      bodyEl.querySelectorAll('.buy-item-btn').forEach(btn => {
        btn.onclick = () => {
          if (GameEngine.buyItem(btn.dataset.cat, btn.dataset.id, Number(btn.dataset.qty), Number(btn.dataset.price))) renderModalContent();
        };
      });
    } else if (activeModal === 'codex') {
      const all = Object.values(DIGIMON_SPECIES);
      const found = st.discovered || [];
      titleEl.textContent = `📖 Pendulum Color 0 病毒剋星全圖鑑（已培育 ${found.length} / ${all.length}）`;
      bodyEl.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px">
          <div style="font-size:12.5px;color:#6b421c">
            完整收錄 <b>Virus Busters 33 隻原裝精靈＋數碼蛋</b>！最高可超究極進化為<b>奧米加獸 / 莫斯提獸 / 比鄰星獸</b>！
          </div>
          <button id="btn-codex-reveal" class="wood-btn ${codexRevealAll ? 'active' : ''}">
            ${codexRevealAll ? '🙈 只顯示已解鎖' : '👁️ 預覽全部 33 隻原裝精靈'}
          </button>
        </div>
        <div class="codex-grid" id="codex-grid"></div>
      `;
      $('btn-codex-reveal').onclick = () => { codexRevealAll = !codexRevealAll; AudioFX.click(); renderModalContent(); };
      const grid = $('codex-grid');
      for (const sp of all) {
        const unlocked = codexRevealAll || found.includes(sp.id);
        const card = document.createElement('div');
        card.className = `codex-card ${unlocked ? '' : 'locked'}`;
        const cv = document.createElement('canvas');
        cv.width = 48;
        cv.height = 48;
        cv.style.imageRendering = 'pixelated';
        const fr = DigimonSpriteBank.getFrame(sp.id, 0, 'idle');
        if (fr) {
          const cg = cv.getContext('2d');
          cg.imageSmoothingEnabled = false;
          cg.drawImage(fr, 0, 0, 48, 48);
        }

        const nextNames = (sp.evolvesTo || []).map(r => DIGIMON_SPECIES[r.id]?.name).join(' / ');
        const info = document.createElement('div');
        info.innerHTML = `
          <div style="font-weight:800;font-size:12.5px;margin-top:3px">${unlocked ? sp.name : '？？？'}</div>
          <div style="font-size:10.5px;color:#8a5624">${DIGIMON_STAGES[sp.stage].label}</div>
          ${nextNames ? `<div style="font-size:10px;color:#5c7a24;margin-top:2px">→ ${nextNames}</div>` : '<div style="font-size:10px;color:#c9640c;margin-top:2px">👑 超究極體</div>'}
        `;
        card.appendChild(cv);
        card.appendChild(info);
        grid.appendChild(card);
      }
    } else if (activeModal === 'coop') {
      const p1 = GameEngine.getP1();
      const p2 = GameEngine.getP2();
      titleEl.textContent = '🌐 多人一齊砌農場 & 角色造型';
      bodyEl.innerHTML = `
        <div class="panel-card" style="margin-bottom:10px">
          <div class="panel-title">👥 方式一：本機同屏雙人合作（最簡單！）</div>
          <div style="font-size:12.5px;margin-bottom:8px">
            一鍵開啟 2P 夥伴！<b>P1</b> 用 <code>WASD</code> + <code>Space / 滑鼠</code>；<b>P2</b> 用 <code>方向鍵</code> + <code>Enter</code> 互動砌嘢，<code>[</code> / <code>]</code> 切換工具！
          </div>
          <button id="coop-p2-btn" class="wood-btn ${p2.active ? 'active' : 'primary'}">
            ${p2.active ? '✅ 2P 已加入（點擊退出 2P）' : '🎉 立即加入 2P 夥伴一齊玩！'}
          </button>
        </div>

        <div class="panel-card" style="margin-bottom:10px">
          <div class="panel-title">🔗 方式二：多視窗同房即時同步（無需伺服器！）</div>
          <div style="font-size:12.5px;margin-bottom:8px">
            喺同一個瀏覽器開多一個分頁打開呢個遊戲，輸入相同<b>農場房號</b>，兩個視窗就會即時睇到對方行路、一齊起建築同照顧數碼暴龍！
          </div>
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
            <input id="coop-room-input" class="wood-input" value="${GameEngine.getRoomCode()}" placeholder="輸入房號例如 MINERAL-01" />
            <button id="coop-room-join" class="wood-btn primary">加入／切換房間</button>
            <span class="wood-pill">目前同房分頁：${GameEngine.getRemoteCount() + 1} 個</span>
          </div>
        </div>

        <div class="panel-card" style="margin-bottom:10px">
          <div class="panel-title">🧢 農夫名字 & 造型（礦石鎮風格）</div>
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:8px">
            <label style="font-weight:700">名字：</label>
            <input id="coop-name-input" class="wood-input" value="${p1.name}" maxlength="10" style="width:140px" />
            <button id="coop-name-save" class="wood-btn">套用名字</button>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            ${Object.values(FARMER_OUTFITS).map(o => `
              <button class="wood-btn outfit-pick ${p1.outfit === o.id ? 'active' : ''}" data-outfit="${o.id}">${o.name}</button>
            `).join('')}
          </div>
        </div>

        <div class="panel-card">
          <div class="panel-title">💬 廣東話快捷氣泡對話</div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px">
            ${['幫手執便便！💩', '一齊砌靚個農場！🔨', '餵數碼肉肉啦～🍖', '嘩！進化啦！！✨', '多謝幫手淋水💧'].map(q => `
              <button class="wood-btn quick-chat-btn" data-text="${q}">${q}</button>
            `).join('')}
          </div>
          <div style="display:flex;gap:6px">
            <input id="coop-chat-input" class="wood-input" style="flex:1" placeholder="輸入你想喺頭頂講嘅說話…" maxlength="38" />
            <button id="coop-chat-send" class="wood-btn primary">發送氣泡</button>
          </div>
          <div style="margin-top:8px;display:flex;justify-content:space-between;align-items:center;border-top:1px dashed #c79a58;padding-top:8px">
            <button id="coop-save-now" class="wood-btn">💾 手動存檔</button>
            <button id="coop-reset-farm" class="wood-btn danger">🔄 重設呢個房間農場</button>
          </div>
        </div>
      `;

      $('coop-p2-btn').onclick = () => { GameEngine.toggleP2(); renderModalContent(); };
      $('coop-room-join').onclick = () => {
        GameEngine.connectRoom($('coop-room-input').value);
        renderModalContent();
      };
      $('coop-name-save').onclick = () => {
        p1.name = ($('coop-name-input').value || '阿明').trim().slice(0, 10);
        AudioFX.click();
        renderModalContent();
      };
      bodyEl.querySelectorAll('.outfit-pick').forEach(btn => {
        btn.onclick = () => { p1.outfit = btn.dataset.outfit; AudioFX.click(); renderModalContent(); };
      });
      bodyEl.querySelectorAll('.quick-chat-btn').forEach(btn => {
        btn.onclick = () => { GameEngine.sendChat(btn.dataset.text); closeModal(); };
      });
      $('coop-chat-send').onclick = () => {
        GameEngine.sendChat($('coop-chat-input').value);
        $('coop-chat-input').value = '';
        closeModal();
      };
      $('coop-save-now').onclick = () => { GameEngine.saveGame(false); closeModal(); };
      $('coop-reset-farm').onclick = () => {
        if (confirm('確定要重設呢個農場嘅進度返去初始狀態？')) {
          GameEngine.resetFarm();
          closeModal();
        }
      };
    } else if (activeModal === 'importer') {
      const imp = SpriteImporter.getState();
      titleEl.textContent = '🎨 匯入 Spriters Resource 數碼暴龍精靈圖表 (PNG)';
      bodyEl.innerHTML = `
        <div style="font-size:12.5px;margin-bottom:8px;color:#5c3818;line-height:1.5">
          你可以喺 <a href="https://www.spriters-resource.com/lcd_handhelds/digimonpendulumcolor/" target="_blank" rel="noopener" style="color:#b8450b;font-weight:800">Spriters Resource (Digimon Pendulum COLOR)</a> 下載任何 Version 嘅 PNG 圖表，然後直接拖落嚟切圖套用落農場嘅數碼暴龍度！（自動去背＋儲存喺瀏覽器）
        </div>

        <div id="imp-dropzone" class="dropzone">
          <b>📁 拖放 PNG 圖表到此，或點擊選擇檔案</b>
          <input id="imp-file" type="file" accept="image/png,image/gif,image/webp" style="display:none" />
          <div style="font-size:11.5px;color:#7a5026;margin-top:4px">${importerStatusMsg}</div>
        </div>

        <div style="display:flex;gap:12px;flex-wrap:wrap;align-items:flex-start">
          <div style="flex:1;min-width:260px">
            <div style="display:flex;gap:5px;flex-wrap:wrap;margin-bottom:6px;align-items:center">
              <button class="wood-btn imp-mode ${imp.mode === 'auto' ? 'active' : ''}" data-mode="auto">✨ 智能點選切圖</button>
              <button class="wood-btn imp-mode ${imp.mode === 'grid16' ? 'active' : ''}" data-mode="grid16">16×16格</button>
              <button class="wood-btn imp-mode ${imp.mode === 'grid24' ? 'active' : ''}" data-mode="grid24">24×24格</button>
              <button class="wood-btn imp-mode ${imp.mode === 'grid32' ? 'active' : ''}" data-mode="grid32">32×32格</button>
              <button class="wood-btn imp-mode ${imp.mode === 'pickbg' ? 'active' : ''}" data-mode="pickbg">🧪 吸管揀背景色</button>
              <span style="display:inline-flex;align-items:center;gap:4px;font-size:11.5px;font-weight:700">
                背景色: <span style="display:inline-block;width:16px;height:16px;border:1.5px solid #333;background:rgb(${imp.bgColor.join(',')})"></span>
              </span>
            </div>
            <div style="display:flex;gap:6px;align-items:center;margin-bottom:6px;font-size:12px;font-weight:700">
              縮放：
              ${[1, 2, 3, 4].map(z => `<button class="wood-btn imp-zoom ${imp.zoom === z ? 'active' : ''}" data-zoom="${z}">${z}x</button>`).join('')}
              <span style="margin-left:6px">目前切緊：</span>
              <button class="wood-btn imp-slot ${imp.activeSlot === 0 ? 'active' : ''}" data-slot="0">影格 1</button>
              <button class="wood-btn imp-slot ${imp.activeSlot === 1 ? 'active' : ''}" data-slot="1">影格 2</button>
            </div>
            <div class="sheet-viewport">
              ${imp.hasImg ? '<canvas id="imp-sheet-canvas"></canvas>' : '<div style="padding:36px;text-align:center;color:#6e4f2e;font-weight:700">未載入 PNG 圖表，請先拖放或者揀檔案👆</div>'}
            </div>
          </div>

          <div class="panel-card" style="width:205px;flex-shrink:0">
            <div class="panel-title">即時動畫預覽</div>
            <div style="display:flex;justify-content:center;margin-bottom:8px">
              <div class="digi-portrait-box" style="width:96px;height:96px">
                <canvas id="imp-preview" width="80" height="80" style="width:80px;height:80px"></canvas>
              </div>
            </div>
            <label style="font-size:12px;font-weight:800;display:block;margin-bottom:4px">套用到邊隻數碼暴龍：</label>
            <select id="imp-species" class="wood-input" style="width:100%;margin-bottom:8px">
              ${Object.values(DIGIMON_SPECIES).map(sp => `
                <option value="${sp.id}" ${sp.id === importerTargetSpecies ? 'selected' : ''}>${sp.name} (${sp.en})${DigimonSpriteBank.hasCustom(sp.id) ? ' ★' : ''}</option>
              `).join('')}
            </select>
            <button id="imp-apply" class="wood-btn primary" style="width:100%;justify-content:center;margin-bottom:6px">✅ 套用到農場</button>
            <button id="imp-reset" class="wood-btn" style="width:100%;justify-content:center">↩️ 還原內置精靈</button>
          </div>
        </div>
      `;

      const dz = $('imp-dropzone');
      const fileInput = $('imp-file');
      dz.onclick = () => fileInput.click();
      dz.ondragover = e => { e.preventDefault(); dz.classList.add('dragover'); };
      dz.ondragleave = () => dz.classList.remove('dragover');
      dz.ondrop = e => {
        e.preventDefault();
        dz.classList.remove('dragover');
        if (e.dataTransfer.files?.[0]) {
          SpriteImporter.loadFile(e.dataTransfer.files[0], () => {
            importerStatusMsg = '✅ 圖表已載入！直接點擊任何數碼暴龍精靈（點兩次擷取 2 個動畫影格）';
            renderModalContent();
          });
        }
      };
      fileInput.onchange = () => {
        if (fileInput.files?.[0]) {
          SpriteImporter.loadFile(fileInput.files[0], () => {
            importerStatusMsg = '✅ 圖表已載入！直接點擊任何數碼暴龍精靈（點兩次擷取 2 個動畫影格）';
            renderModalContent();
          });
        }
      };

      bodyEl.querySelectorAll('.imp-mode').forEach(b => {
        b.onclick = () => { SpriteImporter.setMode(b.dataset.mode); renderModalContent(); };
      });
      bodyEl.querySelectorAll('.imp-zoom').forEach(b => {
        b.onclick = () => { SpriteImporter.setZoom(Number(b.dataset.zoom)); renderModalContent(); };
      });
      bodyEl.querySelectorAll('.imp-slot').forEach(b => {
        b.onclick = () => { SpriteImporter.setActiveSlot(Number(b.dataset.slot)); renderModalContent(); };
      });

      const sheetCv = $('imp-sheet-canvas');
      if (sheetCv) {
        SpriteImporter.renderSheetTo(sheetCv);
        sheetCv.onclick = e => {
          const rect = sheetCv.getBoundingClientRect();
          const z = SpriteImporter.getState().zoom;
          const ix = (e.clientX - rect.left) / z;
          const iy = (e.clientY - rect.top) / z;
          SpriteImporter.handleSheetClick(ix, iy, msg => {
            importerStatusMsg = msg;
            renderModalContent();
          });
        };
      }

      $('imp-species').onchange = e => {
        importerTargetSpecies = e.target.value;
        SpriteImporter.startPreviewLoop($('imp-preview'), importerTargetSpecies);
      };
      SpriteImporter.startPreviewLoop($('imp-preview'), importerTargetSpecies);

      $('imp-apply').onclick = () => {
        if (SpriteImporter.applyToSpecies(importerTargetSpecies)) {
          importerStatusMsg = `🎉 已成功將 Spriters Resource 精靈套用到 ${DIGIMON_SPECIES[importerTargetSpecies].name}！`;
          renderSidePanel();
          renderModalContent();
        } else {
          AudioFX.error();
          importerStatusMsg = '請先喺左邊圖表點擊最少 1 個數碼暴龍影格！';
          renderModalContent();
        }
      };
      $('imp-reset').onclick = () => {
        DigimonSpriteBank.resetCustomSprite(importerTargetSpecies);
        AudioFX.click();
        importerStatusMsg = `已將 ${DIGIMON_SPECIES[importerTargetSpecies].name} 還原為內置 Pendulum COLOR 精靈`;
        renderSidePanel();
        renderModalContent();
      };
    }
  }

  function refreshAll() {
    renderHudTop();
    renderToolbar();
    renderSidePanel();
  }

  function boot() {
    GameEngine.init($('game-canvas'), {
      onStateChange: refreshAll,
      onTickHud: () => { renderHudTop(); renderSidePanel(); },
      onSelectDigimon: () => renderSidePanel(),
      onTrainingUpdate: renderTrainingOverlay,
      onRoomChange: () => renderHudTop(),
      onChatMessage: (name, text, self) => {
        chatLog.push({ name, text, self });
        if (chatLog.length > 4) chatLog.shift();
        const hint = $('canvas-chat-hint');
        if (hint) hint.textContent = `💬 ${name}：${text}`;
      }
    });

    // Top bar bindings
    $('btn-open-shop').onclick = () => openModal('shop');
    $('btn-open-codex').onclick = () => openModal('codex');
    $('btn-toggle-p2').onclick = () => GameEngine.toggleP2();
    $('btn-open-coop').onclick = () => openModal('coop');
    $('btn-open-importer').onclick = () => openModal('importer');
    $('btn-mute').onclick = () => { AudioFX.toggleMute(); renderHudTop(); };
    $('btn-mobile-panel').onclick = () => $('side-panel').classList.toggle('open');

    // Modal close bindings
    $('modal-close').onclick = closeModal;
    $('modal-backdrop').onclick = e => { if (e.target === $('modal-backdrop')) closeModal(); };

    // Pendulum training bindings
    $('btn-pendulum-shake').onclick = () => GameEngine.shakePendulum();
    $('btn-pendulum-close').onclick = () => GameEngine.closeTraining();

    refreshAll();
    DigimonSpriteBank.onReady(refreshAll);

    // Gentle 2-frame pixel animation for sidebar portraits (without rebuilding DOM buttons!)
    setInterval(() => {
      portraitAnimFrame = (portraitAnimFrame + 1) % 2;
      document.querySelectorAll('#digi-roster canvas[data-species], #inspector-portrait[data-species]').forEach(cv => {
        const fr = DigimonSpriteBank.getFrame(cv.dataset.species, portraitAnimFrame);
        if (fr) {
          const g = cv.getContext('2d');
          g.imageSmoothingEnabled = false;
          g.clearRect(0, 0, cv.width, cv.height);
          g.drawImage(fr, 0, 0, cv.width, cv.height);
        }
      });
    }, 520);
  }

  return { boot };
})();

window.addEventListener('DOMContentLoaded', () => GameUI.boot());
