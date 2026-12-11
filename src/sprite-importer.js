// Spriters Resource PNG Sprite Sheet Importer
// Supports drag-and-drop PNGs from https://www.spriters-resource.com/lcd_handhelds/digimonpendulumcolor/
// Features: Auto chroma-key background removal + Smart Connected-Component Auto-Cropper + Fixed Grid Snap + Live 2-Frame Preview!

const SpriteImporter = (() => {
  let img = null;
  let offscreen = null;
  let offCtx = null;
  let bgColor = [0, 128, 128]; // auto-detected from (0,0)
  let tolerance = 24;
  let mode = 'auto'; // 'auto' | 'grid16' | 'grid24' | 'grid32' | 'pickbg'
  let zoom = 2;
  let activeSlot = 0; // 0 = frame 1, 1 = frame 2
  let pickedFrames = [null, null];
  let previewAnim = 0;
  let previewTimer = null;

  function colorMatch(r, g, b, a) {
    if (a < 20) return true;
    return Math.abs(r - bgColor[0]) <= tolerance &&
           Math.abs(g - bgColor[1]) <= tolerance &&
           Math.abs(b - bgColor[2]) <= tolerance;
  }

  function loadFile(file, onLoaded) {
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = ev => {
      const image = new Image();
      image.onload = () => {
        img = image;
        offscreen = document.createElement('canvas');
        offscreen.width = image.width;
        offscreen.height = image.height;
        offCtx = offscreen.getContext('2d', { willReadFrequently: true });
        offCtx.imageSmoothingEnabled = false;
        offCtx.drawImage(image, 0, 0);
        // Auto-sample top-left pixel as chroma key
        const px = offCtx.getImageData(0, 0, 1, 1).data;
        if (px[3] > 20) {
          bgColor = [px[0], px[1], px[2]];
        }
        pickedFrames = [null, null];
        if (onLoaded) onLoaded();
      };
      image.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  }

  // Extract a square transparent sprite canvas from source rect (sx, sy, sw, sh)
  function extractRect(sx, sy, sw, sh) {
    if (!offCtx || sw <= 0 || sh <= 0) return null;
    const data = offCtx.getImageData(sx, sy, sw, sh);
    const d = data.data;
    // Strip chroma key background
    for (let i = 0; i < d.length; i += 4) {
      if (colorMatch(d[i], d[i + 1], d[i + 2], d[i + 3])) {
        d[i + 3] = 0;
      }
    }
    const tmp = document.createElement('canvas');
    tmp.width = sw;
    tmp.height = sh;
    tmp.getContext('2d').putImageData(data, 0, 0);

    // Center inside a clean square canvas so game proportions look crisp
    const size = Math.max(sw, sh, 16);
    const out = document.createElement('canvas');
    out.width = size;
    out.height = size;
    const og = out.getContext('2d');
    og.imageSmoothingEnabled = false;
    const ox = Math.floor((size - sw) / 2);
    const oy = size - sh; // bottom-align feet!
    og.drawImage(tmp, ox, oy);
    return out;
  }

  // Smart connected-component flood fill around clicked pixel (px, py)
  function extractAutoComponent(clickX, clickY) {
    if (!offCtx) return null;
    const W = offscreen.width;
    const H = offscreen.height;
    const full = offCtx.getImageData(0, 0, W, H).data;

    const isBg = (x, y) => {
      if (x < 0 || y < 0 || x >= W || y >= H) return true;
      const idx = (y * W + x) * 4;
      return colorMatch(full[idx], full[idx + 1], full[idx + 2], full[idx + 3]);
    };

    // Search a small radius if user clicked just outside a sprite pixel
    let seedX = clickX, seedY = clickY;
    if (isBg(seedX, seedY)) {
      let found = false;
      for (let r = 1; r <= 8 && !found; r++) {
        for (let dy = -r; dy <= r && !found; dy++) {
          for (let dx = -r; dx <= r && !found; dx++) {
            if (!isBg(clickX + dx, clickY + dy)) {
              seedX = clickX + dx;
              seedY = clickY + dy;
              found = true;
            }
          }
        }
      }
      if (!found) return null;
    }

    // BFS within a bounded 64x64 search window so we never swallow the entire sheet border!
    const MAX_SPAN = 48;
    const visited = new Uint8Array(W * H);
    const qx = [seedX];
    const qy = [seedY];
    visited[seedY * W + seedX] = 1;

    let minX = seedX, maxX = seedX, minY = seedY, maxY = seedY;
    let head = 0;
    while (head < qx.length && head < 4000) {
      const cx = qx[head];
      const cy = qy[head];
      head++;
      if (cx < minX) minX = cx;
      if (cx > maxX) maxX = cx;
      if (cy < minY) minY = cy;
      if (cy > maxY) maxY = cy;

      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (dx === 0 && dy === 0) continue;
          const nx = cx + dx;
          const ny = cy + dy;
          if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
          if (Math.abs(nx - seedX) > MAX_SPAN || Math.abs(ny - seedY) > MAX_SPAN) continue;
          const vIdx = ny * W + nx;
          if (visited[vIdx]) continue;
          if (!isBg(nx, ny)) {
            visited[vIdx] = 1;
            qx.push(nx);
            qy.push(ny);
          }
        }
      }
    }

    return extractRect(minX, minY, maxX - minX + 1, maxY - minY + 1);
  }

  function handleSheetClick(imgX, imgY, onChange) {
    if (!offCtx) return;
    const x = Math.max(0, Math.min(offscreen.width - 1, Math.floor(imgX)));
    const y = Math.max(0, Math.min(offscreen.height - 1, Math.floor(imgY)));

    if (mode === 'pickbg') {
      const px = offCtx.getImageData(x, y, 1, 1).data;
      bgColor = [px[0], px[1], px[2]];
      mode = 'auto';
      AudioFX.click();
      if (onChange) onChange('已設定透明背景色！而家可直接點擊精靈圖案切圖');
      return;
    }

    let extracted = null;
    if (mode === 'auto') {
      extracted = extractAutoComponent(x, y);
    } else {
      const cell = mode === 'grid16' ? 16 : mode === 'grid24' ? 24 : 32;
      const gx = Math.floor(x / cell) * cell;
      const gy = Math.floor(y / cell) * cell;
      extracted = extractRect(gx, gy, Math.min(cell, offscreen.width - gx), Math.min(cell, offscreen.height - gy));
    }

    if (extracted) {
      pickedFrames[activeSlot] = extracted;
      // Auto advance to slot 1 after picking slot 0!
      if (activeSlot === 0 && !pickedFrames[1]) activeSlot = 1;
      AudioFX.clean();
      if (onChange) onChange(`已擷取影格 ${activeSlot === 0 ? 1 : 2}！`);
    } else {
      AudioFX.error();
      if (onChange) onChange('點唔中精靈圖案，試下放大或者用吸管重新揀背景色～');
    }
  }

  function renderSheetTo(canvasEl) {
    if (!img || !canvasEl) return;
    canvasEl.width = img.width * zoom;
    canvasEl.height = img.height * zoom;
    const g = canvasEl.getContext('2d');
    g.imageSmoothingEnabled = false;
    g.clearRect(0, 0, canvasEl.width, canvasEl.height);
    g.drawImage(img, 0, 0, canvasEl.width, canvasEl.height);

    // Optional grid overlay
    if (mode.startsWith('grid')) {
      const cell = (mode === 'grid16' ? 16 : mode === 'grid24' ? 24 : 32) * zoom;
      g.strokeStyle = 'rgba(255, 235, 59, 0.45)';
      g.lineWidth = 1;
      for (let x = 0; x <= canvasEl.width; x += cell) {
        g.beginPath(); g.moveTo(x, 0); g.lineTo(x, canvasEl.height); g.stroke();
      }
      for (let y = 0; y <= canvasEl.height; y += cell) {
        g.beginPath(); g.moveTo(0, y); g.lineTo(canvasEl.width, y); g.stroke();
      }
    }
  }

  function startPreviewLoop(previewCanvas, speciesId) {
    stopPreviewLoop();
    previewTimer = setInterval(() => {
      previewAnim = (previewAnim + 1) % 2;
      if (!previewCanvas) return;
      const g = previewCanvas.getContext('2d');
      g.imageSmoothingEnabled = false;
      g.clearRect(0, 0, previewCanvas.width, previewCanvas.height);
      const src = pickedFrames[previewAnim] || pickedFrames[0] || DigimonSpriteBank.getFrame(speciesId, previewAnim);
      if (src) {
        g.drawImage(src, 8, 8, previewCanvas.width - 16, previewCanvas.height - 16);
      }
    }, 360);
  }

  function stopPreviewLoop() {
    if (previewTimer) {
      clearInterval(previewTimer);
      previewTimer = null;
    }
  }

  function applyToSpecies(speciesId) {
    const f0 = pickedFrames[0];
    const f1 = pickedFrames[1] || f0;
    if (!f0) return false;
    DigimonSpriteBank.setCustomSprites(speciesId, [f0, f1]);
    AudioFX.evolve();
    return true;
  }

  return {
    loadFile,
    handleSheetClick,
    renderSheetTo,
    startPreviewLoop,
    stopPreviewLoop,
    applyToSpecies,
    getState: () => ({ hasImg: !!img, bgColor, tolerance, mode, zoom, activeSlot, pickedFrames }),
    setMode: m => { mode = m; },
    setZoom: z => { zoom = z; },
    setTolerance: t => { tolerance = t; },
    setActiveSlot: s => { activeSlot = s; }
  };
})();
