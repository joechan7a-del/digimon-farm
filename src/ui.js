// Village UI Controller:
// - 4-Digimon per-player squad roster & Follow/Roam toggle
// - Dedicated Village Egg Hatchery Conservatory modal (warm & hatch eggs!)
// - Dual-Mode Skill Training Arena Canvas Renderer (Mode A: Precision Timing Shot | Mode B: Dodge & Catch Power Orbs — NO mindless mashing!)
// - Village Market Shop, 34-entry Virus Busters Codex, Co-op Room & Spriters Resource Importer

const GameUI = (() => {
  let portraitAnimFrame = 0;
  let activeModal = null; // 'hatchery' | 'shop' | 'codex' | 'coop' | 'importer' | null
  let codexRevealAll = false;
  let importerStatusMsg = '請拖放或選擇從 Spriters Resource 下載嘅 Digimon Pendulum COLOR PNG 圖表！';
  let importerTargetSpecies = 'agumon';
  let currentTrainingDigiId = null;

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

    // Hatchery button notification when any egg is ready to hatch!
    const readyEggs = (st.incubators || []).filter(i => i.progress >= i.maxProgress).length;
    const hatchBtn = $('btn-open-hatchery');
    if (readyEggs > 0) {
      hatchBtn.textContent = `🐣 孵化屋 (${readyEggs}可出世!)`;
      hatchBtn.className = 'wood-btn evo-glow';
    } else {
      hatchBtn.textContent = `🥚 孵化屋 (${(st.incubators || []).length}/${GameEngine.getMaxIncubatorSlots()})`;
      hatchBtn.className = 'wood-btn primary';
    }

    const followBtn = $('btn-toggle-follow');
    const isFollow = GameEngine.getFollowMode();
    followBtn.textContent = isFollow ? '🐾 跟隨中' : '🌿 自由行';
    followBtn.classList.toggle('active', isFollow);

    const p2Btn = $('btn-toggle-p2');
    p2Btn.textContent = p2.active ? '👥 2P中' : '👥 2P';
    p2Btn.classList.toggle('active', p2.active);

    $('btn-open-coop').textContent = `🌐 ${GameEngine.getRoomCode()}${remotes > 0 ? ` (${remotes + 1}人)` : ''}`;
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
        b.onclick = () => { p1.demolishMode = false; p1.buildType = bDef.id; AudioFX.click(); renderToolbar(); };
        tray.appendChild(b);
      }
    } else {
      tray.classList.add('hidden');
    }
  }

  function renderSidePanel() {
    const st = GameEngine.getState();
    const selId = GameEngine.getSelectedDigimonId();
    const p1Team = GameEngine.getPlayerDigimon('p1');

    // 1. 4-Slot Squad Roster (shows empty slot clickable to open Hatchery!)
    const roster = $('digi-roster');
    roster.innerHTML = '';
    $('digi-count-label').textContent = `${p1Team.length} / ${MAX_DIGIMON_PER_PLAYER} 隻`;

    for (const d of p1Team) {
      const sp = DIGIMON_SPECIES[d.species];
      const canEvo = GameEngine.getAvailableEvolution(d);
      const chip = document.createElement('div');
      chip.className = `digi-chip ${d.id === selId ? 'selected' : ''}`;
      chip.onclick = () => { GameEngine.selectDigimon(d.id); AudioFX.click(); renderSidePanel(); };

      const cv = document.createElement('canvas');
      cv.width = 32; cv.height = 32;
      cv.dataset.species = d.species;
      const g = cv.getContext('2d');
      g.imageSmoothingEnabled = false;
      const fr = DigimonSpriteBank.getFrame(d.species, portraitAnimFrame, 'idle');
      if (fr) g.drawImage(fr, 0, 0, 32, 32);

      const label = document.createElement('span');
      label.textContent = d.nickname;
      chip.appendChild(cv);
      chip.appendChild(label);

      if (canEvo) {
        const dot = document.createElement('span'); dot.className = 'dot-alert'; dot.textContent = '✨'; chip.appendChild(dot);
      } else if (d.sick) {
        const dot = document.createElement('span'); dot.className = 'dot-alert'; dot.textContent = '🤒'; chip.appendChild(dot);
      } else if (d.hunger < 30) {
        const dot = document.createElement('span'); dot.className = 'dot-alert'; dot.textContent = '🍖'; chip.appendChild(dot);
      }
      roster.appendChild(chip);
    }

    // Empty slots up to 4 -> clicking opens the Village Egg Hatchery!
    for (let i = p1Team.length; i < MAX_DIGIMON_PER_PLAYER; i++) {
      const empty = document.createElement('div');
      empty.className = 'digi-chip empty-slot';
      empty.title = '仲有空位！點我去村莊孵化屋孵蛋';
      empty.innerHTML = '<div style="font-size:18px">🥚</div><span>去孵蛋</span>';
      empty.onclick = () => openModal('hatchery');
      roster.appendChild(empty);
    }

    // 2. Selected Digimon Inspector
    const box = $('digi-inspector');
    const digi = st.digimon.find(d => d.id === selId) || p1Team[0] || st.digimon[0];
    if (!digi) {
      box.innerHTML = '<div style="text-align:center;padding:12px;color:#7a552a">去村莊孵化屋孵返隻數碼暴龍啦！</div>';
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
        return `<div>• <b>${target.name}</b>：${r.desc}${ageLeft > 0 ? `（${ageLeft}s）` : ' ✅'}</div>`;
      }).join('');
      evoHtml = `<div class="evo-box"><div style="font-weight:800;margin-bottom:3px">🧬 進化路線提示</div>${lines}</div>`;
    } else {
      evoHtml = `<div class="evo-box">👑 已達最高<b>超究極體</b>！村莊傳說守護神！<br/>特性：${sp.helperBonus}</div>`;
    }

    const favDef = CROPS[sp.favCrop];

    box.innerHTML = `
      <div class="digi-header">
        <div class="digi-portrait-box"><canvas id="inspector-portrait" data-species="${digi.species}" width="48" height="48"></canvas></div>
        <div style="flex:1;min-width:0">
          <div style="font-size:15px;font-weight:900;color:#4a2508;display:flex;align-items:center;justify-content:space-between;gap:4px">
            <span>${digi.nickname}</span>
            ${p1Team.length > 1 ? '<button id="btn-release-digi" class="wood-btn" style="padding:1px 6px;font-size:10.5px" title="放生騰出 4 隻隊伍空位">🌿放生</button>' : ''}
          </div>
          <div style="font-size:11.5px;color:#7a4d22;font-weight:700">${sp.name} · ${stageInfo.label} · ${sp.attr}</div>
          <div style="font-size:11.5px;color:#9e530c;font-weight:800;margin-top:2px;white-space:nowrap">⚔️戰力${digi.power} · 訓練${digi.trainCount} · 失誤${digi.careMistakes}</div>
          <div style="font-size:11px;color:#634321">最愛：${favDef ? favDef.icon + favDef.name.replace('樹苗', '') : '無'}</div>
        </div>
      </div>

      <div class="stat-row">
        <div class="stat-label"><span>🍖 飽食度</span><span>${Math.round(digi.hunger)}%</span></div>
        <div class="stat-bar"><div class="stat-fill" style="width:${digi.hunger}%;background:${digi.hunger < 30 ? '#e53935' : '#66bb6a'}"></div></div>
      </div>
      <div class="stat-row">
        <div class="stat-label"><span>❤️ 心情親密</span><span>${Math.round(digi.mood)}%</span></div>
        <div class="stat-bar"><div class="stat-fill" style="width:${digi.mood}%;background:#ff7096"></div></div>
      </div>

      ${canEvo ? `
        <button id="btn-evolve-now" class="wood-btn evo-glow" style="width:100%;justify-content:center;padding:7px;font-size:14px;margin-top:6px">
          ✨ 立即進化成 ${DIGIMON_SPECIES[canEvo.id].name}！！
        </button>
      ` : ''}

      <div class="care-actions">
        <button id="btn-care-feed" class="wood-btn" style="justify-content:center">🍖 餵食物 (${st.inventory[GameEngine.getP1().foodType] || 0})</button>
        <button id="btn-care-train" class="wood-btn primary" style="justify-content:center">🏟️ 特訓場</button>
        <button id="btn-care-pet" class="wood-btn" style="justify-content:center">${digi.sick ? '💊 餵急救藥' : '✋ 摸摸頭'}</button>
        <button id="btn-care-sell" class="wood-btn" style="justify-content:center">📦 出貨賣菜</button>
      </div>
      ${evoHtml}
    `;

    const pc = $('inspector-portrait');
    if (pc) {
      const g = pc.getContext('2d');
      g.imageSmoothingEnabled = false;
      const fr = DigimonSpriteBank.getFrame(digi.species, portraitAnimFrame, 'idle');
      if (fr) g.drawImage(fr, 0, 0, 48, 48);
    }

    const evoBtn = $('btn-evolve-now');
    if (evoBtn) evoBtn.onclick = () => GameEngine.triggerEvolution(digi.id);
    const relBtn = $('btn-release-digi');
    if (relBtn) relBtn.onclick = () => {
      if (confirm(`確定要放生 ${digi.nickname} 去數碼草原，騰出隊伍空位孵新蛋？`)) GameEngine.releaseDigimon(digi.id);
    };
    $('btn-care-feed').onclick = () => GameEngine.feedDigimon(digi);
    $('btn-care-train').onclick = () => GameEngine.openTraining(digi.id, 'timing');
    $('btn-care-pet').onclick = () => GameEngine.petDigimon(digi);
    $('btn-care-sell').onclick = () => GameEngine.sellAllCrops();

    $('inv-summary').innerHTML = `
      <span>🍖肉:${st.inventory.meat || 0}</span>
      <span>🥕蘿蔔:${st.inventory.carrot || 0}</span>
      <span>🍈金瓜:${st.inventory.melon || 0}</span>
      <span>🍓士多啤梨:${st.inventory.berry || 0}</span>
      <span>✨便便肥:${st.inventory.fertilizer || 0}</span>
      <span>💊藥:${st.inventory.medicine || 0}</span>
    `;
  }

  // =========================================================================
  // SKILL-BASED TRAINING ARENA RENDERER (60fps Canvas!)
  // =========================================================================
  function renderTrainingFrame(tr, digi) {
    if (!tr || !digi) return;
    const cv = $('training-canvas');
    if (!cv) return;
    const g = cv.getContext('2d');
    const W = cv.width, H = cv.height;
    g.imageSmoothingEnabled = false;
    const sp = DIGIMON_SPECIES[digi.species];

    // Arena sunlit sky + sandy stadium floor backdrop
    const sky = g.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#78c5f0');
    sky.addColorStop(0.55, '#c4ebff');
    sky.addColorStop(0.56, '#e8cd8b');
    sky.addColorStop(1, '#c9a055');
    g.fillStyle = sky;
    g.fillRect(0, 0, W, H);

    // Distant lush village hills
    g.fillStyle = '#5eb832';
    g.beginPath(); g.arc(70, 102, 58, Math.PI, 0); g.arc(185, 102, 72, Math.PI, 0); g.arc(280, 102, 54, Math.PI, 0); g.fill();
    // Wooden arena railing
    g.fillStyle = '#8c5322';
    g.fillRect(0, 94, W, 6);

    if (tr.mode === 'timing') {
      // Draw Digimon on left facing target crystal on right!
      const anim = tr.phase === 'round_fx' || tr.phase === 'result' ? 'attack' : 'idle';
      const fr = DigimonSpriteBank.getFrame(digi.species, Math.floor(performance.now() / 280) % 2, anim);
      g.fillStyle = 'rgba(70, 45, 12, 0.28)';
      g.beginPath(); g.ellipse(76, 134, 24, 8, 0, 0, Math.PI * 2); g.fill();
      if (fr) {
        g.save();
        g.translate(106, 76);
        g.scale(-1, 1);
        g.drawImage(fr, 0, 0, 60, 60);
        g.restore();
      }

      // Target crystal pillar on right
      const tx = 248, ty = 104;
      g.fillStyle = 'rgba(70, 45, 12, 0.28)';
      g.beginPath(); g.ellipse(tx, 134, 20, 7, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#6e3d16';
      g.fillRect(tx - 6, ty + 6, 12, 24);
      g.fillStyle = tr.phase === 'round_fx' ? '#fff176' : '#ff7043';
      g.beginPath(); g.moveTo(tx, ty - 22); g.lineTo(tx + 16, ty); g.lineTo(tx, ty + 16); g.lineTo(tx - 16, ty); g.closePath(); g.fill();
      g.fillStyle = '#ffffff';
      g.fillRect(tx - 4, ty - 10, 4, 8);

      // Attack energy beam during round_fx / result!
      if (tr.phase === 'round_fx' || tr.phase === 'result') {
        g.strokeStyle = sp.attackColor;
        g.lineWidth = 10;
        g.beginPath(); g.moveTo(108, 104); g.lineTo(tx - 10, ty); g.stroke();
        g.strokeStyle = '#ffffff';
        g.lineWidth = 4;
        g.beginPath(); g.moveTo(108, 104); g.lineTo(tx - 10, ty); g.stroke();
      }

      // Precision Timing Pendulum Gauge at bottom!
      const gx = 24, gy = 148, gw = 272, gh = 18;
      g.fillStyle = '#3d220c';
      g.fillRect(gx - 2, gy - 2, gw + 4, gh + 4);
      g.fillStyle = '#755336';
      g.fillRect(gx, gy, gw, gh);
      // Green GREAT zone
      const greatL = gx + ((tr.targetCenter - tr.greatHalf) / 100) * gw;
      const greatW = ((tr.greatHalf * 2) / 100) * gw;
      g.fillStyle = '#52c41a';
      g.fillRect(greatL, gy, greatW, gh);
      // Golden PERFECT bullseye zone
      const perfL = gx + ((tr.targetCenter - tr.perfectHalf) / 100) * gw;
      const perfW = ((tr.perfectHalf * 2) / 100) * gw;
      g.fillStyle = '#ffd54f';
      g.fillRect(perfL, gy, perfW, gh);
      // Moving Cursor needle
      const cx = gx + (tr.cursor / 100) * gw;
      g.fillStyle = '#ffffff';
      g.fillRect(cx - 3, gy - 4, 6, gh + 8);
      g.fillStyle = '#e53935';
      g.fillRect(cx - 1.5, gy - 3, 3, gh + 6);

      // Round HUD text inside canvas
      g.font = 'bold 12px "PingFang HK", sans-serif';
      g.fillStyle = '#2e1808';
      g.textAlign = 'left';
      g.fillText(`第 ${tr.round}/${tr.maxRounds} 回合`, 10, 18);
      g.textAlign = 'right';
      g.fillText(`分數：${tr.score}  連擊 ×${tr.combo}`, W - 10, 18);
      if (tr.lastJudgement && tr.phase === 'round_fx') {
        g.textAlign = 'center';
        g.font = 'bold 16px "PingFang HK", sans-serif';
        g.fillStyle = '#b83200';
        g.fillText(tr.lastJudgement, W / 2, 46);
      }
    } else {
      // MODE B: Dodge & Catch Power Orbs Mini-Arena!
      // Flash subtle red if boulder hit
      if (tr.hitFlash > 0) {
        g.fillStyle = 'rgba(229, 57, 53, 0.25)';
        g.fillRect(0, 0, W, H);
      }

      // Draw falling orbs, stars, boulders
      for (const it of tr.items) {
        if (it.kind === 'rock') {
          g.fillStyle = '#5d5752';
          g.beginPath(); g.arc(it.x, it.y, 11, 0, Math.PI * 2); g.fill();
          g.fillStyle = '#877f78';
          g.beginPath(); g.arc(it.x - 3, it.y - 3, 5, 0, Math.PI * 2); g.fill();
        } else if (it.kind === 'star') {
          g.fillStyle = '#ff6996';
          g.beginPath(); g.arc(it.x, it.y, 9, 0, Math.PI * 2); g.fill();
          g.fillStyle = '#fff59d';
          g.fillRect(it.x - 3, it.y - 3, 6, 6);
        } else {
          g.fillStyle = '#ffca28';
          g.beginPath(); g.arc(it.x, it.y, 9, 0, Math.PI * 2); g.fill();
          g.fillStyle = '#ffffff';
          g.beginPath(); g.arc(it.x - 2, it.y - 2, 3, 0, Math.PI * 2); g.fill();
        }
      }

      // Draw Digimon moving left/right at bottom!
      const anim = tr.hitFlash > 0 ? 'hurt' : (tr.phase === 'result' ? 'happy' : 'idle');
      const fr = DigimonSpriteBank.getFrame(digi.species, Math.floor(performance.now() / 160) % 2, anim);
      g.fillStyle = 'rgba(70, 45, 12, 0.3)';
      g.beginPath(); g.ellipse(tr.playerX, 158, 18, 6, 0, 0, Math.PI * 2); g.fill();
      if (fr) {
        g.save();
        g.translate(Math.round(tr.playerX), 156);
        if (!tr.facingLeft) g.scale(-1, 1);
        g.drawImage(fr, -22, -44, 44, 44);
        g.restore();
      }

      // Top bar inside arena
      g.font = 'bold 12px "PingFang HK", sans-serif';
      g.fillStyle = '#2e1808';
      g.textAlign = 'left';
      g.fillText(`⏱️ ${tr.timeLeft.toFixed(1)}s  ⚡接球:${tr.orbsCaught}`, 10, 18);
      g.textAlign = 'right';
      g.fillText(`分數：${tr.score}`, W - 10, 18);
    }
  }

  function renderTrainingOverlay(tr, digi) {
    const backdrop = $('training-backdrop');
    if (!tr || !digi) {
      backdrop.classList.add('hidden');
      return;
    }
    currentTrainingDigiId = digi.id;
    backdrop.classList.remove('hidden');
    const sp = DIGIMON_SPECIES[digi.species];

    $('training-title').textContent = `🏟️ 村莊特訓場 — ${digi.nickname} (${sp.name})`;
    $('btn-mode-timing').classList.toggle('active', tr.mode === 'timing');
    $('btn-mode-dodge').classList.toggle('active', tr.mode === 'dodge');

    if (tr.phase === 'result') {
      $('training-status').innerHTML = `
        <div style="font-size:20px;color:#b83200">${tr.tier}</div>
        <div style="font-size:13px;margin-top:4px;color:#1f540a">${tr.resultText}</div>
      `;
      $('btn-timing-lock').style.display = 'none';
      $('btn-training-again').style.display = 'inline-flex';
      $('btn-training-close').style.display = 'inline-flex';
    } else if (tr.mode === 'timing') {
      $('training-status').innerHTML = `<div>瞄準中間<span style="color:#d48806">金色 PERFECT 區</span>，每回合只需輕按 <b>1 次</b>！</div>`;
      $('btn-timing-lock').style.display = 'inline-flex';
      $('btn-training-again').style.display = 'none';
      $('btn-training-close').style.display = 'none';
    } else {
      $('training-status').innerHTML = `<div>用 <b>A / D（或方向鍵／移動滑鼠）</b> 控制 ${digi.nickname}：接住 <b>⚡金球 / 🌟粉星</b>，避開 <b>🪨巨石</b>！</div>`;
      $('btn-timing-lock').style.display = 'none';
      $('btn-training-again').style.display = 'none';
      $('btn-training-close').style.display = 'none';
    }

    renderTrainingFrame(tr, digi);
  }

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

    if (activeModal === 'hatchery') {
      const maxSlots = GameEngine.getMaxIncubatorSlots();
      const speedPct = Math.round(GameEngine.getHatchSpeedMultiplier() * 100);
      const p1Count = GameEngine.getPlayerDigimon('p1').length;
      titleEl.textContent = `🥚 村莊數碼孵化屋（孵化槽 ${st.incubators.length}/${maxSlots} ｜ 速度 ${speedPct}% ｜ 持有 🪙 ${st.bits} Bits）`;

      const slotCards = st.incubators.map(inc => {
        const eggDef = HATCHERY_EGGS.find(e => e.id === inc.eggId) || HATCHERY_EGGS[0];
        const pct = Math.min(100, Math.round((inc.progress / inc.maxProgress) * 100));
        const ready = inc.progress >= inc.maxProgress;
        return `
          <div class="incubator-slot ${ready ? 'ready' : ''}">
            <div style="display:flex;align-items:center;gap:10px">
              <canvas class="egg-preview-cv" width="40" height="40" style="width:40px;height:40px;image-rendering:pixelated"></canvas>
              <div style="flex:1">
                <div style="font-weight:900;font-size:14px">${eggDef.name}</div>
                <div style="font-size:11.5px;color:#7a4d22">${ready ? '✨ 蛋殼裂開緊，準備出世！' : `保溫孵化中… ${pct}%`}</div>
              </div>
            </div>
            <div class="stat-bar"><div class="stat-fill" style="width:${pct}%;background:${ready ? '#ff9800' : '#ffca28'}"></div></div>
            ${ready ? `
              <button class="wood-btn evo-glow btn-hatch-inc" data-id="${inc.id}" style="justify-content:center;padding:6px">
                🐣 破殼入隊！（目前隊伍 ${p1Count}/${MAX_DIGIMON_PER_PLAYER}）
              </button>
            ` : `
              <button class="wood-btn btn-warm-inc" data-id="${inc.id}" style="justify-content:center" ${inc.warmCooldown > 0 ? 'disabled' : ''}>
                ${inc.warmCooldown > 0 ? `🔥 保溫冷卻 (${Math.ceil(inc.warmCooldown)}s)` : '🔥 添柴撫摸蛋殼（加速 +28%）'}
              </button>
            `}
          </div>
        `;
      }).join('');

      bodyEl.innerHTML = `
        <div style="font-size:12.5px;color:#5c3818;margin-bottom:10px;line-height:1.5">
          喺村莊嘅<b>數碼孵化屋</b>放置數碼蛋保溫孵化！每個玩家最多養 <b>4 隻數碼暴龍</b>（佢哋都會跟住你周圍行！）。喺村莊用「🔨 砌村莊」起多座<b>迷你孵化溫室</b>可以再加多孵化槽同加速孵蛋！
        </div>

        <h4 style="margin:4px 0 8px 0">🔥 進行中嘅孵化槽（${st.incubators.length} / ${maxSlots}）</h4>
        <div class="grid-cards" style="margin-bottom:14px">
          ${slotCards || '<div class="shop-card" style="text-align:center;color:#7a552a">暫時冇蛋喺度孵緊，喺下面揀隻數碼蛋放落去保溫啦！</div>'}
        </div>

        <h4 style="margin:4px 0 8px 0">🥚 購買數碼蛋放入孵化屋</h4>
        <div class="grid-cards">
          ${HATCHERY_EGGS.map(egg => `
            <div class="shop-card">
              <div style="display:flex;gap:8px;align-items:center">
                <canvas class="shop-digi-icon" data-species="${egg.hatchTo}" width="36" height="36" style="width:36px;height:36px;image-rendering:pixelated;flex-shrink:0"></canvas>
                <div>
                  <div style="font-weight:800;font-size:13.5px">${egg.name}</div>
                  <div style="font-size:11.5px;color:#6e4b28;margin-top:2px">${egg.desc}</div>
                </div>
              </div>
              <button class="wood-btn primary btn-place-egg" data-id="${egg.id}" style="justify-content:center">放入孵化屋 (${egg.cost} Bits)</button>
            </div>
          `).join('')}
        </div>
      `;

      bodyEl.querySelectorAll('.egg-preview-cv').forEach(cv => {
        const fr = DigimonSpriteBank.getFrame('egg_vb', portraitAnimFrame, 'idle');
        if (fr) { const g = cv.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(fr, 0, 0, 40, 40); }
      });
      bodyEl.querySelectorAll('.shop-digi-icon').forEach(cv => {
        const fr = DigimonSpriteBank.getFrame(cv.dataset.species, 0, 'idle');
        if (fr) { const g = cv.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(fr, 0, 0, 36, 36); }
      });

      bodyEl.querySelectorAll('.btn-warm-inc').forEach(b => {
        b.onclick = () => { GameEngine.warmIncubator(b.dataset.id); renderModalContent(); };
      });
      bodyEl.querySelectorAll('.btn-hatch-inc').forEach(b => {
        b.onclick = () => { if (GameEngine.hatchFromIncubator(b.dataset.id)) renderModalContent(); };
      });
      bodyEl.querySelectorAll('.btn-place-egg').forEach(b => {
        b.onclick = () => { if (GameEngine.placeEggInHatchery(b.dataset.id, 'p1')) renderModalContent(); };
      });
    } else if (activeModal === 'shop') {
      titleEl.textContent = `🏪 村莊雜貨市集（持有 🪙 ${st.bits} Bits）`;
      bodyEl.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;gap:8px;flex-wrap:wrap">
          <div style="font-weight:700;color:#6b3e14">買種子返農田種數碼肉同蔬果，賣出賺大錢！（想孵數碼蛋請去隔離嘅「🥚 村莊孵化屋」）</div>
          <div style="display:flex;gap:6px">
            <button id="shop-go-hatchery" class="wood-btn">🥚 前往孵化屋</button>
            <button id="shop-sell-all" class="wood-btn primary">📦 一鍵出貨賣菜</button>
          </div>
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

      $('shop-go-hatchery').onclick = () => openModal('hatchery');
      $('shop-sell-all').onclick = () => { GameEngine.sellAllCrops(); renderModalContent(); };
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
        cv.width = 48; cv.height = 48; cv.style.imageRendering = 'pixelated';
        const fr = DigimonSpriteBank.getFrame(sp.id, 0, 'idle');
        if (fr) { const cg = cv.getContext('2d'); cg.imageSmoothingEnabled = false; cg.drawImage(fr, 0, 0, 48, 48); }
        const nextNames = (sp.evolvesTo || []).map(r => DIGIMON_SPECIES[r.id]?.name).join(' / ');
        const info = document.createElement('div');
        info.innerHTML = `
          <div style="font-weight:800;font-size:12.5px;margin-top:3px">${unlocked ? sp.name : '？？？'}</div>
          <div style="font-size:10.5px;color:#8a5624">${DIGIMON_STAGES[sp.stage].label}</div>
          ${nextNames ? `<div style="font-size:10px;color:#5c7a24;margin-top:2px">→ ${nextNames}</div>` : '<div style="font-size:10px;color:#c9640c;margin-top:2px">👑 超究極體</div>'}
        `;
        card.appendChild(cv); card.appendChild(info); grid.appendChild(card);
      }
    } else if (activeModal === 'coop') {
      const p1 = GameEngine.getP1();
      const p2 = GameEngine.getP2();
      titleEl.textContent = '🌐 多人一齊砌村莊 & 角色造型';
      bodyEl.innerHTML = `
        <div class="panel-card" style="margin-bottom:10px">
          <div class="panel-title">👥 本機同屏雙人合作（每人最多養 4 隻暴龍！）</div>
          <div style="font-size:12.5px;margin-bottom:8px">
            <b>P1</b> 用 <code>WASD</code> + <code>Space / 滑鼠</code>；<b>P2</b> 用 <code>方向鍵</code> + <code>Enter</code>，<code>[</code> / <code>]</code> 切工具。各自嘅數碼暴龍都會跟住自己行！
          </div>
          <button id="coop-p2-btn" class="wood-btn ${p2.active ? 'active' : 'primary'}">
            ${p2.active ? '✅ 2P 已加入（點擊退出 2P）' : '🎉 立即加入 2P 夥伴！'}
          </button>
        </div>

        <div class="panel-card" style="margin-bottom:10px">
          <div class="panel-title">🔗 多視窗同房即時同步</div>
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
            <input id="coop-room-input" class="wood-input" value="${GameEngine.getRoomCode()}" />
            <button id="coop-room-join" class="wood-btn primary">加入／切換房間</button>
            <span class="wood-pill">目前同房分頁：${GameEngine.getRemoteCount() + 1} 個</span>
          </div>
        </div>

        <div class="panel-card" style="margin-bottom:10px">
          <div class="panel-title">🧢 農夫名字 &amp; 造型</div>
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:8px">
            <input id="coop-name-input" class="wood-input" value="${p1.name}" maxlength="10" style="width:140px" />
            <button id="coop-name-save" class="wood-btn">套用名字</button>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            ${Object.values(FARMER_OUTFITS).map(o => `<button class="wood-btn outfit-pick ${p1.outfit === o.id ? 'active' : ''}" data-outfit="${o.id}">${o.name}</button>`).join('')}
          </div>
        </div>

        <div class="panel-card">
          <div class="panel-title">💬 廣東話快捷氣泡對話</div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px">
            ${['幫手執便便！💩', '一齊砌靚條村！🔨', '孵化屋有蛋孵好啦🥚', '去訓練場特訓啦🏟️', '嘩！進化啦！！✨'].map(q => `<button class="wood-btn quick-chat-btn" data-text="${q}">${q}</button>`).join('')}
          </div>
          <div style="display:flex;gap:6px">
            <input id="coop-chat-input" class="wood-input" style="flex:1" placeholder="輸入你想喺頭頂講嘅說話…" maxlength="38" />
            <button id="coop-chat-send" class="wood-btn primary">發送氣泡</button>
          </div>
          <div style="margin-top:8px;display:flex;justify-content:space-between;border-top:1px dashed #c79a58;padding-top:8px">
            <button id="coop-save-now" class="wood-btn">💾 手動存檔</button>
            <button id="coop-reset-farm" class="wood-btn danger">🔄 重設村莊</button>
          </div>
        </div>
      `;
      $('coop-p2-btn').onclick = () => { GameEngine.toggleP2(); renderModalContent(); };
      $('coop-room-join').onclick = () => { GameEngine.connectRoom($('coop-room-input').value); renderModalContent(); };
      $('coop-name-save').onclick = () => { p1.name = ($('coop-name-input').value || '阿明').trim().slice(0, 10); AudioFX.click(); renderModalContent(); };
      bodyEl.querySelectorAll('.outfit-pick').forEach(b => { b.onclick = () => { p1.outfit = b.dataset.outfit; AudioFX.click(); renderModalContent(); }; });
      bodyEl.querySelectorAll('.quick-chat-btn').forEach(b => { b.onclick = () => { GameEngine.sendChat(b.dataset.text); closeModal(); }; });
      $('coop-chat-send').onclick = () => { GameEngine.sendChat($('coop-chat-input').value); closeModal(); };
      $('coop-save-now').onclick = () => { GameEngine.saveGame(false); closeModal(); };
      $('coop-reset-farm').onclick = () => { if (confirm('確定要重設村莊進度？')) { GameEngine.resetFarm(); closeModal(); } };
    } else if (activeModal === 'importer') {
      const imp = SpriteImporter.getState();
      titleEl.textContent = '🎨 匯入其他 Spriters Resource 數碼暴龍精靈 (PNG)';
      bodyEl.innerHTML = `
        <div style="font-size:12.5px;margin-bottom:8px;color:#5c3818">
          已內置 Pendulum Color 0 全部 33 隻原裝精靈！你亦可以拖放其他版本 PNG 替換任何數碼暴龍。
        </div>
        <div id="imp-dropzone" class="dropzone">
          <b>📁 拖放 PNG 圖表到此，或點擊選擇檔案</b>
          <input id="imp-file" type="file" accept="image/png,image/gif,image/webp" style="display:none" />
          <div style="font-size:11.5px;color:#7a5026;margin-top:4px">${importerStatusMsg}</div>
        </div>
        <div style="display:flex;gap:12px;flex-wrap:wrap;align-items:flex-start">
          <div style="flex:1;min-width:250px">
            <div style="display:flex;gap:5px;flex-wrap:wrap;margin-bottom:6px;align-items:center">
              <button class="wood-btn imp-mode ${imp.mode === 'auto' ? 'active' : ''}" data-mode="auto">✨ 智能切圖</button>
              <button class="wood-btn imp-mode ${imp.mode === 'grid16' ? 'active' : ''}" data-mode="grid16">16×16</button>
              <button class="wood-btn imp-mode ${imp.mode === 'pickbg' ? 'active' : ''}" data-mode="pickbg">🧪 吸管去背</button>
              ${[1, 2, 3].map(z => `<button class="wood-btn imp-zoom ${imp.zoom === z ? 'active' : ''}" data-zoom="${z}">${z}x</button>`).join('')}
            </div>
            <div class="sheet-viewport">
              ${imp.hasImg ? '<canvas id="imp-sheet-canvas"></canvas>' : '<div style="padding:32px;text-align:center;color:#6e4f2e">請先載入 PNG 圖表👆</div>'}
            </div>
          </div>
          <div class="panel-card" style="width:205px">
            <div class="panel-title">即時預覽</div>
            <div style="display:flex;justify-content:center;margin-bottom:8px">
              <div class="digi-portrait-box" style="width:92px;height:92px"><canvas id="imp-preview" width="80" height="80" style="width:80px;height:80px"></canvas></div>
            </div>
            <select id="imp-species" class="wood-input" style="width:100%;margin-bottom:8px">
              ${Object.values(DIGIMON_SPECIES).map(sp => `<option value="${sp.id}" ${sp.id === importerTargetSpecies ? 'selected' : ''}>${sp.name} (${sp.en})</option>`).join('')}
            </select>
            <button id="imp-apply" class="wood-btn primary" style="width:100%;justify-content:center;margin-bottom:6px">✅ 套用</button>
            <button id="imp-reset" class="wood-btn" style="width:100%;justify-content:center">↩️ 還原原裝圖</button>
          </div>
        </div>
      `;
      const dz = $('imp-dropzone'), fi = $('imp-file');
      dz.onclick = () => fi.click();
      dz.ondragover = e => { e.preventDefault(); dz.classList.add('dragover'); };
      dz.ondragleave = () => dz.classList.remove('dragover');
      dz.ondrop = e => { e.preventDefault(); dz.classList.remove('dragover'); if (e.dataTransfer.files?.[0]) SpriteImporter.loadFile(e.dataTransfer.files[0], () => { importerStatusMsg = '✅ 圖表已載入！點擊任何精靈擷取影格'; renderModalContent(); }); };
      fi.onchange = () => { if (fi.files?.[0]) SpriteImporter.loadFile(fi.files[0], () => { importerStatusMsg = '✅ 圖表已載入！點擊任何精靈擷取影格'; renderModalContent(); }); };
      bodyEl.querySelectorAll('.imp-mode').forEach(b => { b.onclick = () => { SpriteImporter.setMode(b.dataset.mode); renderModalContent(); }; });
      bodyEl.querySelectorAll('.imp-zoom').forEach(b => { b.onclick = () => { SpriteImporter.setZoom(Number(b.dataset.zoom)); renderModalContent(); }; });
      const scv = $('imp-sheet-canvas');
      if (scv) {
        SpriteImporter.renderSheetTo(scv);
        scv.onclick = e => {
          const r = scv.getBoundingClientRect();
          const z = SpriteImporter.getState().zoom;
          SpriteImporter.handleSheetClick((e.clientX - r.left) / z, (e.clientY - r.top) / z, m => { importerStatusMsg = m; renderModalContent(); });
        };
      }
      $('imp-species').onchange = e => { importerTargetSpecies = e.target.value; SpriteImporter.startPreviewLoop($('imp-preview'), importerTargetSpecies); };
      SpriteImporter.startPreviewLoop($('imp-preview'), importerTargetSpecies);
      $('imp-apply').onclick = () => { if (SpriteImporter.applyToSpecies(importerTargetSpecies)) { importerStatusMsg = '🎉 已套用！'; renderSidePanel(); renderModalContent(); } };
      $('imp-reset').onclick = () => { DigimonSpriteBank.resetCustomSprite(importerTargetSpecies); importerStatusMsg = '已還原原裝精靈'; renderSidePanel(); renderModalContent(); };
    }
  }

  function refreshAll() {
    renderHudTop();
    renderToolbar();
    renderSidePanel();
    if (activeModal === 'hatchery') renderModalContent();
  }

  function boot() {
    GameEngine.init($('game-canvas'), {
      onStateChange: refreshAll,
      onTickHud: () => { renderHudTop(); if (activeModal === 'hatchery') renderModalContent(); },
      onSelectDigimon: () => renderSidePanel(),
      onOpenModal: m => openModal(m),
      onTrainingUpdate: renderTrainingOverlay,
      onTrainingRender: renderTrainingFrame,
      onRoomChange: () => renderHudTop(),
      onChatMessage: (name, text) => {
        const hint = $('canvas-chat-hint');
        if (hint) hint.textContent = `💬 ${name}：${text}`;
      }
    });

    $('btn-open-hatchery').onclick = () => openModal('hatchery');
    $('btn-open-shop').onclick = () => openModal('shop');
    $('btn-open-codex').onclick = () => openModal('codex');
    $('btn-toggle-follow').onclick = () => GameEngine.toggleFollowMode();
    $('btn-toggle-p2').onclick = () => GameEngine.toggleP2();
    $('btn-open-coop').onclick = () => openModal('coop');
    $('btn-open-importer').onclick = () => openModal('importer');
    $('btn-mute').onclick = () => { AudioFX.toggleMute(); renderHudTop(); };
    $('btn-mobile-panel').onclick = () => $('side-panel').classList.toggle('open');

    $('modal-close').onclick = closeModal;
    $('modal-backdrop').onclick = e => { if (e.target === $('modal-backdrop')) closeModal(); };

    // Dual-Mode Skill Training controls!
    $('btn-mode-timing').onclick = () => GameEngine.openTraining(currentTrainingDigiId, 'timing');
    $('btn-mode-dodge').onclick = () => GameEngine.openTraining(currentTrainingDigiId, 'dodge');
    $('btn-timing-lock').onclick = () => GameEngine.triggerTimingLock();
    $('btn-training-again').onclick = () => {
      const isDodge = $('btn-mode-dodge').classList.contains('active');
      GameEngine.openTraining(currentTrainingDigiId, isDodge ? 'dodge' : 'timing');
    };
    $('btn-training-close').onclick = () => GameEngine.closeTraining();
    $('btn-training-x').onclick = () => GameEngine.closeTraining();

    // Pointer / Touch slide control inside Dodge Mini-Arena!
    const tcv = $('training-canvas');
    const handleDodgePointer = clientX => {
      const r = tcv.getBoundingClientRect();
      GameEngine.setDodgePointerX((clientX - r.left) / r.width);
    };
    tcv.addEventListener('mousemove', e => handleDodgePointer(e.clientX));
    tcv.addEventListener('touchmove', e => {
      if (e.touches.length === 1) { e.preventDefault(); handleDodgePointer(e.touches[0].clientX); }
    }, { passive: false });
    tcv.addEventListener('mousedown', e => {
      // Also allow clicking directly on canvas during Timing mode!
      if ($('btn-mode-timing').classList.contains('active')) GameEngine.triggerTimingLock();
      else handleDodgePointer(e.clientX);
    });

    refreshAll();
    DigimonSpriteBank.onReady(refreshAll);

    // Non-destructive 2-frame sidebar portrait animation
    setInterval(() => {
      portraitAnimFrame = (portraitAnimFrame + 1) % 2;
      document.querySelectorAll('#digi-roster canvas[data-species], #inspector-portrait[data-species]').forEach(cv => {
        const fr = DigimonSpriteBank.getFrame(cv.dataset.species, portraitAnimFrame, 'idle');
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
