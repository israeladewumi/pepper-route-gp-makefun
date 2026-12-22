// Track rendering: themed ground, kerbs, road, the orange pepper
// racing line, start grid, item pads, hazards and scenery.
import { TRACK_SAMPLES, seededRandom } from './config.js';
import { INK, drawPepper, roundRect, text } from './canvas-kit.js';

export const TRACK_VIEW = { x: 16, y: 74, w: 884, h: 578 };

export function cameraFor(race) {
  const p = race.player;
  const ahead = race.track.points[(p.sample + 26) % TRACK_SAMPLES];
  return {
    x: p.x * 0.62 + ahead.x * 0.38,
    y: p.y * 0.62 + ahead.y * 0.38,
    scale: 1.06,
  };
}

export function worldToScreen(camera, x, y) {
  return {
    x: TRACK_VIEW.x + TRACK_VIEW.w / 2 + (x - camera.x) * camera.scale,
    y: TRACK_VIEW.y + TRACK_VIEW.h / 2 + (y - camera.y) * camera.scale,
  };
}

function ribbon(ctx, race, camera, offsetFn, width, style, dash) {
  const pts = race.track.points;
  ctx.strokeStyle = style;
  ctx.lineWidth = width * camera.scale;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  if (dash) ctx.setLineDash(dash);
  ctx.beginPath();
  for (let i = 0; i <= TRACK_SAMPLES; i++) {
    const p = pts[i % TRACK_SAMPLES];
    const off = offsetFn(p);
    const s = worldToScreen(camera, p.x + p.nx * off, p.y + p.ny * off);
    if (i === 0) ctx.moveTo(s.x, s.y); else ctx.lineTo(s.x, s.y);
  }
  ctx.closePath();
  ctx.stroke();
  ctx.setLineDash([]);
}

export function drawTrack(ctx, race, camera) {
  const circuit = race.circuit;
  ctx.save();
  roundRect(ctx, TRACK_VIEW.x, TRACK_VIEW.y, TRACK_VIEW.w, TRACK_VIEW.h, 18);
  ctx.clip();
  // Themed ground with a woven checker of two tones.
  ctx.fillStyle = circuit.ground;
  ctx.fillRect(TRACK_VIEW.x, TRACK_VIEW.y, TRACK_VIEW.w, TRACK_VIEW.h);
  const cell = 58;
  ctx.fillStyle = circuit.ground2;
  const ox = ((-camera.x * camera.scale) % (cell * 2) + cell * 2) % (cell * 2);
  const oy = ((-camera.y * camera.scale) % (cell * 2) + cell * 2) % (cell * 2);
  for (let gx = -2; gx < TRACK_VIEW.w / cell + 2; gx++) {
    for (let gy = -2; gy < TRACK_VIEW.h / cell + 2; gy++) {
      if ((gx + gy) % 2 === 0) {
        ctx.fillRect(TRACK_VIEW.x + gx * cell + ox - cell, TRACK_VIEW.y + gy * cell + oy - cell, cell, cell);
      }
    }
  }
  drawScenery(ctx, race, camera);
  // Kerbs: alternating pepper-red and cream blocks under the road edge.
  ribbon(ctx, race, camera, () => 0, race.track.width + 26, '#fff6e5');
  ribbon(ctx, race, camera, () => 0, race.track.width + 26, circuit.accent, [26, 26]);
  // Road surface.
  ribbon(ctx, race, camera, () => 0, race.track.width, circuit.road);
  ribbon(ctx, race, camera, () => 0, race.track.width - 14, shade(circuit.road));
  // Centre dashes.
  ribbon(ctx, race, camera, () => 0, 4, 'rgba(255,246,229,0.75)', [18, 22]);
  // THE PEPPER LINE: orange racing line hugging each bend's inside.
  ribbon(ctx, race, camera, p => p.pepperOffset, 9, '#ff7b1c', [16, 10]);
  ribbon(ctx, race, camera, p => p.pepperOffset, 3.5, '#ffd23f', [16, 10]);
  drawStartGrid(ctx, race, camera);
  drawPads(ctx, race, camera);
  drawHazards(ctx, race, camera);
  ctx.restore();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  roundRect(ctx, TRACK_VIEW.x, TRACK_VIEW.y, TRACK_VIEW.w, TRACK_VIEW.h, 18);
  ctx.stroke();
}

function shade(hex) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, ((n >> 16) & 255) + 22);
  const g = Math.min(255, ((n >> 8) & 255) + 18);
  const b = Math.min(255, (n & 255) + 12);
  return 'rgb(' + r + ',' + g + ',' + b + ')';
}

