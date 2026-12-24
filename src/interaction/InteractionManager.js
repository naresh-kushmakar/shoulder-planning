import { EventDispatcher, Raycaster, Vector2 } from 'three';

const CLICK_MAX_MOVE_PX = 5;
const CLICK_MAX_MS = 500;

/**
 * Turns pointer clicks into 3D picks using a Raycaster. A press that moves (an orbit/pan
 * drag) is not a click. Dispatches 'pick' with { point, object, faceNormal } on a hit.
 */
export class InteractionManager extends EventDispatcher {
  /**
   * @param {HTMLElement} domElement
   * @param {() => import('three').Camera} getCamera
   * @param {() => import('three').Object3D[]} getTargets meshes that can be picked
   */
  constructor(domElement, getCamera, getTargets) {
    super();
    this.domElement = domElement;
    this.getCamera = getCamera;
    this.getTargets = getTargets;
    this.enabled = false;
    this.raycaster = new Raycaster();
    this.pointer = new Vector2();
    this._down = null;

    domElement.addEventListener('pointerdown', (e) => this._onDown(e));
    domElement.addEventListener('pointerup', (e) => this._onUp(e));
  }

  pick(event) {
    const rect = this.domElement.getBoundingClientRect();
    this.pointer.set(
      ((event.clientX - rect.left) / rect.width) * 2 - 1,
      -((event.clientY - rect.top) / rect.height) * 2 + 1,
    );
    this.raycaster.setFromCamera(this.pointer, this.getCamera());
    const hit = this.raycaster.intersectObjects(this.getTargets(), false)[0];
    if (!hit) return null;
    return { point: hit.point.clone(), object: hit.object, faceNormal: hit.face?.normal.clone() ?? null };
  }

  _onDown(event) {
    this._down = event.button === 0 ? { x: event.clientX, y: event.clientY, time: performance.now() } : null;
  }

  _onUp(event) {
    const down = this._down;
    this._down = null;
    if (!down || !this.enabled) return;
    const moved = Math.hypot(event.clientX - down.x, event.clientY - down.y);
    if (moved > CLICK_MAX_MOVE_PX || performance.now() - down.time > CLICK_MAX_MS) return;

    const hit = this.pick(event);
    if (hit) this.dispatchEvent({ type: 'pick', ...hit });
  }
}
