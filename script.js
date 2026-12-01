(() => {
  'use strict';

  const PALETTES = {
    gameboy: ['#0f380f', '#306230', '#8bac0f', '#9bbc0f'],
    sunset: ['#2b1d3a', '#71466f', '#d65d6b', '#f29e4c', '#f6d365', '#f4e9cd', '#6b8e87', '#344e5c'],
    cyber: ['#101226', '#292d68', '#5145a8', '#a93cff', '#ed4ba8', '#ff7456', '#33e1d0', '#e9ff70'],
    earth: ['#342b24', '#6d4934', '#a16b43', '#d6a76c', '#e5d6a5', '#76845b', '#455b45', '#9b9a79']
  };

  const BAYER4 = [
    [0, 8, 2, 10],
    [12, 4, 14, 6],
    [3, 11, 1, 9],
    [15, 7, 13, 5]
  ];

  const TOOL_INFO = {
    pencil: { name: 'Pencil', icon: '✎' },
    dither: { name: 'Dither Brush', icon: '▦' },
    fill: { name: 'Fill Bucket', icon: '▱' },
    eyedropper: { name: 'Eyedropper', icon: '⌕' },
    eraser: { name: 'Eraser', icon: '▰' }
  };

  const els = {
    canvas: document.getElementById('pixelCanvas'),
    previewOne: document.getElementById('previewOne'),
    previewFour: document.getElementById('previewFour'),
    gridSize: document.getElementById('gridSize'),
    gridLines: document.getElementById('gridLines'),
    symHorizontal: document.getElementById('symHorizontal'),
    symVertical: document.getElementById('symVertical'),
    ditherPattern: document.getElementById('ditherPattern'),
    ditherDensity: document.getElementById('ditherDensity'),
    densityOutput: document.getElementById('densityOutput'),
    paletteSelect: document.getElementById('paletteSelect'),
    paletteSwatches: document.getElementById('paletteSwatches'),
    primaryColor: document.getElementById('primaryColor'),
    secondaryColor: document.getElementById('secondaryColor'),
    primaryChip: document.getElementById('primaryChip'),
    secondaryChip: document.getElementById('secondaryChip'),
    primaryHex: document.getElementById('primaryHex'),
    secondaryHex: document.getElementById('secondaryHex'),
    activeColorSwatch: document.getElementById('activeColorSwatch'),
    activeColorValue: document.getElementById('activeColorValue'),
    activeToolIcon: document.getElementById('activeToolIcon'),
    activeToolName: document.getElementById('activeToolName'),
    undoBtn: document.getElementById('undoBtn'),
    redoBtn: document.getElementById('redoBtn'),
    clearBtn: document.getElementById('clearBtn'),
    exportBtn: document.getElementById('exportBtn'),
    exportSideBtn: document.getElementById('exportSideBtn'),
    cursorPosition: document.getElementById('cursorPosition'),
    dimensionLabel: document.getElementById('dimensionLabel'),
    previewSizeSmall: document.getElementById('previewSizeSmall')
  };

  const ctx = els.canvas.getContext('2d', { alpha: true });
  const previewOneCtx = els.previewOne.getContext('2d', { alpha: true });
  const previewFourCtx = els.previewFour.getContext('2d', { alpha: true });

  let size = 32;
  let pixels = Array(size * size).fill(null);
  let tool = 'pencil';
  let primary = '#9bbc0f';
  let secondary = '#0f380f';
  let activePalette = 'gameboy';
  let undoStack = [];
  let redoStack = [];
  let drawing = false;
  let lastPoint = null;
  let strokeChanged = false;
  let pointerId = null;
  const HISTORY_LIMIT = 60;

  function indexOf(x, y, n = size) {
    return y * n + x;
  }

  function clonePixels(source = pixels) {
    return source.slice();
  }

  function snapshot() {
    return { size, pixels: clonePixels() };
  }

  function samePixels(a, b) {
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i += 1) {
      if (a[i] !== b[i]) return false;
    }
    return true;
  }

  function saveHistory() {
    undoStack.push(snapshot());
    if (undoStack.length > HISTORY_LIMIT) undoStack.shift();
    redoStack = [];
    updateHistoryButtons();
  }

  function restoreSnapshot(entry) {
    size = entry.size;
    pixels = clonePixels(entry.pixels);
    els.gridSize.value = String(size);
    configureCanvases();
    renderAll();
    updateCanvasLabels();
  }

  function undo() {
    if (!undoStack.length) return;
    redoStack.push(snapshot());
    restoreSnapshot(undoStack.pop());
    updateHistoryButtons();
  }

  function redo() {
    if (!redoStack.length) return;
    undoStack.push(snapshot());
    restoreSnapshot(redoStack.pop());
    updateHistoryButtons();
  }

  function updateHistoryButtons() {
    els.undoBtn.disabled = undoStack.length === 0;
    els.redoBtn.disabled = redoStack.length === 0;
  }

  function updateCanvasLabels() {
    els.dimensionLabel.textContent = `${size} × ${size} PX`;
    els.previewSizeSmall.textContent = `${size}²`;
  }

  function configureCanvases() {
    els.canvas.width = size;
    els.canvas.height = size;
    els.previewOne.width = size;
    els.previewOne.height = size;
    els.previewFour.width = size * 4;
    els.previewFour.height = size * 4;
    ctx.imageSmoothingEnabled = false;
    previewOneCtx.imageSmoothingEnabled = false;
    previewFourCtx.imageSmoothingEnabled = false;
  }

  function drawPixelsOn(targetCtx, scale, withGrid = false) {
    const canvasSize = size * scale;
    targetCtx.clearRect(0, 0, canvasSize, canvasSize);
    for (let y = 0; y < size; y += 1) {
      for (let x = 0; x < size; x += 1) {
        const color = pixels[indexOf(x, y)];
        if (!color) continue;
        targetCtx.fillStyle = color;
        targetCtx.fillRect(x * scale, y * scale, scale, scale);
      }
    }
    if (withGrid) {
      targetCtx.save();
      targetCtx.strokeStyle = 'rgba(20, 28, 24, 0.28)';
      targetCtx.lineWidth = 0.045;
      targetCtx.beginPath();
      for (let i = 0; i <= size; i += 1) {
        const p = i;
        targetCtx.moveTo(p, 0);
        targetCtx.lineTo(p, size);
        targetCtx.moveTo(0, p);
        targetCtx.lineTo(size, p);
      }
      targetCtx.stroke();
      targetCtx.restore();
    }
  }

  function renderAll() {
    drawPixelsOn(ctx, 1, els.gridLines.checked);
    drawPixelsOn(previewOneCtx, 1, false);
    drawPixelsOn(previewFourCtx, 4, false);
  }

  function updatePrimaryUI() {
    primary = normalizeHex(primary);
    els.primaryColor.value = primary;
    els.primaryChip.style.background = primary;
    els.primaryHex.textContent = primary.toUpperCase();
    els.activeColorSwatch.style.background = primary;
    els.activeColorValue.textContent = primary.toUpperCase();
    updateSwatchSelection();
  }

  function updateSecondaryUI() {
    secondary = normalizeHex(secondary);
    els.secondaryColor.value = secondary;
    els.secondaryChip.style.background = secondary;
    els.secondaryHex.textContent = secondary.toUpperCase();
  }

  function normalizeHex(value) {
    const match = String(value).match(/^#?[0-9a-f]{6}$/i);
    return match ? (value.startsWith('#') ? value : `#${value}`).toLowerCase() : '#000000';
  }

  function updateSwatchSelection() {
    els.paletteSwatches.querySelectorAll('.palette-swatch').forEach((button) => {
      const selected = button.dataset.color.toLowerCase() === primary.toLowerCase();
      button.classList.toggle('is-selected', selected);
      button.setAttribute('aria-pressed', String(selected));
    });
  }

  function buildPalette(name) {
    activePalette = name;
    const colors = PALETTES[name] || PALETTES.gameboy;
    els.paletteSwatches.replaceChildren();
    colors.forEach((color, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'palette-swatch';
      button.dataset.color = color;
      button.style.background = color;
      button.title = `${color.toUpperCase()} · palette color ${index + 1}`;
      button.setAttribute('aria-label', `Set primary ink to ${color}`);
      button.addEventListener('click', () => {
        primary = color;
        updatePrimaryUI();
      });
      els.paletteSwatches.append(button);
    });
    if (!colors.includes(primary)) {
      primary = colors[colors.length - 1];
      updatePrimaryUI();
    } else {
      updateSwatchSelection();
    }
  }

  function setTool(nextTool) {
    if (!TOOL_INFO[nextTool]) return;
    tool = nextTool;
    document.querySelectorAll('.tool-button').forEach((button) => {
      const active = button.dataset.tool === tool;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', String(active));
    });
    els.activeToolIcon.textContent = TOOL_INFO[tool].icon;
    els.activeToolName.textContent = TOOL_INFO[tool].name;
    els.canvas.style.cursor = tool === 'eyedropper' ? 'copy' : tool === 'fill' ? 'cell' : 'crosshair';
  }

  function getSymmetricPoints(x, y) {
    const candidates = [[x, y]];
    if (els.symHorizontal.checked) candidates.push([size - 1 - x, y]);
    if (els.symVertical.checked) candidates.push([x, size - 1 - y]);
    if (els.symHorizontal.checked && els.symVertical.checked) {
      candidates.push([size - 1 - x, size - 1 - y]);
    }
    const seen = new Set();
    return candidates.filter(([px, py]) => {
      const key = `${px},${py}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }

  function ditherColorAt(x, y) {
    const density = Number(els.ditherDensity.value);
    if (els.ditherPattern.value === 'checker') {
      const checkerThreshold = [[0, 2], [3, 1]][y % 2][x % 2];
      return checkerThreshold < density * 4 / 100 ? primary : secondary;
    }
    const threshold = BAYER4[y % 4][x % 4];
    return threshold < density * 16 / 100 ? primary : secondary;
  }

  function colorForTool(x, y) {
    if (tool === 'eraser') return null;
    if (tool === 'dither') return ditherColorAt(x, y);
    return primary;
  }

  function paintAt(x, y) {
    let changed = false;
    getSymmetricPoints(x, y).forEach(([px, py]) => {
      const next = colorForTool(px, py);
      const index = indexOf(px, py);
      if (pixels[index] !== next) {
        pixels[index] = next;
        changed = true;
      }
    });
    if (changed) {
      strokeChanged = true;
      renderAll();
    }
  }

  function getCellFromPointer(event) {
    const rect = els.canvas.getBoundingClientRect();
    const x = Math.floor(((event.clientX - rect.left) / rect.width) * size);
    const y = Math.floor(((event.clientY - rect.top) / rect.height) * size);
    if (x < 0 || y < 0 || x >= size || y >= size) return null;
    return { x, y };
  }

  function drawLine(from, to) {
    let x0 = from.x;
    let y0 = from.y;
    const x1 = to.x;
    const y1 = to.y;
    const dx = Math.abs(x1 - x0);
    const sx = x0 < x1 ? 1 : -1;
    const dy = -Math.abs(y1 - y0);
    const sy = y0 < y1 ? 1 : -1;
    let error = dx + dy;
    while (true) {
      paintAt(x0, y0);
      if (x0 === x1 && y0 === y1) break;
      const twice = 2 * error;
      if (twice >= dy) { error += dy; x0 += sx; }
      if (twice <= dx) { error += dx; y0 += sy; }
    }
  }

  function pickColor(x, y) {
    const color = pixels[indexOf(x, y)];
    if (color) {
      primary = color;
      updatePrimaryUI();
    }
    setTool('pencil');
  }

  function floodFill(startX, startY) {
    const original = clonePixels();
    const nextPixels = clonePixels();
    const replacement = primary;
    const targetColor = original[indexOf(startX, startY)];
    if (targetColor === replacement) return false;

    const seeds = getSymmetricPoints(startX, startY);
    const visited = new Uint8Array(size * size);
    let changed = false;

    seeds.forEach(([sx, sy]) => {
      const seedIndex = indexOf(sx, sy);
      if (visited[seedIndex] || original[seedIndex] !== targetColor) return;
      const queue = [seedIndex];
      visited[seedIndex] = 1;
      let head = 0;
      while (head < queue.length) {
        const current = queue[head++];
        nextPixels[current] = replacement;
        changed = true;
        const x = current % size;
        const y = Math.floor(current / size);
        const neighbors = [];
        if (x > 0) neighbors.push(current - 1);
        if (x < size - 1) neighbors.push(current + 1);
        if (y > 0) neighbors.push(current - size);
        if (y < size - 1) neighbors.push(current + size);
        neighbors.forEach((neighbor) => {
          if (!visited[neighbor] && original[neighbor] === targetColor) {
            visited[neighbor] = 1;
            queue.push(neighbor);
          }
        });
      }
    });

    if (changed) {
      pixels = nextPixels;
      renderAll();
    }
    return changed;
  }

  function handlePointerDown(event) {
    if (event.button !== 0 && event.pointerType !== 'touch') return;
    const cell = getCellFromPointer(event);
    if (!cell) return;
    els.canvas.focus({ preventScroll: true });

    if (tool === 'eyedropper') {
      pickColor(cell.x, cell.y);
      return;
    }
    if (tool === 'fill') {
      const before = clonePixels();
      const changed = floodFill(cell.x, cell.y);
      if (changed) {
        undoStack.push({ size, pixels: before });
        if (undoStack.length > HISTORY_LIMIT) undoStack.shift();
        redoStack = [];
        updateHistoryButtons();
      }
      return;
    }

    saveHistory();
    drawing = true;
    pointerId = event.pointerId;
    strokeChanged = false;
    lastPoint = cell;
    paintAt(cell.x, cell.y);
    try { els.canvas.setPointerCapture(event.pointerId); } catch (_) { /* Pointer capture is optional. */ }
    event.preventDefault();
  }

  function handlePointerMove(event) {
    const cell = getCellFromPointer(event);
    if (cell) {
      els.cursorPosition.textContent = `X: ${String(cell.x).padStart(2, '0')}  Y: ${String(cell.y).padStart(2, '0')}`;
    } else {
      els.cursorPosition.textContent = 'X: --  Y: --';
    }
    if (!drawing || event.pointerId !== pointerId || !cell) return;
    if (lastPoint) drawLine(lastPoint, cell);
    lastPoint = cell;
    event.preventDefault();
  }

  function finishStroke(event) {
    if (!drawing || (event && pointerId !== null && event.pointerId !== pointerId)) return;
    drawing = false;
    lastPoint = null;
    pointerId = null;
    if (!strokeChanged && undoStack.length) undoStack.pop();
    strokeChanged = false;
    updateHistoryButtons();
  }

  function resizeGrid(newSize) {
    if (![16, 24, 32].includes(newSize) || newSize === size) return;
    saveHistory();
    const oldSize = size;
    const oldPixels = pixels;
    const next = Array(newSize * newSize).fill(null);
    const copyWidth = Math.min(oldSize, newSize);
    const copyHeight = Math.min(oldSize, newSize);
    const sourceOffset = Math.floor((oldSize - copyWidth) / 2);
    const targetOffset = Math.floor((newSize - copyWidth) / 2);
    for (let y = 0; y < copyHeight; y += 1) {
      for (let x = 0; x < copyWidth; x += 1) {
        next[indexOf(x + targetOffset, y + targetOffset, newSize)] = oldPixels[indexOf(x + sourceOffset, y + sourceOffset, oldSize)];
      }
    }
    size = newSize;
    pixels = next;
    configureCanvases();
    renderAll();
    updateCanvasLabels();
  }

  function clearCanvas() {
    if (!pixels.some(Boolean)) return;
    saveHistory();
    pixels = Array(size * size).fill(null);
    renderAll();
  }

  function setPixel(target, x, y, color) {
    if (x >= 0 && y >= 0 && x < 16 && y < 16) target[y * 16 + x] = color;
  }

  function makeTemplate(name) {
    const base = Array(16 * 16).fill(null);
    const c = {
      dark: '#25324A',
      light: '#F3E6C9',
      red: '#E85E63',
      yellow: '#F4D35E',
      green: '#61A66A',
      blue: '#62B6CB',
      white: '#FFFFFF',
      black: '#252A34'
    };

    if (name === 'heart') {
      const rows = [
        '................',
        '....RR....RR....',
        '...RRRR..RRRR...',
        '..RRRRRRRRRRRR..',
        '.RRRRRRRRRRRRRR.',
        '.RRRRRRRRRRRRRR.',
        '..RRRRRRRRRRRR..',
        '...RRRRRRRRRR...',
        '....RRRRRRRR....',
        '.....RRRRRR.....',
        '......RRRR......',
        '.......RR.......',
        '................',
        '................',
        '................',
        '................'
      ];
      rows.forEach((row, y) => [...row].forEach((char, x) => { if (char === 'R') setPixel(base, x, y, c.red); }));
    } else if (name === 'smile') {
      for (let y = 2; y <= 13; y += 1) {
        for (let x = 2; x <= 13; x += 1) {
          const distance = Math.hypot(x - 7.5, y - 7.5);
          if (distance <= 6) setPixel(base, x, y, c.dark);
          if (distance <= 5) setPixel(base, x, y, c.yellow);
        }
      }
      [[5, 6], [10, 6]].forEach(([x, y]) => setPixel(base, x, y, c.dark));
      [[4, 9], [5, 10], [6, 11], [7, 11], [8, 11], [9, 11], [10, 10], [11, 9]].forEach(([x, y]) => setPixel(base, x, y, c.dark));
    } else if (name === 'mushroom') {
      for (let y = 3; y <= 8; y += 1) {
        const half = Math.floor(Math.sqrt(Math.max(0, 36 - (y - 8) ** 2)));
        for (let x = 8 - half; x <= 8 + half; x += 1) setPixel(base, x, y, c.red);
      }
      for (let x = 4; x <= 12; x += 1) setPixel(base, x, 8, c.light);
      for (let y = 9; y <= 12; y += 1) for (let x = 6; x <= 10; x += 1) setPixel(base, x, y, c.light);
      [[5, 5], [8, 4], [11, 6], [7, 7]].forEach(([x, y]) => setPixel(base, x, y, c.white));
      [[6, 12], [10, 12]].forEach(([x, y]) => setPixel(base, x, y, c.dark));
    } else if (name === 'ship') {
      for (let y = 4; y <= 12; y += 1) {
        const half = y <= 8 ? y - 3 : 12 - y + 3;
        for (let x = 8 - half; x <= 8 + half; x += 1) setPixel(base, x, y, c.blue);
      }
      for (let y = 7; y <= 11; y += 1) for (let x = 7; x <= 9; x += 1) setPixel(base, x, y, c.light);
      for (let x = 4; x <= 5; x += 1) setPixel(base, x, 11, c.red);
      for (let x = 10; x <= 11; x += 1) setPixel(base, x, 11, c.red);
      [[8, 2], [8, 3], [3, 13], [4, 13], [11, 13], [12, 13]].forEach(([x, y]) => setPixel(base, x, y, c.yellow));
    }

    const next = Array(size * size).fill(null);
    for (let y = 0; y < size; y += 1) {
      for (let x = 0; x < size; x += 1) {
        const sourceX = Math.min(15, Math.floor(x * 16 / size));
        const sourceY = Math.min(15, Math.floor(y * 16 / size));
        next[indexOf(x, y)] = base[sourceY * 16 + sourceX];
      }
    }
    return next;
  }

  function loadTemplate(name) {
    const template = makeTemplate(name);
    saveHistory();
    pixels = template;
    renderAll();
  }

  function exportPNG() {
    const scaleOption = document.querySelector('input[name="exportScale"]:checked');
    const scale = scaleOption ? Number(scaleOption.value) : 8;
    const output = document.createElement('canvas');
    output.width = size * scale;
    output.height = size * scale;
    const outputCtx = output.getContext('2d', { alpha: true });
    outputCtx.imageSmoothingEnabled = false;
    for (let y = 0; y < size; y += 1) {
      for (let x = 0; x < size; x += 1) {
        const color = pixels[indexOf(x, y)];
        if (!color) continue;
        outputCtx.fillStyle = color;
        outputCtx.fillRect(x * scale, y * scale, scale, scale);
      }
    }
    const link = document.createElement('a');
    link.download = `pixel-sprite-${size}x${size}-${scale}x.png`;
    link.href = output.toDataURL('image/png');
    document.body.append(link);
    link.click();
    link.remove();
  }

  function updateDensityUI() {
    const value = Number(els.ditherDensity.value);
    els.densityOutput.textContent = `${value}%`;
    els.ditherDensity.style.setProperty('--range-fill', `${value}%`);
  }

  function handleKeyboard(event) {
    const target = event.target;
    const isTyping = target && (['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName) || target.isContentEditable);
    const modifier = event.ctrlKey || event.metaKey;
    if (modifier && event.key.toLowerCase() === 'z') {
      event.preventDefault();
      if (event.shiftKey) redo(); else undo();
      return;
    }
    if (modifier && event.key.toLowerCase() === 'y') {
      event.preventDefault();
      redo();
      return;
    }
    if (isTyping || modifier || event.altKey) return;
    const shortcuts = { b: 'pencil', d: 'dither', g: 'fill', i: 'eyedropper', e: 'eraser' };
    const nextTool = shortcuts[event.key.toLowerCase()];
    if (nextTool) setTool(nextTool);
  }

  document.querySelectorAll('.tool-button').forEach((button) => {
    button.addEventListener('click', () => setTool(button.dataset.tool));
  });

  document.querySelectorAll('.template-card').forEach((button) => {
    button.addEventListener('click', () => loadTemplate(button.dataset.template));
  });

  els.canvas.addEventListener('pointerdown', handlePointerDown);
  els.canvas.addEventListener('pointermove', handlePointerMove);
  els.canvas.addEventListener('pointerup', finishStroke);
  els.canvas.addEventListener('pointercancel', finishStroke);
  els.canvas.addEventListener('lostpointercapture', finishStroke);
  els.canvas.addEventListener('pointerleave', () => {
    if (!drawing) els.cursorPosition.textContent = 'X: --  Y: --';
  });

  els.gridSize.addEventListener('change', () => resizeGrid(Number(els.gridSize.value)));
  els.gridLines.addEventListener('change', renderAll);
  els.ditherDensity.addEventListener('input', updateDensityUI);
  els.ditherPattern.addEventListener('change', () => {});
  els.paletteSelect.addEventListener('change', () => buildPalette(els.paletteSelect.value));
  els.primaryColor.addEventListener('input', () => {
    primary = els.primaryColor.value.toLowerCase();
    updatePrimaryUI();
  });
  els.secondaryColor.addEventListener('input', () => {
    secondary = els.secondaryColor.value.toLowerCase();
    updateSecondaryUI();
  });
  els.undoBtn.addEventListener('click', undo);
  els.redoBtn.addEventListener('click', redo);
  els.clearBtn.addEventListener('click', clearCanvas);
  els.exportBtn.addEventListener('click', exportPNG);
  els.exportSideBtn.addEventListener('click', exportPNG);
  document.addEventListener('keydown', handleKeyboard);

  buildPalette(activePalette);
  updatePrimaryUI();
  updateSecondaryUI();
  updateDensityUI();
  configureCanvases();
  updateCanvasLabels();
  setTool('pencil');
  renderAll();
  updateHistoryButtons();
})();
