# Drive All Night

A top-down synthwave pixel-art game: chase the sunset across a slow-turning planet, harvest Particle X and build up your caravan.

Play: https://nikohalva.github.io/drive-all-night/

The game is in **alpha**. Anything may still change.

Components, upgrades and rules: [game reference](docs/reference.md).

## Version history

Newest first. The version number lives in `package.json` and is shown on the title screen.
A new feature raises the middle number, a fix or small addition the last one.

### 0.26.1-alpha (2026-12-01)

- The ending slides and test scenario are hidden from the title menu

### 0.26.0-alpha (2026-12-01)

- Attack the stronghold with 4 or more allies; the other clans may side with the baron
- A somewhat easier boss fight
- Victory and game over slides after it, also viewable from the title menu

### 0.25.0-alpha (2026-12-01)

- The stronghold is a real boss fight: a much tougher gate garrison, then the Baron Ironclad as a second wave

### 0.24.0-alpha (2026-12-01)

- Title menu: TEST END GAME SCENARIO, a ready-made late game for trying the last fight. It never touches your saved game
- Battle: a big caravan spreads into two columns instead of piling up

### 0.23.0-alpha (2026-11-30)

- One night baron mine is now a stronghold: always hostile and closed to you. Ally every other mine, then attack it and take it.
- It is marked apart on the map
- Fights leave much less Particle X: 2 per enemy level, at most 20
- Sell caravan and parked vehicles, choosing whether their parts are sold or kept

### 0.22.1-alpha (2026-11-30)

- Beaten raiders leave half as much Particle X: 4 per level instead of 8

### 0.22.0-alpha (2026-11-30)

- Battles run in speed order, yours and theirs mixed. You give each vehicle its order when its turn comes.
- A comms and navigation officer gets your whole caravan moving sooner

### 0.21.0-alpha (2026-11-30)

- Smoke canisters: hide a vehicle for two rounds. It cannot shoot, and raiders rarely hit it.
- Shots fly across the battle, looking different for each kind of gun
- The battle says when the enemy back row is covered

### 0.20.1-alpha (2026-11-30)

- A battle says when a clan rider from an ally joins you

### 0.20.0-alpha (2026-11-30)

- Your rig rides nearer the middle of the screen
- Radar markers on raiders: brackets round those on screen, arrows with a distance for those beyond it
- Smoother zoom: the game is drawn at twice the resolution and the view changes more gently

### 0.19.0-alpha (2026-11-30)

- The SERVICES tab is gone. Repairs and refuelling head the REPAIR SHOP tab (formerly FIT).
- Crew are treated from the CREW tab, or with T in the crew screen while in a city
- Arriving at a city or an allied mine offers to repair the vehicles and treat the wounded
- In battle any of your vehicles can use a repair kit, on itself or another

### 0.18.0-alpha (2026-11-29)

- Bigger rigs are slower: with the same engine a Hauler is 15% slower than a Scout, a Juggernaut 30%

### 0.17.1-alpha (2026-11-29)

- Fix: headings and labels are crisp; the glow around letters is now a small shadow

### 0.17.0-alpha (2026-11-29)

- The view zooms out as you speed up, so you can see more and steer around trouble

### 0.16.0-alpha (2026-11-29)

- Radar: a new upgradable part. Every rig has a basic one, comms and navigation crew get more range from it, and escorts can be fitted with one.
- Older saves are upgraded automatically

### 0.15.0-alpha (2026-11-29)

- Crew gain experience by working and winning fights, and level up. Higher skill costs more and takes longer to reach.
- V opens stat sheets for the caravan and each vehicle, showing what makes each number

### 0.14.0-alpha (2026-11-28)

- City shuttle: pay to have your whole caravan carried to another city, with no raiders

### 0.13.1-alpha (2026-11-28)

- Fix: raiders appear behind you, never in your path
- Within reach of a city's guns no raiders come, and chasers break off

### 0.13.0-alpha (2026-11-28)

- Shelter in neutral, friendly and allied mines, or in vacant mines, and wait for a city to roll by
- While you wait, medics heal and mechanics repair
- Raiders give up a long chase, and X gives a turbo boost

### 0.12.0-alpha (2026-11-28)

- Ambient synth music that changes with the title, story, road, cities and battles
- Sound effects for menus, trading, fighting, harvesting, finds, docking and danger, and an engine hum
- N switches between all sound, effects only and silence

### 0.11.1-alpha (2026-11-28)

- The third story slide says it is your parents who seal you into the pod

### 0.11.0-alpha (2026-11-28)

- An opening story in six slides for a new game, which can be skipped, and watched again from the title screen

