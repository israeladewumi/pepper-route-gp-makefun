// Race engine: kart physics, drift charge and boost, AI on the
// spline, item effects, laps, standings, score and finish state.
import { LAPS_PER_RACE, POINTS_TABLE, TRACK_SAMPLES, driftTierFor, scoreAward, seededRandom } from './config.js';
import { RACERS } from './racers.js';
import { drawItem, itemById } from './items.js';
import { buildTrack, clamp, gridSlot, lateralOffset, nearestSample } from './track.js';
import { evaluateMedals } from './medals.js';

export function createRace(circuit, mode, playerRacerId, seed) {
  const track = buildTrack(circuit, mode.mirror);
  const random = seededRandom(seed || circuit.seed * 7 + 13);
  const order = RACERS.slice();
  // Player starts mid-grid; rivals shuffle around them.
  const playerIndex = Math.max(0, order.findIndex(r => r.id === playerRacerId));
  const player = order.splice(playerIndex, 1)[0];
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    const tmp = order[i]; order[i] = order[j]; order[j] = tmp;
  }
  const gridOrder = mode.id === 'time-trial' ? [player] : order.slice(0, 3).concat([player], order.slice(3));
  const karts = gridOrder.map((racer, place) => {
    const slot = gridSlot(track, place);
    return {
      racer, isPlayer: racer.id === player.id,
      x: slot.x, y: slot.y, angle: slot.angle, speed: 0,
      sample: slot.sample, progress: slot.sample - TRACK_SAMPLES,
      lap: 1, lapStart: 0, bestLap: 0, finished: false, finishTime: 0,
      position: place + 1, item: null, shield: 0, boost: 0, boostPower: 1,
      spin: 0, slow: 0, focus: 0, magnet: 0,
      driftCharge: 0, drifting: false, driftSide: 0,
      aiOffset: (random() - 0.5) * 0.55, aiItemTimer: 4 + random() * 7,
      spins: 0, itemHits: 0, pepperDrifts: 0, worstPosition: place + 1,
      bestComeback: 0, lapWorstPosition: place + 1, trail: [],
    };
  });
  return {
    circuit, mode, track, karts, random,
    player: karts.find(k => k.isPlayer),
    time: 0, state: 'countdown', countdown: 3.2,
    score: 0, combo: 0, lastAward: null, hazards: [],
    events: ['Grid set on ' + circuit.name + ' - ' + mode.name],
    earnedMedals: [], championshipPoints: {},
  };
}

export function awardScore(race, base, driftTier, positionBonus, label) {
  const award = scoreAward(base, driftTier, race.combo, positionBonus);
  race.score += award.total;
  race.lastAward = Object.assign({ label }, award);
  return award;
}

function pushEvent(race, text) {
  race.events.unshift(text);
  if (race.events.length > 5) race.events.pop();
}

export function stepRace(race, input, dt) {
  if (race.state === 'countdown') {
    race.countdown -= dt;
    if (race.countdown <= 0) { race.state = 'racing'; pushEvent(race, 'GO! Drift the pepper line!'); }
    return;
  }
  if (race.state !== 'racing') return;
  race.time += dt;
  for (const pad of race.track.pads) if (pad.cooldown > 0) pad.cooldown -= dt;
  for (const kart of race.karts) {
    if (kart.isPlayer) stepPlayer(race, kart, input, dt);
    else stepAi(race, kart, dt);
    updateProgress(race, kart);
    checkPickups(race, kart);
    checkHazards(race, kart);
    kart.trail.push({ x: kart.x, y: kart.y, drift: kart.drifting, boost: kart.boost > 0 });
    if (kart.trail.length > 26) kart.trail.shift();
  }
  collideKarts(race);
  updateStandings(race);
  const player = race.player;
  if (player.finished && race.state === 'racing') {
    race.state = 'finished';
    race.earnedMedals = evaluateMedals(race.circuit.id, playerStats(race));
    pushEvent(race, 'FINISH P' + player.position + ' - ' + race.earnedMedals.length + ' medals this race');
  }
}

export function playerStats(race) {
  const p = race.player;
  return {
    finishPosition: p.position, pepperDrifts: p.pepperDrifts,
    spins: p.spins, bestComeback: p.bestComeback,
    itemHits: p.itemHits, bestLapSeconds: p.bestLap, score: race.score,
  };
}

function baseTopSpeed(kart) {
  return 255 + kart.racer.speed * 13;
}

function applyTimers(kart, dt) {
  if (kart.shield > 0) kart.shield -= dt;
  if (kart.boost > 0) kart.boost -= dt;
  if (kart.slow > 0) kart.slow -= dt;
  if (kart.focus > 0) kart.focus -= dt;
  if (kart.magnet > 0) kart.magnet -= dt;
}

