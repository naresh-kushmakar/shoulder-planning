import {
  CircleGeometry,
  CylinderGeometry,
  DoubleSide,
  Group,
  Mesh,
  MeshStandardMaterial,
  SphereGeometry,
} from 'three';

const metal = (color) => new MeshStandardMaterial({ color, metalness: 0.85, roughness: 0.25 });
const polymer = (color) => new MeshStandardMaterial({ color, metalness: 0.0, roughness: 0.5 });

/**
 * Humeral component (anatomic head + stem). Local origin = centre of the head sphere.
 * The head pole points along local +Y and the stem runs along local -Y.
 */
export function buildHumeralComponent({ headRadius = 23, stemLength = 80, stemRadius = 6 } = {}) {
  const group = new Group();
  const capAngle = 1.0; // polar angle of the spherical cap, radians

  const head = new Mesh(new SphereGeometry(headRadius, 48, 24, 0, Math.PI * 2, 0, capAngle), metal(0xc9d3e0));
  head.material.side = DoubleSide; // the cap is an open shell
  const baseY = headRadius * Math.cos(capAngle);
  const baseRadius = headRadius * Math.sin(capAngle);

  const resection = new Mesh(new CircleGeometry(baseRadius, 48).rotateX(Math.PI / 2), metal(0x9aa7b8));
  resection.position.y = baseY;

  const stem = new Mesh(
    new CylinderGeometry(stemRadius, stemRadius * 0.55, stemLength, 24),
    metal(0xd4a24c),
  );
  stem.position.y = baseY - stemLength / 2;

  group.add(head, resection, stem);
  return group;
}

/**
 * Glenoid component (polyethylene disc + central peg). Local origin = centre of the
 * articulating face; the face normal is local +X and the peg points along local -X.
 */
export function buildGlenoidComponent({ radius = 15, thickness = 4, pegLength = 16, pegRadius = 3.5 } = {}) {
  const group = new Group();

  const disc = new Mesh(
    new CylinderGeometry(radius, radius, thickness, 40).rotateZ(-Math.PI / 2),
    polymer(0x4ea8de),
  );
  disc.position.x = -thickness / 2;

  const peg = new Mesh(
    new CylinderGeometry(pegRadius, pegRadius, pegLength, 20).rotateZ(-Math.PI / 2),
    metal(0xd4a24c),
  );
  peg.position.x = -thickness - pegLength / 2;

  group.add(disc, peg);
  return group;
}
