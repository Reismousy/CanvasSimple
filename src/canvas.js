export function initializeCanvas() {
  const canvas = document.querySelector('#drawing-canvas');
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const container = document.querySelector('.canvas-container');
  const eraserCursor = document.createElement('div');

  let zoom = 1;
  let viewX = 0;
  let viewY = 0;
  let currentColor = '#222222';
  let backgroundColor = '#fafafa';
  let gridVisible = true;
  let pendingTextPoint = null;
  let brushSize = 5;
  let selectedTool = 'pencil';
  let isDrawing = false;
  let isPanning = false;
  let isMovingSelection = false;
  let isResizingSelection = false;
  let resizeState = null;
  let startPoint = null;
  let currentPoint = null;
  let currentPath = [];
  let panStart = null;
  let moveStart = null;
  let cursorX = 0;
  let cursorY = 0;
  let cursorInside = false;
  let objects = [];
  let selectedIndex = -1;
  let clipboardObject = null;
  let history = [];
  let historyIndex = -1;
  let autosaveTimer = null;

  const STORAGE_KEY = 'canvassimple-project-v3';
  const MAX_HISTORY = 60;
  const minZoom = 0.1;
  const maxZoom = 8;
  const imageCache = new Map();

  eraserCursor.className = 'eraser-cursor';
  container.appendChild(eraserCursor);

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function getImage(src) {
    if (!src) return null;
    if (!imageCache.has(src)) {
      const image = new Image();
      image.onload = render;
      image.src = src;
      imageCache.set(src, image);
    }
    return imageCache.get(src);
  }

  function screenToWorld(x, y) {
    return { x: (x - viewX) / zoom, y: (y - viewY) / zoom };
  }

  function getScreenPosition(event) {
    const rect = canvas.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }

  function objectBounds(object) {
    if (object.type === 'text') {
      ctx.save();
      ctx.font = `${object.italic ? 'italic ' : ''}${object.bold ? 'bold ' : ''}${object.size || 28}px Arial`;
      const lines = String(object.text || '').split('\n');
      const width = Math.max(0, ...lines.map(line => ctx.measureText(line).width));
      ctx.restore();
      return { x: object.x, y: object.y - (object.size || 28), width, height: Math.max(1, lines.length) * (object.size || 28) * 1.25 };
    }
    if (object.type === 'image') {
      return { x: object.x, y: object.y, width: object.width, height: object.height };
    }

    if (object.type === 'path' || object.type === 'eraser') {
      const xs = object.points.map(point => point.x);
      const ys = object.points.map(point => point.y);
      const pad = (object.size || 1) / 2 + 3;
      const minX = Math.min(...xs) - pad;
      const minY = Math.min(...ys) - pad;
      return {
        x: minX,
        y: minY,
        width: Math.max(...xs) - Math.min(...xs) + pad * 2,
        height: Math.max(...ys) - Math.min(...ys) + pad * 2
      };
    }

    const minX = Math.min(object.start.x, object.end.x);
    const minY = Math.min(object.start.y, object.end.y);
    return {
      x: minX - (object.size || 1),
      y: minY - (object.size || 1),
      width: Math.abs(object.end.x - object.start.x) + (object.size || 1) * 2,
      height: Math.abs(object.end.y - object.start.y) + (object.size || 1) * 2
    };
  }

  function hitTest(point) {
    for (let i = objects.length - 1; i >= 0; i--) {
      const bounds = objectBounds(objects[i]);
      if (
        point.x >= bounds.x && point.x <= bounds.x + bounds.width &&
        point.y >= bounds.y && point.y <= bounds.y + bounds.height
      ) return i;
    }
    return -1;
  }

  function drawObject(object) {
    ctx.save();

    if (object.type === 'image') {
      const image = getImage(object.src);
      if (image?.complete && image.naturalWidth) {
        ctx.drawImage(image, object.x, object.y, object.width, object.height);
      }
      ctx.restore();
      return;
    }

    if (object.type === 'eraser') ctx.globalCompositeOperation = 'destination-out';

    if (object.type === 'text') {
      ctx.fillStyle = object.color || '#222222';
      ctx.font = `${object.italic ? 'italic ' : ''}${object.bold ? 'bold ' : ''}${object.size || 28}px Arial`;
      ctx.textBaseline = 'alphabetic';
      String(object.text || '').split('\n').forEach((line, index) => ctx.fillText(line, object.x, object.y + index * (object.size || 28) * 1.25));
      ctx.restore();
      return;
    }

    ctx.lineWidth = object.size || 1;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = object.type === 'eraser' ? '#000000' : object.color;
    ctx.fillStyle = object.color || '#000000';

    if (object.type === 'path' || object.type === 'eraser') {
      if (object.points?.length) {
        ctx.beginPath();
        ctx.moveTo(object.points[0].x, object.points[0].y);
        object.points.slice(1).forEach(point => ctx.lineTo(point.x, point.y));
        if (object.points.length === 1) {
          ctx.lineTo(object.points[0].x + 0.01, object.points[0].y + 0.01);
        }
        ctx.stroke();
      }
    } else if (object.type === 'line') {
      ctx.beginPath();
      ctx.moveTo(object.start.x, object.start.y);
      ctx.lineTo(object.end.x, object.end.y);
      ctx.stroke();
    } else if (object.type === 'rectangle') {
      ctx.strokeRect(
        object.start.x, object.start.y,
        object.end.x - object.start.x, object.end.y - object.start.y
      );
    } else if (object.type === 'circle') {
      const width = object.end.x - object.start.x;
      const height = object.end.y - object.start.y;
      ctx.beginPath();
      ctx.ellipse(
        object.start.x + width / 2,
        object.start.y + height / 2,
        Math.abs(width / 2),
        Math.abs(height / 2),
        0, 0, Math.PI * 2
      );
      ctx.stroke();
    }

    ctx.restore();
  }

  function getResizeHandles(bounds) {
    const x = bounds.x, y = bounds.y, r = bounds.x + bounds.width, b = bounds.y + bounds.height;
    const cx = (x + r) / 2, cy = (y + b) / 2;
    return [
      { id: 'nw', x, y }, { id: 'n', x: cx, y }, { id: 'ne', x: r, y },
      { id: 'e', x: r, y: cy }, { id: 'se', x: r, y: b },
      { id: 's', x: cx, y: b }, { id: 'sw', x, y: b }, { id: 'w', x, y: cy }
    ];
  }

  function handleAt(point, bounds) {
    const tolerance = 9 / zoom;
    return getResizeHandles(bounds).find(handle =>
      Math.abs(point.x - handle.x) <= tolerance && Math.abs(point.y - handle.y) <= tolerance
    )?.id || null;
  }

  function drawSelection() {
    if (selectedIndex < 0 || !objects[selectedIndex]) return;
    const bounds = objectBounds(objects[selectedIndex]);
    ctx.save();
    ctx.strokeStyle = '#2878e5';
    ctx.lineWidth = 1 / zoom;
    ctx.setLineDash([6 / zoom, 4 / zoom]);
    ctx.strokeRect(bounds.x, bounds.y, bounds.width, bounds.height);
    ctx.setLineDash([]);
    const handleSize = 8 / zoom;
    getResizeHandles(bounds).forEach(handle => {
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#2878e5';
      ctx.lineWidth = 1.5 / zoom;
      ctx.fillRect(handle.x - handleSize / 2, handle.y - handleSize / 2, handleSize, handleSize);
      ctx.strokeRect(handle.x - handleSize / 2, handle.y - handleSize / 2, handleSize, handleSize);
    });
    ctx.restore();
  }

  function resizeObjectFromOriginal(original, startBounds, handle, point, keepRatio) {
    const right = startBounds.x + startBounds.width;
    const bottom = startBounds.y + startBounds.height;
    let left = startBounds.x, top = startBounds.y, newRight = right, newBottom = bottom;
    if (handle.includes('w')) left = point.x;
    if (handle.includes('e')) newRight = point.x;
    if (handle.includes('n')) top = point.y;
    if (handle.includes('s')) newBottom = point.y;

    if (keepRatio && startBounds.width > 0 && startBounds.height > 0) {
      const fixedX = handle.includes('w') ? right : handle.includes('e') ? left : (left + newRight) / 2;
      const fixedY = handle.includes('n') ? bottom : handle.includes('s') ? top : (top + newBottom) / 2;
      let w = Math.abs(newRight - left), h = Math.abs(newBottom - top);
      const ratio = startBounds.width / startBounds.height;
      if (w / Math.max(h, 0.0001) > ratio) h = w / ratio; else w = h * ratio;
      if (handle.includes('w')) left = fixedX - w;
      else if (handle.includes('e')) newRight = fixedX + w;
      else { left = fixedX - w / 2; newRight = fixedX + w / 2; }
      if (handle.includes('n')) top = fixedY - h;
      else if (handle.includes('s')) newBottom = fixedY + h;
      else { top = fixedY - h / 2; newBottom = fixedY + h / 2; }
    }

    const minX = Math.min(left, newRight), minY = Math.min(top, newBottom);
    const width = Math.max(2, Math.abs(newRight - left));
    const height = Math.max(2, Math.abs(newBottom - top));
    const sx = width / Math.max(startBounds.width, 0.001);
    const sy = height / Math.max(startBounds.height, 0.001);
    const mapX = x => minX + (x - startBounds.x) * sx;
    const mapY = y => minY + (y - startBounds.y) * sy;
    const result = clone(original);

    if (result.type === 'image') {
      result.x = minX; result.y = minY; result.width = width; result.height = height;
    } else if (result.type === 'path' || result.type === 'eraser') {
      result.points = result.points.map(p => ({ x: mapX(p.x), y: mapY(p.y) }));
      result.size = Math.max(1, result.size * Math.sqrt(sx * sy));
    } else if (result.type === 'text') {
      result.x = mapX(original.x);
      result.y = mapY(original.y);
      result.size = Math.max(4, original.size * sy);
    } else {
      result.start = { x: mapX(original.start.x), y: mapY(original.start.y) };
      result.end = { x: mapX(original.end.x), y: mapY(original.end.y) };
      result.size = Math.max(1, original.size * Math.sqrt(sx * sy));
    }
    return result;
  }

  function updateGrid() {
    container.style.backgroundSize = `${24 * zoom}px ${24 * zoom}px`;
    container.style.backgroundPosition = `${viewX}px ${viewY}px`;
    container.classList.toggle('grid-hidden', !gridVisible);
  }

  function updateZoomDisplay() {
    const label = document.querySelector('#zoom-level');
    if (label) label.textContent = `${Math.round(zoom * 100)}%`;
  }

  function updateEraserCursor() {
    if (selectedTool !== 'eraser' || !cursorInside) {
      eraserCursor.style.display = 'none';
      canvas.style.cursor = selectedTool === 'select' ? 'default' : 'crosshair';
      return;
    }
    const diameter = brushSize * 3 * zoom;
    eraserCursor.style.display = 'block';
    eraserCursor.style.width = `${diameter}px`;
    eraserCursor.style.height = `${diameter}px`;
    eraserCursor.style.left = `${cursorX}px`;
    eraserCursor.style.top = `${cursorY}px`;
    canvas.style.cursor = 'none';
  }

  function render() {
    const pixelRatio = window.devicePixelRatio || 1;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = backgroundColor;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(
      pixelRatio * zoom, 0, 0, pixelRatio * zoom,
      pixelRatio * viewX, pixelRatio * viewY
    );

    objects.forEach(drawObject);

    if (isDrawing && currentPoint) {
      if (selectedTool === 'pencil' || selectedTool === 'eraser') {
        drawObject({
          type: selectedTool === 'eraser' ? 'eraser' : 'path',
          points: currentPath,
          color: currentColor,
          size: selectedTool === 'eraser' ? brushSize * 3 : brushSize
        });
      } else {
        drawObject({
          type: selectedTool,
          start: startPoint,
          end: currentPoint,
          color: currentColor,
          size: brushSize
        });
      }
    }

    drawSelection();
    updateZoomDisplay();
    updateGrid();
    updateEraserCursor();
  }

  function scheduleAutosave() {
    clearTimeout(autosaveTimer);
    autosaveTimer = setTimeout(() => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({
          version: 3,
          objects,
          view: { zoom, viewX, viewY },
          backgroundColor,
          gridVisible,
          savedAt: new Date().toISOString()
        }));
        window.dispatchEvent(new Event('canvas-autosaved'));
      } catch (error) {
        console.warn('Canvas autosave failed:', error);
      }
    }, 350);
  }

  function saveHistory() {
    history = history.slice(0, historyIndex + 1);
    history.push(clone(objects));
    if (history.length > MAX_HISTORY) history.shift();
    historyIndex = history.length - 1;
    scheduleAutosave();
    window.dispatchEvent(new Event('canvas-changed'));
  }

  function restoreHistory(index) {
    if (index < 0 || index >= history.length) return;
    historyIndex = index;
    objects = clone(history[historyIndex]);
    selectedIndex = -1;
    render();
    scheduleAutosave();
    window.dispatchEvent(new Event('canvas-changed'));
  }

  function undo() {
    if (historyIndex > 0) restoreHistory(historyIndex - 1);
  }

  function redo() {
    if (historyIndex < history.length - 1) restoreHistory(historyIndex + 1);
  }

  function resizeCanvas() {
    const rect = canvas.getBoundingClientRect();
    const pixelRatio = window.devicePixelRatio || 1;
    canvas.width = Math.max(1, Math.round(rect.width * pixelRatio));
    canvas.height = Math.max(1, Math.round(rect.height * pixelRatio));
    render();
  }

  function changeZoom(amount, screenX, screenY) {
    const oldZoom = zoom;
    zoom = Math.min(maxZoom, Math.max(minZoom, zoom * amount));
    const ratio = zoom / oldZoom;
    viewX = screenX - (screenX - viewX) * ratio;
    viewY = screenY - (screenY - viewY) * ratio;
    render();
  }

  function zoomAtCenter(amount) {
    const rect = canvas.getBoundingClientRect();
    changeZoom(amount, rect.width / 2, rect.height / 2);
  }

  function resetZoom() {
    zoom = 1;
    viewX = 0;
    viewY = 0;
    render();
  }

  function fitDrawing() {
    if (!objects.length) { resetZoom(); return; }
    const bounds = objects.map(objectBounds);
    const minX = Math.min(...bounds.map(item => item.x));
    const minY = Math.min(...bounds.map(item => item.y));
    const maxX = Math.max(...bounds.map(item => item.x + item.width));
    const maxY = Math.max(...bounds.map(item => item.y + item.height));
    const rect = canvas.getBoundingClientRect();
    const padding = 70;
    const width = Math.max(1, maxX - minX);
    const height = Math.max(1, maxY - minY);
    zoom = Math.min(maxZoom, Math.max(minZoom, Math.min((rect.width - padding * 2) / width, (rect.height - padding * 2) / height)));
    viewX = (rect.width - width * zoom) / 2 - minX * zoom;
    viewY = (rect.height - height * zoom) / 2 - minY * zoom;
    render();
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function saveImage() {
    canvas.toBlob(blob => {
      if (blob) downloadBlob(blob, 'my-canvas.png');
    }, 'image/png');
  }

  function saveProject() {
    const project = {
      app: 'CanvasSimple',
      version: 3,
      objects,
      backgroundColor,
      gridVisible,
      view: { zoom, viewX, viewY },
      savedAt: new Date().toISOString()
    };
    downloadBlob(
      new Blob([JSON.stringify(project, null, 2)], { type: 'application/json' }),
      'my-canvas-project.json'
    );
  }

  function openProject(file) {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const project = JSON.parse(reader.result);
        if (!project || !Array.isArray(project.objects)) {
          throw new Error('Invalid project file');
        }
        objects = project.objects;
        backgroundColor = project.backgroundColor || '#fafafa';
        gridVisible = project.gridVisible !== false;
        document.querySelector('#background-picker').value = backgroundColor;
        document.querySelector('#grid-toggle').checked = gridVisible;
        zoom = Math.min(maxZoom, Math.max(minZoom, project.view?.zoom || 1));
        viewX = Number(project.view?.viewX || 0);
        viewY = Number(project.view?.viewY || 0);
        selectedIndex = -1;
        history = [];
        historyIndex = -1;
        saveHistory();
        render();
      } catch {
        alert('Could not open this project file. The file may be invalid.');
      }
    };
    reader.readAsText(file);
  }

  function openImage(file) {
    const reader = new FileReader();
    reader.onload = () => {
      const image = new Image();
      image.onload = () => {
        const rect = canvas.getBoundingClientRect();
        const worldWidth = rect.width / zoom;
        const worldHeight = rect.height / zoom;
        const scale = Math.min(worldWidth / image.width, worldHeight / image.height, 1);
        const width = image.width * scale;
        const height = image.height * scale;
        const src = reader.result;
        objects = [{
          type: 'image',
          src,
          x: -viewX / zoom + (worldWidth - width) / 2,
          y: -viewY / zoom + (worldHeight - height) / 2,
          width,
          height
        }];
        imageCache.set(src, image);
        history = [];
        historyIndex = -1;
        selectedIndex = -1;
        saveHistory();
        render();
      };
      image.src = reader.result;
    };
    reader.readAsDataURL(file);
  }

  function hexToRgb(hex) {
    return {
      r: parseInt(hex.slice(1, 3), 16),
      g: parseInt(hex.slice(3, 5), 16),
      b: parseInt(hex.slice(5, 7), 16)
    };
  }

  function fillArea(screenX, screenY) {
    render();
    const pixelRatio = window.devicePixelRatio || 1;
    const x = Math.floor(screenX * pixelRatio);
    const y = Math.floor(screenY * pixelRatio);
    if (x < 0 || y < 0 || x >= canvas.width || y >= canvas.height) return;

    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const pixels = imageData.data;
    const width = canvas.width;
    const height = canvas.height;
    const start = (y * width + x) * 4;
    const target = [pixels[start], pixels[start + 1], pixels[start + 2], pixels[start + 3]];
    const fill = hexToRgb(currentColor);
    if (
      target[0] === fill.r && target[1] === fill.g &&
      target[2] === fill.b && target[3] === 255
    ) return;

    const visited = new Uint8Array(width * height);
    const stack = [y * width + x];
    while (stack.length) {
      const pixel = stack.pop();
      if (visited[pixel]) continue;
      visited[pixel] = 1;
      const px = pixel % width;
      const py = Math.floor(pixel / width);
      const index = pixel * 4;
      const matches =
        Math.abs(pixels[index] - target[0]) <= 24 &&
        Math.abs(pixels[index + 1] - target[1]) <= 24 &&
        Math.abs(pixels[index + 2] - target[2]) <= 24 &&
        Math.abs(pixels[index + 3] - target[3]) <= 24;
      if (!matches) continue;
      pixels[index] = fill.r;
      pixels[index + 1] = fill.g;
      pixels[index + 2] = fill.b;
      pixels[index + 3] = 255;
      if (px > 0) stack.push(pixel - 1);
      if (px < width - 1) stack.push(pixel + 1);
      if (py > 0) stack.push(pixel - width);
      if (py < height - 1) stack.push(pixel + width);
    }

    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = width;
    tempCanvas.height = height;
    tempCanvas.getContext('2d').putImageData(imageData, 0, 0);
    const src = tempCanvas.toDataURL('image/png');
    objects.push({
      type: 'image',
      src,
      x: -viewX / zoom,
      y: -viewY / zoom,
      width: canvas.width / pixelRatio / zoom,
      height: canvas.height / pixelRatio / zoom
    });
    saveHistory();
    render();
  }

  function pickColor(screenX, screenY) {
    render();
    const pixelRatio = window.devicePixelRatio || 1;
    const x = Math.floor(screenX * pixelRatio);
    const y = Math.floor(screenY * pixelRatio);
    if (x < 0 || y < 0 || x >= canvas.width || y >= canvas.height) return;
    const pixel = ctx.getImageData(x, y, 1, 1).data;
    if (pixel[3] === 0) return;
    currentColor = '#' + [pixel[0], pixel[1], pixel[2]]
      .map(value => value.toString(16).padStart(2, '0')).join('');
    document.querySelector('#color-picker').value = currentColor;
    document.querySelector('#color-value').textContent = currentColor.toUpperCase();
    selectTool('pencil');
  }

  function selectTool(tool) {
    selectedTool = tool;
    updateEraserCursor();
  }

  function moveObject(object, dx, dy) {
    if (object.type === 'text') {
      object.x += dx;
      object.y += dy;
    } else if (object.type === 'image') {
      object.x += dx;
      object.y += dy;
    } else if (object.type === 'path' || object.type === 'eraser') {
      object.points.forEach(point => {
        point.x += dx;
        point.y += dy;
      });
    } else {
      object.start.x += dx;
      object.start.y += dy;
      object.end.x += dx;
      object.end.y += dy;
    }
  }

  function copySelected() {
    if (selectedIndex < 0 || !objects[selectedIndex]) return;
    clipboardObject = clone(objects[selectedIndex]);
  }

  function paste() {
    if (!clipboardObject) return;
    const pasted = clone(clipboardObject);
    moveObject(pasted, 20, 20);
    objects.push(pasted);
    selectedIndex = objects.length - 1;
    saveHistory();
    render();
  }

  function deleteSelected() {
    if (selectedIndex < 0) return;
    objects.splice(selectedIndex, 1);
    selectedIndex = -1;
    saveHistory();
    render();
  }

  function clearCanvas() {
    // Avoid creating an unnecessary history entry when the canvas is already empty.
    if (objects.length === 0 && !isDrawing) return;

    objects = [];
    selectedIndex = -1;
    clipboardObject = null;

    // Stop any in-progress interaction so it cannot reappear after clearing.
    isDrawing = false;
    isMovingSelection = false;
    isResizingSelection = false;
    resizeState = null;
    startPoint = null;
    currentPoint = null;
    currentPath = [];
    moveStart = null;
    pendingTextPoint = null;

    saveHistory();
    render();
  }

  function deselect() {
    selectedIndex = -1;
    render();
  }

  document.querySelectorAll('.tool-button').forEach(button => {
    button.addEventListener('click', () => selectTool(button.dataset.tool));
  });

  canvas.addEventListener('mouseenter', event => {
    cursorInside = true;
    const point = getScreenPosition(event);
    cursorX = point.x;
    cursorY = point.y;
    updateEraserCursor();
  });

  canvas.addEventListener('mousemove', event => {
    const screen = getScreenPosition(event);
    cursorX = screen.x;
    cursorY = screen.y;
    cursorInside = true;

    if (isPanning) {
      viewX = event.clientX - panStart.x;
      viewY = event.clientY - panStart.y;
      render();
      return;
    }

    const point = screenToWorld(screen.x, screen.y);

    if (isResizingSelection && selectedIndex >= 0 && resizeState) {
      objects[selectedIndex] = resizeObjectFromOriginal(resizeState.original, resizeState.bounds, resizeState.handle, point, event.shiftKey);
      render();
      return;
    }

    if (isMovingSelection && selectedIndex >= 0) {
      const dx = point.x - moveStart.x;
      const dy = point.y - moveStart.y;
      moveObject(objects[selectedIndex], dx, dy);
      moveStart = point;
      render();
      return;
    }

    if (!isDrawing) {
      updateEraserCursor();
      return;
    }

    currentPoint = point;
    if (selectedTool === 'pencil' || selectedTool === 'eraser') currentPath.push(point);
    render();
  });

  canvas.addEventListener('mouseleave', () => {
    cursorInside = false;
    updateEraserCursor();
  });

  canvas.addEventListener('mousedown', event => {
    const screen = getScreenPosition(event);

    if (event.button === 2) {
      isPanning = true;
      panStart = { x: event.clientX - viewX, y: event.clientY - viewY };
      canvas.style.cursor = 'grabbing';
      return;
    }
    if (event.button !== 0) return;

    const point = screenToWorld(screen.x, screen.y);
    cursorX = screen.x;
    cursorY = screen.y;
    cursorInside = true;

    if (selectedTool === 'select') {
      if (selectedIndex >= 0 && objects[selectedIndex]) {
        const bounds = objectBounds(objects[selectedIndex]);
        const handle = handleAt(point, bounds);
        if (handle) {
          isResizingSelection = true;
          resizeState = { original: clone(objects[selectedIndex]), bounds, handle };
          render();
          return;
        }
      }
      selectedIndex = hitTest(point);
      if (selectedIndex >= 0) {
        isMovingSelection = true;
        moveStart = point;
      }
      render();
      return;
    }
    if (selectedTool === 'text') {
      pendingTextPoint = point;
      window.dispatchEvent(new Event('canvas-text-request'));
      return;
    }
    if (selectedTool === 'picker') {
      pickColor(screen.x, screen.y);
      return;
    }
    if (selectedTool === 'fill') {
      fillArea(screen.x, screen.y);
      return;
    }

    isDrawing = true;
    startPoint = point;
    currentPoint = point;
    currentPath = [point];
    render();
  });

  window.addEventListener('mouseup', () => {
    if (isPanning) {
      isPanning = false;
      updateEraserCursor();
    }

    if (isResizingSelection) {
      isResizingSelection = false;
      resizeState = null;
      saveHistory();
      render();
      return;
    }

    if (isMovingSelection) {
      isMovingSelection = false;
      moveStart = null;
      saveHistory();
      render();
      return;
    }

    if (!isDrawing) return;
    isDrawing = false;

    if (selectedTool === 'pencil') {
      objects.push({ type: 'path', points: [...currentPath], color: currentColor, size: brushSize });
      saveHistory();
    } else if (selectedTool === 'eraser') {
      objects.push({ type: 'eraser', points: [...currentPath], size: brushSize * 3 });
      saveHistory();
    } else {
      objects.push({
        type: selectedTool,
        start: startPoint,
        end: currentPoint,
        color: currentColor,
        size: brushSize
      });
      saveHistory();
    }

    startPoint = null;
    currentPoint = null;
    currentPath = [];
    render();
  });

  canvas.addEventListener('wheel', event => {
    event.preventDefault();
    const screen = getScreenPosition(event);
    changeZoom(event.deltaY < 0 ? 1.1 : 0.9, screen.x, screen.y);
  }, { passive: false });

  canvas.addEventListener('contextmenu', event => event.preventDefault());

  document.querySelector('#color-picker').addEventListener('input', event => {
    currentColor = event.target.value;
  });

  document.querySelector('#brush-size').addEventListener('input', event => {
    brushSize = Number(event.target.value);
    render();
  });

  window.addEventListener('resize', resizeCanvas);

  // Restore the last locally autosaved project, if one exists.
  try {
    const saved = localStorage.getItem(STORAGE_KEY) || localStorage.getItem('canvas-app-project-v2');
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed.objects)) objects = parsed.objects;
      backgroundColor = parsed.backgroundColor || '#fafafa';
      gridVisible = parsed.gridVisible !== false;
      const bgPicker = document.querySelector('#background-picker');
      const gridToggle = document.querySelector('#grid-toggle');
      if (bgPicker) bgPicker.value = backgroundColor;
      if (gridToggle) gridToggle.checked = gridVisible;
    }
  } catch (error) {
    console.warn('Could not restore autosaved canvas:', error);
  }

  resizeCanvas();
  saveHistory();

  return {
    undo,
    redo,
    saveImage,
    saveProject,
    openImage,
    openProject,
    zoomAtCenter,
    resetZoom,
    copySelected,
    paste,
    deleteSelected,
    clearCanvas,
    deselect,
    setColor(color) { currentColor = color; },
    setBackground(color) { backgroundColor = color; render(); scheduleAutosave(); },
    setGridVisible(visible) { gridVisible = visible; render(); scheduleAutosave(); },
    fitDrawing,
    addText(text, options = {}) {
      if (!pendingTextPoint || !text) return;
      objects.push({ type: 'text', text, x: pendingTextPoint.x, y: pendingTextPoint.y, color: currentColor, size: options.size || 28, bold: Boolean(options.bold), italic: Boolean(options.italic) });
      pendingTextPoint = null;
      selectedIndex = objects.length - 1;
      saveHistory();
      render();
    },
    cancelText() { pendingTextPoint = null; }
  };
}