function stepPlayer(race, kart, input, dt) {
  applyTimers(kart, dt);
  if (kart.spin > 0) {
    kart.spin -= dt;
    kart.angle += dt * 11;
    kart.speed = Math.max(0, kart.speed - 320 * dt);
    moveKart(kart, dt);
    return;
  }
  const grip = race.circuit.grip * (0.82 + kart.racer.grip * 0.028);
  const offRoad = Math.abs(lateralOffset(race.track, kart.sample, kart.x, kart.y)) > race.track.width / 2;
  let top = baseTopSpeed(kart) * (offRoad ? 0.52 : 1);
  if (kart.boost > 0) top *= kart.boostPower;
  if (kart.slow > 0) top *= 0.55;
  const accel = 150 + kart.racer.accel * 16;
  if (input.up) kart.speed += accel * dt * (kart.speed < top ? 1 : 0);
  else if (input.down) kart.speed -= 260 * dt;
  else kart.speed -= 55 * dt;
  kart.speed = clamp(kart.speed, -70, top * 1.12);
  if (kart.speed > top) kart.speed = Math.max(top, kart.speed - 190 * dt);

  const steer = (input.left ? -1 : 0) + (input.right ? 1 : 0);
  const speedFactor = clamp(Math.abs(kart.speed) / 190, 0, 1);
  // Drift: steering hard at speed charges the pepper boost. The
  // tighter the line (near the pepper offset), the faster it charges.
  const lateral = lateralOffset(race.track, kart.sample, kart.x, kart.y);
  const pepperGap = Math.abs(lateral - race.track.points[kart.sample].pepperOffset);
  const lineBonus = pepperGap < 20 ? 1.6 : (pepperGap < 42 ? 1.15 : 0.8);
  if (steer !== 0 && kart.speed > 150 && !offRoad) {
    if (!kart.drifting) { kart.drifting = true; kart.driftSide = steer; kart.driftCharge = 0; }
    kart.driftCharge += dt * lineBonus * (kart.focus > 0 ? 1.5 : 1);
    kart.angle += steer * 2.55 * grip * speedFactor * dt;
    kart.speed -= 26 * dt;
  } else {
    if (kart.drifting) releaseDrift(race, kart);
    kart.angle += steer * 1.85 * grip * speedFactor * dt * (kart.speed < 0 ? -1 : 1);
  }
  if (kart.magnet > 0) {
    const p = race.track.points[kart.sample];
    const targetX = p.x + p.nx * p.pepperOffset;
    const targetY = p.y + p.ny * p.pepperOffset;
    kart.x += (targetX - kart.x) * Math.min(1, dt * 2.2);
    kart.y += (targetY - kart.y) * Math.min(1, dt * 2.2);
  }
  if (input.item && kart.item) useItem(race, kart);
  moveKart(kart, dt);
}

export function releaseDrift(race, kart) {
  const tier = driftTierFor(kart.driftCharge);
  kart.drifting = false;
  const charge = kart.driftCharge;
  kart.driftCharge = 0;
  if (!tier) return null;
  kart.boost = Math.max(kart.boost, tier.boost);
  kart.boostPower = 1.18 + tier.tier * 0.14;
  if (tier.tier === 3) kart.pepperDrifts++;
  if (kart.isPlayer) {
    race.combo = Math.min(6, race.combo + 1);
    awardScore(race, 9000 * tier.tier, tier.tier, Math.max(0, 8 - kart.position), tier.name + ' DRIFT BOOST');
    pushEvent(race, tier.name + ' drift boost x' + tier.tier + ' (' + charge.toFixed(2) + 's charge)');
  }
  return tier;
}

function moveKart(kart, dt) {
  kart.x += Math.cos(kart.angle) * kart.speed * dt;
  kart.y += Math.sin(kart.angle) * kart.speed * dt;
}

