// The 12 pickup items. Every kind has a real effect in engine.js;
// power and seconds are the numbers the HUD prints.
export const ITEMS = [
  { id: 'pepper-boost', name: 'Pepper Boost', icon: 'PEP', colour: '#e63946', kind: 'boost', power: 1.55, seconds: 1.6, blurb: 'hot boost, straight line' },
  { id: 'plantain-peel', name: 'Plantain Peel', icon: 'PEEL', colour: '#ffd23f', kind: 'peel', power: 1, seconds: 14, blurb: 'drop it: one peel ends it' },
  { id: 'zobo-shield', name: 'Zobo Shield', icon: 'ZOBO', colour: '#9d2c5a', kind: 'shield', power: 1, seconds: 8, blurb: 'blocks one hit, ruby bubble' },
  { id: 'suya-smoke', name: 'Suya Smoke', icon: 'SMOKE', colour: '#8a6a4a', kind: 'smoke', power: 0.55, seconds: 3.2, blurb: 'smokes the kart behind you' },
  { id: 'akara-bomb', name: 'Akara Bomb', icon: 'AKARA', colour: '#c96a1e', kind: 'bomb', power: 1, seconds: 1.1, blurb: 'spins the kart ahead once' },
  { id: 'ginger-surge', name: 'Ginger Surge', icon: 'GINGER', colour: '#e8a93d', kind: 'boost', power: 1.35, seconds: 2.6, blurb: 'long warm surge' },
  { id: 'palm-oil-slick', name: 'Palm Oil Slick', icon: 'OIL', colour: '#b34724', kind: 'peel', power: 1, seconds: 18, blurb: 'wide slick, spins once' },
  { id: 'kola-focus', name: 'Kola Focus', icon: 'KOLA', colour: '#7a4a2b', kind: 'focus', power: 1.5, seconds: 6, blurb: 'drift charges 50% faster' },
  { id: 'harmattan-gust', name: 'Harmattan Gust', icon: 'GUST', colour: '#d9c7a7', kind: 'gust', power: 0.7, seconds: 2.4, blurb: 'wind shoves rivals wide' },
  { id: 'lagoon-splash', name: 'Lagoon Splash', icon: 'SPLASH', colour: '#2a9db8', kind: 'smoke', power: 0.62, seconds: 2.6, blurb: 'soaks the kart behind' },
  { id: 'market-magnet', name: 'Market Magnet', icon: 'MAGNET', colour: '#5b5bd6', kind: 'magnet', power: 1.25, seconds: 5, blurb: 'pulls you to the pepper line' },
  { id: 'golden-pepper', name: 'Golden Pepper', icon: 'GOLD', colour: '#ffb703', kind: 'boost', power: 1.85, seconds: 2.2, blurb: 'rare: the hottest boost' },
];

export function itemById(id) {
  return ITEMS.find(i => i.id === id) || ITEMS[0];
}

// Comeback weighting: karts further back draw stronger items.
export function drawItem(random, position, fieldSize) {
  const backness = fieldSize <= 1 ? 0 : (position - 1) / (fieldSize - 1);
  const weights = ITEMS.map(item => {
    let w = 10;
    if (item.kind === 'boost') w += backness * 26;
    if (item.id === 'golden-pepper') w = 1 + backness * 9;
    if (item.kind === 'peel' && position === 1) w += 18;
    if (item.kind === 'bomb') w += (1 - backness) * 8;
    return w;
  });
  let total = 0;
  for (const w of weights) total += w;
  let roll = random() * total;
  for (let i = 0; i < ITEMS.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return ITEMS[i];
  }
  return ITEMS[ITEMS.length - 1];
}
