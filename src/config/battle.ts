/** Turn order: speed, plus a comms officer's coordination, plus luck. */
export const INITIATIVE = {
  /** Added to every one of your vehicles per skill level of your best comms officer. */
  PER_COMMS: 8,
  /** Each round every combatant adds a random amount up to this. */
  ROLL: 20,
} as const;
