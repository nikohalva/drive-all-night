/** What has to be settled on arrival, before the city or the allied hall opens up. */
import { treatmentCost, wagesDue } from './crew';
import type { GameState } from './game-state';
import { damageCost } from './repair';

export type ArrivalStep = 'sell' | 'wages' | 'repair' | 'heal';

export function arrivalSteps(s: GameState, place: 'city' | 'mine' = 'city'): ArrivalStep[] {
  const steps: ArrivalStep[] = [];
  if (place === 'city') {
    // cargo is sold for whole credits; less than one is nothing to ask about
    if (s.vehicle.cargo >= 1) steps.push('sell');
    if (wagesDue(s) > 0) steps.push('wages');
  }
  if (damageCost(s, 1) > 0) steps.push('repair');
  if (treatmentCost(s) > 0) steps.push('heal');
  return steps;
}
