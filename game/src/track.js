// Procedural closed-spline circuits from seeds. Catmull-Rom through
// seeded control points, sampled evenly; curvature feeds the pepper
// racing line and AI braking.
import { TRACK_SAMPLES, TRACK_WIDTH, seededRandom } from './config.js';

export function buildTrack(circuit, mirror) {
  const random = seededRandom(circuit.seed);
  const controlCount = 10 + Math.floor(random() * 4); // 10..13 corners
  const controls = [];
  for (let i = 0; i < controlCount; i++) {
    const angle = (i / controlCount) * Math.PI * 2;
    const radius = 430 + random() * 300 + Math.sin(angle * 3 + circuit.seed) * 70;
    controls.push({
      x: Math.cos(angle) * radius * 1.28 * (mirror ? -1 : 1),
      y: Math.sin(angle) * radius * 0.82,
    });
  }
  const points = [];
  for (let i = 0; i < TRACK_SAMPLES; i++) {
    const t = (i / TRACK_SAMPLES) * controlCount;
    const i0 = Math.floor(t) % controlCount;
    const frac = t - Math.floor(t);
    const p0 = controls[(i0 + controlCount - 1) % controlCount];
    const p1 = controls[i0];
    const p2 = controls[(i0 + 1) % controlCount];
    const p3 = controls[(i0 + 2) % controlCount];
    points.push({
      x: catmull(p0.x, p1.x, p2.x, p3.x, frac),
      y: catmull(p0.y, p1.y, p2.y, p3.y, frac),
    });
  }
  // Tangents, normals, curvature, pepper-line offset per sample.
  let length = 0;
  for (let i = 0; i < TRACK_SAMPLES; i++) {
    const prev = points[(i + TRACK_SAMPLES - 1) % TRACK_SAMPLES];
    const next = points[(i + 1) % TRACK_SAMPLES];
    const dx = next.x - prev.x;
    const dy = next.y - prev.y;
    const len = Math.hypot(dx, dy) || 1;
    points[i].tx = dx / len;
    points[i].ty = dy / len;
    points[i].nx = -points[i].ty;
    points[i].ny = points[i].tx;
    const seg = Math.hypot(points[(i + 1) % TRACK_SAMPLES].x - points[i].x,
      points[(i + 1) % TRACK_SAMPLES].y - points[i].y);
    length += seg;
    points[i].seg = seg;
  }
  for (let i = 0; i < TRACK_SAMPLES; i++) {
    const a = points[(i + TRACK_SAMPLES - 6) % TRACK_SAMPLES];
    const b = points[(i + 6) % TRACK_SAMPLES];
    const cross = a.tx * b.ty - a.ty * b.tx;
    points[i].curve = cross;
    // Pepper line hugs the inside of each bend.
    points[i].pepperOffset = clamp(-cross * 130, -TRACK_WIDTH * 0.34, TRACK_WIDTH * 0.34);
  }
  // Item pickup pads: rows of 3 across the road, every 30 samples.
  const pads = [];
  for (let i = 18; i < TRACK_SAMPLES; i += 30) {
    for (const side of [-0.3, 0, 0.3]) {
      const p = points[i];
      pads.push({
        sample: i,
        x: p.x + p.nx * TRACK_WIDTH * side,
        y: p.y + p.ny * TRACK_WIDTH * side,
        cooldown: 0,
      });
    }
  }
  return { circuit, points, length, width: TRACK_WIDTH, pads, mirror: !!mirror };
}

function catmull(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return 0.5 * ((2 * p1) + (-p0 + p2) * t +
    (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
    (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
}

export function clamp(v, lo, hi) {
  return v < lo ? lo : (v > hi ? hi : v);
}

// Nearest sample near a hint index (karts never teleport far).
export function nearestSample(track, x, y, hint) {
  let best = hint;
  let bestDist = Infinity;
  for (let d = -28; d <= 28; d++) {
    const i = ((hint + d) % TRACK_SAMPLES + TRACK_SAMPLES) % TRACK_SAMPLES;
    const p = track.points[i];
    const dist = (p.x - x) * (p.x - x) + (p.y - y) * (p.y - y);
    if (dist < bestDist) { bestDist = dist; best = i; }
  }
  return best;
}

// Signed lateral offset from the centre line, in world units.
export function lateralOffset(track, sample, x, y) {
  const p = track.points[sample];
  return (x - p.x) * p.nx + (y - p.y) * p.ny;
}

// Grid slot on the start straight: two columns behind the line.
export function gridSlot(track, place) {
  const back = 14 + Math.floor(place / 2) * 13;
  const sample = ((TRACK_SAMPLES - back) % TRACK_SAMPLES + TRACK_SAMPLES) % TRACK_SAMPLES;
  const p = track.points[sample];
  const side = place % 2 === 0 ? -0.24 : 0.24;
  return {
    sample,
    x: p.x + p.nx * TRACK_WIDTH * side,
    y: p.y + p.ny * TRACK_WIDTH * side,
    angle: Math.atan2(p.ty, p.tx),
  };
}