function stepAi(race, kart, dt) {
  applyTimers(kart, dt);
  if (kart.spin > 0) {
    kart.spin -= dt;
    kart.angle += dt * 11;
    kart.speed = Math.max(0, kart.speed - 320 * dt);
    moveKart(kart, dt);
    return;
  }
  const track = race.track;
  const ahead = track.points[(kart.sample + 16) % TRACK_SAMPLES];
  const wobble = Math.sin(race.time * 0.7 + kart.racer.speed * 3.1) * 0.12;
  const targetX = ahead.x + ahead.nx * track.width * (kart.aiOffset + wobble);
  const targetY = ahead.y + ahead.ny * track.width * (kart.aiOffset + wobble);
  const want = Math.atan2(targetY - kart.y, targetX - kart.x);
  let diff = want - kart.angle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  const curveAhead = Math.abs(track.points[(kart.sample + 22) % TRACK_SAMPLES].curve);
  let top = baseTopSpeed(kart) * race.mode.aiSpeed * (1 - Math.min(0.34, curveAhead * 1.5));
  // Mild rubber-banding keeps the pack honest, never teleporting.
  const gap = race.player.progress - kart.progress;
  top *= clamp(1 + gap * 0.00045, 0.94, 1.07);
  if (kart.boost > 0) top *= kart.boostPower;
  if (kart.slow > 0) top *= 0.55;
  kart.drifting = Math.abs(diff) > 0.42 && kart.speed > 170;
  if (kart.drifting) kart.driftCharge += dt; else if (kart.driftCharge > 0) releaseDrift(race, kart);
  kart.angle += clamp(diff, -2.4 * dt, 2.4 * dt);
  kart.speed += clamp(top - kart.speed, -300 * dt, (120 + kart.racer.accel * 13) * dt);
  kart.aiItemTimer -= dt;
  if (kart.item && kart.aiItemTimer <= 0) {
    useItem(race, kart);
    kart.aiItemTimer = 5 + race.random() * 8;
  }
  moveKart(kart, dt);
}

function updateProgress(race, kart) {
  const sample = nearestSample(race.track, kart.x, kart.y, kart.sample);
  let delta = sample - kart.sample;
  if (delta > TRACK_SAMPLES / 2) delta -= TRACK_SAMPLES;
  if (delta < -TRACK_SAMPLES / 2) delta += TRACK_SAMPLES;
  kart.progress += delta;
  kart.sample = sample;
  const lap = clamp(Math.floor(kart.progress / TRACK_SAMPLES) + 1, 1, race.mode.laps);
  if (lap > kart.lap) {
    const lapTime = race.time - kart.lapStart;
    if (kart.lapStart > 0 && (kart.bestLap === 0 || lapTime < kart.bestLap)) kart.bestLap = lapTime;
    kart.lapStart = race.time;
    kart.lap = lap;
    if (kart.isPlayer) {
      kart.bestComeback = Math.max(kart.bestComeback, kart.lapWorstPosition - kart.position);
      kart.lapWorstPosition = kart.position;
      pushEvent(race, lap >= race.mode.laps ? 'FINAL LAP - hold the pepper line!' : 'Lap ' + lap + ' of ' + race.mode.laps);
      awardScore(race, 24000, 0, Math.max(0, 8 - kart.position), 'LAP ' + lap + ' BANKED');
    }
  }
  if (!kart.finished && kart.progress >= TRACK_SAMPLES * race.mode.laps) {
    kart.finished = true;
    kart.finishTime = race.time;
    kart.lap = race.mode.laps;
  }
}

function checkPickups(race, kart) {
  if (!race.mode.items || kart.item || kart.finished) return;
  for (const pad of race.track.pads) {
    if (pad.cooldown > 0) continue;
    const dx = pad.x - kart.x;
    const dy = pad.y - kart.y;
    if (dx * dx + dy * dy < 30 * 30) {
      pad.cooldown = race.mode.id === 'item-chaos' ? 4 : 9;
      kart.item = drawItem(race.random, kart.position, race.karts.length);
      if (kart.isPlayer) {
        pushEvent(race, 'Picked up ' + kart.item.name + ' - SPACE to use');
        awardScore(race, 4000, 0, 0, 'ITEM PICKUP');
      }
      return;
    }
  }
}

function checkHazards(race, kart) {
  for (const hazard of race.hazards) {
    if (hazard.owner === kart.racer.id && race.time - hazard.born < 1.2) continue;
    const dx = hazard.x - kart.x;
    const dy = hazard.y - kart.y;
    if (dx * dx + dy * dy < 26 * 26) {
      hazard.dead = true;
      hitKart(race, kart, hazard.owner, hazard.name);
    }
  }
  race.hazards = race.hazards.filter(h => !h.dead && race.time - h.born < h.seconds);
}

