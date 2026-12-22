// Selftest: real assertions over track generation, lap counting,
// item effects, medal table, drift tiers, score maths, determinism.
// Runs in the browser (?selftest=1) and in Node (tools/smoke.mjs).
import { MODES, POINTS_TABLE, TRACK_SAMPLES, driftTierFor, scoreAward, seededRandom } from './config.js';
import { CIRCUITS } from './circuits.js';
import { RACERS } from './racers.js';
import { ITEMS, drawItem, itemById } from './items.js';
import { MEDAL_CONDITIONS, MEDALS, evaluateMedals } from './medals.js';
import { buildTrack, gridSlot } from './track.js';
import { createRace, hitKart, releaseDrift, stepRace, useItem } from './engine.js';
import { shotFour, shotOne, shotTwo } from './shots.js';

export function runSelftest() {
  const results = [];
  const check = (name, cond) => results.push({ name, pass: !!cond });

  check('12 circuits', CIRCUITS.length === 12);
  check('8 racers', RACERS.length === 8);
  check('12 items', ITEMS.length === 12);
  check('6 modes', MODES.length === 6);
  check('96 medals = 12x8', MEDALS.length === 96 && MEDAL_CONDITIONS.length === 8);
  check('points table 8 places sums 98',
    POINTS_TABLE.length === 8 && POINTS_TABLE.reduce((a, b) => a + b, 0) === 98);
  check('unique circuit seeds', new Set(CIRCUITS.map(c => c.seed)).size === 12);
  check('unique item ids', new Set(ITEMS.map(i => i.id)).size === 12);

  // Track generation: closed spline, sane length, pads, grid.
  for (const circuit of CIRCUITS) {
    const track = buildTrack(circuit, false);
    check(circuit.name + ' samples', track.points.length === TRACK_SAMPLES);
    check(circuit.name + ' length 3.5-5.5km', track.length > 3500 && track.length < 5500);
    check(circuit.name + ' 36 item pads', track.pads.length === 36);
  }
  const trackA = buildTrack(CIRCUITS[0], false);
  const trackB = buildTrack(CIRCUITS[0], false);
  check('track gen deterministic',
    trackA.points[100].x === trackB.points[100].x && trackA.length === trackB.length);
  const mirrored = buildTrack(CIRCUITS[0], true);
  check('mirror flips x', Math.abs(mirrored.points[40].x + trackA.points[40].x) < 0.001);
  const slot = gridSlot(trackA, 0);
  check('grid slot behind line', slot.sample > TRACK_SAMPLES - 30);

  // Score maths printed on HUD is the maths paid.
  const award = scoreAward(48000, 3, 3, 2);
  check('score 48000 x9 = 432000', award.multiplier === 9 && award.total === 432000);
  check('drift tiers', driftTierFor(0.2) === null && driftTierFor(0.5).tier === 1 &&
    driftTierFor(1.0).tier === 2 && driftTierFor(1.7).tier === 3);

  // Full simulated race: autopilot player, AI field, laps count up,
  // somebody finishes 3 laps, standings cover all 8.
  const race = createRace(CIRCUITS[0], MODES[0], 'ada', 99);
  race.state = 'racing';
  race.countdown = 0;
  let steps = 0;
  while (race.state === 'racing' && steps < 60 * 180) {
    const p = race.player;
    const ahead = race.track.points[(p.sample + 18) % TRACK_SAMPLES];
    const want = Math.atan2(ahead.y - p.y, ahead.x - p.x);
    let diff = want - p.angle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    stepRace(race, {
      up: true, down: false,
      left: diff < -0.06, right: diff > 0.06,
      item: !!p.item && steps % 90 === 0,
    }, 1 / 60);
    steps++;
  }
  check('simulated race finishes', race.state === 'finished');
  check('player completed 3 laps', race.player.finished && race.player.lap === 3);
  check('standings cover 8 karts', race.standings.length === 8);
  check('positions are 1..8',
    race.standings.map(k => k.position).sort((a, b) => a - b).join(',') === '1,2,3,4,5,6,7,8');
  check('best lap recorded', race.player.bestLap > 8 && race.player.bestLap < 40);
  check('score earned in millions path', race.score > 50000);
  check('medals evaluated at finish', Array.isArray(race.earnedMedals));

  // Item effects, one by one on a fresh race.
  const itemRace = createRace(CIRCUITS[1], MODES[0], 'ada', 7);
  itemRace.state = 'racing';
  const hero = itemRace.player;
  hero.item = itemById('pepper-boost');
  useItem(itemRace, hero);
  check('pepper boost applies', hero.boost > 0 && hero.boostPower === 1.55 && hero.item === null);
  hero.item = itemById('plantain-peel');
  const hazardsBefore = itemRace.hazards.length;
  useItem(itemRace, hero);
  check('peel drops a hazard', itemRace.hazards.length === hazardsBefore + 1);
  hero.item = itemById('zobo-shield');
  useItem(itemRace, hero);
  check('shield blocks one hit', hero.shield > 0 && hitKart(itemRace, hero, 'tunde', 'Akara Bomb') === false && hero.spin === 0);
  check('unshielded hit spins once', hitKart(itemRace, hero, 'tunde', 'Plantain Peel') === true && hero.spin > 0 && hero.spins === 1);
  hero.spin = 0;
  hero.item = itemById('kola-focus');
  useItem(itemRace, hero);
  check('kola focus applies', hero.focus > 0);
  hero.item = itemById('market-magnet');
  useItem(itemRace, hero);
  check('magnet applies', hero.magnet > 0);
  // Bomb hits the kart ahead when in range.
  const bombRace = createRace(CIRCUITS[2], MODES[0], 'ada', 11);
  bombRace.state = 'racing';
  const aheadKart = bombRace.karts.find(k => !k.isPlayer);
  aheadKart.progress = bombRace.player.progress + 30;
  for (const k of bombRace.karts) if (k !== aheadKart && !k.isPlayer) k.progress = bombRace.player.progress - 50;
  bombRace.player.item = itemById('akara-bomb');
  useItem(bombRace, bombRace.player);
  check('akara bomb spins kart ahead', aheadKart.spin > 0);
  // Comeback weighting: last place draws boosts more often.
  const rngA = seededRandom(5);
  const rngB = seededRandom(5);
  let firstBoosts = 0;
  let lastBoosts = 0;
  for (let i = 0; i < 400; i++) {
    if (drawItem(rngA, 1, 8).kind === 'boost') firstBoosts++;
    if (drawItem(rngB, 8, 8).kind === 'boost') lastBoosts++;
  }
  check('comeback weighting favours last place', lastBoosts > firstBoosts);

  // Drift release grants tiered boost and score.
  const driftRace = createRace(CIRCUITS[11], MODES[0], 'ada', 3);
  driftRace.state = 'racing';
  driftRace.player.drifting = true;
  driftRace.player.driftCharge = 1.72;
  const scoreBefore = driftRace.score;
  const tier = releaseDrift(driftRace, driftRace.player);
  check('PEPPER drift release boosts', tier && tier.tier === 3 && driftRace.player.boost >= 2);
  check('drift release pays score', driftRace.score > scoreBefore && driftRace.player.pepperDrifts === 1);

  // Medal evaluation against a winning stat line.
  const earned = evaluateMedals('mile12', {
    finishPosition: 1, pepperDrifts: 4, spins: 0, bestComeback: 5,
    itemHits: 3, bestLapSeconds: 13.5, score: 2400000,
  });
  check('perfect race earns all 8 circuit medals', earned.length === 8);
  const none = evaluateMedals('mile12', {
    finishPosition: 8, pepperDrifts: 0, spins: 3, bestComeback: 0,
    itemHits: 0, bestLapSeconds: 20, score: 1000,
  });
  check('poor race earns no medals', none.length === 0);

  // Staged shots are internally consistent.
  const s1 = shotOne();
  check('shot1 final lap P2', s1.race.player.lap === 3 && s1.race.player.position === 2);
  check('shot1 score maths true',
    s1.race.lastAward.total === s1.race.lastAward.base * s1.race.lastAward.multiplier &&
    s1.race.score === 2415075 + s1.race.lastAward.total);
  const s2 = shotTwo();
  check('shot2 lap 2 item chaos', s2.race.player.lap === 2 && s2.race.mode.id === 'item-chaos' && s2.race.hazards.length === 3);
  const s4 = shotFour();
  const pointsSum = Object.values(s4.championship).reduce((a, b) => a + b, 0);
  const winsSum = Object.values(s4.championshipWins).reduce((a, b) => a + b, 0);
  check('shot4 medals 71/96', s4.earnedMedals.size === 71);
  check('shot4 points sum 9x98=882, wins 9', pointsSum === 882 && winsSum === 9);

  const passed = results.filter(r => r.pass).length;
  return { results, passed, total: results.length, ok: passed === results.length };
}
