/** A ready-made late game for trying the stronghold fight. It is never saved. */
import { BALANCE, NIGHT_LEN } from '../config/balance';
import { HULLS, SLOT_TYPES, type SlotType } from '../config/catalog';
import { CITIES } from '../config/cities';
import { CREW_ROLES, LEAD_SEATS, escortSeats, type CrewRole } from '../config/crew';
import { CARAVAN_CAP } from '../config/escorts';
import { mineById, mineSites, strongholdId } from './barons';
import type { Escort } from './caravan';
import { rookie, type CrewMember, type Post } from './crew';
import { escortStats } from './escort-stats';
import { newGame, type GameState } from './game-state';
import { vehicleStats, type VehicleState } from './vehicle';
import { wrapAlong } from './world';

const GUNSHIP_PARTS: Partial<Record<SlotType, string>> = {
  engine: 'engine-3',
  armor: 'armor-3',
  weapon: 'weapon-3',
  radar: 'radar-3',
};
/** Who sits where first; a gunship has room for the first four. */
const GUNSHIP_ROLES: readonly CrewRole[] = ['gunner', 'driver', 'mechanic', 'medic'];

function juggernaut(): VehicleState {
  const slots = HULLS.juggernaut.slots;
  const fitted = Object.fromEntries(
    SLOT_TYPES.map((slot) => [slot, Array<string>(slots[slot]).fill(`${slot}-3`)]),
  ) as VehicleState['fitted'];
  const v: VehicleState = { hullId: 'juggernaut', fitted, owned: [], hp: 0, fuel: 0, cargo: 0, repairKits: 5, smoke: 5 };
  const stats = vehicleStats(v);
  return { ...v, hp: stats.maxHp, fuel: stats.tankCap };
}

function gunship(id: number): Escort {
  const bare: Escort = { id, kind: 'gunship', tier: 3, hp: 0, fitted: { ...GUNSHIP_PARTS } };
  return { ...bare, hp: escortStats(bare).hp };
}

/** A veteran in every seat of the caravan. */
function fullCrew(seed: number, fleet: Escort[]): CrewMember[] {
  const seats: { post: Post; role: CrewRole }[] = [];
  for (let i = 0; i < LEAD_SEATS.juggernaut; i++) seats.push({ post: 'lead', role: CREW_ROLES[i % CREW_ROLES.length] });
  for (const e of fleet) {
    for (let i = 0; i < escortSeats(e.tier); i++) seats.push({ post: e.id, role: GUNSHIP_ROLES[i % GUNSHIP_ROLES.length] });
  }
  // a rookie gives each a name and face; then they are promoted
  return seats.map(({ post, role }, i) => ({ ...rookie(seed, i + 1, 'gunship', 0), role, skill: 3, post }));
}

/**
 * Everything but the last fight is done: most clans are sworn to you, and you start on the
 * dock of the city driving past the stronghold.
 */
export function endGameScenario(seed: number): GameState {
  const hold = mineById(seed, strongholdId(seed))!;
  // the city whose lane runs closest to the stronghold, at the moment it draws level with it
  const city = [...CITIES].sort((a, b) => Math.abs(a.laneX - hold.x) - Math.abs(b.laneX - hold.x))[0];
  const t = wrapAlong(BALANCE.SUN_START_Y - (hold.y - city.behindFrac * NIGHT_LEN)) / BALANCE.SUN_SPEED;
  const fleet = Array.from({ length: CARAVAN_CAP.juggernaut }, (_, i) => gunship(i + 1));
  const crew = fullCrew(seed, fleet);
  const mines = mineSites(seed);
  const base = newGame(seed);
  return {
    ...base,
    testRun: true,
    t,
    player: { x: city.laneX + BALANCE.DOCK_RADIUS, y: hold.y, heading: -Math.PI / 2 },
    vehicle: juggernaut(),
    credits: 100000,
    flags: { ...base.flags, easyStartOver: true, firstRescueUsed: true, won: true, victoryShown: true },
    known: mines.map((m) => m.id),
    // seven clans are yours; two are wary of you and two hostile
    barons: Object.fromEntries(
      mines
        .filter((m) => m.id !== hold.id)
        .map((m, i) => [m.id, i < 7 ? { standing: 100, allied: true } : { standing: i < 9 ? -10 : -40, allied: false }]),
    ),
    caravan: fleet,
    nextEscortId: fleet.length + 1,
    crew,
    nextCrewId: crew.length + 1,
  };
}
