import { REPAIR_KIT, SMOKE } from '../config/catalog';
import type { Shot } from './shots';
import { INITIATIVE } from '../config/battle';
import { caravanBonus } from './crew';
import type { EscortKind, Row } from '../config/escorts';
import { escortStats } from './escort-stats';
import { caravanStats, isWrecked } from './caravan';
import { crewGun, driverSpeed, isCrewed, leadTopSpeed } from './crew';
import type { GameState } from './game-state';
import type { EnemyRole, Pirate } from './pirates';
import type { Rng } from './rng';
import { addCargo, vehicleStats } from './vehicle';

export type Side = 'player' | 'enemy';

export interface Gun {
  name: string;
  damage: number;
  accuracy: number;
}

export interface Unit {
  uid: string;
  side: Side;
  name: string;
  role: 'lead' | EscortKind | 'rig' | EnemyRole;
  row: Row;
  hp: number;
  maxHp: number;
  armor: number;
  speed: number;
  guns: Gun[];
  longRange: boolean;
  heal: number;
  escortId?: number;
  level?: number;
  /** An allied clan rider: fights for you on auto orders. */
  ally?: boolean;
  /** Rounds left hidden in smoke. */
  smoke?: number;
  /** Set on its turn and lasting until its next one. */
  stance?: 'brace' | 'spot';
  /** The ally it is shielding, until its next turn. */
  guarding?: string;
}

export type OrderType = 'fire' | 'guard' | 'repair' | 'spot' | 'brace' | 'move' | 'kit' | 'smoke' | 'flee';

export type Order =
  | { type: 'fire'; target: string }
  | { type: 'guard'; target: string }
  | { type: 'repair'; target: string }
  | { type: 'spot' }
  | { type: 'brace' }
  | { type: 'move' }
  /** On itself unless a target is named. */
  | { type: 'kit'; target?: string }
  /** Thrown over itself unless a target is named. */
  | { type: 'smoke'; target?: string }
  | { type: 'flee' };

export interface BattleState {
  round: number;
  units: Unit[];
  repairKits: number;
  /** Smoke canisters left. */
  smoke: number;
  /** Everything fired in the last round, in order. */
  shots: Shot[];
  /** Enemies still to come out, once the ones on the field are beaten. */
  reserve?: Unit[];
  /** This round's turn order, fastest first, and how far through it we are. */
  queue: string[];
  turn: number;
  /** A comms officer's help, added to your vehicles' initiative. */
  initiativeBonus: number;
  /** Added to the flee chance (scouts). */
  fleeBonus: number;
  log: string[];
  outcome: 'ongoing' | 'won' | 'lost' | 'fled';
  /** Cargo ripped away by harpoon hits during the fight. */
  stolenCargo: number;
  /** Cargo carried when the fight began (harpoons cannot take more). */
  cargoAtStart: number;
}

const MAX_LOG = 30;
const SPOT_BONUS = 0.15;
const clamp = (n: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, n));

export const isAlive = (u: Unit): boolean => u.hp > 0;
export const living = (b: BattleState, side: Side): Unit[] => b.units.filter((u) => u.side === side && isAlive(u));

const enemyUnit = (p: Pirate, uid: string): Unit => ({
  uid,
  side: 'enemy',
  name: p.name,
  role: p.role,
  row: p.row,
  hp: p.hp,
  maxHp: p.maxHp,
  armor: p.armor,
  speed: p.speed,
  guns: Array.from({ length: p.shots ?? 1 }, () => ({ name: p.name, damage: p.damage, accuracy: p.accuracy })),
  longRange: p.longRange,
  heal: 0,
  level: p.level,
});

