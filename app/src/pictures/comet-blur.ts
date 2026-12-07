// Written with the help of Claude

// Where the blur shows on a cover pulled past its top: two comets fly in and meet in the middle, then spiral back out
// to their sides, widening until the whole cover is blurred. In the cover's own pixels; runs on the UI thread.

// The pull, in px, at which the comets meet, and at which the cover is blurred all over.
const MEET_PULL = 90;
const FULL_PULL = 175;
// The comets' paths, as fractions of the cover: one in low from the left edge, one in along the top from the right,
// both ending where they meet.
const PATHS = [
  [-0.062, 0.206, 0.103, 0.882, 0.641, 0.853],
  [1.062, 0.088, 0.872, -0.059, 0.308, 0.029],
];
const MEET_X = 0.5;
const MEET_Y = 0.465;
// After meeting, both arms turn 480° the same way at one pitch, so the gap between them stays even, and end past the
// cover's corners.
const SWEEP = (480 / 180) * Math.PI;
// A comet head's radius as it flies in, in px on the design cover, from far away to the meeting.
const HEAD_FAR = 12;
const HEAD_MET = 19;
// A head's radius against its tail's width where they join.
const HEAD_TO_TAIL = 0.55;
// The cover these sizes were drawn for: 390 px wide, 340 px tall.
const DESIGN_REACH = 290;

// A polygon as x, y pairs, or a circle as x, y and radius.
export type CometBlurShape = { polygons: number[][]; circles: number[][] };

function clamp01(x: number): number {
  'worklet';
  return Math.max(0, Math.min(1, x));
}

function smooth(t: number): number {
  'worklet';
  return t * t * (3 - 2 * t);
}

// A point on comet `c`'s path, a cubic Bézier from its start to the meeting point.
function onPath(c: number, u: number, width: number, height: number): number[] {
  'worklet';
  const p = PATHS[c];
  const v = 1 - u;
  const a = v * v * v;
  const b = 3 * v * v * u;
  const d = 3 * v * u * u;
  const e = u * u * u;
  return [
    (a * p[0] + b * p[2] + d * p[4] + e * MEET_X) * width,
    (a * p[1] + b * p[3] + d * p[5] + e * MEET_Y) * height,
  ];
}

// The outline of a line through `points` (x, y pairs) that is `widths[i]` wide at point i: one side forward, the other
// back. Every outline and circle of a shape winds the same way, so overlaps add up under the nonzero fill rule.
function outline(points: number[], widths: number[]): number[] {
  'worklet';
  const n = points.length / 2;
  const left: number[] = [];
  const right: number[] = [];
  for (let i = 0; i < n; i++) {
    const prev = Math.max(i - 1, 0);
    const next = Math.min(i + 1, n - 1);
    const dx = points[next * 2] - points[prev * 2];
    const dy = points[next * 2 + 1] - points[prev * 2 + 1];
    const length = Math.hypot(dx, dy) || 1;
    const half = widths[i] / 2;
    const nx = (-dy / length) * half;
    const ny = (dx / length) * half;
    left.push(points[i * 2] + nx, points[i * 2 + 1] + ny);
    right.push(points[i * 2] - nx, points[i * 2 + 1] - ny);
  }
  for (let i = n - 1; i >= 0; i--) left.push(right[i * 2], right[i * 2 + 1]);
  return left;
}

