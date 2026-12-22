// The 8 named racers: face, colours and driving stats.
// speed / accel / grip / nerve are 1..10 and feed the engine.
export const RACERS = [
  { id: 'ada', name: 'Adaeze', short: 'ADA', kart: '#e63946', helmet: '#ffd23f', skin: '#7a4a2b', hair: '#1c1410', speed: 8, accel: 8, grip: 7, nerve: 9, line: 'Pepper is my petrol!' },
  { id: 'tunde', name: 'Tunde', short: 'TUN', kart: '#1d7a8c', helmet: '#ffffff', skin: '#5d3a1f', hair: '#120d0a', speed: 9, accel: 6, grip: 8, nerve: 7, line: 'Lagoon breeze, full speed.' },
  { id: 'ngozi', name: 'Ngozi', short: 'NGO', kart: '#6a1b9a', helmet: '#ff8fab', skin: '#8a5a33', hair: '#241016', speed: 7, accel: 9, grip: 9, nerve: 8, line: 'Tight drift, hot boost.' },
  { id: 'segun', name: 'Segun', short: 'SEG', kart: '#f28c13', helmet: '#14666b', skin: '#6b4226', hair: '#0f0b08', speed: 10, accel: 5, grip: 6, nerve: 6, line: 'Brakes are decoration.' },
  { id: 'funmi', name: 'Funmi', short: 'FUN', kart: '#2e9e5b', helmet: '#ffe45e', skin: '#7a4a2b', hair: '#2b1608', speed: 7, accel: 8, grip: 10, nerve: 7, line: 'I never leave the line.' },
  { id: 'ibrahim', name: 'Ibrahim', short: 'IBR', kart: '#2456c8', helmet: '#f2f2f2', skin: '#54331d', hair: '#100c09', speed: 8, accel: 7, grip: 8, nerve: 10, line: 'One peel will not end me.' },
  { id: 'yetunde', name: 'Yetunde', short: 'YET', kart: '#d6336c', helmet: '#7fd1c0', skin: '#8a5a33', hair: '#1a0f14', speed: 9, accel: 9, grip: 5, nerve: 9, line: 'Chaos is my shortcut.' },
  { id: 'chidi', name: 'Chidi', short: 'CHI', kart: '#8a5a13', helmet: '#e63946', skin: '#5d3a1f', hair: '#140e0a', speed: 6, accel: 7, grip: 9, nerve: 8, line: 'Slow start, first finish.' },
];

export function racerById(id) {
  return RACERS.find(r => r.id === id) || RACERS[0];
}