export function startBattle(
  s: GameState,
  enemies: Pirate[],
  allies: Pirate[] = [],
  allyClan?: string,
  reserve: Pirate[] = [],
): BattleState {
  const stats = vehicleStats(s.vehicle);
  const units: Unit[] = [
    {
      uid: 'lead',
      side: 'player',
      name: 'YOUR RIG',
      role: 'lead',
      row: 'front',
      hp: s.vehicle.hp,
      maxHp: stats.maxHp,
      armor: stats.armor,
      speed: leadTopSpeed(s),
      guns: stats.weapons.map((w) => crewGun(s, 'lead', w)),
      longRange: false,
      heal: 0,
    },
  ];
  for (const e of s.caravan) {
    if (isWrecked(e) || !isCrewed(s, e.id)) continue;
    const def = escortStats(e);
    units.push({
      uid: `escort-${e.id}`,
      side: 'player',
      name: def.name,
      role: e.kind,
      row: def.row,
      hp: e.hp,
      maxHp: def.hp,
      armor: def.armor,
      speed: driverSpeed(s, e.id, def.speed),
      guns: [
        ...(def.damage > 0 ? [{ name: def.name, damage: def.damage, accuracy: def.accuracy }] : []),
        ...def.extraGuns,
      ].map((gun) => crewGun(s, e.id, gun)),
      longRange: def.longRange,
      heal: def.heal,
      escortId: e.id,
    });
  }
  allies.forEach((p, i) =>
    units.push({
      uid: `ally-${i}`,
      side: 'player',
      name: p.name,
      role: p.role,
      row: p.row,
      hp: p.hp,
      maxHp: p.maxHp,
      armor: p.armor,
      speed: p.speed,
      guns: [{ name: p.name, damage: p.damage, accuracy: p.accuracy }],
      longRange: p.longRange,
      heal: 0,
      level: p.level,
      ally: true,
    }),
  );
  units.push(...enemies.map((p, i) => enemyUnit(p, `enemy-${i}`)));
  return {
    round: 1,
    units,
    repairKits: s.vehicle.repairKits,
    smoke: s.vehicle.smoke ?? 0,
    ...(reserve.length > 0 ? { reserve: reserve.map((p, i) => enemyUnit(p, `reserve-${i}`)) } : {}),
    shots: [],
    queue: [],
    turn: 0,
    initiativeBonus: INITIATIVE.PER_COMMS * caravanBonus(s, 'comms'),
    fleeBonus: caravanStats(s).fleeBonus,
    log: [
      'Contact! Give your orders.',
      ...(allies.length > 0 && allyClan ? [`A rider of the ${allyClan} joins you.`] : []),
    ],
    outcome: 'ongoing',
    stolenCargo: 0,
    cargoAtStart: s.vehicle.cargo,
  };
}

/** Opponents `attacker` can hit: the front row while it stands, unless long range or spotted. */
export function targetsFor(b: BattleState, attacker: Unit, spotted: boolean): Unit[] {
  const foes = living(b, attacker.side === 'player' ? 'enemy' : 'player');
  const front = foes.filter((u) => u.row === 'front');
  return attacker.longRange || spotted || front.length === 0 ? foes : front;
}

/** The orders a unit can be given, in menu order. */
export function ordersFor(b: BattleState, u: Unit): OrderType[] {
  const out: OrderType[] = [];
  if (u.guns.length > 0 && !u.smoke) out.push('fire');
  if (u.role === 'guardian') out.push('guard');
  if (u.role === 'medic') out.push('repair');
  if (u.role === 'scout') out.push('spot');
  out.push('brace', 'move');
  if (b.repairKits > 0 && !u.ally) out.push('kit');
  if (b.smoke > 0 && !u.ally) out.push('smoke');
  if (u.role === 'lead') out.push('flee');
  return out;
}

/**
 * Sensible orders for a quick fight: everyone with a gun shoots, guardians cover an ally who is
 * badly hurt, medics patch anyone worn down, scouts spot only when enough guns benefit.
 */
