import { EventDispatcher } from 'three';
import { formatVector } from '../utils/geometryUtils.js';

/**
 * Binds the HTML panels. It only reads/writes the DOM and dispatches intent events
 * ('tool', 'view', 'file', 'opacity', ...); it never touches the 3D scene.
 */
export class UIController extends EventDispatcher {
  constructor(root = document) {
    super();
    this.$ = (sel) => root.querySelector(sel);
    this.$$ = (sel) => [...root.querySelectorAll(sel)];
    this._bind();
  }

  emit(type, data = {}) {
    this.dispatchEvent({ type, ...data });
  }

  _bind() {
    this.$$('[data-tool]').forEach((b) => b.addEventListener('click', () => this.emit('tool', { tool: b.dataset.tool })));
    this.$$('[data-view]').forEach((b) => b.addEventListener('click', () => this.emit('view', { view: b.dataset.view })));

    this.$('#stl-input').addEventListener('change', (e) => {
      const [file] = e.target.files;
      if (file) this.emit('file', { file, center: this.$('#center-stl').checked });
      e.target.value = '';
    });
    this.$('#reset-model').addEventListener('click', () => this.emit('resetModel'));

    this._bindChange('#opacity', 'opacity', (el) => parseFloat(el.value), 'input');
    this._bindChange('#wireframe', 'wireframe', (el) => el.checked);
    this._bindChange('#show-axes', 'axes', (el) => el.checked);
    this._bindChange('#show-implant-axes', 'implantAxes', (el) => el.checked);
    this._bindChange('#show-grid', 'grid', (el) => el.checked);
    this._bindChange('#implant-visible', 'implantVisible', (el) => el.checked);
    this._bindChange('#implant-select', 'implantSelect', (el) => el.value);

    this.$('#clear-measurements').addEventListener('click', () => this.emit('clearMeasurements'));
    this.$('#implant-reset').addEventListener('click', () => this.emit('implantReset'));

    [this.$('#pos-inputs'), this.$('#rot-inputs')].forEach((group) =>
      group.addEventListener('input', () => {
        const t = this._readTransform();
        if (t) this.emit('implantTransform', t);
      }),
    );

    this._bindDropZone();
  }

  _bindChange(selector, type, read, domEvent = 'change') {
    const el = this.$(selector);
    el.addEventListener(domEvent, () => this.emit(type, { value: read(el) }));
  }

  _bindDropZone() {
    const viewport = this.$('#viewport');
    const hint = this.$('#drop-hint');
    ['dragenter', 'dragover'].forEach((name) =>
      viewport.addEventListener(name, (e) => {
        e.preventDefault();
        hint.hidden = false;
      }),
    );
    ['dragleave', 'drop'].forEach((name) =>
      viewport.addEventListener(name, (e) => {
        e.preventDefault();
        hint.hidden = true;
      }),
    );
    viewport.addEventListener('drop', (e) => {
      const file = [...e.dataTransfer.files].find((f) => f.name.toLowerCase().endsWith('.stl'));
      if (file) this.emit('file', { file, center: this.$('#center-stl').checked });
      else this.setStatusHint('Only .stl files are supported');
    });
  }

  _readTransform() {
    const read = (group) => {
      const values = this.$$(`${group} input`).map((i) => parseFloat(i.value));
      return values.every(Number.isFinite) ? { x: values[0], y: values[1], z: values[2] } : null;
    };
    const position = read('#pos-inputs');
    const rotationDeg = read('#rot-inputs');
    return position && rotationDeg ? { position, rotationDeg } : null;
  }

  get viewport() {
    return this.$('#viewport');
  }

  setActiveTool(tool, label) {
    this.$$('[data-tool]').forEach((b) => b.classList.toggle('active', b.dataset.tool === tool));
    this.$('#status-tool').textContent = label;
  }

  setStatusHint(text) {
    this.$('#status-hint').textContent = text;
  }

  setPickedPoint(point) {
    this.$('#status-point').textContent = point ? `Picked ${formatVector(point, 2)} mm` : '';
  }

  setModelInfo({ source, triangles, size }) {
    this.$('#model-info').innerHTML =
      `${escapeHtml(source)}<br>${triangles.toLocaleString()} triangles<br>` +
      `Size ${size.x.toFixed(0)} × ${size.y.toFixed(0)} × ${size.z.toFixed(0)} mm`;
  }

  setParts(parts) {
    const list = this.$('#part-list');
    list.innerHTML = '';
    parts.forEach(({ name, visible }) => {
      const label = document.createElement('label');
      label.className = 'row check';
      const box = document.createElement('input');
      box.type = 'checkbox';
      box.checked = visible;
      box.addEventListener('change', () => this.emit('partVisible', { name, value: box.checked }));
      label.append(box, ` ${name}`);
      list.append(label);
    });
  }

  setMeasurements(measurements) {
    const list = this.$('#measurement-list');
    list.innerHTML = '';
    if (measurements.length === 0) {
      list.innerHTML = '<li class="empty">No measurements yet</li>';
      return;
    }
    measurements.forEach((m) => {
      const li = document.createElement('li');
      const name = document.createElement('span');
      name.textContent = `#${m.id} ${m.type === 'distance' ? 'Distance' : 'Angle'}`;
      const value = document.createElement('span');
      value.className = 'value';
      value.textContent = `${m.value.toFixed(1)} ${m.unit}`;
      const remove = document.createElement('button');
      remove.textContent = '×';
      remove.title = 'Delete';
      remove.addEventListener('click', () => this.emit('removeMeasurement', { id: m.id }));
      li.append(name, value, remove);
      list.append(li);
    });
  }

  setImplantList(items, selectedId) {
    const select = this.$('#implant-select');
    select.innerHTML = '';
    items.forEach(({ id, label }) => select.add(new Option(label, id, false, id === selectedId)));
    const selected = items.find((i) => i.id === selectedId);
    this.$('#implant-visible').checked = selected?.visible ?? true;
  }

  setImplantTransform({ position, rotationDeg }) {
    const fill = (group, v, digits) =>
      this.$$(`${group} input`).forEach((input) => {
        if (document.activeElement === input) return; // don't fight the user's typing
        input.value = v[input.dataset.axis].toFixed(digits);
      });
    fill('#pos-inputs', position, 1);
    fill('#rot-inputs', rotationDeg, 1);
  }
}

function escapeHtml(text) {
  return text.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}
