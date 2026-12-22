// Deterministic staged states for the four screenshots
// (?shot=1..4). Each is a real race state built with the engine's
// own placement, standings and score functions - never a mock-up.
import { TRACK_SAMPLES } from './config.js';
import { CIRCUITS, circuitById } from './circuits.js';
import { MODES } from './config.js';
import { itemById } from './items.js';
import { MEDALS } from './medals.js';
import { awardScore, createRace, updateStandings } from './engine.js';

function placeKart(race, kart, sampleFloat, lateral, speed) {
  const sample = ((Math.round(sampleFloat) % TRACK_SAMPLES) + TRACK_SAMPLES) % TRACK_SAMPLES;
  const p = race.track.points[sample];
  kart.sample = sample;
  kart.x = p.x + p.nx * lateral;
  kart.y = p.y + p.ny * lateral;
  kart.angle = Math.atan2(p.ty, p.tx);
  kart.speed = speed;
  kart.progress = sampleFloat;
  kart.trail = [];
  for (let i = 24; i >= 1; i--) {
    const back = ((sample - i) % TRACK_SAMPLES + TRACK_SAMPLES) % TRACK_SAMPLES;
    const bp = race.track.points[back];
    kart.trail.push({
      x: bp.x + bp.nx * lateral * 0.92,
      y: bp.y + bp.ny * lateral * 0.92,
      drift: kart.drifting, boost: kart.boost > 0,
    });
  }
}

// Find the tightest bend so the drift shot sits on a real corner.
function tightestBend(race, from, to) {
  let best = from;
  let bestCurve = -1;
  for (let i = from; i < to; i++) {
    const curve = Math.abs(race.track.points[i].curve);
    if (curve > bestCurve) { bestCurve = curve; best = i; }
  }
  return best;
}

function stagePack(race, centreSample, lapBase, offsets) {
  // offsets: [progressDelta, lateral, speed] per kart in standings order.
  const sorted = race.karts.slice();
  // Player is placed by the caller via offsets index of player.
  sorted.forEach((kart, i) => {
    const [delta, lateral, speed] = offsets[i];
    placeKart(race, kart, lapBase + centreSample + delta, lateral, speed);
    kart.lap = Math.min(race.mode.laps, Math.floor(kart.progress / TRACK_SAMPLES) + 1);
  });
  updateStandings(race);
  return sorted;
}

// Shot 1 (cover): Pepper Route Final, final lap, P2 battle, PEPPER
// drift charging on the pepper line, Golden Pepper in the slot.
export function shotOne() {
  const race = createRace(circuitById('pepper'), MODES[0], 'ada', 4242);
  race.state = 'racing';
  race.time = 41.86;
  const bend = tightestBend(race, 90, 300);
  const player = race.player;
  const rivals = race.karts.filter(k => !k.isPlayer);
  // Order karts so offsets read P1..P8 with the player second.
  race.karts = [rivals[0], player, rivals[1], rivals[2], rivals[3], rivals[4], rivals[5], rivals[6]];
  const pepperLat = race.track.points[bend].pepperOffset;
  stagePack(race, bend, TRACK_SAMPLES * 2, [
    [8, pepperLat + 18, 342],
    [0, pepperLat, 358],
    [-6, pepperLat - 26, 336],
    [-12, 30, 331],
    [-18, -34, 324],
    [-25, 12, 318],
    [-32, -18, 309],
    [-40, 26, 298],
  ]);
  player.drifting = true;
  player.driftCharge = 1.72;
  player.driftSide = race.track.points[bend].curve > 0 ? 1 : -1;
  player.angle += player.driftSide * 0.34;
  player.item = itemById('golden-pepper');
  for (const pt of player.trail) pt.drift = true;
  for (const pt of race.karts[5].trail) pt.boost = true;
  player.bestLap = 13.92;
  player.pepperDrifts = 4;
  race.karts[0].item = itemById('plantain-peel');
  race.karts[2].shield = 5;
  race.karts[3].item = itemById('akara-bomb');
  race.karts[5].boost = 1.1;
  race.karts[5].boostPower = 1.55;
  race.karts[7].spin = 0.7;
  race.karts[7].spins = 1;
  // A dropped peel waiting behind the pack.
  const peelAt = race.track.points[(bend - 46 + TRACK_SAMPLES) % TRACK_SAMPLES];
  race.hazards.push({
    x: peelAt.x + peelAt.nx * 8, y: peelAt.y + peelAt.ny * 8,
    owner: race.karts[0].racer.id, name: 'Plantain Peel',
    born: race.time - 2, seconds: 14, colour: '#ffd23f', dead: false,
  });
  race.score = 2415075;
  race.combo = 3;
  awardScore(race, 48000, 3, 2, 'PEPPER DRIFT x3');
  race.events = [
    'FINAL LAP - P2, leader 0.3s ahead!',
    'PEPPER drift charged on the line (1.72s)',
    'Golden Pepper in slot - SPACE to strike',
  ];
  updateStandings(race);
  return { screen: 'race', race, earnedCount: 71 };
}

