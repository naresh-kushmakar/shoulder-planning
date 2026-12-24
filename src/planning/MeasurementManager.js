import {
  BufferGeometry,
  EventDispatcher,
  Group,
  Line,
  LineBasicMaterial,
  Mesh,
  MeshBasicMaterial,
  SphereGeometry,
} from 'three';
import { angleAtVertex, distance, midpoint } from '../utils/geometryUtils.js';
import { disposeSprite, makeLabelSprite } from '../utils/labelSprite.js';

export const MEASUREMENT_TYPES = {
  distance: { pointsRequired: 2, unit: 'mm', name: 'Distance' },
  angle: { pointsRequired: 3, unit: '°', name: 'Angle' },
};

const PENDING_COLOR = 0xffd166;
const COLORS = { distance: 0x4cc9f0, angle: 0xf72585 };

/**
 * Collects picked 3D points into distance (2 points) and angle (3 points, vertex in the
 * middle) measurements and renders markers, lines and labels. Does not know about the
 * camera or the UI; it dispatches 'change' whenever its measurement list changes.
 */
export class MeasurementManager extends EventDispatcher {
  constructor() {
    super();
    this.group = new Group();
    this.group.name = 'measurements';
    this.measurements = [];
    this.pending = []; // Vector3 points of the measurement in progress
    this.pendingGroup = new Group();
    this.group.add(this.pendingGroup);
    this.type = null;
    this.nextId = 1;
    this.markerRadius = 1.2;
  }

  /** Scale markers/labels to the model (diagonal of its bounding box, in mm). */
  setModelScale(diagonal) {
    this.markerRadius = Math.max(diagonal * 0.006, 0.05);
    this.labelWidth = diagonal * 0.14;
    this._rebuild();
  }

  setType(type) {
    if (this.type === type) return;
    this.type = type;
    this.cancelPending();
  }

  get pointsNeeded() {
    return this.type ? MEASUREMENT_TYPES[this.type].pointsRequired : 0;
  }

  /** Add a picked point. Returns the finished measurement if this point completed one. */
  addPoint(point) {
    if (!this.type) return null;
    this.pending.push(point.clone());
    if (this.pending.length < this.pointsNeeded) {
      this._rebuildPending();
      this.dispatchEvent({ type: 'change' });
      return null;
    }
    const measurement = this._createMeasurement(this.type, this.pending);
    this.measurements.push(measurement);
    this.pending = [];
    this._rebuild();
    this.dispatchEvent({ type: 'change' });
    return measurement;
  }

  cancelPending() {
    if (this.pending.length === 0) return;
    this.pending = [];
    this._rebuildPending();
    this.dispatchEvent({ type: 'change' });
  }

  remove(id) {
    this.measurements = this.measurements.filter((m) => m.id !== id);
    this._rebuild();
    this.dispatchEvent({ type: 'change' });
  }

  clear() {
    this.measurements = [];
    this.pending = [];
    this._rebuild();
    this.dispatchEvent({ type: 'change' });
  }

  _createMeasurement(type, points) {
    const pts = points.map((p) => p.clone());
    const value = type === 'distance' ? distance(pts[0], pts[1]) : angleAtVertex(pts[0], pts[1], pts[2]);
    return { id: this.nextId++, type, points: pts, value, unit: MEASUREMENT_TYPES[type].unit };
  }

  _rebuild() {
    this._clearGroup(this.group, this.pendingGroup);
    this.measurements.forEach((m) => this.group.add(this._buildVisual(m)));
    this._rebuildPending();
  }

  _rebuildPending() {
    this._clearGroup(this.pendingGroup);
    this.pending.forEach((p) => this.pendingGroup.add(this._marker(p, PENDING_COLOR)));
    if (this.pending.length > 1) this.pendingGroup.add(this._polyline(this.pending, PENDING_COLOR));
  }

  _buildVisual(m) {
    const group = new Group();
    const color = COLORS[m.type];
    m.points.forEach((p) => group.add(this._marker(p, color)));
    group.add(this._polyline(m.points, color));

    const text = `${m.value.toFixed(1)} ${m.unit}`;
    const label = makeLabelSprite(text, '#ffffff', this.labelWidth ?? 32);
    label.position.copy(m.type === 'distance' ? midpoint(m.points[0], m.points[1]) : m.points[1]);
    label.position.y += this.markerRadius * 4;
    group.add(label);
    return group;
  }

  _marker(position, color) {
    const marker = new Mesh(
      new SphereGeometry(this.markerRadius, 16, 12),
      new MeshBasicMaterial({ color, depthTest: false }),
    );
    marker.position.copy(position);
    marker.renderOrder = 999;
    return marker;
  }

  _polyline(points, color) {
    const line = new Line(
      new BufferGeometry().setFromPoints(points),
      new LineBasicMaterial({ color, depthTest: false }),
    );
    line.renderOrder = 998;
    return line;
  }

  _clearGroup(group, keep = null) {
    [...group.children].forEach((child) => {
      if (child === keep) return;
      group.remove(child);
      child.traverse((o) => {
        o.geometry?.dispose();
        if (o.isSprite) disposeSprite(o);
        else o.material?.dispose();
      });
    });
  }
}