export function autoOrders(b: BattleState): Record<string, Order> {
  const orders: Record<string, Order> = {};
  const mine = living(b, 'player');
  const byNeed = (limit: number): Unit | undefined =>
    mine.filter((u) => u.hp < u.maxHp * limit).sort((a, c) => a.hp / a.maxHp - c.hp / c.maxHp)[0];
  const badlyHurt = byNeed(0.5);
  const wornDown = byNeed(0.7);
  const foesFront = living(b, 'enemy').filter((u) => u.row === 'front');
  const foesBack = living(b, 'enemy').filter((u) => u.row === 'back');
  const shooters = mine.filter((u) => u.guns.length > 0).length;
  for (const u of mine) {
    const target = targetsFor(b, u, false).sort((a, c) => a.hp - c.hp)[0];
    const fire: Order | undefined = u.guns.length > 0 && !u.smoke && target ? { type: 'fire', target: target.uid } : undefined;
    if (u.role === 'guardian' && badlyHurt && badlyHurt.uid !== u.uid) {
      orders[u.uid] = { type: 'guard', target: badlyHurt.uid };
    } else if (u.role === 'medic') {
      orders[u.uid] = wornDown ? { type: 'repair', target: wornDown.uid } : { type: 'brace' };
    } else if (u.role === 'scout' && foesFront.length > 0 && foesBack.length > 0 && shooters - 1 >= 3) {
      orders[u.uid] = { type: 'spot' };
    } else {
      orders[u.uid] = fire ?? { type: 'brace' };
    }
  }
  return orders;
}

/** Roll this round's turn order. */
export function startRound(b: BattleState, rng: Rng): BattleState {
  const queue = b.units
    .filter(isAlive)
    .map((u) => ({
      uid: u.uid,
      score: u.speed + (u.side === 'player' && !u.ally ? b.initiativeBonus : 0) + rng() * INITIATIVE.ROLL,
    }))
    .sort((a, c) => c.score - a.score)
    .map((x) => x.uid);
  return { ...b, queue, turn: 0 };
}

export const currentUnit = (b: BattleState): Unit | undefined => b.units.find((u) => u.uid === b.queue[b.turn]);

export const spottedNow = (b: BattleState): boolean => living(b, 'player').some((u) => u.stance === 'spot');

/**
 * Whoever is next in the order acts: your vehicle follows `order` (braces without one, and allied
 * riders decide for themselves), a raider attacks. `shots` holds what this turn fired.
 */
export function takeTurn(b: BattleState, order: Order | undefined, rng: Rng): BattleState {
  if (b.outcome !== 'ongoing') return b;
  const rolled = b.queue.length > 0 ? b : startRound(b, rng);
  const units = rolled.units.map((u) => ({ ...u }));
  const state: BattleState = { ...rolled, units, log: [...rolled.log], shots: [] };
  const actor = units.find((u) => u.uid === state.queue[state.turn]);

  if (actor && isAlive(actor)) {
    delete actor.stance;
    delete actor.guarding;
    if (actor.side === 'enemy') attack(state, actor, rng);
    else {
      const chosen = order ?? (actor.ally ? autoOrders(state)[actor.uid] : undefined) ?? { type: 'brace' };
      if (command(state, actor, chosen, rng) === 'fled') return finish(state, 'fled');
    }
  }

  const lead = units.find((u) => u.role === 'lead');
  if (lead && !isAlive(lead)) {
    state.log.push('Your rig is dead in the sand.');
    return finish(state, 'lost');
  }
  if (living(state, 'enemy').length === 0) {
    if (state.reserve?.length) {
      // the next wave takes the field and everyone rolls afresh
      const wave = [...units.filter((u) => u.side === 'player'), ...state.reserve];
      const log = [...state.log, `${state.reserve[0].name} rolls out!`].slice(-MAX_LOG);
      return startRound({ ...state, units: wave, reserve: undefined, round: state.round + 1, log }, rng);
    }
    state.log.push('The attackers are finished.');
    return finish(state, 'won');
  }

  let turn = state.turn + 1;
  while (turn < state.queue.length && !units.some((u) => u.uid === state.queue[turn] && isAlive(u))) turn++;
  const log = state.log.slice(-MAX_LOG);
  if (turn < state.queue.length) return { ...state, turn, log };

  // the round is over: smoke thins and everyone rolls again
  for (const u of units) {
    if (u.smoke === undefined) continue;
    if (u.smoke <= 1) delete u.smoke;
    else u.smoke -= 1;
  }
  return startRound({ ...state, round: state.round + 1, log }, rng);
}

