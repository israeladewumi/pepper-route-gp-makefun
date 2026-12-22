// Canvas helpers: panels, chips, bars, faces. Warm market palette,
// never neon-on-black.
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const INK = '#2b1a12';
export const CREAM = '#fff6e5';
export const PEPPER = '#c1272d';
export const GOLD = '#ffb703';

export function panel(ctx, x, y, w, h, fill) {
  ctx.fillStyle = fill || 'rgba(255,246,229,0.94)';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  roundRect(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.stroke();
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function text(ctx, str, x, y, size, colour, align, weight) {
  ctx.fillStyle = colour || INK;
  ctx.font = (weight || '800') + ' ' + size + 'px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

export function chip(ctx, str, x, y, fill, colour, size) {
  ctx.font = '800 ' + (size || 15) + 'px "Trebuchet MS", Verdana, sans-serif';
  const w = ctx.measureText(str).width + 22;
  ctx.fillStyle = fill;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.5;
  roundRect(ctx, x, y, w, (size || 15) + 16, 15);
  ctx.fill();
  ctx.stroke();
  text(ctx, str, x + w / 2, y + ((size || 15) + 16) / 2 + 1, size || 15, colour || '#ffffff', 'center');
  return w;
}

export function bar(ctx, x, y, w, h, fraction, fill, track) {
  ctx.fillStyle = track || '#e8dcc4';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.fill();
  ctx.stroke();
  const inner = Math.max(0, Math.min(1, fraction)) * (w - 4);
  if (inner > 4) {
    ctx.fillStyle = fill;
    roundRect(ctx, x + 2, y + 2, inner, h - 4, (h - 4) / 2);
    ctx.fill();
  }
}

// A racer face: skin, hair, eyes, grin. Used on karts and catalog.
export function drawFace(ctx, x, y, r, racer, mood) {
  ctx.fillStyle = racer.skin;
  ctx.strokeStyle = INK;
  ctx.lineWidth = Math.max(2, r * 0.09);
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Hair cap.
  ctx.fillStyle = racer.hair;
  ctx.beginPath();
  ctx.arc(x, y - r * 0.18, r * 0.92, Math.PI * 1.05, Math.PI * 1.95);
  ctx.quadraticCurveTo(x, y - r * 0.55, x - r * 0.92, y - r * 0.18);
  ctx.closePath();
  ctx.fill();
  // Eyes.
  ctx.fillStyle = '#ffffff';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(x + side * r * 0.36, y + r * 0.02, r * 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(x + side * r * 0.36 + r * 0.05, y + r * 0.04, r * 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
  }
  // Brows + grin (or dizzy X eyes when spun).
  ctx.strokeStyle = INK;
  ctx.lineWidth = Math.max(2, r * 0.08);
  if (mood === 'dizzy') {
    for (const side of [-1, 1]) {
      const ex = x + side * r * 0.36;
      ctx.beginPath();
      ctx.moveTo(ex - r * 0.14, y - r * 0.12);
      ctx.lineTo(ex + r * 0.14, y + r * 0.16);
      ctx.moveTo(ex + r * 0.14, y - r * 0.12);
      ctx.lineTo(ex - r * 0.14, y + r * 0.16);
      ctx.stroke();
    }
  }
  ctx.beginPath();
  ctx.arc(x, y + r * 0.34, r * 0.42, Math.PI * 0.15, Math.PI * 0.85);
  ctx.stroke();
  // Cheeks.
  ctx.fillStyle = 'rgba(230,57,70,0.45)';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(x + side * r * 0.62, y + r * 0.36, r * 0.16, 0, Math.PI * 2);
    ctx.fill();
  }
}

// Pepper glyph: red body, green stem. The game's signature mark.
export function drawPepper(ctx, x, y, size, angle) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle || 0.5);
  ctx.fillStyle = PEPPER;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -size * 0.5);
  ctx.quadraticCurveTo(size * 0.55, -size * 0.1, size * 0.12, size * 0.62);
  ctx.quadraticCurveTo(0, size * 0.8, -size * 0.12, size * 0.62);
  ctx.quadraticCurveTo(-size * 0.55, -size * 0.1, 0, -size * 0.5);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = '#2e7d32';
  ctx.lineWidth = Math.max(2, size * 0.14);
  ctx.beginPath();
  ctx.moveTo(0, -size * 0.5);
  ctx.quadraticCurveTo(size * 0.2, -size * 0.85, size * 0.45, -size * 0.8);
  ctx.stroke();
  ctx.restore();
}
