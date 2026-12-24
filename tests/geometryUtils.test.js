import { describe, expect, it } from 'vitest';
import { Vector3 } from 'three';
import {
  angleAtVertex,
  angleBetweenVectors,
  centroid,
  distance,
  midpoint,
  planeFromPoints,
  signedDistanceToPlane,
} from '../src/utils/geometryUtils.js';

describe('geometryUtils', () => {
  it('computes distance and midpoint', () => {
    const a = new Vector3(0, 0, 0);
    const b = new Vector3(3, 4, 0);
    expect(distance(a, b)).toBeCloseTo(5);
    expect(midpoint(a, b).toArray()).toEqual([1.5, 2, 0]);
  });

  it('computes the centroid of a point set', () => {
    const c = centroid([new Vector3(0, 0, 0), new Vector3(2, 0, 0), new Vector3(1, 3, 0)]);
    expect(c.toArray()).toEqual([1, 1, 0]);
  });

  it('computes the angle at a vertex in degrees', () => {
    const angle = angleAtVertex(new Vector3(1, 0, 0), new Vector3(), new Vector3(0, 1, 0));
    expect(angle).toBeCloseTo(90);
    expect(angleAtVertex(new Vector3(1, 0, 0), new Vector3(), new Vector3(-1, 0, 0))).toBeCloseTo(180);
  });

  it('returns 0 for a degenerate angle instead of NaN', () => {
    expect(angleBetweenVectors(new Vector3(), new Vector3(1, 0, 0))).toBe(0);
  });

  it('builds a plane and reports signed point distances', () => {
    const plane = planeFromPoints(new Vector3(0, 0, 0), new Vector3(1, 0, 0), new Vector3(0, 1, 0));
    expect(signedDistanceToPlane(new Vector3(0, 0, 5), plane)).toBeCloseTo(5);
    expect(signedDistanceToPlane(new Vector3(0, 0, -2), plane)).toBeCloseTo(-2);
  });

  it('returns null for collinear plane points', () => {
    expect(planeFromPoints(new Vector3(0, 0, 0), new Vector3(1, 1, 1), new Vector3(2, 2, 2))).toBeNull();
  });
});
