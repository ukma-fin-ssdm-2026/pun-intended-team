// Written with the help of Claude
import { describe, expect, test } from '@jest/globals';

import { cometBlurPath, cometBlurShape, type CometBlurShape } from '@/pictures/comet-blur';

// A circle as the path draws it: from its bottom, through its right, to its top and back.
function circlePolygon([x, y, r]: number[]): number[] {
  const points: number[] = [];
  for (let i = 0; i < 48; i++) {
    const angle = Math.PI / 2 - (i / 48) * Math.PI * 2;
    points.push(x + r * Math.cos(angle), y + r * Math.sin(angle));
  }
  return points;
}

function winding(polygon: number[], x: number, y: number): number {
  let total = 0;
  for (let i = 0; i < polygon.length; i += 2) {
    const j = (i + 2) % polygon.length;
    const [x1, y1, x2, y2] = [polygon[i], polygon[i + 1], polygon[j], polygon[j + 1]];
    const side = (x2 - x1) * (y - y1) - (x - x1) * (y2 - y1);
    if (y1 <= y && y2 > y && side > 0) total++;
    else if (y1 > y && y2 <= y && side < 0) total--;
  }
  return total;
}

// The share of the cover the shape fills under the nonzero rule, the way the mask draws it, or, with `separately`, the
// share inside any one of its parts. The two differ where parts winding opposite ways cancel out.
function coverage(shape: CometBlurShape, width: number, height: number, separately = false): number {
  const polygons = [...shape.polygons, ...shape.circles.map(circlePolygon)];
  let inside = 0;
  let all = 0;
  for (let x = 2; x < width; x += 5) {
    for (let y = 2; y < height; y += 5) {
      all++;
      const windings = polygons.map((polygon) => winding(polygon, x, y));
      const filled = separately ? windings.some((w) => w !== 0) : windings.reduce((sum, w) => sum + w, 0) !== 0;
      if (filled) inside++;
    }
  }
  return inside / all;
}

describe('cometBlurShape', () => {
  test('draws nothing while the page is not pulled', () => {
    expect(cometBlurShape(0, 390, 340)).toEqual({ polygons: [], circles: [] });
    expect(cometBlurPath(0, 390, 340)).toBe('');
  });

  test('blurs only the two comets on the way in', () => {
    const shape = cometBlurShape(45, 390, 340);
    expect(shape.circles).toHaveLength(2);
    expect(coverage(shape, 390, 340)).toBeLessThan(0.15);
  });

  test('blurs about half the cover while the comets spiral out', () => {
    const share = coverage(cometBlurShape(132, 390, 340), 390, 340);
    expect(share).toBeGreaterThan(0.3);
    expect(share).toBeLessThan(0.7);
  });

  test('leaves no holes where its parts overlap', () => {
    for (const pull of [30, 70, 89, 100, 120, 140, 160]) {
      const shape = cometBlurShape(pull, 390, 340);
      expect(coverage(shape, 390, 340)).toBe(coverage(shape, 390, 340, true));
    }
  });

  test.each([
    ['an event cover', 390, 340],
    ['a wide phone', 440, 340],
    ['a profile cover', 390, 200],
  ])('blurs all of %s once pulled far enough', (_, width, height) => {
    expect(coverage(cometBlurShape(175, width, height), width, height)).toBe(1);
    expect(coverage(cometBlurShape(260, width, height), width, height)).toBe(1);
  });
});
