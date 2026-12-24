import { Box3, PerspectiveCamera, Vector3 } from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// Anatomical views: direction from the target towards the camera, and the camera up vector.
const VIEWS = {
  anterior: { dir: new Vector3(0, 0, 1), up: new Vector3(0, 1, 0) },
  posterior: { dir: new Vector3(0, 0, -1), up: new Vector3(0, 1, 0) },
  lateral: { dir: new Vector3(1, 0, 0), up: new Vector3(0, 1, 0) },
  medial: { dir: new Vector3(-1, 0, 0), up: new Vector3(0, 1, 0) },
  superior: { dir: new Vector3(0, 1, 0), up: new Vector3(0, 0, -1) },
  inferior: { dir: new Vector3(0, -1, 0), up: new Vector3(0, 0, 1) },
  default: { dir: new Vector3(0.9, 0.35, 0.8).normalize(), up: new Vector3(0, 1, 0) },
};

/** Owns the camera and OrbitControls (rotate, zoom, pan) and camera framing. */
export class CameraManager {
  constructor(domElement) {
    this.camera = new PerspectiveCamera(40, 1, 1, 5000);
    this.controls = new OrbitControls(this.camera, domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.12;
    this.controls.screenSpacePanning = true;
    this.setView('default');
  }

  update() {
    this.controls.update();
  }

  setEnabled(enabled) {
    this.controls.enabled = enabled;
  }

  /** Move the camera so that `box` fills the view, looking from the given anatomical view. */
  fitToBox(box = new Box3(new Vector3(-100, -100, -100), new Vector3(100, 100, 100)), viewName = null) {
    const center = box.getCenter(new Vector3());
    const radius = Math.max(box.getSize(new Vector3()).length() / 2, 1);
    const fovRad = (this.camera.fov * Math.PI) / 180;
    const distance = (radius / Math.sin(fovRad / 2)) * 0.95;

    const view = VIEWS[viewName] ?? null;
    const dir = view
      ? view.dir
      : this.camera.position.clone().sub(this.controls.target).normalize();
    if (view) this.camera.up.copy(view.up);

    this.controls.target.copy(center);
    this.camera.position.copy(center).addScaledVector(dir, distance);
    this.camera.near = Math.max(distance / 100, 0.1);
    this.camera.far = distance * 20;
    this.camera.updateProjectionMatrix();
    this.controls.update();
    this._lastBox = box.clone();
  }

  setView(viewName) {
    this.fitToBox(this._lastBox ?? undefined, viewName);
  }
}