export function cometBlurShape(pull: number, width: number, height: number): CometBlurShape {
  'worklet';
  const shape: CometBlurShape = { polygons: [], circles: [] };
  if (pull < 1 || width <= 0 || height <= 0) return shape;
  const meetX = MEET_X * width;
  const meetY = MEET_Y * height;
  const reachEnd = Math.hypot(Math.max(meetX, width - meetX), Math.max(meetY, height - meetY)) + 40;
  const unit = reachEnd / DESIGN_REACH;
  const travel = smooth(clamp01(pull / MEET_PULL));
  const spread = clamp01((pull - MEET_PULL) / (FULL_PULL - MEET_PULL));

  // In: a round head and a tail thinning out behind it. The tails draw into the heads as they meet, so the meeting
  // leaves one round blot in the middle.
  if (spread === 0) {
    const tail = 0.38 * (1 - smooth(clamp01((travel - 0.6) / 0.4)));
    const head = (HEAD_FAR + (HEAD_MET - HEAD_FAR) * travel) * unit;
    const from = Math.max(0, travel - tail);
    for (let c = 0; c < PATHS.length; c++) {
      const points: number[] = [];
      const widths: number[] = [];
      for (let j = 0; j <= 16; j++) {
        const point = onPath(c, from + ((travel - from) * j) / 16, width, height);
        points.push(point[0], point[1]);
        widths.push(2 * unit + 2 * head * Math.pow(j / 16, 1.6) * 0.85);
      }
      shape.polygons.push(outline(points, widths));
      const tip = onPath(c, travel, width, height);
      shape.circles.push([tip[0], tip[1], head]);
    }
    return shape;
  }

  // Out: each arm is a comet's tail, coming to a point at the meeting and widest at the head. The heads leave the meeting as big as
  // they came in and grow steadily; towards the end the taper evens out and the arms grow past the gap between them,
  // so the cover closes up everywhere at once.
  const pitch = reachEnd / SWEEP;
  const gap = pitch * Math.PI;
  const reach = SWEEP * (1 - Math.pow(1 - spread, 2));
  const tipRadius = pitch * reach;
  const metWidth = (HEAD_MET * unit) / HEAD_TO_TAIL;
  const armWidth = metWidth + (gap * 1.35 - metWidth) * Math.pow(spread, 1.6);
  const thinnest = smooth(clamp01((spread - 0.55) / 0.45));
  // Where the evened-out tails cross at the meeting point, their outlines fold over and miss spots, so a disc as wide as
  // a tail there fills it; while the tails come to a point it has no size.
  if (thinnest > 0) shape.circles.push([meetX, meetY, (armWidth * thinnest) / 2]);
  const steps = Math.max(2, Math.ceil(64 * (reach / SWEEP)));
  for (let c = 0; c < PATHS.length; c++) {
    // Each arm leaves the middle the way its comet came in.
    const angle = Math.atan2(PATHS[c][5] * height - meetY, PATHS[c][4] * width - meetX);
    const points: number[] = [];
    const widths: number[] = [];
    for (let j = 0; j <= steps; j++) {
      const turn = (reach * j) / steps;
      const radius = pitch * turn;
      points.push(meetX + radius * Math.cos(angle + turn), meetY + radius * Math.sin(angle + turn));
      widths.push(armWidth * (thinnest + (1 - thinnest) * Math.pow(Math.min(radius / tipRadius, 1), 1.4)));
    }
    shape.polygons.push(outline(points, widths));
    shape.circles.push([points[steps * 2], points[steps * 2 + 1], armWidth * HEAD_TO_TAIL]);
  }
  return shape;
}

// SVG path data for a shape. A circle is two half arcs from its bottom, through its right, the way the outlines wind.
export function cometBlurPath(pull: number, width: number, height: number): string {
  'worklet';
  const shape = cometBlurShape(pull, width, height);
  let d = '';
  for (const polygon of shape.polygons) {
    d += `M${polygon[0].toFixed(1)} ${polygon[1].toFixed(1)}`;
    for (let i = 2; i < polygon.length; i += 2) d += `L${polygon[i].toFixed(1)} ${polygon[i + 1].toFixed(1)}`;
    d += 'Z';
  }
  for (const [x, y, r] of shape.circles) {
    const radius = r.toFixed(1);
    d +=
      `M${x.toFixed(1)} ${(y + r).toFixed(1)}A${radius} ${radius} 0 1 0 ${x.toFixed(1)} ${(y - r).toFixed(1)}` +
      `A${radius} ${radius} 0 1 0 ${x.toFixed(1)} ${(y + r).toFixed(1)}Z`;
  }
  return d;
}
