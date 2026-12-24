import {
  Box3,
  CylinderGeometry,
  ExtrudeGeometry,
  Group,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  Shape,
  SphereGeometry,
  Vector2,
  Vector3,
} from 'three';

const BONE_COLOR = 0xe6d9c2;
const UP = new Vector3(0, 1, 0);

/**
 * Domain model of the anatomy being planned on.
 * Holds named meshes (parts), their display state and basic mesh statistics.
 * Units are millimetres. Without a loaded STL it builds a simplified right-shoulder
 * placeholder: glenoid at the origin facing +X, humeral head centred at HUMERAL_HEAD_CENTER.
 */
export class ShoulderModel {
  static HUMERAL_HEAD_CENTER = new Vector3(24, 0, 0);
  static HUMERAL_HEAD_RADIUS = 22;

  constructor() {
    this.group = new Group();
    this.group.name = 'anatomy';
    this.parts = new Map();
    this.opacity = 0.9;
    this.wireframe = false;
    this.source = 'Procedural placeholder';
    this.buildPlaceholder();
  }

  buildPlaceholder() {
    this.clear();
    this.source = 'Procedural placeholder';
    this._addPart('Scapula', buildScapulaMeshes());
    this._addPart('Humerus', buildHumerusMeshes());
  }

  /** Replace all anatomy with a single mesh built from a loaded STL geometry. */
  loadGeometry(geometry, name, { center = false } = {}) {
    this.clear();
    this.source = name;
    if (!geometry.attributes.normal) geometry.computeVertexNormals();
    geometry.computeBoundingBox();
    if (center) geometry.translate(...geometry.boundingBox.getCenter(new Vector3()).negate().toArray());
    this._addPart(name, [new Mesh(geometry, this._createMaterial())]);
  }

  clear() {
    this.parts.forEach(({ group }) => {
      this.group.remove(group);
      group.traverse((o) => {
        if (o.isMesh) {
          o.geometry.dispose();
          o.material.dispose();
        }
      });
    });
    this.parts.clear();
  }

  setOpacity(value) {
    this.opacity = value;
    this._forEachMaterial((m) => {
      m.opacity = value;
      m.transparent = value < 1;
      m.depthWrite = value >= 1;
    });
  }

  setWireframe(enabled) {
    this.wireframe = enabled;
    this._forEachMaterial((m) => (m.wireframe = enabled));
  }

  setPartVisible(name, visible) {
    const part = this.parts.get(name);
    if (part) part.group.visible = visible;
  }

  getPartStates() {
    return [...this.parts.entries()].map(([name, { group }]) => ({ name, visible: group.visible }));
  }

  /** Visible meshes that can be hit by picking rays. */
  getPickables() {
    const meshes = [];
    this.parts.forEach(({ group }) => {
      if (group.visible) group.traverse((o) => o.isMesh && meshes.push(o));
    });
    return meshes;
  }

  getBoundingBox() {
    this.group.updateMatrixWorld(true);
    return new Box3().setFromObject(this.group);
  }

  getStats() {
    let triangles = 0;
    this.parts.forEach(({ group }) =>
      group.traverse((o) => {
        if (!o.isMesh) return;
        const g = o.geometry;
        triangles += (g.index ? g.index.count : g.attributes.position.count) / 3;
      }),
    );
    const size = this.getBoundingBox().getSize(new Vector3());
    return { source: this.source, triangles: Math.round(triangles), size };
  }

  _addPart(name, meshes) {
    const group = new Group();
    group.name = name;
    meshes.forEach((m) => group.add(m));
    this.group.add(group);
    this.parts.set(name, { group });
    this.setOpacity(this.opacity);
    this.setWireframe(this.wireframe);
  }

  _createMaterial() {
    return new MeshStandardMaterial({
      color: BONE_COLOR,
      roughness: 0.65,
      metalness: 0.05,
      transparent: this.opacity < 1,
      opacity: this.opacity,
    });
  }

  _forEachMaterial(fn) {
    this.group.traverse((o) => o.isMesh && fn(o.material));
  }
}

/** Cylinder whose axis runs from point `a` to point `b`. */
export function cylinderBetween(a, b, radius, material, radialSegments = 24) {
  const dir = new Vector3().subVectors(b, a);
  const mesh = new Mesh(new CylinderGeometry(radius, radius, dir.length(), radialSegments), material);
  mesh.position.copy(a).add(b).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(UP, dir.normalize());
  return mesh;
}

function boneMaterial() {
  return new MeshStandardMaterial({ color: BONE_COLOR, roughness: 0.65, metalness: 0.05 });
}

function buildScapulaMeshes() {
  const material = boneMaterial();
  const meshes = [];

  // Blade: a thin plate spanning the inferior-superior axis and running postero-medially.
  const d = new Vector3(-0.87, 0, -0.5).normalize();
  const v = new Vector3(0, 1, 0);
  const w = new Vector3().crossVectors(d, v);
  const outline = [
    [0, 18], [2, -18], [30, -52], [80, -102], [102, -96], [110, -40],
    [106, 26], [88, 36], [50, 26], [24, 22],
  ].map(([u, y]) => new Vector2(u, y));
  const depth = 7;
  const blade = new ExtrudeGeometry(new Shape(outline), { depth, bevelEnabled: false });
  blade.translate(0, 0, -depth / 2);
  blade.applyMatrix4(new Matrix4().makeBasis(d, v, w));
  meshes.push(new Mesh(blade, material));

  // Glenoid: flattened ellipsoid whose lateral face (x ~= +3) faces the humeral head.
  const glenoid = new Mesh(new SphereGeometry(1, 40, 28), material);
  glenoid.scale.set(5, 19, 13);
  glenoid.position.set(-2, 0, 0);
  meshes.push(glenoid);

  meshes.push(cylinderBetween(new Vector3(-8, 20, 6), new Vector3(14, 18, 36), 4.5, material)); // coracoid
  meshes.push(cylinderBetween(new Vector3(-52, 30, -30), new Vector3(18, 36, -2), 5, material)); // acromion

  return meshes;
}

function buildHumerusMeshes() {
  const material = boneMaterial();
  const { HUMERAL_HEAD_CENTER: c, HUMERAL_HEAD_RADIUS: r } = ShoulderModel;
  const meshes = [];

  const head = new Mesh(new SphereGeometry(r, 48, 32), material);
  head.position.copy(c);
  meshes.push(head);

  // Anatomical neck at a 135 degree neck-shaft angle, then a vertical shaft.
  const neckEnd = c.clone().add(new Vector3(0.707, -0.707, 0).multiplyScalar(38));
  meshes.push(cylinderBetween(c, neckEnd, 13, material));
  meshes.push(cylinderBetween(neckEnd, neckEnd.clone().add(new Vector3(0, -150, 0)), 11, material));

  return meshes;
}
