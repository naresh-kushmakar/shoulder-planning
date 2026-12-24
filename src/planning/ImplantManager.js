import { AxesHelper, EventDispatcher, Group, MathUtils, Vector3 } from 'three';
import { TransformControls } from 'three/addons/controls/TransformControls.js';
import { ShoulderModel } from '../anatomy/ShoulderModel.js';
import { buildGlenoidComponent, buildHumeralComponent } from './ImplantModels.js';

/**
 * Owns the virtual implant components and their placement (position in mm, Euler XYZ
 * rotation in degrees, in global coordinates). Dispatches:
 *  - 'transform': a component moved (gizmo drag or programmatic change)
 *  - 'dragging':  { value } a gizmo drag started/ended (so the camera can be disabled)
 */
export class ImplantManager extends EventDispatcher {
  constructor(camera, domElement) {
    super();
    this.group = new Group();
    this.group.name = 'implants';
    this.components = new Map();
    this.selectedId = null;

    this.gizmo = new TransformControls(camera, domElement);
    this.gizmo.setSpace('world');
    this.gizmo.addEventListener('dragging-changed', (e) => this.dispatchEvent({ type: 'dragging', value: e.value }));
    this.gizmo.addEventListener('objectChange', () => this.dispatchEvent({ type: 'transform' }));
    this.gizmoHelper = this.gizmo.getHelper();
    this.gizmoHelper.visible = false;

    const head = ShoulderModel.HUMERAL_HEAD_CENTER;
    this._register('humeral', 'Humeral head + stem', buildHumeralComponent(), {
      position: head.clone(),
      rotationDeg: new Vector3(0, 0, 45), // stem along the 135° neck-shaft axis of the placeholder humerus
    });
    this._register('glenoid', 'Glenoid component', buildGlenoidComponent(), {
      position: new Vector3(3, 0, 0),
      rotationDeg: new Vector3(0, 0, 0),
    });
    this.select('humeral');
  }

  /** Objects to add to the scene: implants and the gizmo helper. */
  get sceneObjects() {
    return [this.group, this.gizmoHelper];
  }

  list() {
    return [...this.components.values()].map(({ id, label, object }) => ({ id, label, visible: object.visible }));
  }

  select(id) {
    if (!this.components.has(id)) return;
    this.selectedId = id;
    this.gizmo.attach(this.components.get(id).object);
    this.dispatchEvent({ type: 'transform' });
  }

  /** @param {'translate'|'rotate'|null} mode null hides the gizmo */
  setGizmoMode(mode) {
    this.gizmoHelper.visible = mode !== null;
    this.gizmo.enabled = mode !== null;
    if (mode) this.gizmo.setMode(mode);
  }

  getTransform() {
    const { object } = this.components.get(this.selectedId);
    return {
      position: object.position.clone(),
      rotationDeg: new Vector3(
        MathUtils.radToDeg(object.rotation.x),
        MathUtils.radToDeg(object.rotation.y),
        MathUtils.radToDeg(object.rotation.z),
      ),
    };
  }

  setTransform({ position, rotationDeg }) {
    const { object } = this.components.get(this.selectedId);
    if (position) object.position.copy(position);
    if (rotationDeg) {
      object.rotation.set(
        MathUtils.degToRad(rotationDeg.x),
        MathUtils.degToRad(rotationDeg.y),
        MathUtils.degToRad(rotationDeg.z),
      );
    }
    this.dispatchEvent({ type: 'transform' });
  }

  resetSelected() {
    const { home } = this.components.get(this.selectedId);
    this.setTransform({ position: home.position, rotationDeg: home.rotationDeg });
  }

  setVisible(id, visible) {
    const component = this.components.get(id);
    if (component) component.object.visible = visible;
    if (id === this.selectedId) this.gizmo.enabled = visible && this.gizmoHelper.visible;
  }

  setAxesVisible(visible) {
    this.components.forEach(({ axes }) => (axes.visible = visible));
  }

  getPickables() {
    const meshes = [];
    this.components.forEach(({ object }) => {
      if (object.visible) object.traverse((o) => o.isMesh && meshes.push(o));
    });
    return meshes;
  }

  _register(id, label, object, home) {
    object.position.copy(home.position);
    object.rotation.set(
      MathUtils.degToRad(home.rotationDeg.x),
      MathUtils.degToRad(home.rotationDeg.y),
      MathUtils.degToRad(home.rotationDeg.z),
    );
    const axes = new AxesHelper(35); // component-local coordinate system
    object.add(axes);
    this.group.add(object);
    this.components.set(id, { id, label, object, axes, home });
  }
}
