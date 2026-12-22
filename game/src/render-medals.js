// Medal wall + championship table: 96 medals (12 circuits x 8
// conditions), points table, next race. The late-game progression shot.
import { CIRCUITS } from './circuits.js';
import { RACERS } from './racers.js';
import { MEDAL_CONDITIONS, MEDALS } from './medals.js';
import { POINTS_TABLE, formatScore } from './config.js';
import { GOLD, INK, PEPPER, bar, drawFace, panel, roundRect, text } from './canvas-kit.js';
import { drawTopBanner } from './render-hud.js';

export function drawMedalWall(ctx, state) {
  ctx.fillStyle = '#f7e3ba';
  ctx.fillRect(0, 0, 1280, 720);
  drawTopBanner(ctx, null, 'MEDAL WALL + CHAMPIONSHIP · ENTER next race · C catalog');
  const earned = state.earnedMedals;
  panel(ctx, 16, 74, 848, 496);
  text(ctx, 'MEDAL WALL ' + earned.size + '/' + MEDALS.length +
    '  (12 circuits x 8 conditions)', 34, 98, 22, PEPPER, 'left');
  bar(ctx, 34, 112, 812, 16, earned.size / MEDALS.length, GOLD);
  // Condition legend.
  const shortRules = ['Winner: finish 1st', 'Podium: top 3', 'Pepper: 3 tier-3 drifts',
    'Clean: never spin', 'Comeback: +4 in a lap', 'Item Ace: 3 hits',
    'Swift: lap under 0:15', 'Million: 1,000,000+'];
  shortRules.forEach((line, i) => {
    const x = 34 + (i % 4) * 206;
    const y = 146 + Math.floor(i / 4) * 24;
    text(ctx, line, x, y, 13.5, '#5d4630', 'left');
  });
  // Grid: rows = circuits, cols = conditions.
  const gx = 188;
  const gy = 204;
  const cw = 74;
  const ch = 29;
  MEDAL_CONDITIONS.forEach((cond, c) => {
    text(ctx, cond.name.split(' ')[0].toUpperCase(), gx + c * cw + cw / 2, gy - 12, 12, PEPPER, 'center');
  });
  CIRCUITS.forEach((circuit, r) => {
    const y = gy + r * ch;
    text(ctx, circuit.name, 34, y + ch / 2, 14.5, INK, 'left');
    MEDAL_CONDITIONS.forEach((cond, c) => {
      const id = circuit.id + ':' + cond.id;
      const has = earned.has(id);
      const x = gx + c * cw;
      ctx.fillStyle = has ? GOLD : '#eadfc6';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(x + cw / 2, y + ch / 2, 11.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      text(ctx, has ? '★' : '·', x + cw / 2, y + ch / 2 + 1, 15, has ? '#7f1d1d' : '#b3a284', 'center');
    });
    const count = MEDAL_CONDITIONS.filter(cond => earned.has(circuit.id + ':' + cond.id)).length;
    text(ctx, count + '/8', gx + 8 * cw + 14, y + ch / 2, 14.5, count === 8 ? PEPPER : '#6b4a2b', 'left');
  });

  // Championship table.
  panel(ctx, 880, 74, 384, 496);
  text(ctx, 'CHAMPIONSHIP', 902, 98, 22, PEPPER, 'left');
  text(ctx, 'points per place: ' + POINTS_TABLE.join(' · '), 902, 124, 14.5, '#5d4630', 'left');
  const table = RACERS.map(racer => ({
    racer,
    points: state.championship[racer.id] || 0,
    wins: state.championshipWins[racer.id] || 0,
  })).sort((a, b) => b.points - a.points);
  table.forEach((row, i) => {
    const y = 158 + i * 44;
    const isPlayer = row.racer.id === state.playerRacerId;
    if (isPlayer) {
      ctx.fillStyle = '#ffe3a3';
      roundRect(ctx, 894, y - 19, 356, 38, 10);
      ctx.fill();
    }
    text(ctx, String(i + 1), 916, y, 20, i === 0 ? PEPPER : INK, 'center');
    drawFace(ctx, 950, y, 16, row.racer, 'grin');
    text(ctx, row.racer.name + (isPlayer ? ' (YOU)' : ''), 976, y - 8, 18, INK, 'left');
    text(ctx, row.wins + ' wins', 976, y + 11, 13, '#6b4a2b', 'left');
    text(ctx, row.points + ' pts', 1238, y, 21, INK, 'right');
  });
  const next = CIRCUITS[state.nextCircuitIndex % CIRCUITS.length];
  ctx.fillStyle = next.ground;
  ctx.strokeStyle = PEPPER;
  ctx.lineWidth = 3.5;
  roundRect(ctx, 902, 514, 340, 42, 12);
  ctx.fill();
  ctx.stroke();
  text(ctx, 'NEXT: ' + next.name + ' · race ' + (state.racesDone + 1) + ' of 12',
    1072, 536, 17, INK, 'center');

  // Bottom strip: season score + last award maths.
  ctx.fillStyle = '#2b1a12';
  ctx.fillRect(0, 580, 1280, 140);
  text(ctx, 'SEASON SCORE ' + formatScore(state.seasonScore), 34, 622, 30, GOLD, 'left');
  text(ctx, state.seasonLine, 34, 658, 18, '#fff6e5', 'left');
  text(ctx, 'DRIFT THE PEPPER LINE: tighter drift, hotter boost, one peel ends it',
    34, 692, 19, '#ffd23f', 'left');
  text(ctx, 'ENTER race · C catalog · M medal wall · arrows/WASD drive · SPACE item',
    1246, 692, 16, '#ffd9a0', 'right');
}
