// HUD: hook banner, position/lap, standings, minimap, item slot,
// speedometer, drift charge, score maths, medals and event log.
import { DRIFT_TIERS, HOOK, TRACK_SAMPLES, driftTierFor, formatScore, formatTime } from './config.js';
import { MEDALS } from './medals.js';
import { GOLD, INK, PEPPER, bar, chip, drawPepper, panel, roundRect, text } from './canvas-kit.js';

export function drawTopBanner(ctx, race, screenLabel) {
  ctx.fillStyle = '#7f1d1d';
  ctx.fillRect(0, 0, 1280, 64);
  ctx.fillStyle = '#c1272d';
  ctx.fillRect(0, 56, 1280, 8);
  drawPepper(ctx, 34, 32, 34, 0.5);
  text(ctx, 'PEPPER ROUTE GP', 60, 24, 27, '#fff6e5', 'left');
  text(ctx, HOOK, 60, 49, 15.5, '#ffd23f', 'left');
  const right = race
    ? race.circuit.name + '  ·  ' + race.mode.name + '  ·  ' + race.mode.rule
    : screenLabel;
  text(ctx, right, 1264, 24, 18, '#fff6e5', 'right');
  text(ctx, '12 circuits · 8 racers · 12 items · 96 medals · 6 modes', 1264, 49, 15, '#ffd9a0', 'right');
}

