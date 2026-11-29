/** Character sheets: what each vehicle and the caravan can do, and why. */
import { BALANCE } from '../config/balance';
import { HULLS, PARTS, SLOT_TYPES } from '../config/catalog';
import { CREW, PAY_PERIOD, ROLE_NAME, type CrewRole } from '../config/crew';
import { CARAVAN_CAP, ESCORT_FUEL_PER_SECOND, escortDef } from '../config/escorts';
import { caravanStats, isWrecked } from './caravan';
import { caravanBonus, crewAt, crewGun, driverSpeed, isCrewed, isFit, leadTopSpeed, seatsAt, wageOf, wagesDue, type Post } from './crew';
import { escortStats } from './escort-stats';
import { EYE_SIGHT, radarId, radarReach } from './radar';
import type { GameState } from './game-state';
import { vehicleStats } from './vehicle';

export interface Stat {
  label: string;
  value: string;
  /** How good that is, from 0 to 1 of the best the game offers. */
  bar: number;
  because: string[];
}

export interface Sheet {
  title: string;
  status: string;
  stats: Stat[];
}

/** What a full bar stands for. */
const BEST = { speed: 160, hull: 350, armor: 15, damage: 80, sweep: 30, hold: 600, tank: 400, sight: 2200 };

const stat = (label: string, value: string, amount: number, best: number, because: string[]): Stat => ({
  label,
  value,
  bar: Math.max(0, Math.min(1, amount / best)),
  because,
});

const whole = (n: number): string => `${Math.round(n)}`;

/** The crew member whose bonus counts for this role aboard, if anyone's does. */
const working = (s: GameState, post: Post, role: CrewRole) =>
  crewAt(s, post)
    .filter((m) => m.role === role && isFit(m) && m.missed === 0 && m.skill > 0)
    .sort((a, b) => b.skill - a.skill)[0];

function gunLines(s: GameState, post: Post, guns: { name: string; damage: number; accuracy: number }[]): { total: number; lines: string[] } {
  const fired = guns.map((g) => crewGun(s, post, g));
  const lines = guns.map((g) => `${g.name.toUpperCase()} ${g.damage} DMG ${Math.round(g.accuracy * 100)}%`);
  const gunner = working(s, post, 'gunner');
  if (gunner && guns.length > 0) {
    const pct = (n: number): number => Math.round(n * gunner.skill * 100);
    lines.push(`GUNNER ${gunner.name} +${pct(CREW.GUNNER_DAMAGE)}% DMG +${pct(CREW.GUNNER_ACCURACY)}% ACC`);
  }
  return { total: fired.reduce((n, g) => n + g.damage, 0), lines };
}

const driverLine = (s: GameState, post: Post): string[] => {
  const driver = working(s, post, 'driver');
  return driver ? [`DRIVER ${driver.name} +${Math.round(CREW.DRIVER_SPEED * driver.skill * 100)}%`] : [];
};

const mechanicLine = (s: GameState, post: Post): string[] => {
  const mechanic = working(s, post, 'mechanic');
  return mechanic ? [`MECHANIC ${mechanic.name} REPAIRS UP TO ${CREW.MECHANIC_LIMIT * 100}% ON THE MOVE`] : [];
};

const crewStat = (s: GameState, post: Post): Stat => {
  const aboard = crewAt(s, post);
  const seats = seatsAt(s, post);
  const lines = aboard.map((m) => `${m.name} ${ROLE_NAME[m.role]}${isFit(m) ? '' : ' (TOO HURT)'}`);
  return stat('CREW', `${aboard.length}/${seats}`, aboard.length, seats || 1, lines);
};

function radarStat(s: GameState, post: Post): Stat {
  const id = radarId(s, post);
  const part = id ? PARTS[id] : undefined;
  const reach = Math.round(radarReach(s, post));
  const officer = working(s, post, 'comms');
  return stat('RADAR', whole(reach), reach, BEST.sight, [
    part ? `${part.name.toUpperCase()} ${part.stats.sight}` : 'NO RADAR FITTED',
    ...(part && officer ? [`COMMS ${officer.name} +${Math.round(CREW.COMMS_RADAR * officer.skill * 100)}%`] : []),
  ]);
}

