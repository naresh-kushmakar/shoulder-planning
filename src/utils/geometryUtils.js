import { Plane, Vector3, MathUtils } from 'three';

/** Euclidean distance between two points (same unit as the inputs, mm in this app). */
export function distance(a, b) {
  return a.distanceTo(b);
}

export function midpoint(a, b) {
  return new Vector3().addVectors(a, b).multiplyScalar(0.5);
}

export function centroid(points) {
  const c = new Vector3();
  if (points.length === 0) return c;
  points.forEach((p) => c.add(p));
  return c.divideScalar(points.length);
}

/** Angle between two vectors in degrees. Returns 0 if either vector has zero length. */
export function angleBetweenVectors(u, v) {
  const lu = u.length();
  const lv = v.length();
  if (lu === 0 || lv === 0) return 0;
  const cos = MathUtils.clamp(u.dot(v) / (lu * lv), -1, 1);
  return MathUtils.radToDeg(Math.acos(cos));
}

/** Angle at `vertex` formed by the rays vertex->a and vertex->c, in degrees. */
export function angleAtVertex(a, vertex, c) {
  return angleBetweenVectors(
    new Vector3().subVectors(a, vertex),
    new Vector3().subVectors(c, vertex),
  );
}

/** Plane through three points, or null if they are collinear. */
export function planeFromPoints(a, b, c) {
  const normal = new Vector3()
    .subVectors(b, a)
    .cross(new Vector3().subVectors(c, a));
  if (normal.lengthSq() === 0) return null;
  return new Plane().setFromNormalAndCoplanarPoint(normal.normalize(), a);
}

/** Signed distance of a point from a plane (positive on the side the normal points to). */
export function signedDistanceToPlane(point, plane) {
  return plane.distanceToPoint(point);
}

export function formatVector(v, digits = 1) {
  return `(${v.x.toFixed(digits)}, ${v.y.toFixed(digits)}, ${v.z.toFixed(digits)})`;
}