/** One of your vehicles carries out an order. */
function command(state: BattleState, u: Unit, o: Order, rng: Rng): 'fled' | undefined {
  const log = (line: string): void => {
    state.log.push(line);
  };
  const byUid = (uid: string): Unit | undefined => state.units.find((x) => x.uid === uid);
  switch (o.type) {
    case 'flee': {
      if (u.role !== 'lead') break;
      const slowest = Math.min(...living(state, 'player').map((x) => x.speed));
      const fastest = Math.max(0, ...living(state, 'enemy').map((x) => x.speed));
      const chance = clamp(0.35 + (slowest - fastest) / 100 + state.fleeBonus, 0.1, 0.9);
      if (rng() < chance) {
        log('The caravan breaks away!');
        return 'fled';
      }
      log("You can't shake them!");
      break;
    }
    case 'fire': {
      if (u.smoke) {
        log(`${u.name} cannot see to shoot.`);
        break;
      }
      const spotted = spottedNow(state);
      const valid = targetsFor(state, u, spotted);
      let target = valid.find((t) => t.uid === o.target);
      if (!target) target = [...valid].sort((a, c) => a.hp - c.hp)[0];
      if (!target) break;
      for (const gun of u.guns) {
        if (!isAlive(target)) break;
        const landed = rng() < Math.min(0.95, gun.accuracy + (spotted ? SPOT_BONUS : 0));
        state.shots.push({ from: u.uid, to: target.uid, gun: gun.name, role: u.role, hit: landed, hostile: false });
        if (landed) {
          const dmg = Math.max(1, gun.damage - target.armor);
          target.hp = Math.max(0, target.hp - dmg);
          log(`${gun.name} hits ${target.name} for ${dmg}.`);
        } else {
          log(`${gun.name} misses.`);
        }
      }
      break;
    }
    case 'repair': {
      const ally = byUid(o.target);
      if (u.role !== 'medic' || !ally || ally.side !== 'player' || !isAlive(ally)) break;
      const before = ally.hp;
      ally.hp = Math.min(ally.maxHp, ally.hp + u.heal);
      log(`${u.name} patches ${ally.name} (+${Math.round(ally.hp - before)}).`);
      break;
    }
    case 'kit':
    case 'smoke': {
      const target = byUid(o.target ?? u.uid);
      if (u.ally || !target || target.side !== 'player' || !isAlive(target)) break;
      const whose = target.role === 'lead' ? 'your rig' : target.name;
      if (o.type === 'smoke') {
        if (state.smoke <= 0) {
          log('No smoke left.');
          break;
        }
        state.smoke -= 1;
        target.smoke = SMOKE.turns;
        log(`Smoke covers ${whose}.`);
        break;
      }
      if (state.repairKits <= 0) {
        log('No repair kits left.');
        break;
      }
      state.repairKits -= 1;
      const was = target.hp;
      target.hp = Math.min(target.maxHp, target.hp + REPAIR_KIT.heal);
      log(`A repair kit patches ${whose} (+${Math.round(target.hp - was)}).`);
      break;
    }
    case 'move':
      u.row = u.row === 'front' ? 'back' : 'front';
      log(`${u.name} moves to the ${u.row} row.`);
      break;
    case 'guard': {
      const ally = byUid(o.target);
      if (u.role !== 'guardian' || ally?.side !== 'player') break;
      u.guarding = ally.uid;
      log(`${u.name} guards ${ally.name}.`);
      break;
    }
    case 'spot':
      if (u.role !== 'scout') break;
      u.stance = 'spot';
      log('Scouts mark the targets.');
      break;
    case 'brace':
      u.stance = 'brace';
      break;
  }
  return undefined;
}

