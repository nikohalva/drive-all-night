# Drive All Night: game reference

Components, upgrades and rules as of **0.23.0-alpha**. The numbers live in `src/config/` and `src/sim/`; if they differ from this file, the code is right. Update this file when they change.

## Opening story

A new game starts with six story slides: Enter for the next, Left to go back, Esc to skip. **STORY** on the title screen shows them again without touching your save. They are a stand-in until chapter 1 exists.

## Controls

| Key | Action |
|---|---|
| W A S D / arrows | drive |
| F | move cargo into the fuel tank |
| E | dock at a city, enter a mine or search a wreck |
| H | call for help when broken down |
| X | turbo boost |
| M | world map (Z zooms) |
| C | crew |
| V | stat sheets for the caravan and vehicles (also in cities) |
| N | sound: all, effects only, off |

## Sound

All music and effects are made in the browser; there are no audio files. Sound starts after your first key press, and your **N** choice is remembered.

| Where | Music |
|---|---|
| Title screen | calm synthwave |
| Story slides | slow, turning tense for the pirate and the pod |
| Road | sparse, with an engine hum |
| City and mine | warm |
| Battle | fast |

Effects: menu moves, buying and selling, refused actions, shots, hits, wrecks, repairs, victory and defeat, collecting Particle X, finds, docking, and an alarm for raiders and scorching sun.

## Rig hulls

Hulls are bought in any city (press Enter twice). Buying the Juggernaut wins.

### Your old rig

When you buy a bigger hull, the new one arrives with basic gear. The old rig is parked with all its parts in that city's garage, or towed to Dusk Citadel if you have no garage there. Spares, cargo and crew stay with you. On the **GARAGE** tab you can:

- **Drive** it again; the rig you were driving is parked instead. Your caravan must fit its limit.
- **Add it to the caravan.** It needs crew, uses the hull's seats and fights with its own guns. Its parts can be moved on the **REPAIR SHOP** tab, though it keeps at least one engine and tank (swap in a basic one to free a good one).
- **Sell** it with its parts: half the hull price (250 for a Scout) plus the parts.

| Hull | Price | Hull points | Collector slots | Weapon slots | Cargo / armor slots | Escorts | Crew seats |
|---|---|---|---|---|---|---|---|
| Scout | free | 60 | 1 | 1 | 1 / 1 | 2 | 2 |
| Hauler | 4000 | 140 | 2 | 2 | 1 / 1 | 4 | 4 |
| Juggernaut | 15000 | 300 | 3 | 3 | 2 / 2 | 6 | 5 |

Every hull has one engine, one tank and one radar slot. Bigger hulls burn more fuel: 0.25, 0.5 and 0.75 per second.

## Repair shop

The **REPAIR SHOP** tab starts with: repair your rig, repair the caravan (wrecks included) and refuel.

### Fitting

- Your rig's slots are listed with the parts that can go in each, aboard or in this city's garage. Pick one and press Enter. U removes the fitted part.
- Caravan vehicles have upgrade slots (below). Parked vehicles must be taken out of the garage before fitting.

### Escort upgrade slots

Every escort has an engine, an armour and a radar slot, plus:

| Escort | Extra slots |
|---|---|
| Dust Sweeper | collector, cargo |
| Lance Gunship, Bulwark, Night Fox | weapon |
| Fuel Hauler | tank |
| Patch Rig | cargo |

Parts add to the built-in gear:

| Part | What it adds to an escort (tier 1 / 2 / 3) |
|---|---|
| Engine | speed +0 / 13 / 25 |
| Armor | armor +1 / 3 / 6, hull +0 / 20 / 50 (repair to fill it) |
| Weapon | a second gun with the part's damage and accuracy |
| Collector | sweep +4 / 6 / 9 |
| Cargo | hold +30 / 70 / 150 |
| Tank | tank +20 / 40 / 70 |
| Radar | the full radar range |

### Selling vehicles

Any caravan vehicle (**CARAVAN** tab) or parked vehicle (**GARAGE** tab) can be sold. The sale screen lists the parts on it with their value and lets you sell them too, or keep them: kept parts go to your stash in this city's garage, or the one in Dusk Citadel if you have none here. A bought escort fetches half its price; an old rig half its hull price (250 for a Scout). Debt is paid first. Crew from a sold vehicle move to the reserve.

### Selling spare parts