function drawStartGrid(ctx, race, camera) {
  const pts = race.track.points;
  // Chequered finish line across the road at sample 0.
  const p = pts[0];
  const cols = 8;
  const rows = 2;
  for (let c = 0; c < cols; c++) {
    for (let r = 0; r < rows; r++) {
      const off = -race.track.width / 2 + (c + 0.5) * (race.track.width / cols);
      const along = (r - 0.5) * 13;
      const s = worldToScreen(camera,
        p.x + p.nx * off + p.tx * along,
        p.y + p.ny * off + p.ty * along);
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(Math.atan2(p.ty, p.tx));
      ctx.fillStyle = (c + r) % 2 === 0 ? '#1c1410' : '#fff6e5';
      const w = race.track.width / cols * camera.scale;
      ctx.fillRect(-7 * camera.scale, -w / 2, 13 * camera.scale, w);
      ctx.restore();
    }
  }
  // Grid slot outlines behind the line (karts on a grid).
  for (let place = 0; place < 8; place++) {
    const back = 14 + Math.floor(place / 2) * 13;
    const sample = ((TRACK_SAMPLES - back) % TRACK_SAMPLES + TRACK_SAMPLES) % TRACK_SAMPLES;
    const gp = pts[sample];
    const side = place % 2 === 0 ? -0.24 : 0.24;
    const s = worldToScreen(camera, gp.x + gp.nx * race.track.width * side, gp.y + gp.ny * race.track.width * side);
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(Math.atan2(gp.ty, gp.tx));
    ctx.strokeStyle = 'rgba(255,246,229,0.85)';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(-24 * camera.scale, -17 * camera.scale, 48 * camera.scale, 34 * camera.scale);
    ctx.restore();
  }
  const labelAt = worldToScreen(camera, p.x + p.nx * (race.track.width / 2 + 34), p.y + p.ny * (race.track.width / 2 + 34));
  if (labelAt.x > TRACK_VIEW.x && labelAt.x < TRACK_VIEW.x + TRACK_VIEW.w &&
      labelAt.y > TRACK_VIEW.y && labelAt.y < TRACK_VIEW.y + TRACK_VIEW.h) {
    text(ctx, 'START / FINISH', labelAt.x, labelAt.y, 17, '#fff6e5', 'center');
    ctx.strokeStyle = INK;
  }
}

function drawPads(ctx, race, camera) {
  if (!race.mode.items) return;
  for (const pad of race.track.pads) {
    const s = worldToScreen(camera, pad.x, pad.y);
    if (s.x < TRACK_VIEW.x - 30 || s.x > TRACK_VIEW.x + TRACK_VIEW.w + 30 ||
        s.y < TRACK_VIEW.y - 30 || s.y > TRACK_VIEW.y + TRACK_VIEW.h + 30) continue;
    const ready = pad.cooldown <= 0;
    const bob = Math.sin(race.time * 4 + pad.sample) * 3;
    ctx.fillStyle = ready ? '#ffb703' : 'rgba(200,190,170,0.55)';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    roundRect(ctx, s.x - 15, s.y - 15 + bob, 30, 30, 8);
    ctx.fill();
    ctx.stroke();
    text(ctx, '?', s.x, s.y + 1 + bob, 21, ready ? '#7f1d1d' : '#8a7a63', 'center');
  }
}

