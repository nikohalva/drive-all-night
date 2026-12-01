/** The slides after the stronghold fight. */
import type { Slide } from './intro';

export const VICTORY_SLIDES: readonly Slide[] = [
  { art: 'fallen', lines: ['THE IRONCLAD BURNS AT THE GATE.', "THE BARON'S RULE IS OVER."] },
  { art: 'avenged', lines: ['YOU HAVE AVENGED YOUR UNCLE.'] },
  { art: 'throne', lines: ['THE MINE IS YOURS.', 'YOU ARE ITS NEW BARON.'] },
  { art: 'prosper', lines: ['YOU LEAD IT INTO PROSPEROUS TIMES,', 'FREE OF TYRANNY.'] },
];

export const DEFEAT_SLIDES: readonly Slide[] = [
  { art: 'overrun', lines: ["THE BARON'S GUNS DID NOT STOP.", 'YOUR LINE BROKE AT THE GATE.'] },
  { art: 'ashes', lines: ['EVERY VEHICLE WAS DESTROYED.', 'NOTHING OF YOUR CARAVAN REMAINS.'] },
  { art: 'grave', lines: ['THE BARON KILLED YOU THERE IN THE SAND.'] },
  { art: 'over', lines: ['GAME OVER.', 'CONTINUE FROM YOUR SAVE TO TRY AGAIN.'] },
];
