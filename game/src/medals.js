// 96 medals: 12 circuits x 8 measured conditions, a real table.
// Each condition tests a stat the engine actually records.
import { CIRCUITS } from './circuits.js';

export const MEDAL_CONDITIONS = [
  { id: 'winner', name: 'Market Winner', test: s => s.finishPosition === 1, rule: 'finish 1st' },
  { id: 'podium', name: 'Podium Trader', test: s => s.finishPosition <= 3, rule: 'finish top 3' },
  { id: 'pepper-drift', name: 'Pepper Drifter', test: s => s.pepperDrifts >= 3, rule: '3 PEPPER-tier drifts' },
  { id: 'clean', name: 'Clean Kart', test: s => s.spins === 0, rule: 'never spin out' },
  { id: 'comeback', name: 'Comeback Cart', test: s => s.bestComeback >= 4, rule: 'gain 4 places in a lap' },
  { id: 'item-ace', name: 'Item Ace', test: s => s.itemHits >= 3, rule: 'land 3 item hits' },
  { id: 'swift', name: 'Swift Trader', test: s => s.bestLapSeconds > 0 && s.bestLapSeconds < 15, rule: 'best lap under 0:15' },
  { id: 'million', name: 'Million Naira', test: s => s.score >= 1000000, rule: 'score 1,000,000+' },
];

export const MEDALS = [];
for (const circuit of CIRCUITS) {
  for (const cond of MEDAL_CONDITIONS) {
    MEDALS.push({
      id: circuit.id + ':' + cond.id,
      circuitId: circuit.id,
      circuitName: circuit.name,
      conditionId: cond.id,
      name: cond.name,
      rule: cond.rule,
    });
  }
}

export function medalsForCircuit(circuitId) {
  return MEDALS.filter(m => m.circuitId === circuitId);
}

// Evaluate one finished race against its circuit's 8 medals.
export function evaluateMedals(circuitId, stats) {
  const earned = [];
  for (const cond of MEDAL_CONDITIONS) {
    if (cond.test(stats)) earned.push(circuitId + ':' + cond.id);
  }
  return earned;
}
