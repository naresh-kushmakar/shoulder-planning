import { ShoulderModel } from '../anatomy/ShoulderModel.js';
import { InteractionManager } from '../interaction/InteractionManager.js';
import { ImplantManager } from '../planning/ImplantManager.js';
import { MeasurementManager, MEASUREMENT_TYPES } from '../planning/MeasurementManager.js';
import { UIController } from '../ui/UIController.js';
import { CameraManager } from '../viewer/CameraManager.js';
import { ModelLoader } from '../viewer/ModelLoader.js';
import { SceneManager } from '../viewer/SceneManager.js';

const TOOLS = {
  navigate: { label: 'Navigate', hint: 'Left-drag: orbit · Right-drag: pan · Wheel: zoom' },
  distance: { label: 'Distance', hint: 'Click 2 points on the model' },
  angle: { label: 'Angle', hint: 'Click 3 points (the 2nd is the vertex)' },
  translate: { label: 'Move implant', hint: 'Drag the gizmo arrows, or type values in the Implant panel' },
  rotate: { label: 'Rotate implant', hint: 'Drag the gizmo rings, or type values in the Implant panel' },
};

/**
 * Application layer: wires the UI, the 3D engine and the planning/domain objects together.
 * This is the only place that knows about all of them.
 */
export class ShoulderPlanningApp {
  constructor(viewportElement) {
    this.ui = new UIController();
    this.sceneManager = new SceneManager(viewportElement);
    this.cameraManager = new CameraManager(this.sceneManager.domElement);
    this.sceneManager.setCamera(this.cameraManager.camera);
    this.sceneManager.onFrame(() => this.cameraManager.update());

    this.anatomy = new ShoulderModel();
    this.measurements = new MeasurementManager();
    this.implants = new ImplantManager(this.cameraManager.camera, this.sceneManager.domElement);
    this.loader = new ModelLoader();
    this.interaction = new InteractionManager(
      this.sceneManager.domElement,
      () => this.cameraManager.camera,
      () => [...this.anatomy.getPickables(), ...this.implants.getPickables()],
    );

    this.sceneManager.add(this.anatomy.group);
    this.sceneManager.add(this.measurements.group);
    this.implants.sceneObjects.forEach((o) => this.sceneManager.add(o));

    this._wireEvents();
    this._refreshModel();
    this.cameraManager.fitToBox(this.anatomy.getBoundingBox(), 'default');
    this.ui.setImplantList(this.implants.list(), this.implants.selectedId);
    this.ui.setImplantTransform(this.implants.getTransform());
    this.ui.setMeasurements([]);
    this.setTool('navigate');
    this.sceneManager.start();
  }

  setTool(tool) {
    this.tool = tool;
    const isMeasure = tool in MEASUREMENT_TYPES;
    this.measurements.setType(isMeasure ? tool : null);
    this.interaction.enabled = isMeasure;
    this.implants.setGizmoMode(tool === 'translate' || tool === 'rotate' ? tool : null);
    this.ui.setActiveTool(tool, TOOLS[tool].label);
    this.ui.setStatusHint(TOOLS[tool].hint);
  }

  async loadStl(file, { center = false } = {}) {
    this.ui.setStatusHint(`Loading ${file.name}…`);
    try {
      const geometry = await this.loader.loadFromFile(file);
      this.anatomy.loadGeometry(geometry, file.name, { center });
      this._onAnatomyChanged();
      this.ui.setStatusHint(`Loaded ${file.name}`);
    } catch (error) {
      console.error(error);
      this.ui.setStatusHint(`Could not load ${file.name}: ${error.message}`);
    }
  }

  _onAnatomyChanged() {
    // Existing measurements refer to the previous geometry.
    this.measurements.clear();
    this._refreshModel();
    this.cameraManager.fitToBox(this.anatomy.getBoundingBox());
  }

  _refreshModel() {
    const stats = this.anatomy.getStats();
    this.ui.setModelInfo(stats);
    this.ui.setParts(this.anatomy.getPartStates());
    this.measurements.setModelScale(stats.size.length());
  }

  _wireEvents() {
    const { ui, anatomy, measurements, implants, sceneManager, cameraManager, interaction } = this;

    ui.addEventListener('tool', (e) => this.setTool(e.tool));
    ui.addEventListener('view', (e) => {
      if (e.view === 'fit') cameraManager.fitToBox(anatomy.getBoundingBox());
      else cameraManager.fitToBox(anatomy.getBoundingBox(), e.view);
    });

    ui.addEventListener('file', (e) => this.loadStl(e.file, { center: e.center }));
    ui.addEventListener('resetModel', () => {
      anatomy.buildPlaceholder();
      this._onAnatomyChanged();
    });
    ui.addEventListener('opacity', (e) => anatomy.setOpacity(e.value));
    ui.addEventListener('wireframe', (e) => anatomy.setWireframe(e.value));
    ui.addEventListener('partVisible', (e) => anatomy.setPartVisible(e.name, e.value));
    ui.addEventListener('axes', (e) => sceneManager.setAxesVisible(e.value));
    ui.addEventListener('grid', (e) => sceneManager.setGridVisible(e.value));
    ui.addEventListener('implantAxes', (e) => implants.setAxesVisible(e.value));

    ui.addEventListener('clearMeasurements', () => measurements.clear());
    ui.addEventListener('removeMeasurement', (e) => measurements.remove(e.id));

    ui.addEventListener('implantSelect', (e) => {
      implants.select(e.value);
      ui.setImplantList(implants.list(), implants.selectedId);
    });
    ui.addEventListener('implantVisible', (e) => implants.setVisible(implants.selectedId, e.value));
    ui.addEventListener('implantReset', () => implants.resetSelected());
    ui.addEventListener('implantTransform', (e) =>
      implants.setTransform({ position: e.position, rotationDeg: e.rotationDeg }),
    );

    implants.addEventListener('transform', () => ui.setImplantTransform(implants.getTransform()));
    implants.addEventListener('dragging', (e) => cameraManager.setEnabled(!e.value));

    measurements.addEventListener('change', () => {
      ui.setMeasurements(measurements.measurements);
      this._updateMeasureHint();
    });

    interaction.addEventListener('pick', (e) => {
      ui.setPickedPoint(e.point);
      measurements.addPoint(e.point);
    });

    window.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      if (measurements.pending.length > 0) measurements.cancelPending();
      else this.setTool('navigate');
    });
  }

  _updateMeasureHint() {
    const { measurements, ui } = this;
    if (!measurements.type) return;
    const done = measurements.pending.length;
    const total = measurements.pointsNeeded;
    ui.setStatusHint(
      done === 0 ? TOOLS[this.tool].hint : `Pick point ${done + 1} of ${total} (Esc to cancel)`,
    );
  }
}