function leadSheet(s: GameState): Sheet {
  const v = vehicleStats(s.vehicle);
  const hull = HULLS[s.vehicle.hullId];
  const parts = SLOT_TYPES.flatMap((slot) => s.vehicle.fitted[slot].flatMap((id) => (id && PARTS[id] ? [PARTS[id]] : [])));
  const named = (slot: string) => parts.filter((p) => p.slot === slot);
  const engine = [...named('engine')].sort((a, b) => (b.stats.topSpeed ?? 0) - (a.stats.topSpeed ?? 0))[0];
  const guns = gunLines(s, 'lead', v.weapons);
  const speed = leadTopSpeed(s);
  const armor = named('armor');
  return {
    title: `YOUR RIG - ${s.vehicle.hullId.toUpperCase()}`,
    status: s.vehicle.hp <= 0 || s.vehicle.fuel <= 0 ? 'BROKEN DOWN' : 'WORKING',
    stats: [
      stat('SPEED', whole(speed), speed, BEST.speed, [
        ...(engine ? [`${engine.name.toUpperCase()} ${engine.stats.topSpeed}`] : []),
        ...(hull.speedFactor < 1 ? [`${hull.name.toUpperCase()} WEIGHT -${Math.round((1 - hull.speedFactor) * 100)}%`] : []),
        ...driverLine(s, 'lead'),
      ]),
      stat('HULL', `${Math.ceil(s.vehicle.hp)}/${v.maxHp}`, v.maxHp, BEST.hull, [
        `${hull.name.toUpperCase()} HULL ${hull.baseHp}`,
        ...armor.filter((p) => p.stats.hpBonus).map((p) => `${p.name.toUpperCase()} +${p.stats.hpBonus}`),
        ...mechanicLine(s, 'lead'),
      ]),
      stat('ARMOR', whole(v.armor), v.armor, BEST.armor, armor.map((p) => `${p.name.toUpperCase()} ${p.stats.armor}`)),
      stat('GUNS', whole(guns.total), guns.total, BEST.damage, guns.lines),
      stat('SWEEP', whole(v.collectRadius), v.collectRadius, BEST.sweep, named('collector').map((p) => `${p.name.toUpperCase()} ${p.stats.collectRadius}`)),
      stat('HOLD', whole(v.cargoCap), v.cargoCap, BEST.hold, named('cargo').map((p) => `${p.name.toUpperCase()} ${p.stats.cargoCap}`)),
      stat('TANK', whole(v.tankCap), v.tankCap, BEST.tank, named('tank').map((p) => `${p.name.toUpperCase()} ${p.stats.tankCap}`)),
      radarStat(s, 'lead'),
      crewStat(s, 'lead'),
    ],
  };
}

export function vehicleSheet(s: GameState, post: 'lead' | number): Sheet {
  if (post === 'lead') return leadSheet(s);
  const e = s.caravan.find((x) => x.id === post);
  if (!e) return leadSheet(s);
  const st = escortStats(e);
  const base = e.kind === 'rig' ? null : escortDef(e.kind, e.tier);
  const parts = Object.values(e.rig ? e.rig.fitted : (e.fitted ?? {}))
    .flat()
    .flatMap((id) => (id && PARTS[id] ? [PARTS[id].name.toUpperCase()] : []));
  const built = (n: number): string[] => (base && n > 0 ? [`BUILT IN ${n}`] : []);
  const guns = gunLines(s, e.id, [
    ...(st.damage > 0 ? [{ name: 'BUILT-IN GUN', damage: st.damage, accuracy: st.accuracy }] : []),
    ...st.extraGuns,
  ]);
  const speed = driverSpeed(s, e.id, st.speed);
  const stats = [
    stat('SPEED', whole(speed), speed, BEST.speed, [
      ...built(base?.speed ?? 0),
      ...(base && st.speed > base.speed ? [`FITTED ENGINE +${st.speed - base.speed}`] : []),
      ...driverLine(s, e.id),
    ]),
    stat('HULL', `${Math.ceil(e.hp)}/${st.hp}`, st.hp, BEST.hull, [...built(base?.hp ?? 0), ...mechanicLine(s, e.id)]),
    stat('ARMOR', whole(st.armor), st.armor, BEST.armor, built(base?.armor ?? 0)),
    stat('GUNS', whole(guns.total), guns.total, BEST.damage, guns.lines),
  ];
  if (st.collectRadius) stats.push(stat('SWEEP', whole(st.collectRadius), st.collectRadius, BEST.sweep, built(base?.collectRadius ?? 0)));
  if (st.cargoCap) stats.push(stat('HOLD', whole(st.cargoCap), st.cargoCap, BEST.hold, built(base?.cargoCap ?? 0)));
  if (st.tankCap) stats.push(stat('TANK', whole(st.tankCap), st.tankCap, BEST.tank, built(base?.tankCap ?? 0)));
  if (st.sight) stats.push(stat('SIGHT', `+${st.sight}`, st.sight, BEST.sight, ['ADDED TO CARAVAN DETECTION']));
  if (st.heal) stats.push(stat('HEAL', whole(st.heal), st.heal, 55, ['REPAIRS AN ALLY IN BATTLE']));
  if (parts.length) stats.push(stat('PARTS', `${parts.length}`, parts.length, 8, parts));
  stats.push(radarStat(s, e.id), crewStat(s, e.id));
  return {
    title: st.name,
    status: isWrecked(e) ? 'WRECKED: REPAIR IT' : isCrewed(s, e.id) ? 'WORKING' : 'NO FIT CREW: DOES NOTHING',
    stats,
  };
}