### 0.10.1-alpha (2026-11-28)

- Fix: caravan vehicles no longer ride underneath a big rig or an old rig; the column spaces itself by vehicle length

### 0.10.0-alpha (2026-11-28)

- Buying a bigger rig no longer loses the old one: it is parked with its parts, to drive again, take into the caravan or sell
- The new rig arrives with basic gear, and the shop asks before you buy it
- Saves that had already upgraded get a starting rig back in the Dusk Citadel garage. Only this version does that, so load your save before the next update.

### 0.9.0-alpha (2026-11-28)

- Docking opens an arrival screen: sell your Particle X or keep it, then pay the crew or not
- Spare parts are sold in the shop; the SELL tab is gone

### 0.8.0-alpha (2026-11-28)

- Caravan vehicles can be fitted with parts, on top of their built-in gear
- Spare parts can be sold on the SELL tab
- Fix: removing armour, a tank or a hold from your rig trims hull, fuel and cargo to fit

### 0.7.0-alpha (2026-11-28)

- The FIT page shows your rig's slots with the spare parts that can go in each, from aboard or this city's garage, and lists your caravan and parked vehicles

### 0.6.0-alpha (2026-11-28)

- Crew wages build up while you drive. Pay them in a city, or don't: unpaid crew give no bonus, and quit after a second missed payday.
- The crew reserve holds 3, 6 or 10 people by rig size
- Older saves are upgraded automatically

### 0.5.1-alpha (2026-11-28)

- Fix: free seats can be picked in the crew screen to bring someone in
- Fix: new hires and survivors go first to a vehicle nobody is running
- R in the crew screen takes someone off their vehicle; X pressed twice removes them from the crew
- The version number is at the top right, on the title screen and while driving

### 0.5.0-alpha (2026-11-28)

- Desert scenery: bones, fused glass, fallen pylons, rock spires, craters and old tracks
- Wrecks with an amber beacon: search them for fuel or Particle X, spare parts and sometimes a survivor
- Spotted wrecks are marked on the map
- Older saves are upgraded automatically

### 0.4.2-alpha (2026-11-27)

- The shop is split into sections: rigs, engines, tanks, collectors, cargo holds, armor, weapons and supplies

### 0.4.1-alpha (2026-11-27)

- In cities you can pay with banked credits: what you carry is used first, then the bank. Mines take only carried credits.

### 0.4.0-alpha (2026-11-27)

- Bank: deposit and withdraw in any city. Banked credits are safe.
- Losing a fight now costs the credits you carry as well as your cargo
- Garages: you start with one in Dusk Citadel and can buy or rent others. Park vehicles and store spare parts.
- The rig carries a limited number of spare parts
- Salvage: a won fight can leave spare parts, or even a battered vehicle
- The old GARAGE tab, where parts are fitted, is now FIT
- Older saves are upgraded automatically

### 0.3.0-alpha (2026-11-25)

- Crew: driver, mechanic, gunner, comms and navigation, and medic, each with a name, a trait and a portrait. You are the Road Captain.
- Every escort needs someone fit aboard to work; a bought escort comes with one green hand
- Crew are wounded or killed when their vehicle takes damage, heal over time, or can be treated in a city
- CREW tab in cities to hire; C to see, move and dismiss your people
- Older saves are upgraded automatically

### 0.2.2-alpha (2026-11-25)

- Version number on the title screen
- This version history

### 0.2.1-alpha (2026-11-25)

- Fix: collector escorts sweep their own side lanes and tuck in around obstacles. Before, they drove over ground your rig had just emptied and added almost nothing.

### 0.2.0-alpha (2026-11-24)

- Bigger screen (640x360)
- Terrain features: mountains, canyons with passes and rock pillars
- Three moving cities, each with its own prices and stock
- World map (M to open, Z to zoom)
- Caravan: buy escort vehicles (collector, gunship, guardian, scout, tanker, repair rig) from a city
- Tactical battles with front and back rows and an order for every vehicle
- Desert robbers
- Night barons: mines open at night, standing, tribute, clan trade and alliances
- Older saves are upgraded automatically

### 0.1.0-alpha (2026-11-24)

First playable.

- Real-time driving in a looping desert, with the sunset ahead and the dawn behind
- Particle X harvesting, used both as fuel and as the thing you sell
- One moving city: sell, shop, garage, repair, refuel and save
- Three hulls and upgradable parts; buying the Juggernaut wins
- Flying space pirates and turn-based battles
- Breakdowns and distress calls
- An easy start, a title screen with Continue and New game, and synthwave pixel art