export function drawRaceHud(ctx, race, earnedCount) {
  const player = race.player;
  const x = 916;
  panel(ctx, x, 74, 348, 578);
  // Position + lap, huge.
  text(ctx, 'POS', x + 22, 102, 17, PEPPER, 'left');
  text(ctx, player.position + '/' + race.karts.length, x + 22, 140, 52, INK, 'left');
  text(ctx, 'LAP', x + 168, 102, 17, PEPPER, 'left');
  const lapLabel = player.finished ? 'FINISH' : player.lap + '/' + race.mode.laps;
  text(ctx, lapLabel, x + 168, 140, player.finished ? 34 : 52, INK, 'left');
  text(ctx, 'TIME ' + formatTime(race.time), x + 326, 102, 16, INK, 'right');
  text(ctx, 'BEST ' + (player.bestLap ? formatTime(player.bestLap) : '--:--.--'), x + 326, 126, 15, '#6b4a2b', 'right');
  if (player.lap >= race.mode.laps && !player.finished) {
    chip(ctx, 'FINAL LAP!', x + 196, 146, PEPPER, '#fff6e5', 15);
  }

  // Standings with colour dots and gaps.
  text(ctx, 'STANDINGS', x + 22, 192, 16, PEPPER, 'left');
  const leader = race.standings[0];
  race.standings.forEach((kart, i) => {
    const y = 214 + i * 27;
    if (kart.isPlayer) {
      ctx.fillStyle = '#ffe3a3';
      roundRect(ctx, x + 14, y - 12, 320, 24, 8);
      ctx.fill();
    }
    text(ctx, String(i + 1), x + 30, y, 16, INK, 'center');
    ctx.fillStyle = kart.racer.kart;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x + 56, y, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    text(ctx, kart.racer.name + (kart.isPlayer ? ' (YOU)' : ''), x + 74, y, 16.5, INK, 'left');
    const gap = kart.finished ? formatTime(kart.finishTime)
      : (i === 0 ? 'LEADER' : '+' + ((leader.progress - kart.progress) / 28).toFixed(1) + 's');
    text(ctx, gap, x + 326, y, 15, '#6b4a2b', 'right');
    if (kart.item) {
      ctx.fillStyle = kart.item.colour;
      ctx.beginPath(); ctx.arc(x + 238, y, 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      text(ctx, '?', x + 238, y + 1, 11, '#ffffff', 'center');
    }
  });

  drawMinimap(ctx, race, x + 22, 438, 150, 104);
  drawItemSlot(ctx, race, x + 188, 438);
  drawSpeedAndDrift(ctx, race, x + 22, 556);
  text(ctx, 'MEDALS ' + earnedCount + '/' + MEDALS.length, x + 326, 632, 16, PEPPER, 'right');
}

function drawMinimap(ctx, race, x, y, w, h) {
  ctx.fillStyle = race.circuit.ground2;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.5;
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.stroke();
  const pts = race.track.points;
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const p of pts) {
    minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x);
    minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y);
  }
  const scale = Math.min((w - 18) / (maxX - minX), (h - 18) / (maxY - minY));
  const map = (wx, wy) => ({
    x: x + w / 2 + (wx - (minX + maxX) / 2) * scale,
    y: y + h / 2 + (wy - (minY + maxY) / 2) * scale,
  });
  ctx.strokeStyle = '#fff6e5';
  ctx.lineWidth = 7;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  for (let i = 0; i <= TRACK_SAMPLES; i += 4) {
    const p = pts[i % TRACK_SAMPLES];
    const s = map(p.x, p.y);
    if (i === 0) ctx.moveTo(s.x, s.y); else ctx.lineTo(s.x, s.y);
  }
  ctx.closePath();
  ctx.stroke();
  ctx.strokeStyle = race.circuit.road;
  ctx.lineWidth = 4;
  ctx.stroke();
  // Start tick + kart dots.
  const start = map(pts[0].x, pts[0].y);
  ctx.fillStyle = '#1c1410';
  ctx.fillRect(start.x - 4, start.y - 4, 8, 8);
  for (const kart of race.karts) {
    const s = map(kart.x, kart.y);
    ctx.fillStyle = kart.racer.kart;
    ctx.strokeStyle = kart.isPlayer ? '#ffffff' : INK;
    ctx.lineWidth = kart.isPlayer ? 3 : 1.6;
    ctx.beginPath();
    ctx.arc(s.x, s.y, kart.isPlayer ? 6.5 : 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  text(ctx, 'MAP · ' + race.circuit.name.toUpperCase(), x + 4, y - 12, 12.5, PEPPER, 'left');
}

function drawItemSlot(ctx, race, x, y) {
  const item = race.player.item;
  text(ctx, 'ITEM [SPACE]', x, y - 12, 12.5, PEPPER, 'left');
  ctx.fillStyle = item ? item.colour : '#e8dcc4';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  roundRect(ctx, x, y, 138, 62, 12);
  ctx.fill();
  ctx.stroke();
  if (item) {
    text(ctx, item.icon, x + 69, y + 20, 19, '#ffffff', 'center');
    text(ctx, item.name, x + 69, y + 44, 14.5, '#ffffff', 'center');
  } else {
    text(ctx, 'EMPTY', x + 69, y + 20, 18, '#8a7a63', 'center');
    text(ctx, race.mode.items ? 'grab a ? pad' : 'no items here', x + 69, y + 44, 13.5, '#8a7a63', 'center');
  }
  const shield = race.player.shield > 0;
  const boost = race.player.boost > 0;
  text(ctx, shield ? 'ZOBO SHIELD UP' : (boost ? 'BOOSTING x' + race.player.boostPower.toFixed(2) : 'no shield · no boost'),
    x + 69, y + 80, 13.5, shield ? '#9d2c5a' : (boost ? '#e05a00' : '#8a7a63'), 'center');
}

function drawSpeedAndDrift(ctx, race, x, y) {
  const player = race.player;
  const kmh = Math.round(Math.abs(player.speed) * 0.42);
  text(ctx, 'SPEED', x, y, 13, PEPPER, 'left');
  text(ctx, kmh + ' km/h', x + 150, y, 22, INK, 'right');
  bar(ctx, x, y + 12, 150, 13, kmh / 165, player.boost > 0 ? '#ff7b1c' : '#2a9db8');
  // Drift charge with tier ticks: WARM / HOT / PEPPER.
  const tier = driftTierFor(player.driftCharge);
  text(ctx, 'DRIFT CHARGE', x + 168, y, 13, PEPPER, 'left');
  text(ctx, tier ? tier.name + ' x' + tier.tier : player.drifting ? 'charging...' : 'steer hard!',
    x + 304, y, 16, tier ? tier.colour : '#8a7a63', 'right');
  bar(ctx, x + 168, y + 12, 136, 13, player.driftCharge / 1.9, tier ? tier.colour : GOLD);
  for (const t of DRIFT_TIERS) {
    const tx = x + 168 + (t.charge / 1.9) * 136;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(tx, y + 10); ctx.lineTo(tx, y + 28); ctx.stroke();
  }
  text(ctx, 'release steer = boost · tighter line charges 1.6x', x + 152, y + 42, 13, '#6b4a2b', 'center');
}

export function drawBottomStrip(ctx, race) {
  panel(ctx, 16, 662, 1248, 48, '#2b1a12');
  const award = race.lastAward;
  if (award) {
    const maths = formatScore(award.base) + ' x (1 + DRIFT ' + award.driftTier +
      ' + COMBO ' + award.combo + ' + POS ' + award.positionBonus + ') = +' + formatScore(award.total);
    text(ctx, 'SCORE ' + formatScore(race.score), 34, 686, 24, GOLD, 'left');
    text(ctx, award.label + ': ' + maths, 300, 686, 18, '#fff6e5', 'left');
  } else {
    text(ctx, 'SCORE ' + formatScore(race.score), 34, 686, 24, GOLD, 'left');
    text(ctx, 'drift, overtake and land items to build the multiplier', 300, 686, 18, '#fff6e5', 'left');
  }
  text(ctx, 'COMBO x' + race.combo, 1264, 686, 19, '#ff8fab', 'right');
}

export function drawEventLog(ctx, race) {
  // Small event feed over the track's top-left corner.
  const lines = race.events.slice(0, 3);
  if (!lines.length) return;
  ctx.fillStyle = 'rgba(43,26,18,0.78)';
  roundRect(ctx, 28, 86, 430, 22 + lines.length * 24, 10);
  ctx.fill();
  lines.forEach((line, i) => {
    text(ctx, (i === 0 ? '> ' : '  ') + line, 42, 102 + i * 24, 15.5,
      i === 0 ? '#ffd23f' : '#fff6e5', 'left');
  });
}

export function drawCountdown(ctx, race) {
  if (race.state === 'countdown') {
    const n = Math.ceil(race.countdown);
    ctx.fillStyle = 'rgba(43,26,18,0.45)';
    roundRect(ctx, 330, 250, 300, 170, 22);
    ctx.fill();
    text(ctx, n > 0 ? String(n) : 'GO!', 480, 322, 96, '#ffd23f', 'center');
    text(ctx, 'hold UP to launch · steer hard to drift', 480, 396, 17, '#fff6e5', 'center');
  } else if (race.state === 'finished') {
    ctx.fillStyle = 'rgba(43,26,18,0.82)';
    roundRect(ctx, 240, 210, 480, 240, 22);
    ctx.fill();
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 4;
    roundRect(ctx, 240, 210, 480, 240, 22);
    ctx.stroke();
    text(ctx, 'FINISH P' + race.player.position + ' / ' + race.karts.length, 480, 262, 48, '#ffd23f', 'center');
    text(ctx, race.circuit.name + ' · ' + formatTime(race.player.finishTime) +
      ' · best lap ' + formatTime(race.player.bestLap), 480, 306, 19, '#fff6e5', 'center');
    text(ctx, 'SCORE ' + formatScore(race.score) + ' · medals earned ' + race.earnedMedals.length + '/8 here',
      480, 340, 19, '#fff6e5', 'center');
    text(ctx, 'ENTER next race · C catalog · M medal wall', 480, 392, 18, '#ffd9a0', 'center');
  }
}