export function caravanSheet(s: GameState): Sheet {
  const c = caravanStats(s);
  const rows = s.caravan.map((e) => ({ e, st: escortStats(e), speed: driverSpeed(s, e.id, escortStats(e).speed) }));
  const slowest = rows.find((r) => r.speed <= c.topSpeed);
  const setBy = leadTopSpeed(s) <= c.topSpeed ? 'YOUR RIG' : (slowest?.st.name ?? 'YOUR RIG');
  const radars = [
    { name: 'YOUR RIG', post: 'lead' as const },
    ...rows.filter((r) => !isWrecked(r.e) && isCrewed(s, r.e.id)).map((r) => ({ name: r.st.name, post: r.e.id })),
  ].map((r) => ({ ...r, reach: Math.round(radarReach(s, r.post)) }));
  const best = radars.reduce((a, b) => (b.reach > a.reach ? b : a));
  const scouts = rows.filter((r) => r.st.sight > 0 && !isWrecked(r.e) && isCrewed(s, r.e.id));
  const burn = (BALANCE.FUEL_PER_SECOND * HULLS[s.vehicle.hullId].tier + c.fuelBurnExtra) * c.fuelFactor;
  const medic = caravanBonus(s, 'medic');
  const wages = s.crew.reduce((n, m) => n + wageOf(m), 0);
  const guns = [vehicleSheet(s, 'lead'), ...s.caravan.map((e) => vehicleSheet(s, e.id))]
    .filter((sheet) => sheet.status === 'WORKING')
    .reduce((n, sheet) => n + Number(sheet.stats.find((x) => x.label === 'GUNS')?.value ?? 0), 0);
  const sweepers = c.collectors.length + 1;
  return {
    title: 'THE CARAVAN',
    status: `${s.caravan.length}/${CARAVAN_CAP[s.vehicle.hullId]} VEHICLES FOLLOWING${c.idle ? `, ${c.idle} IDLE` : ''}${c.wrecked ? `, ${c.wrecked} WRECKED` : ''}`,
    stats: [
      stat('SPEED', whole(c.topSpeed), c.topSpeed, BEST.speed, [`SET BY ${setBy}, THE SLOWEST`]),
      stat('DETECTION', whole(c.sight), c.sight, BEST.sight, [
        `EYES ${EYE_SIGHT}`,
        `BEST RADAR +${best.reach} (${best.name})`,
        ...scouts.map((r) => `${r.st.name} +${r.st.sight}`),
      ]),
      stat('ESCAPE', `+${Math.round(c.fleeBonus * 100)}%`, c.fleeBonus, 0.5, ['ADDED TO FLEE. SPEED COUNTS TOO']),
      stat('FIREPOWER', whole(guns), guns, 250, ['ALL WORKING VEHICLES']),
      stat('FUEL', `${Math.floor(s.vehicle.fuel)}/${c.tankCap}`, c.tankCap, BEST.tank, [
        `${Math.floor(s.vehicle.fuel / burn)} SECONDS LEFT AT FULL THROTTLE`,
        ...(s.caravan.length ? [`EACH FOLLOWER ADDS ${ESCORT_FUEL_PER_SECOND}/S`] : []),
      ]),
      stat('HOLD', `${Math.floor(s.vehicle.cargo)}/${c.cargoCap}`, c.cargoCap, 900, ['YOUR RIG AND EVERY VEHICLE']),
      stat('SWEEPERS', `${sweepers}`, sweepers, 7, ['YOUR RIG AND WORKING COLLECTORS']),
      stat('MEDIC', medic ? `LEVEL ${medic}` : 'NONE', medic, 3, [medic ? 'HEALS FASTER, MAY SAVE A LIFE' : 'WOUNDS CLOSE SLOWLY']),
      stat('CREW', `${s.crew.length}`, s.crew.length, 24, [
        `WAGES ${wages} PER ${PAY_PERIOD / 60} MIN`,
        ...(wagesDue(s) > 0 ? [`${wagesDue(s)} CR DUE NOW`] : []),
      ]),
    ],
  };
}

/** Every page of the stats screen: the caravan, then each vehicle in order. */
export const sheetPosts = (s: GameState): ('caravan' | 'lead' | number)[] => ['caravan', 'lead', ...s.caravan.map((e) => e.id)];

export const sheetFor = (s: GameState, post: 'caravan' | 'lead' | number): Sheet =>
  post === 'caravan' ? caravanSheet(s) : vehicleSheet(s, post);

