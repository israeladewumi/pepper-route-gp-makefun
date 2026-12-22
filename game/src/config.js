// PEPPER ROUTE GP shared constants: modes, points, laps, scoring.
export const TITLE = 'PEPPER ROUTE GP: drift the pepper line, tighter drift hotter boost, one peel ends it - 12 circuits, 8 racers, 12 items, 96 medals, 6 modes, 3 laps';
export const HOOK = 'DRIFT THE PEPPER LINE: tighter drift, hotter boost, one peel ends it';
export const LAPS_PER_RACE = 3;
export const RACERS_PER_RACE = 8;
export const TRACK_SAMPLES = 360;
export const TRACK_WIDTH = 104;

// Six modes, each changes a real rule in the engine.
export const MODES = [
  { id: 'grand-prix', name: 'Grand Prix', laps: 3, items: true, aiSpeed: 1.0, mirror: false, races: 1, rule: '3 laps, 8 karts, items on' },
  { id: 'time-trial', name: 'Time Trial', laps: 3, items: false, aiSpeed: 0.0, mirror: false, races: 1, rule: 'solo vs your ghost line, no items' },
  { id: 'item-chaos', name: 'Item Chaos', laps: 3, items: true, aiSpeed: 1.04, mirror: false, races: 1, rule: 'double pickups, items every 6s' },
  { id: 'mirror', name: 'Mirror Market', laps: 3, items: true, aiSpeed: 1.02, mirror: true, races: 1, rule: 'every circuit flipped left-right' },
  { id: 'endurance', name: 'Endurance Cup', laps: 3, items: true, aiSpeed: 1.03, mirror: false, races: 3, rule: '3 races back to back, points carry' },
  { id: 'championship', name: 'Championship', laps: 3, items: true, aiSpeed: 1.06, mirror: false, races: 12, rule: 'all 12 circuits, full points table' },
];

// Championship points for places 1..8.
export const POINTS_TABLE = [25, 18, 15, 12, 10, 8, 6, 4];

// Drift tiers: charge seconds needed, boost seconds granted, score tier.
export const DRIFT_TIERS = [
  { tier: 1, name: 'WARM', charge: 0.45, boost: 0.7, colour: '#ffd23f' },
  { tier: 2, name: 'HOT', charge: 0.95, boost: 1.25, colour: '#ff7b1c' },
  { tier: 3, name: 'PEPPER', charge: 1.55, boost: 2.0, colour: '#e63946' },
];

export function driftTierFor(chargeSeconds) {
  let found = null;
  for (const t of DRIFT_TIERS) if (chargeSeconds >= t.charge) found = t;
  return found;
}

// Score multiplier arithmetic, printed on the HUD exactly as paid:
// award = base x (1 + driftTier + combo + positionBonus).
export function scoreAward(base, driftTier, combo, positionBonus) {
  const multiplier = 1 + driftTier + combo + positionBonus;
  return { base, driftTier, combo, positionBonus, multiplier, total: base * multiplier };
}

export function formatScore(n) {
  return Math.round(n).toLocaleString('en-US');
}

export function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds - m * 60;
  return m + ':' + s.toFixed(2).padStart(5, '0');
}

// Deterministic seeded random so tracks and staging never change.
export function seededRandom(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