At the bottom of the **SHOP** tab, press Enter twice on a spare (aboard or in this city's garage). A city pays half the list price, or 25 for starter gear. Debt is paid first.

## Detection

How far the caravan sees mines, wrecks and the like:

- 300 by eye,
- plus the **best** radar among your rig and working escorts, improved by a comms officer on that vehicle,
- plus each working Night Fox's sight.

The starting rig sees 700. Radars do not stack, and they do not make raiders stronger.

## Weight and engines

| Rig | Speed lost to weight | Speed on engine 1 / 2 / 3 |
|---|---|---|
| Scout | none | 80 / 105 / 130 |
| Hauler | 15% | 68 / 89 / 111 |
| Juggernaut | 30% | 56 / 74 / 91 |

Acceleration drops by the same share. Engines are bought in the shop and fitted on the **REPAIR SHOP** tab, to your rig and to caravan vehicles (an escort gains +13 or +25 from engine 2 or 3). The caravan moves at its slowest vehicle's speed.

## Parts

Prices are before the city's price factor. Tier 1 is the starter gear.

| Part | Tier | Price | Effect |
|---|---|---|---|
| Sand Runner (engine) | 1 | 0 | speed 80, acceleration 60 |
| Dune Hammer | 2 | 600 | speed 105, acceleration 80 |
| Dusk Chaser | 3 | 2200 | speed 130, acceleration 100 |
| Jerry Cell (tank) | 1 | 0 | fuel 40 |
| Dune Drum | 2 | 400 | fuel 80 |
| Void Reservoir | 3 | 1500 | fuel 140 |
| Sweeper Bar (collector) | 1 | 0 | sweep radius 8 |
| Wide Sweeper | 2 | 500 | sweep radius 12 |
| Ion Rake | 3 | 1800 | sweep radius 18 |
| Hopper (cargo) | 1 | 0 | holds 60 |
| Bulk Hold | 2 | 700 | holds 140 |
| Vault Bay | 3 | 2500 | holds 300 |
| Plate Skirt (armor) | 1 | 0 | armor 1 |
| Ablative Shell | 2 | 900 | armor 3, hull +20 |
| Bastion Armor | 3 | 3000 | armor 6, hull +50 |
| Pulse Gun (weapon) | 1 | 0 | damage 8, accuracy 80% |
| Twin Autocannon | 2 | 1200 | damage 14, accuracy 75% |
| Arc Lance | 3 | 3500 | damage 24, accuracy 70% |
| Sweep Dish (radar) | 1 | 0 | range 400 |
| Long Array | 2 | 800 | range 800 |
| Horizon Eye | 3 | 2600 | range 1300 |

- Armor reduces each hit by its value. It does not help against sun heat.
- Each fitted weapon fires. Only the fastest engine counts.
- Extra collectors add 4 to the best one's radius. Cargo and armor add up.
- **Repair kit:** 60 credits, restores 40 hull in battle.

## Escorts

Values are MK1 / MK2 / MK3. Sold back at half price. Each burns 0.08 extra fuel per second, even when wrecked. The caravan moves at its slowest vehicle's speed.

| Escort (role) | Price | Hull | Armor | Speed | Special |
|---|---|---|---|---|---|
| Dust Sweeper (collector) | 500 / 1400 / 3200 | 30 / 50 / 80 | 0 / 1 / 2 | 85 / 95 / 105 | sweep 8 / 12 / 16, cargo +60 / 120 / 220 |
| Lance Gunship | 900 / 2200 / 4800 | 45 / 80 / 130 | 1 / 2 / 4 | 90 / 100 / 110 | damage 9 / 15 / 24; MK3 reaches the back row |
| Bulwark (guardian) | 800 / 2000 / 4400 | 70 / 120 / 190 | 3 / 5 / 8 | 75 / 85 / 95 | guards; damage 4 / 6 / 9 |
| Night Fox (scout) | 600 / 1500 / 3400 | 30 / 45 / 70 | 0 / 1 / 2 | 120 / 135 / 150 | sight +400 / 600 / 800, spots, +10% flee; damage 5 / 7 / 10 |
| Fuel Hauler (tanker) | 500 / 1300 / 3000 | 40 / 70 / 110 | 1 / 2 / 3 | 80 / 90 / 100 | tank +60 / 120 / 200 |
| Patch Rig (medic) | 900 / 2100 / 4600 | 40 / 65 / 100 | 1 / 2 / 3 | 85 / 95 / 105 | repairs an ally 20 / 35 / 55 |

A wrecked escort (hull 0) is towed until repaired in a city.

## Battle

### Turn order

Each round everyone rolls: **speed** (including drivers and engines) + 8 per skill level of your best comms and navigation officer (your vehicles only) + a random 0-20. Highest goes first, and the turn order is shown at the bottom. You order each of your vehicles on its turn; raiders and allied riders move on their own.

- Bracing, spotting and guarding start on that vehicle's turn and last until its next one, so a slow vehicle protects itself late.
- Smoke covers from the moment it is thrown, until the end of the following round.
- Flee is your rig's order on its turn.

Turn-based, with a front and a back row. Only long-range or spotted attacks reach the back row while the front stands.

| Order | Who | Effect |
|---|---|---|
| Fire | anyone with a gun | shoot a target |
| Guard | Bulwark | takes an ally's hits at half damage |
| Repair | Patch Rig | restores an ally's hull |
| Spot | Night Fox | everyone can hit the back row, +15% accuracy |
| Brace | anyone | half damage |
| Swap row | anyone | move between front and back |
| Repair kit | any of your vehicles | restore 40 hull to itself or another; kits are shared |
| Flee | your rig | the whole caravan tries to escape |
| Smoke screen | any of your vehicles | hides itself or another for 2 rounds |

**Q** gives automatic orders to this vehicle and the rest of yours until the round ends. Automatic orders never use kits or smoke.

**Smoke canisters** cost 80 in any city shop and are shared by the caravan. Smoke covers from the moment it is thrown and lasts to the end of the next round. A hidden vehicle cannot fire; repairs, kits and other orders still work. Raiders aim at what they can see first, and hit a hidden vehicle a quarter as often.

**Shots:** Pulse Gun glowing bolts, Twin Autocannon paired tracers, Arc Lance crackling arc, Lance Gunship rockets, Bulwark heavy shells, Night Fox thin needles; raiders lob bombs, fire harpoons or plasma.

## Crew

You are the **Road Captain**: always aboard, never hurt, no bonus.

| Role | Bonus per skill level |
|---|---|
| Driver | +4% speed; on your rig also 6% less fuel |
| Mechanic | repairs 0.04 hull per second while driving, up to 60% |
| Gunner | +8% damage, +4% accuracy |
| Comms & Navigation | +25% range from the radar on their vehicle; +5% flee (best in the caravan) |
| Medic | faster healing, 20% chance to save a dying person |

Only the best fit person of each role counts in a vehicle.

| Skill | Level | Hiring price |
|---|---|---|
| Green | 0 (no bonus) | comes with a bought escort |
| Able | 1 | 150 |
| Seasoned | 2 | 450 |
| Legend | 3 | 1100 |

| Trait | Effect |
|---|---|
| Steady | hurt less often |
| Tough | smaller wounds |
| Lucky | may cheat death |
| Hardy | heals twice as fast |
| Thrifty | 30% cheaper to hire |
| Dreamer, Grump, Joker | colour only |

- **Seats:** your rig has 2 / 4 / 5 by hull; an escort has its MK number plus one; the reserve holds 3 / 6 / 10 by hull.
- **Removing:** press R on a person to take them off their vehicle (into the reserve), or X twice to remove them from the crew.
- **Filling a seat:** press C, pick a vehicle's empty seat and press Enter. New hires go first to a vehicle nobody is running.
- **Escorts need someone fit aboard**, or they are towed: no guns, sweeping or scouting.
- **Health:** 0-100. Below 40 a person cannot work.
- **Wounds** come from battle damage; a wrecked vehicle is very dangerous.
- **Healing** happens slowly on the road, or at once in a city (CREW tab, 1 credit per health point).
- **Recruits:** four per city, changing every 15 minutes.

## Experience

| From | To | Work needed | A won fight counts as |
|---|---|---|---|
| Green | Able | 4 minutes on the road | 1 minute |
| Able | Seasoned | 20 minutes | 1 minute |
| Seasoned | Legend | 60 minutes | 1 minute |

Only people aboard a vehicle, fit and paid, learn. The reserve does not, nor does time spent in shelter or on the shuttle. A new level raises the wage. The crew screen shows progress.

## Stat sheets

Press **V** on the road or in a city. Left and Right turn between the caravan and each vehicle. Each stat has a bar showing how good it is against the best in the game, and the parts and people that make it.

## Wages

| Skill | Per 20 minutes on the road |
|---|---|
| Green | 10 |
| Able | 25 |
| Seasoned | 60 |
| Legend | 140 |

- Wages build up while you drive. The reserve earns half. The Road Captain takes none.
- You are asked on arrival in a city; you can also pay later under **CREW → PAY WAGES**. Money comes from carried credits first, then the bank. If you cannot pay everyone, those longest unpaid are paid first.
- A payday is missed when you leave a city still owing someone half a period's wage or more.
- After one missed payday they give no bonus (they still run their vehicle). After two in a row they quit.
- Removing someone from the crew cancels what they are owed.

## Arriving at a city

Before the city menu opens you decide, one at a time:

1. **Particle X:** sell it all at this city's price, or keep it. This is the only place to sell it.
2. **Payday:** pay the crew, or don't. The screen shows who is owed and who would quit.
3. **Damage:** repair every vehicle, or leave it.
4. **The wounded:** treat them, or not now.

A step is skipped when there is nothing to do. An **allied** mine offers steps 3 and 4 too, for carried credits only (repairs at 2 per hull point). Elsewhere in the city you can treat the crew on the **CREW** tab, or with **T** in the crew screen.

## Cities

| City | Sells X at | Fuel | Repair | Price factor | Parts | Escorts |
|---|---|---|---|---|---|---|
| Neon Ark | 4 | 6 | 3 | 0.95 | engines, collectors, cargo, Dune Drum | collector, scout, tanker |
| Dusk Citadel (start) | 5 | 7 | 2 | 1.00 | all | all |
| Ember Spire | 6 | 8 | 1 | 1.05 | armor, weapons, tanks | guardian, gunship, medic |

Cities that trail farther behind the sunset pay more for Particle X. The game is saved when you dock.

## Bank

Deposit and withdraw in any city (all or 500 at a time). Mines are not part of the bank. Losing a fight takes your cargo and every credit you carry; banked credits are safe. City purchases and services use carried credits first, then the bank. Mines take carried credits only.

## Garages

- You own the garage in Dusk Citadel from the start.
- In other cities: buy for 3000, or rent for 200 per 20 minutes. Contents stay if the rent lapses; pay again to reach them.
- A garage holds any number of parts and up to 6 vehicles. A parked vehicle's crew moves to the reserve.
- The rig carries 3 / 6 / 10 spare parts by hull. With no room, a part bought or removed goes to your garage in that city, if you have one.

## Salvage

- A won fight pays credits and Particle X: 2 X per level of each beaten enemy, at most 20 per fight, as far as your hold takes it.

- Each beaten enemy: 25% chance of a spare part (tier 2; sometimes tier 3 from level 8).
- Each won fight: 6% plus 0.5% per enemy level to capture a vehicle (MK1, or MK2 from level 8). It arrives with 30% hull and no crew.
- Anything you have no room for is left behind.

## The desert

### Scenery
Only to look at: dim and flat, with no lights, no prompt and no map mark. You drive straight over it.

| Scenery | Looks like |
|---|---|
| Bones | the spine and ribs of something long dead |
| Fused glass | melted sand with small crystals |
| Fallen pylon | a toppled lattice mast |
| Rock spire | a needle of rock with a long shadow |
| Crater | an old impact ring |
| Tracks | tyre marks of caravans gone by |

### Wrecks
A broken hauler with a pulsing amber beacon. Drive up and press **E** to search it. Each wreck can be searched once; afterwards it goes dark. Wrecks your caravan has seen are marked with an amber cross on the map until searched.

| What you can find | Chance | Amount |
|---|---|---|
| Fuel | 70% | 8-28, into the tank |
| Particle X (when there is no fuel) | 30% | 5-25, into the hold |
| Spare part | 45% | tier 2, sometimes tier 3 |
| Survivor | 15% | joins your crew: Able or Seasoned, hurt (60 health) |

What does not fit (full tank or hold, no spare room, no free seat) is lost with the search.

## City shuttle

On the **SHUTTLE** tab in any city (Enter twice). The whole caravan is set down beside the other city's dock, with no raiders on the way; world time passes. Leaving counts as leaving the city, so unpaid wages count as a missed payday.

- **Fare:** 150, plus 10 per 1000 px, plus 50 per caravan vehicle, rounded to 10. For a lone rig that is about 250 from Ember Spire to Dusk Citadel.
- **Time:** under two minutes of world time.
- Paid from carried credits first, then the bank.

## Night barons

Twelve mines, open only at night. A baron's temper sets the starting standing and what the clan sells.

| Temper | Starting standing | Sells |
|---|---|---|
| Warlike | -40 | weapons, armor, Dusk Chaser |
| Wary | 0 | Ablative Shell, Twin Autocannon, tanks |
| Trader | 20 | cargo, collectors, Void Reservoir, Dune Hammer |

- **Standing:** hostile below -20, wary below 0, neutral below 40, then friendly.
- **Tribute:** 10 Particle X for +4, or 200 credits for +5.
- **Alliance:** 500 credits when friendly. Allied riders may join battles near their mine.
- **Trade:** closed to hostile and wary relations; prices fall as standing rises, and allies pay 20% less.

## Shelter

- **Where:** a baron's hall on the **REST** tab (neutral, friendly or allied only; the mine must be open), or a **vacant mine**, which is open at all times. Ten vacant mines are marked on the map once seen.
- **Waiting:** pick a city. Time passes until it draws level with the mine; it may still be some way off to the side.
- **Healing:** wounds close, faster with a fit medic.
- **Repairs:** a fit mechanic of Able skill or better repairs every vehicle, wrecks included. A green hand cannot.
- No wages build up while sheltering. You can save in a vacant mine.

## Escaping

- **Radar markers:** raiders within your detection range are bracketed on screen, or shown as an arrow with their distance at the edge. Pirates green, robbers orange, baron war parties purple.

- **Speed zoom:** the view pulls back as you speed up, showing about 40% more in each direction at top speed, and closes in again when you slow.

- Raiders always appear behind you or off to the rear, never ahead.
- Close to a city its guns keep raiders away: none appear, and chasers break off.
- Raiders on the road give up after 12 seconds unless they are within a few lengths of you, or at once if you get far enough ahead.
- **Turbo (X):** 60% more top speed for 3 seconds, for 3 fuel. Ready again 20 seconds after you lit it.
- **Flee** in battle: your rig's order, 10-90% chance, better with speed and scouts.

## The stronghold

One of the twelve night baron mines (a different one in each world) will never deal with you: it stays hostile, takes no tribute or alliance, and its gate does not open. Its war parties hunt near it.

- **Finding it:** it is announced when your caravan first sees it, drawn as a red cross in a box on the map, and listed first under Places.
- **Attacking:** swear an alliance with at least **4** mines, then go to the stronghold's gate at night and press **E**. Vacant mines do not count.
- **Taking sides:** every clan that is not your ally may ride out for the baron. Friendly clans stay out; a neutral one joins him 15% of the time, a wary one 40%, a hostile one 75%. Each adds a Clan Raider (six at most). The gate screen shows who might, and it is rolled when you press **ATTACK**.
- **Your riders:** one allied rider for every 3 allies, up to 3, shooting from your back row.
- **The fight:** two waves. At the gate: a Baron Champion (two shots), a War Crawler and two Siege Mortars. When they fall the **Baron Ironclad** rolls out, firing four times a turn, with a War Crawler and a Siege Mortar. Nothing is repaired between the waves.
- **Winning:** victory slides, the mine is yours as its new baron, and the game is saved.
- **Losing:** game over slides, then the title screen. Nothing is saved, so **CONTINUE** returns to your last save. Fleeing is not a defeat. Both sets of slides can also be watched from the title menu in test mode (below).

- **Winning:** the mine is yours. It counts as an ally: rest, save, repairs and treatment on arrival, and riders in nearby fights.

## Enemies and rescue

- **Space pirates:** fly in, mostly near the sunset.
- **Desert robbers:** prey on weak caravans near the cities.
- **Night baron war parties:** hunt near hostile mines.
- **Breakdown:** your rig stops at 0 fuel or 0 hull. The first call for help is free; later ones can cost a fee, draw raiders or arrive too late.
- **Dawn:** if it catches you, the rig is destroyed and you reload your save.

## Test mode

Add `?test` to the game's address to get **VICTORY SLIDES**, **GAME OVER SLIDES** and **TEST END GAME SCENARIO** on the title menu. Without it they are hidden.

### Test end game scenario

**TEST END GAME SCENARIO** starts a ready-made late game: a Juggernaut with the best parts, six MK3 gunships with veteran crews, 100000 credits, seven clans allied, two wary and two hostile. You start inside the city that is drawing level with the stronghold. Nothing in this run is saved, so your own game is untouched; if you are destroyed the scenario starts again.
