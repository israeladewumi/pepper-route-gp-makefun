// The 12 named circuits. Each seed grows a distinct closed spline;
// theme drives scenery, surface grip and the printed hazard.
export const CIRCUITS = [
  { id: 'mile12', name: 'Mile 12 Market', seed: 1201, theme: 'market', grip: 1.0, laps: 3, shape: 'stalls', hazard: 'crate chicanes', ground: '#f2c14e', ground2: '#e8a93d', road: '#6b4a35', accent: '#c1272d' },
  { id: 'lagoon', name: 'Lagoon Bridge', seed: 2202, theme: 'lagoon', grip: 0.96, laps: 3, shape: 'bridge', hazard: 'narrow bridge', ground: '#7fd1c0', ground2: '#4fb3a9', road: '#8a6a4a', accent: '#14666b' },
  { id: 'harmattan', name: 'Harmattan Dunes', seed: 3203, theme: 'dunes', grip: 0.9, laps: 3, shape: 'dunes', hazard: 'sand drifts', ground: '#f6d8a0', ground2: '#eebd7c', road: '#b98a5a', accent: '#a8571f' },
  { id: 'gutter', name: 'Rainy Gutter Run', seed: 4204, theme: 'rain', grip: 0.84, laps: 3, shape: 'gutter', hazard: 'puddle slides', ground: '#9db8c4', ground2: '#7d9cae', road: '#54626e', accent: '#1d5f7a' },
  { id: 'danfo', name: 'Danfo Depot Dash', seed: 5205, theme: 'depot', grip: 1.0, laps: 3, shape: 'depot', hazard: 'parked buses', ground: '#f7e08b', ground2: '#eec95c', road: '#5d5348', accent: '#e0a100' },
  { id: 'palms', name: 'Palm Grove Loop', seed: 6206, theme: 'palms', grip: 0.98, laps: 3, shape: 'grove', hazard: 'fallen fronds', ground: '#a8d97c', ground2: '#83bd58', road: '#7a5c3e', accent: '#2e7d32' },
  { id: 'night', name: 'Night Market Neon', seed: 7207, theme: 'night', grip: 1.0, laps: 3, shape: 'lanterns', hazard: 'lantern gates', ground: '#3d4a7a', ground2: '#2f3a63', road: '#4a4238', accent: '#ffb703' },
  { id: 'clay', name: 'Red Clay Ridge', seed: 8208, theme: 'clay', grip: 0.92, laps: 3, shape: 'ridge', hazard: 'clay ruts', ground: '#d98a63', ground2: '#c06a45', road: '#8c4a2f', accent: '#7f1d1d' },
  { id: 'harbour', name: 'Harbour Crane Yard', seed: 9209, theme: 'harbour', grip: 0.97, laps: 3, shape: 'cranes', hazard: 'container slalom', ground: '#b8c9d1', ground2: '#93aeb8', road: '#5c666d', accent: '#b34724' },
  { id: 'festival', name: 'Festival Drum Circle', seed: 10210, theme: 'festival', grip: 1.0, laps: 3, shape: 'drums', hazard: 'drum circles', ground: '#f4a261', ground2: '#e76f51', road: '#6d4c41', accent: '#6a1b9a' },
  { id: 'mangrove', name: 'Mangrove Boardwalk', seed: 11211, theme: 'mangrove', grip: 0.94, laps: 3, shape: 'boardwalk', hazard: 'root bumps', ground: '#8fbc8f', ground2: '#5f9e6e', road: '#8a6a45', accent: '#1b5e20' },
  { id: 'pepper', name: 'Pepper Route Final', seed: 12212, theme: 'pepper', grip: 1.02, laps: 3, shape: 'final', hazard: 'pepper piles', ground: '#f6c177', ground2: '#e88f4a', road: '#5f4033', accent: '#c1272d' },
];

export function circuitById(id) {
  return CIRCUITS.find(c => c.id === id) || CIRCUITS[0];
}
