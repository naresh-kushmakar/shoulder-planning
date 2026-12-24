import { CanvasTexture, Sprite, SpriteMaterial } from 'three';

/** Text rendered into a canvas and shown as a camera-facing sprite (always drawn on top). */
export function makeLabelSprite(text, color = '#ffffff', widthMm = 32, fontPx = 28) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  ctx.font = `bold ${fontPx}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 5;
  ctx.strokeStyle = 'rgba(0,0,0,0.85)';
  ctx.strokeText(text, 128, 32);
  ctx.fillStyle = color;
  ctx.fillText(text, 128, 32);

  const sprite = new Sprite(
    new SpriteMaterial({ map: new CanvasTexture(canvas), depthTest: false, transparent: true }),
  );
  sprite.scale.set(widthMm, widthMm / 4, 1);
  sprite.renderOrder = 1000;
  return sprite;
}

export function disposeSprite(sprite) {
  sprite.material.map?.dispose();
  sprite.material.dispose();
}
