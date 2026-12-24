import { STLLoader } from 'three/addons/loaders/STLLoader.js';

/** Loads STL files (binary or ASCII) into BufferGeometry. */
export class ModelLoader {
  constructor() {
    this.loader = new STLLoader();
  }

  async loadFromFile(file) {
    const buffer = await file.arrayBuffer();
    return this._parse(buffer);
  }

  async loadFromUrl(url) {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`Failed to load ${url}: ${response.status}`);
    return this._parse(await response.arrayBuffer());
  }

  _parse(buffer) {
    const geometry = this.loader.parse(buffer);
    if (!geometry.attributes.position || geometry.attributes.position.count === 0) {
      throw new Error('STL file contains no triangles');
    }
    return geometry;
  }
}
