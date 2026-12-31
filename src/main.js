import './style.css';
import { initializeCanvas } from './canvas.js';

const app = document.querySelector('#app');

app.innerHTML = `
  <div class="app-container">
    <header class="topbar">
      <div class="app-title">
        <span class="logo">C</span>
        <span>CanvasSimple</span>
      </div>
      <div class="topbar-actions">
        <button class="file-button" id="undo-button" title="Ctrl+Z">↶ Undo</button>
        <button class="file-button" id="redo-button" title="Ctrl+Y">↷ Redo</button>
        <button class="file-button" id="open-image-button">Open image</button>
        <button class="file-button" id="open-project-button">Open project</button>
        <button class="file-button" id="save-project-button">Save project</button>
        <button class="file-button save-button" id="save-button">Export PNG</button>
        <button class="file-button" id="clear-canvas-button" title="Clear the entire canvas">Clear Canvas</button>
        <input type="file" id="image-input" accept="image/png,image/jpeg,image/webp" hidden />
        <input type="file" id="project-input" accept=".json,application/json" hidden />
      </div>
    </header>

    <main class="workspace">
      <aside class="toolbar">
        <div class="tool-section">
          <span class="section-label">TOOLS</span>
          <button class="tool-button active" data-tool="pencil"><span class="tool-icon">✎</span><span>Pencil</span></button>
          <button class="tool-button" data-tool="eraser"><span class="tool-icon">⌫</span><span>Eraser</span></button>
          <button class="tool-button" data-tool="select"><span class="tool-icon">▣</span><span>Select</span></button>
          <button class="tool-button" data-tool="fill"><span class="tool-icon">▨</span><span>Fill</span></button>
          <button class="tool-button" data-tool="rectangle"><span class="tool-icon">□</span><span>Rectangle</span></button>
          <button class="tool-button" data-tool="circle"><span class="tool-icon">○</span><span>Circle</span></button>
          <button class="tool-button" data-tool="line"><span class="tool-icon">╱</span><span>Line</span></button>
          <button class="tool-button" data-tool="picker"><span class="tool-icon">◉</span><span>Color picker</span></button>
          <button class="tool-button" data-tool="text"><span class="tool-icon">T</span><span>Text</span></button>
        </div>

        <div class="tool-section settings-section">
          <span class="section-label">COLOR</span>
          <div class="color-control">
            <input type="color" id="color-picker" value="#222222" aria-label="Drawing color" />
            <span id="color-value">#222222</span>
          </div>
          <div class="palette-heading"><span class="section-label">PALETTE</span><button class="palette-add" id="add-color-button" title="Add current color">+</button></div>
          <div class="color-palette" id="color-palette"></div>
          <span class="section-label thickness-label">THICKNESS</span>
          <div class="thickness-control">
            <input type="range" id="brush-size" min="1" max="50" value="5" />
            <span id="brush-size-value">5 px</span>
          </div>
          <div class="selection-actions">
            <button class="file-button" id="copy-button">Copy</button>
            <button class="file-button" id="paste-button">Paste</button>
            <button class="file-button" id="delete-button">Delete</button>
          </div>
        </div>

        <div class="tool-section canvas-settings">
          <span class="section-label">CANVAS</span>
          <label class="canvas-setting-row">Background <input type="color" id="background-picker" value="#fafafa" /></label>
          <label class="canvas-setting-row grid-setting"><input type="checkbox" id="grid-toggle" checked /> Show grid</label>
          <button class="file-button fit-button" id="fit-button">Fit drawing</button>
        </div>

        <div class="toolbar-footer">
          <span>CanvasSimple</span>
          <span>Version 0.3.0</span>
          <span id="save-status">Autosave ready</span>
        </div>
      </aside>

      <section class="canvas-container">
        <canvas id="drawing-canvas"></canvas>
        <div class="canvas-info">Infinite Canvas · CanvasSimple</div>
        <div class="text-dialog" id="text-dialog" hidden>
          <div class="text-dialog-card">
            <div class="text-dialog-title">Add text</div>
            <textarea id="text-content" rows="3" placeholder="Type something..."></textarea>
            <div class="text-dialog-options">
              <label>Size <input id="text-size" type="number" min="8" max="160" value="28" /></label>
              <label><input id="text-bold" type="checkbox" /> Bold</label>
              <label><input id="text-italic" type="checkbox" /> Italic</label>
            </div>
            <div class="text-dialog-actions">
              <button class="file-button" id="text-cancel">Cancel</button>
              <button class="file-button save-button" id="text-confirm">Add text</button>
            </div>
          </div>
        </div>
        <div class="zoom-controls">
          <button id="zoom-out" title="Zoom out">−</button>
          <span id="zoom-level">100%</span>
          <button id="zoom-in" title="Zoom in">+</button>
          <button id="zoom-reset" title="Reset zoom">Reset</button>
        </div>
      </section>
    </main>
  </div>
`;

const canvasAPI = initializeCanvas();

