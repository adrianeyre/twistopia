import { CanvasTexture, Mesh, SRGBColorSpace, Sprite, SpriteMaterial } from 'three';
import type { Group } from 'three';

export function draw(
  size: number,
  paint: (context: CanvasRenderingContext2D) => void,
): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const context = canvas.getContext('2d');
  if (context) paint(context);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/** A sign that is always the same size on the screen, and never hidden. */
export function signOf(paint: (context: CanvasRenderingContext2D) => void, size = 0.075): Sprite {
  const material = new SpriteMaterial({
    map: draw(128, paint),
    depthTest: false,
    sizeAttenuation: false,
  });
  const sign = new Sprite(material);
  sign.scale.setScalar(size);
  sign.renderOrder = 5;
  return sign;
}

/** The same number as in the list of problems. */
export const numberSign = (number: number | '!') => (context: CanvasRenderingContext2D) => {
  context.fillStyle = '#b81f1a';
  context.strokeStyle = '#ffffff';
  context.lineWidth = 9;
  context.beginPath();
  context.moveTo(64, 8);
  context.lineTo(122, 112);
  context.lineTo(6, 112);
  context.closePath();
  context.lineJoin = 'round';
  context.fill();
  context.stroke();
  context.fillStyle = '#ffffff';
  context.font = 'bold 58px system-ui, sans-serif';
  context.textAlign = 'center';
  context.fillText(String(number), 64, 100);
};

/** A name on a dark plate, with a coloured edge. */
export const nameSign = (name: string, colour: string) => (context: CanvasRenderingContext2D) => {
  context.font = 'bold 25px system-ui, sans-serif';
  const wide = Math.min(124, context.measureText(name).width + 26);
  context.fillStyle = '#1b2a2f';
  context.strokeStyle = colour;
  context.lineWidth = 5;
  context.beginPath();
  context.roundRect(64 - wide / 2 + 1, 42, wide - 2, 44, 12);
  context.fill();
  context.stroke();
  context.fillStyle = '#ffffff';
  context.textAlign = 'center';
  context.fillText(name, 64, 73, wide - 16);
};

export function empty(group: Group): void {
  for (const child of [...group.children]) {
    group.remove(child);
    if (child instanceof Mesh) (child as Mesh).geometry.dispose();
    if (child instanceof Sprite) {
      child.material.map?.dispose();
      child.material.dispose();
    }
  }
}