function drawHazards(ctx, race, camera) {
  for (const hazard of race.hazards) {
    const s = worldToScreen(camera, hazard.x, hazard.y);
    ctx.fillStyle = hazard.colour;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(s.x, s.y, 17, 11, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    text(ctx, 'PEEL!', s.x, s.y - 20, 13, '#7f1d1d', 'center');
  }
}

// Deterministic scenery: market stalls, palms, drums, lanterns by theme.
function drawScenery(ctx, race, camera) {
  const random = seededRandom(race.circuit.seed * 31 + 7);
  const kinds = {
    market: ['stall', 'crate', 'umbrella'], lagoon: ['palm', 'boat', 'reed'],
    dunes: ['dune', 'rock', 'shrub'], rain: ['puddle', 'umbrella', 'crate'],
    depot: ['bus', 'crate', 'cone'], palms: ['palm', 'shrub', 'rock'],
    night: ['lantern', 'stall', 'lantern'], clay: ['rock', 'shrub', 'dune'],
    harbour: ['container', 'crate', 'cone'], festival: ['drum', 'umbrella', 'lantern'],
    mangrove: ['palm', 'reed', 'rock'], pepper: ['pepperpile', 'stall', 'crate'],
  }[race.circuit.theme] || ['crate'];
  for (let i = 0; i < 190; i++) {
    const wx = (random() - 0.5) * 2600;
    const wy = (random() - 0.5) * 1800;
    const kind = kinds[Math.floor(random() * kinds.length)];
    const size = 16 + random() * 30;
    const s = worldToScreen(camera, wx, wy);
    if (s.x < TRACK_VIEW.x - 60 || s.x > TRACK_VIEW.x + TRACK_VIEW.w + 60 ||
        s.y < TRACK_VIEW.y - 60 || s.y > TRACK_VIEW.y + TRACK_VIEW.h + 60) continue;
    // Keep scenery off the road itself.
    let onRoad = false;
    for (let d = 0; d < TRACK_SAMPLES; d += 6) {
      const p = race.track.points[d];
      if ((p.x - wx) * (p.x - wx) + (p.y - wy) * (p.y - wy) < 95 * 95) { onRoad = true; break; }
    }
    if (onRoad) continue;
    drawProp(ctx, kind, s.x, s.y, size, race.circuit.accent);
  }
}

function drawProp(ctx, kind, x, y, size, accent) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  if (kind === 'stall') {
    ctx.fillStyle = '#fff6e5';
    ctx.fillRect(-size * 0.7, -size * 0.2, size * 1.4, size * 0.8);
    ctx.strokeRect(-size * 0.7, -size * 0.2, size * 1.4, size * 0.8);
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = i % 2 ? accent : '#ffd23f';
      ctx.beginPath();
      ctx.moveTo(-size * 0.8 + i * size * 0.4, -size * 0.2);
      ctx.lineTo(-size * 0.6 + i * size * 0.4, -size * 0.75);
      ctx.lineTo(-size * 0.4 + i * size * 0.4, -size * 0.2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    for (let i = 0; i < 5; i++) drawPepper(ctx, -size * 0.5 + i * size * 0.25, size * 0.25, size * 0.3, 0.4);
  } else if (kind === 'palm' || kind === 'reed') {
    ctx.strokeStyle = '#6b4a2b';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(0, size * 0.6); ctx.quadraticCurveTo(size * 0.2, 0, size * 0.35, -size * 0.5); ctx.stroke();
    ctx.strokeStyle = '#2e7d32';
    ctx.lineWidth = 4;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(size * 0.35, -size * 0.5);
      ctx.quadraticCurveTo(size * 0.35 + Math.cos(a) * size * 0.7, -size * 0.5 + Math.sin(a) * size * 0.4 - size * 0.25,
        size * 0.35 + Math.cos(a) * size * 0.95, -size * 0.5 + Math.sin(a) * size * 0.55);
      ctx.stroke();
    }
  } else if (kind === 'umbrella') {
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = i % 2 ? accent : '#fff6e5';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, size * 0.85, (i / 6) * Math.PI * 2, ((i + 1) / 6) * Math.PI * 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  } else if (kind === 'lantern') {
    ctx.fillStyle = '#ffb703';
    ctx.beginPath(); ctx.arc(0, 0, size * 0.45, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#e63946';
    ctx.fillRect(-size * 0.2, -size * 0.62, size * 0.4, size * 0.18);
    ctx.fillRect(-size * 0.2, size * 0.44, size * 0.4, size * 0.18);
  } else if (kind === 'drum') {
    ctx.fillStyle = '#c96a1e';
    ctx.beginPath(); ctx.ellipse(0, 0, size * 0.55, size * 0.42, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff6e5';
    ctx.beginPath(); ctx.ellipse(0, -size * 0.08, size * 0.42, size * 0.3, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  } else if (kind === 'pepperpile') {
    for (let i = 0; i < 7; i++) {
      drawPepper(ctx, (i % 4 - 1.5) * size * 0.32, Math.floor(i / 4) * size * 0.3 - size * 0.15, size * 0.42, i * 0.7);
    }
  } else if (kind === 'bus' || kind === 'container' || kind === 'boat') {
    ctx.fillStyle = kind === 'bus' ? '#ffd23f' : (kind === 'boat' ? '#8a5a33' : accent);
    roundRect(ctx, -size, -size * 0.42, size * 2, size * 0.84, 8);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,246,229,0.9)';
    for (let i = 0; i < 4; i++) ctx.fillRect(-size * 0.8 + i * size * 0.45, -size * 0.28, size * 0.32, size * 0.3);
  } else if (kind === 'puddle') {
    ctx.fillStyle = 'rgba(120,180,210,0.75)';
    ctx.beginPath(); ctx.ellipse(0, 0, size * 0.9, size * 0.45, 0.3, 0, Math.PI * 2); ctx.fill();
  } else if (kind === 'dune') {
    ctx.strokeStyle = 'rgba(160,110,50,0.8)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(0, size * 0.4, size * (0.5 + i * 0.3), Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
    }
  } else if (kind === 'cone') {
    ctx.fillStyle = '#ff7b1c';
    ctx.beginPath(); ctx.moveTo(0, -size * 0.6); ctx.lineTo(size * 0.4, size * 0.5); ctx.lineTo(-size * 0.4, size * 0.5); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff6e5';
    ctx.fillRect(-size * 0.22, 0, size * 0.44, size * 0.16);
  } else { // crate, rock, shrub
    ctx.fillStyle = kind === 'shrub' ? '#4e9e4e' : (kind === 'rock' ? '#9a8a7a' : '#b98a5a');
    if (kind === 'crate') {
      ctx.fillRect(-size * 0.55, -size * 0.55, size * 1.1, size * 1.1);
      ctx.strokeRect(-size * 0.55, -size * 0.55, size * 1.1, size * 1.1);
      ctx.beginPath();
      ctx.moveTo(-size * 0.55, -size * 0.55); ctx.lineTo(size * 0.55, size * 0.55);
      ctx.moveTo(size * 0.55, -size * 0.55); ctx.lineTo(-size * 0.55, size * 0.55);
      ctx.stroke();
    } else {
      ctx.beginPath(); ctx.arc(0, 0, size * 0.55, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(size * 0.4, size * 0.2, size * 0.38, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
  }
  ctx.restore();
}