export function hitKart(race, kart, attackerId, label) {
  if (kart.shield > 0) {
    kart.shield = 0;
    if (kart.isPlayer) pushEvent(race, 'Zobo Shield ate the ' + label + '!');
    return false;
  }
  if (kart.spin > 0) return false;
  kart.spin = 1.15;
  kart.spins++;
  kart.drifting = false;
  kart.driftCharge = 0;
  const attacker = race.karts.find(k => k.racer.id === attackerId);
  if (attacker) attacker.itemHits++;
  if (kart.isPlayer) {
    race.combo = 0;
    pushEvent(race, label + ' spun you - one peel ends it!');
  } else if (attacker && attacker.isPlayer) {
    race.combo = Math.min(6, race.combo + 1);
    awardScore(race, 18000, 0, Math.max(0, 8 - race.player.position), 'ITEM HIT: ' + label.toUpperCase());
    pushEvent(race, label + ' spun ' + kart.racer.name + '!');
  }
  return true;
}

export function useItem(race, kart) {
  const item = kart.item;
  if (!item) return null;
  kart.item = null;
  const rivals = race.karts.filter(k => k !== kart && !k.finished);
  const byProgress = rivals.slice().sort((a, b) => a.progress - b.progress);
  const ahead = byProgress.find(k => k.progress > kart.progress);
  const behind = byProgress.filter(k => k.progress < kart.progress).pop();
  if (item.kind === 'boost') {
    kart.boost = Math.max(kart.boost, item.seconds);
    kart.boostPower = item.power;
  } else if (item.kind === 'peel') {
    race.hazards.push({
      x: kart.x - Math.cos(kart.angle) * 34,
      y: kart.y - Math.sin(kart.angle) * 34,
      owner: kart.racer.id, name: item.name,
      born: race.time, seconds: item.seconds, colour: item.colour, dead: false,
    });
  } else if (item.kind === 'shield') {
    kart.shield = item.seconds;
  } else if (item.kind === 'smoke') {
    if (behind) behind.slow = Math.max(behind.slow, item.seconds);
  } else if (item.kind === 'bomb') {
    if (ahead && ahead.progress - kart.progress < 90) hitKart(race, ahead, kart.racer.id, item.name);
    else if (kart.isPlayer) pushEvent(race, item.name + ' fizzled - nobody in range');
  } else if (item.kind === 'focus') {
    kart.focus = item.seconds;
  } else if (item.kind === 'gust') {
    for (const rival of rivals) {
      if (Math.abs(rival.progress - kart.progress) < 70) {
        rival.slow = Math.max(rival.slow, item.seconds);
        rival.aiOffset = clamp(rival.aiOffset + (rival.aiOffset >= 0 ? 0.22 : -0.22), -0.45, 0.45);
      }
    }
  } else if (item.kind === 'magnet') {
    kart.magnet = item.seconds;
    kart.boost = Math.max(kart.boost, 1.2);
    kart.boostPower = item.power;
  }
  if (kart.isPlayer) pushEvent(race, 'Used ' + item.name + ': ' + item.blurb);
  return item;
}

function collideKarts(race) {
  for (let i = 0; i < race.karts.length; i++) {
    for (let j = i + 1; j < race.karts.length; j++) {
      const a = race.karts[i];
      const b = race.karts[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist2 = dx * dx + dy * dy;
      if (dist2 > 0 && dist2 < 34 * 34) {
        const dist = Math.sqrt(dist2);
        const push = (34 - dist) / 2;
        const ux = dx / dist;
        const uy = dy / dist;
        a.x -= ux * push; a.y -= uy * push;
        b.x += ux * push; b.y += uy * push;
        const slower = a.speed < b.speed ? a : b;
        slower.speed *= 0.94;
      }
    }
  }
}

export function updateStandings(race) {
  const sorted = race.karts.slice().sort((a, b) => {
    if (a.finished && b.finished) return a.finishTime - b.finishTime;
    if (a.finished) return -1;
    if (b.finished) return 1;
    return b.progress - a.progress;
  });
  sorted.forEach((kart, index) => {
    const newPosition = index + 1;
    if (kart.isPlayer && race.state === 'racing') {
      if (newPosition < kart.position) {
        race.combo = Math.min(6, race.combo + 1);
        awardScore(race, 12000, 0, Math.max(0, 8 - newPosition), 'OVERTAKE TO P' + newPosition);
        pushEvent(race, 'Overtake! P' + newPosition + ' of ' + race.karts.length);
      }
      kart.worstPosition = Math.max(kart.worstPosition, newPosition);
      kart.lapWorstPosition = Math.max(kart.lapWorstPosition, newPosition);
    }
    kart.position = newPosition;
  });
  race.standings = sorted;
  return sorted;
}

// Championship points after a finished race, by finishing order.
export function championshipAfterRace(standings) {
  const points = {};
  standings.forEach((kart, index) => {
    points[kart.racer.id] = POINTS_TABLE[index] || 0;
  });
  return points;
}

export { itemById, LAPS_PER_RACE };
