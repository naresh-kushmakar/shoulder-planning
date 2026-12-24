# Shoulder Planning Demo — v1

Three.js + Vite demo of a modular shoulder planning viewer.

```
npm install
npm run dev     # http://localhost:5173
npm test        # Vitest geometry tests
npm run build
```

## Features
- Orbit / pan / zoom (OrbitControls), anatomical view presets (anterior, posterior, lateral, medial, superior)
- STL loading (button or drag-and-drop); a procedural placeholder shoulder is shown until one is loaded
- Click-to-pick on meshes (Raycaster), **Distance** (2 points) and **Angle** (3 points, 2nd = vertex) measurements
- Virtual implants (humeral head + stem, glenoid component): gizmo **Move**/**Rotate** or numeric position/rotation
- Global axes (X lateral, Y superior, Z anterior, mm) and per-implant local axes

## Architecture
| Layer | Files |
| --- | --- |
| UI | `src/ui/UIController.js`, `index.html`, `src/styles.css` |
| Application | `src/app/ShoulderPlanningApp.js` (wires everything), `src/interaction/InteractionManager.js` |
| 3D engine | `src/viewer/SceneManager.js`, `CameraManager.js`, `ModelLoader.js` |
| Domain | `src/anatomy/ShoulderModel.js`, `src/planning/{ImplantManager,ImplantModels,MeasurementManager}.js`, `src/utils/geometryUtils.js` |

The UI emits intent events and never touches the scene; the scene manager knows nothing about the UI; the measurement manager never touches the camera. Only `ShoulderPlanningApp` knows all the parts.

The placeholder anatomy is schematic (not clinically accurate) — load a real STL for realistic geometry.
