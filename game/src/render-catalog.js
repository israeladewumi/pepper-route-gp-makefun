// Catalog screen: 12 circuits with mini track outlines, 8 racers
// with faces and stats, 12 items with effects. One dense sales panel.
import { CIRCUITS } from './circuits.js';
import { RACERS } from './racers.js';
import { ITEMS } from './items.js';
import { MODES, TRACK_SAMPLES } from './config.js';
import { buildTrack } from './track.js';
import { INK, PEPPER, bar, drawFace, drawPepper, panel, roundRect, text } from './canvas-kit.js';
import { drawTopBanner } from './render-hud.js';

const miniTracks = new Map();
function miniTrack(circuit) {
  if (!miniTracks.has(circuit.id)) miniTracks.set(circuit.id, buildTrack(circuit, false));
  return miniTracks.get(circuit.id);
}

export function drawCatalog(ctx, selectedCircuit, selectedRacer) {
  ctx.fillStyle = '#f7e3ba';
  ctx.fillRect(0, 0, 1280, 720);
  drawTopBanner(ctx, null, 'CATALOG · pick with 1-9/0/-/= circuits, TAB racer, ENTER race');
  // Circuits grid: 6 x 2.
  panel(ctx, 16, 74, 1248, 268);
  text(ctx, '12 CIRCUITS - every seed grows a different spline, grip and hazard', 34, 96, 20, PEPPER, 'left');
  CIRCUITS.forEach((circuit, i) => {
    const col = i % 6;
    const row = Math.floor(i / 6);
    const x = 30 + col * 205;
    const y = 112 + row * 112;
    const selected = circuit.id === selectedCircuit;
    ctx.fillStyle = circuit.ground;
    ctx.strokeStyle = selected ? PEPPER : INK;
    ctx.lineWidth = selected ? 4.5 : 2.2;
    roundRect(ctx, x, y, 192, 102, 12);
    ctx.fill();
    ctx.stroke();
    drawMiniOutline(ctx, circuit, x + 8, y + 6, 104, 62);
    text(ctx, String(i + 1), x + 176, y + 18, 17, circuit.accent, 'right');
    text(ctx, circuit.name, x + 10, y + 80, 15.5, INK, 'left');
    text(ctx, 'grip ' + circuit.grip.toFixed(2) + ' · ' + circuit.hazard, x + 10, y + 95, 12, '#5d4630', 'left');
    if (selected) text(ctx, 'NEXT RACE', x + 182, y + 95, 11.5, PEPPER, 'right');
  });
  // Racers row: 8 faces + stats.
  panel(ctx, 16, 352, 1248, 168);
  text(ctx, '8 RACERS - faces, karts and stats (SPD / ACC / GRIP / NERVE)', 34, 374, 20, PEPPER, 'left');
  RACERS.forEach((racer, i) => {
    const x = 30 + i * 154;
    const y = 390;
    const selected = racer.id === selectedRacer;
    ctx.fillStyle = selected ? '#ffe3a3' : '#fffaf0';
    ctx.strokeStyle = selected ? PEPPER : INK;
    ctx.lineWidth = selected ? 4 : 2.2;
    roundRect(ctx, x, y, 142, 118, 12);
    ctx.fill();
    ctx.stroke();
    // Mini kart top-down with face.
    ctx.fillStyle = racer.kart;
    roundRect(ctx, x + 16, y + 16, 52, 34, 12);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.stroke();
    drawFace(ctx, x + 42, y + 33, 14, racer, 'grin');
    text(ctx, racer.name, x + 76, y + 26, 16.5, INK, 'left');
    text(ctx, selected ? 'YOU' : racer.short, x + 76, y + 46, 13, selected ? PEPPER : '#6b4a2b', 'left');
    const stats = [['SPD', racer.speed], ['ACC', racer.accel], ['GRP', racer.grip], ['NRV', racer.nerve]];
    stats.forEach(([label, value], s) => {
      const sy = y + 64 + s * 13.5;
      text(ctx, label, x + 10, sy, 10.5, '#6b4a2b', 'left');
      bar(ctx, x + 42, sy - 5, 88, 9, value / 10, racer.kart, '#eadfc6');
    });
  });
  // Items row: 12 chips with effects.
  panel(ctx, 16, 530, 1248, 118);
  text(ctx, '12 ITEMS - comeback-weighted: further back, hotter draws', 34, 552, 20, PEPPER, 'left');
  ITEMS.forEach((item, i) => {
    const col = i % 6;
    const row = Math.floor(i / 6);
    const x = 30 + col * 205;
    const y = 568 + row * 38;
    ctx.fillStyle = item.colour;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    roundRect(ctx, x, y, 192, 32, 10);
    ctx.fill();
    ctx.stroke();
    text(ctx, item.icon, x + 10, y + 17, 13, '#ffffff', 'left');
    text(ctx, item.name, x + 182, y + 17, 14, '#ffffff', 'right');
  });
  // Modes strip.
  ctx.fillStyle = '#2b1a12';
  ctx.fillRect(0, 656, 1280, 64);
  text(ctx, '6 MODES:', 24, 688, 18, '#ffb703', 'left');
  let mx = 122;
  for (const mode of MODES) {
    ctx.font = '800 15px "Trebuchet MS", Verdana, sans-serif';
    const label = mode.name + ' (' + mode.rule + ')';
    text(ctx, label, mx, 688, 14.5, '#fff6e5', 'left');
    mx += ctx.measureText(label).width + 26;
    if (mx > 1120) break;
  }
  drawPepper(ctx, 1246, 688, 30, 0.5);
}

function drawMiniOutline(ctx, circuit, x, y, w, h) {
  const track = miniTrack(circuit);
  const pts = track.points;
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const p of pts) {
    minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x);
    minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y);
  }
  const scale = Math.min(w / (maxX - minX), h / (maxY - minY));
  ctx.strokeStyle = '#fff6e5';
  ctx.lineWidth = 8;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  for (let i = 0; i <= TRACK_SAMPLES; i += 5) {
    const p = pts[i % TRACK_SAMPLES];
    const sx = x + w / 2 + (p.x - (minX + maxX) / 2) * scale;
    const sy = y + h / 2 + (p.y - (minY + maxY) / 2) * scale;
    if (i === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
  }
  ctx.closePath();
  ctx.stroke();
  ctx.strokeStyle = circuit.road;
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.strokeStyle = '#ff7b1c';
  ctx.lineWidth = 1.8;
  ctx.setLineDash([4, 4]);
  ctx.stroke();
  ctx.setLineDash([]);
}
