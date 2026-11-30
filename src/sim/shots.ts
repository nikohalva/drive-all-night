/** What a shot looks like, going by the gun and who fired it. */
export type ShotKind = 'pulse' | 'tracer' | 'beam' | 'rocket' | 'shell' | 'needle' | 'bomb' | 'harpoon' | 'plasma';

export interface Shot {
  from: string;
  to: string;
  gun: string;
  role: string;
  hit: boolean;
  /** The shooter is one of the raiders. */
  hostile: boolean;
}

/** Fitted weapons look the same on any vehicle. */
const BY_GUN: Record<string, ShotKind> = {
  'Pulse Gun': 'pulse',
  'Twin Autocannon': 'tracer',
  'Arc Lance': 'beam',
};

const BY_ROLE: Record<string, ShotKind> = {
  lead: 'pulse',
  rig: 'pulse',
  gunship: 'rocket',
  guardian: 'shell',
  scout: 'needle',
  crawler: 'shell',
  buggy: 'tracer',
  harpoon: 'harpoon',
  mortar: 'bomb',
  bomber: 'bomb',
  shade: 'plasma',
  champion: 'beam',
};

export const shotKind = (gun: string, role: string): ShotKind => BY_GUN[gun] ?? BY_ROLE[role] ?? 'plasma';