/** A raider goes for the weakest target it can reach, preferring one it can see. */
function attack(state: BattleState, e: Unit, rng: Rng): void {
  const log = (line: string): void => {
    state.log.push(line);
  };
  for (const gun of e.guns) {
    // each shot looks again: a kill sends the next one somewhere new
    const target = targetsFor(state, e, false).sort((a, c) => Number(!!a.smoke) - Number(!!c.smoke) || a.hp - c.hp)[0];
    if (!target) return;
    const landed = rng() < gun.accuracy * (target.smoke ? SMOKE.hitFactor : 1);
    state.shots.push({ from: e.uid, to: target.uid, gun: gun.name, role: e.role, hit: landed, hostile: true });
    if (!landed) {
      log(`${e.name} misses.`);
      continue;
    }
    const guardian = living(state, 'player').find((x) => x.guarding === target.uid);
    const recipient = guardian ?? target;
    let dmg = Math.max(1, gun.damage - recipient.armor);
    if (recipient !== target) dmg = Math.ceil(dmg / 2);
    if (recipient.stance === 'brace') dmg = Math.ceil(dmg / 2);
    recipient.hp = Math.max(0, recipient.hp - dmg);
    const grab = Math.min(5, (state.cargoAtStart ?? 0) - state.stolenCargo);
    if (e.role === 'harpoon' && recipient === target && grab > 0) {
      state.stolenCargo += grab;
      log(`${e.name} rips away ${Math.round(grab)} cargo!`);
    }
    log(
      recipient === target
        ? `${e.name} hits ${target.name} for ${dmg}.`
        : `${recipient.name} shields ${target.name}, taking ${dmg}.`,
    );
  }
}

/** Play the rest of the current round, each vehicle following the order given for it. */
export function resolveRound(b: BattleState, orders: Record<string, Order>, rng: Rng): BattleState {
  if (b.outcome !== 'ongoing') return b;
  let state = b.queue.length > 0 ? b : startRound(b, rng);
  const round = state.round;
  const shots: Shot[] = [];
  while (state.outcome === 'ongoing' && state.round === round) {
    state = takeTurn(state, orders[state.queue[state.turn]], rng);
    shots.push(...state.shots);
  }
  return { ...state, shots };
}

function finish(state: BattleState, outcome: BattleState['outcome']): BattleState {
  return { ...state, round: state.round + 1, outcome, log: state.log.slice(-MAX_LOG) };
}

export function battleLoot(enemies: Pirate[], rng: Rng): { credits: number; cargo: number } {
  let credits = 0;
  let cargo = 0;
  for (const e of enemies) {
    credits += 30 * e.level + Math.floor(rng() * 20 * e.level);
    cargo += 2 * e.level;
  }
  // raiders do not haul much: a fight is no way to fill the hold
  return { credits, cargo: Math.min(20, cargo) };
}

/** Fold a finished battle back into the game: hull for the lead and every escort, kits, loot. */
export function applyBattleResult(
  s: GameState,
  b: BattleState,
  loot: { credits: number; cargo: number },
): GameState {
  if (b.outcome === 'ongoing') return s;
  const leadUnit = b.units.find((u) => u.role === 'lead');
  const caravan = s.caravan.map((e) => {
    const u = b.units.find((x) => x.escortId === e.id);
    return u ? { ...e, hp: u.hp } : e;
  });
  const vehicle = {
    ...s.vehicle,
    hp: leadUnit ? leadUnit.hp : s.vehicle.hp,
    repairKits: b.repairKits,
    // only noted once you have ever carried smoke
    ...(b.smoke > 0 || s.vehicle.smoke !== undefined ? { smoke: b.smoke } : {}),
    cargo: Math.max(0, s.vehicle.cargo - (b.stolenCargo ?? 0)),
  };
  const next: GameState = { ...s, caravan, vehicle };
  if (b.outcome === 'won') {
    const { v } = addCargo(vehicle, loot.cargo, caravanStats(next).cargoCap);
    return { ...next, vehicle: v, credits: s.credits + loot.credits };
  }
  // the winners strip the cargo and every credit you carry; the bank is out of their reach
  if (b.outcome === 'lost') return { ...next, credits: 0, vehicle: { ...vehicle, hp: 0, cargo: 0 } };
  return next;
}
