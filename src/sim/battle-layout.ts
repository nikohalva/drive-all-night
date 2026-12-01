/** Where units stand on the battle screen. */
import { VIEW } from '../config/view';
import type { Row } from '../config/escorts';

/** The column each side's row stands in. */
export const COLUMN_X = {
  player: { front: 250, back: 140 },
  enemy: { front: 400, back: 510 },
} as const;
/** The two columns a crowded row spreads into, rear one first (as seen on your side). */
const SPLIT_X: Record<Row, readonly [number, number]> = { front: [214, 290], back: [58, 134] };
/** More than this in one row will not fit in a single column. */
const ONE_COLUMN = 3;
/** Room between two in one column; the big war rigs need it. */
const ROW_STEP = 60;
const CENTRE_Y = 150;
/** A shared column hangs a little lower, clear of the headings. */
const SHARED_CENTRE_Y = 165;
const SPLIT_TOP = 105;
const SPLIT_BOTTOM = 240;
const SPLIT_STEP = 45;

/** The spot for unit `index` of the `count` in this side's row. */
export function unitSpot(side: 'player' | 'enemy', row: Row, index: number, count: number): { x: number; y: number } {
  if (count <= ONE_COLUMN) {
    return { x: COLUMN_X[side][row], y: Math.round((count > 1 ? SHARED_CENTRE_Y : CENTRE_Y) + (index - (count - 1) / 2) * ROW_STEP) };
  }
  const lines = Math.ceil(count / 2);
  const step = Math.min(SPLIT_STEP, (SPLIT_BOTTOM - SPLIT_TOP) / (lines - 1));
  const middle = (SPLIT_TOP + SPLIT_BOTTOM) / 2;
  const x = SPLIT_X[row][index % 2];
  return {
    x: side === 'player' ? x : VIEW.W - x,
    y: Math.round(middle + (Math.floor(index / 2) - (lines - 1) / 2) * step),
  };
}
