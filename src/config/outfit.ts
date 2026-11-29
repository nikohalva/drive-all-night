import type { SlotType } from './catalog';
import type { EscortKind } from './escorts';

/** Upgrade slots on each kind of escort, one of each, on top of its built-in gear. */
export const ESCORT_SLOTS: Record<EscortKind, readonly SlotType[]> = {
  collector: ['engine', 'armor', 'collector', 'cargo', 'radar'],
  gunship: ['engine', 'armor', 'weapon', 'radar'],
  guardian: ['engine', 'armor', 'weapon', 'radar'],
  scout: ['engine', 'armor', 'weapon', 'radar'],
  tanker: ['engine', 'armor', 'tank', 'radar'],
  medic: ['engine', 'armor', 'cargo', 'radar'],
};

/** Share of the list price a city pays for a spare part. */
export const PART_RESALE = 0.5;
/** What starter gear, which has no list price, is worth. */
export const PART_SCRAP = 25;