// Shot 2: Lagoon Bridge, Item Chaos lap 2 - shield up, bomb hit
// landed, peel + slick hazards live, pack mid-chaos.
export function shotTwo() {
  const race = createRace(circuitById('lagoon'), MODES[2], 'ada', 777);
  race.state = 'racing';
  race.time = 24.37;
  const bend = tightestBend(race, 40, 240);
  const player = race.player;
  const rivals = race.karts.filter(k => !k.isPlayer);
  race.karts = [rivals[0], rivals[1], rivals[2], player, rivals[3], rivals[4], rivals[5], rivals[6]];
  const pepperLat = race.track.points[bend].pepperOffset;
  stagePack(race, bend, TRACK_SAMPLES, [
    [18, -14, 338],
    [11, 24, 332],
    [5, pepperLat + 30, 305],
    [0, pepperLat - 6, 346],
    [-6, -30, 329],
    [-12, 18, 322],
    [-19, -8, 314],
    [-27, 32, 296],
  ]);
  player.shield = 6.4;
  player.boost = 0.9;
  player.boostPower = 1.55;
  player.item = itemById('akara-bomb');
  for (const pt of player.trail) pt.boost = true;
  player.bestLap = 14.61;
  race.karts[2].spin = 0.85;
  race.karts[2].angle += 2.4;
  race.karts[2].spins = 1;
  race.karts[0].item = itemById('zobo-shield');
  race.karts[1].item = itemById('suya-smoke');
  race.karts[4].item = itemById('pepper-boost');
  race.karts[5].slow = 2.2;
  race.karts[6].item = itemById('plantain-peel');
  for (const [back, lateral, name, colour] of [
    [14, 20, 'Plantain Peel', '#ffd23f'],
    [30, -24, 'Palm Oil Slick', '#b34724'],
    [-18, -30, 'Plantain Peel', '#ffd23f'],
  ]) {
    const p = race.track.points[((bend - back) % TRACK_SAMPLES + TRACK_SAMPLES) % TRACK_SAMPLES];
    race.hazards.push({
      x: p.x + p.nx * lateral, y: p.y + p.ny * lateral,
      owner: 'tunde', name, born: race.time - 1, seconds: 14, colour, dead: false,
    });
  }
  race.score = 1286400;
  race.combo = 4;
  awardScore(race, 36000, 0, 4, 'ITEM HIT: AKARA BOMB');
  race.events = [
    'Akara Bomb spun ' + race.karts[2].racer.name + ' - P4 and climbing!',
    'Zobo Shield up, Pepper Boost burning',
    'Item Chaos: double pickups, peels everywhere',
  ];
  updateStandings(race);
  return { screen: 'race', race, earnedCount: 63 };
}

// Shot 3: the catalog - 12 circuits, 8 racers, 12 items, 6 modes.
export function shotThree() {
  return { screen: 'catalog', selectedCircuit: 'pepper', selectedRacer: 'ada' };
}

// Shot 4: medal wall 71/96 + championship after 9 of 12 races.
// Points sum to 9 x 98 = 882, wins sum to 9: a real table.
export function shotFour() {
  const ranked = MEDALS.map((medal, i) => ({
    id: medal.id,
    hash: ((i * 2654435761) >>> 0) % 997,
  })).sort((a, b) => a.hash - b.hash);
  const earnedMedals = new Set(ranked.slice(0, 71).map(m => m.id));
  return {
    screen: 'medals',
    earnedMedals,
    championship: { ada: 172, tunde: 158, ngozi: 141, segun: 126, funmi: 104, ibrahim: 82, yetunde: 61, chidi: 38 },
    championshipWins: { ada: 3, tunde: 2, ngozi: 2, segun: 1, funmi: 1, ibrahim: 0, yetunde: 0, chidi: 0 },
    playerRacerId: 'ada',
    nextCircuitIndex: 9,
    racesDone: 9,
    seasonScore: 18429600,
    seasonLine: 'Last race: 48,000 x (1 + DRIFT 3 + COMBO 3 + POS 2) = +432,000 · 71/96 medals · 3 wins · next: ' +
      CIRCUITS[9].name,
  };
}

export function stagedShot(name) {
  if (name === '1') return shotOne();
  if (name === '2') return shotTwo();
  if (name === '3') return shotThree();
  if (name === '4') return shotFour();
  return null;
}