const paletteElement = document.querySelector('#color-palette');
const paletteKey = 'canvassimple-palette-v1';
let paletteColors = ['#222222', '#ffffff', '#e53935', '#fb8c00', '#fdd835', '#43a047', '#00acc1', '#1e88e5', '#5e35b1', '#d81b60'];
try {
  const storedPalette = JSON.parse(localStorage.getItem(paletteKey));
  if (Array.isArray(storedPalette) && storedPalette.length) paletteColors = storedPalette.slice(0, 16);
} catch {}
function renderPalette() {
  paletteElement.innerHTML = '';
  paletteColors.forEach(color => {
    const swatch = document.createElement('button');
    swatch.type = 'button';
    swatch.className = 'palette-swatch';
    swatch.style.backgroundColor = color;
    swatch.title = color;
    swatch.setAttribute('aria-label', `Choose ${color}`);
    swatch.addEventListener('click', () => {
      colorPicker.value = color;
      colorPicker.dispatchEvent(new Event('input', { bubbles: true }));
    });
    paletteElement.appendChild(swatch);
  });
}
renderPalette();
document.querySelector('#add-color-button').addEventListener('click', () => {
  const color = colorPicker.value.toLowerCase();
  paletteColors = [color, ...paletteColors.filter(item => item.toLowerCase() !== color)].slice(0, 16);
  localStorage.setItem(paletteKey, JSON.stringify(paletteColors));
  renderPalette();
});

document.querySelectorAll('.tool-button').forEach(button => {
  button.addEventListener('click', () => {
    document.querySelectorAll('.tool-button').forEach(item => item.classList.remove('active'));
    button.classList.add('active');
  });
});

const colorPicker = document.querySelector('#color-picker');
colorPicker.addEventListener('input', () => {
  document.querySelector('#color-value').textContent = colorPicker.value.toUpperCase();
  canvasAPI.setColor(colorPicker.value);
});

const brushSize = document.querySelector('#brush-size');
brushSize.addEventListener('input', () => {
  document.querySelector('#brush-size-value').textContent = `${brushSize.value} px`;
});

document.querySelector('#undo-button').addEventListener('click', canvasAPI.undo);
document.querySelector('#redo-button').addEventListener('click', canvasAPI.redo);
document.querySelector('#clear-canvas-button').addEventListener('click', () => {
  const confirmed = window.confirm('Are you sure you want to clear the entire canvas?');
  if (confirmed) canvasAPI.clearCanvas();
});
document.querySelector('#save-button').addEventListener('click', canvasAPI.saveImage);
document.querySelector('#save-project-button').addEventListener('click', canvasAPI.saveProject);
document.querySelector('#copy-button').addEventListener('click', canvasAPI.copySelected);
document.querySelector('#paste-button').addEventListener('click', canvasAPI.paste);
document.querySelector('#delete-button').addEventListener('click', canvasAPI.deleteSelected);

const imageInput = document.querySelector('#image-input');
document.querySelector('#open-image-button').addEventListener('click', () => imageInput.click());
imageInput.addEventListener('change', event => {
  const file = event.target.files?.[0];
  if (file) canvasAPI.openImage(file);
  imageInput.value = '';
});

const projectInput = document.querySelector('#project-input');
document.querySelector('#open-project-button').addEventListener('click', () => projectInput.click());
projectInput.addEventListener('change', event => {
  const file = event.target.files?.[0];
  if (file) canvasAPI.openProject(file);
  projectInput.value = '';
});

document.querySelector('#zoom-in').addEventListener('click', () => canvasAPI.zoomAtCenter(1.2));
document.querySelector('#zoom-out').addEventListener('click', () => canvasAPI.zoomAtCenter(0.8));
document.querySelector('#zoom-reset').addEventListener('click', canvasAPI.resetZoom);
document.querySelector('#fit-button').addEventListener('click', canvasAPI.fitDrawing);
document.querySelector('#background-picker').addEventListener('input', event => canvasAPI.setBackground(event.target.value));
document.querySelector('#grid-toggle').addEventListener('change', event => canvasAPI.setGridVisible(event.target.checked));

const textDialog = document.querySelector('#text-dialog');
const textContent = document.querySelector('#text-content');
function closeTextDialog() {
  textDialog.hidden = true;
  canvasAPI.cancelText();
}
document.querySelector('#text-cancel').addEventListener('click', closeTextDialog);
document.querySelector('#text-confirm').addEventListener('click', () => {
  const value = textContent.value.trim();
  if (!value) { textContent.focus(); return; }
  canvasAPI.addText(value, {
    size: Math.max(8, Math.min(160, Number(document.querySelector('#text-size').value) || 28)),
    bold: document.querySelector('#text-bold').checked,
    italic: document.querySelector('#text-italic').checked
  });
  textDialog.hidden = true;
});
window.addEventListener('canvas-text-request', () => {
  textContent.value = '';
  textDialog.hidden = false;
  textContent.focus();
});

document.addEventListener('keydown', event => {
  const typing = ['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName);
  if (typing) return;

  if (event.ctrlKey && event.key.toLowerCase() === 'z') {
    event.preventDefault();
    canvasAPI.undo();
  } else if (event.ctrlKey && event.key.toLowerCase() === 'y') {
    event.preventDefault();
    canvasAPI.redo();
  } else if (event.ctrlKey && event.key.toLowerCase() === 'c') {
    event.preventDefault();
    canvasAPI.copySelected();
  } else if (event.ctrlKey && event.key.toLowerCase() === 'v') {
    event.preventDefault();
    canvasAPI.paste();
  } else if (event.key === 'Delete' || event.key === 'Backspace') {
    canvasAPI.deleteSelected();
  } else if (event.key === 'Escape') {
    canvasAPI.deselect();
  }
});

window.addEventListener('canvas-autosaved', () => {
  const status = document.querySelector('#save-status');
  status.textContent = 'Saved locally';
  status.classList.add('saved');
});

window.addEventListener('canvas-changed', () => {
  const status = document.querySelector('#save-status');
  status.textContent = 'Unsaved changes';
  status.classList.remove('saved');
});

window.addEventListener('beforeunload', event => {
  // Local autosave runs automatically; no blocking browser prompt is needed.
  // Browsers do not allow custom close-dialog text.
});

console.log('CanvasSimple 0.3.0 initialized');
