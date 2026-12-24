import {
  AmbientLight,
  AxesHelper,
  Color,
  DirectionalLight,
  GridHelper,
  Group,
  HemisphereLight,
  Scene,
  WebGLRenderer,
} from 'three';
import { makeLabelSprite } from '../utils/labelSprite.js';

/**
 * Owns the Three.js scene, renderer, lights, reference helpers and the render loop.
 * Knows nothing about the UI, measurements or implants.
 */
export class SceneManager {
  constructor(container) {
    this.container = container;
    this.scene = new Scene();
    this.scene.background = new Color(0x1b1f27);

    this.renderer = new WebGLRenderer({ antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(this.renderer.domElement);

    this.camera = null;
    this.frameCallbacks = [];
    this.running = false;

    this._createLights();
    this._createReferenceHelpers();

    this._resizeObserver = new ResizeObserver(() => this.resize());
    this._resizeObserver.observe(container);
    this.resize();
  }

  get domElement() {
    return this.renderer.domElement;
  }

  setCamera(camera) {
    this.camera = camera;
    this.resize();
  }

  add(object) {
    this.scene.add(object);
  }

  remove(object) {
    this.scene.remove(object);
  }

  /** Register a callback executed once per frame before rendering. */
  onFrame(callback) {
    this.frameCallbacks.push(callback);
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.renderer.setAnimationLoop(() => {
      this.frameCallbacks.forEach((cb) => cb());
      if (this.camera) this.renderer.render(this.scene, this.camera);
    });
  }

  resize() {
    const { clientWidth: w, clientHeight: h } = this.container;
    if (w === 0 || h === 0) return;
    this.renderer.setSize(w, h);
    if (this.camera) {
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
    }
  }

  setAxesVisible(visible) {
    this.axes.visible = visible;
  }

  setGridVisible(visible) {
    this.grid.visible = visible;
  }

  _createLights() {
    this.scene.add(new AmbientLight(0xffffff, 0.35));
    this.scene.add(new HemisphereLight(0xdde8ff, 0x303040, 0.6));

    const key = new DirectionalLight(0xffffff, 1.4);
    key.position.set(150, 250, 200);
    const fill = new DirectionalLight(0xaec6ff, 0.6);
    fill.position.set(-200, -50, -150);
    this.scene.add(key, fill);
  }

  /**
   * Global coordinate system, in millimetres:
   * X (red) = medial -> lateral, Y (green) = inferior -> superior, Z (blue) = posterior -> anterior.
   */
  _createReferenceHelpers() {
    this.axes = new Group();
    this.axes.add(new AxesHelper(60));
    [
      ['X lateral', 70, 0, 0, '#ff6b6b'],
      ['Y superior', 0, 70, 0, '#6bff8a'],
      ['Z anterior', 0, 0, 70, '#6ba5ff'],
    ].forEach(([text, x, y, z, color]) => {
      const label = makeLabelSprite(text, color);
      label.position.set(x, y, z);
      this.axes.add(label);
    });
    this.scene.add(this.axes);

    this.grid = new GridHelper(400, 40, 0x4a5568, 0x2d3440);
    this.grid.position.y = -180;
    this.scene.add(this.grid);
  }
}

