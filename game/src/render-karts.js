// Kart rendering: body, wheels, driver face, helmet, name plate,
// drift smoke, boost flames, shield bubble and spin stars.
import { INK, drawFace, drawPepper, roundRect, text } from './canvas-kit.js';
import { TRACK_VIEW, worldToScreen } from './render-track.js';

export function drawKarts(ctx, race, camera) {
  // Trails first, then karts back-to-front by screen y.
  for (const kart of race.karts) drawTrail(ctx, kart, camera);
  const sorted = race.karts.slice().sort((a, b) => a.y - b.y);
  for (const kart of sorted) drawKart(ctx, race, kart, camera);
}

function drawTrail(ctx, kart, camera) {
  kart.trail.forEach((point, i) => {
    if (!point.drift && !point.boost) return;
    const s = worldToScreen(camera, point.x, point.y);
    const fade = i / kart.trail.length;
    ctx.fillStyle = point.boost
      ? 'rgba(255,123,28,' + (0.16 + fade * 0.4) + ')'
      : 'rgba(255,250,240,' + (0.14 + fade * 0.42) + ')';
    ctx.beginPath();
    ctx.arc(s.x, s.y, 5 + fade * 11, 0, Math.PI * 2);
    ctx.fill();
  });
}

export function drawKart(ctx, race, kart, camera) {
  const s = worldToScreen(camera, kart.x, kart.y);
  if (s.x < TRACK_VIEW.x - 70 || s.x > TRACK_VIEW.x + TRACK_VIEW.w + 70 ||
      s.y < TRACK_VIEW.y - 70 || s.y > TRACK_VIEW.y + TRACK_VIEW.h + 70) return;
  const scale = camera.scale;
  ctx.save();
  ctx.translate(s.x, s.y);
  // Shadow.
  ctx.fillStyle = 'rgba(43,26,18,0.3)';
  ctx.beginPath();
  ctx.ellipse(3, 8 * scale, 30 * scale, 17 * scale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.rotate(kart.angle);
  ctx.scale(scale, scale);
  // Boost flames.
  if (kart.boost > 0) {
    for (const side of [-9, 9]) {
      const flicker = 26 + Math.sin(race.time * 40 + side) * 9;
      ctx.fillStyle = '#ff7b1c';
      ctx.beginPath();
      ctx.moveTo(-24, side);
      ctx.lineTo(-24 - flicker, side + 3);
      ctx.lineTo(-24, side + 7);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffd23f';
      ctx.beginPath();
      ctx.moveTo(-24, side + 2);
      ctx.lineTo(-24 - flicker * 0.55, side + 3.5);
      ctx.lineTo(-24, side + 5);
      ctx.closePath();
      ctx.fill();
    }
  }
  // Wheels.
  ctx.fillStyle = '#241a14';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  for (const [wx, wy] of [[16, -19], [16, 13], [-18, -20], [-18, 14]]) {
    roundRect(ctx, wx - 8, wy, 16, 9, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#c9b8a3';
    ctx.beginPath(); ctx.arc(wx, wy + 4.5, 3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#241a14';
  }
  // Body: nose, cockpit tub, rear wing.
  ctx.fillStyle = kart.racer.kart;
  ctx.lineWidth = 2.6;
  roundRect(ctx, -24, -16, 52, 32, 13);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  roundRect(ctx, 8, -13, 17, 26, 9);
  ctx.fill();
  ctx.fillStyle = kart.racer.helmet;
  roundRect(ctx, -30, -20, 10, 40, 4);
  ctx.fill();
  ctx.stroke();
  // Pepper badge on the nose.
  drawPepper(ctx, 19, 0, 15, Math.PI / 2);
  // Driver: shoulders, face, helmet stripe.
  ctx.fillStyle = kart.racer.helmet;
  ctx.beginPath();
  ctx.arc(-4, 0, 13.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  drawFace(ctx, -4, 0, 11.5, kart.racer, kart.spin > 0 ? 'dizzy' : 'grin');
  ctx.strokeStyle = kart.racer.kart;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(-4, 0, 12.6, Math.PI * 1.15, Math.PI * 1.85);
  ctx.stroke();
  ctx.restore();

  // Shield bubble.
  if (kart.shield > 0) {
    ctx.strokeStyle = 'rgba(157,44,90,0.9)';
    ctx.fillStyle = 'rgba(255,143,171,0.22)';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(s.x, s.y, 40 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  // Spin stars.
  if (kart.spin > 0) {
    for (let i = 0; i < 3; i++) {
      const a = race.time * 9 + i * 2.1;
      text(ctx, '*', s.x + Math.cos(a) * 26, s.y - 30 + Math.sin(a) * 7, 24, '#ffb703', 'center');
    }
  }
  // Name plate: position + short name; player gets a YOU arrow.
  const label = 'P' + kart.position + ' ' + kart.racer.short;
  ctx.font = '800 13px "Trebuchet MS", Verdana, sans-serif';
  const w = ctx.measureText(label).width + 14;
  ctx.fillStyle = kart.isPlayer ? '#c1272d' : 'rgba(43,26,18,0.82)';
  ctx.strokeStyle = '#fff6e5';
  ctx.lineWidth = 2;
  roundRect(ctx, s.x - w / 2, s.y - 52 * scale, w, 20, 10);
  ctx.fill();
  ctx.stroke();
  text(ctx, label, s.x, s.y - 52 * scale + 11, 13, '#fff6e5', 'center');
  if (kart.isPlayer) {
    ctx.fillStyle = '#c1272d';
    ctx.beginPath();
    ctx.moveTo(s.x - 8, s.y - 32 * scale);
    ctx.lineTo(s.x + 8, s.y - 32 * scale);
    ctx.lineTo(s.x, s.y - 22 * scale);
    ctx.closePath();
    ctx.fill();
  }
  // Held item pip.
  if (kart.item) {
    ctx.fillStyle = kart.item.colour;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(s.x + 30 * scale, s.y - 26 * scale, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    text(ctx, '?', s.x + 30 * scale, s.y - 25 * scale, 13, '#ffffff', 'center');
  }
}
