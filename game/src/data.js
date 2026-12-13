/* Moonferry Tactics — static game data: terrain, classes, missions.
   Everything here is original: names, numbers and maps were written for
   this game. No assets are loaded; units are drawn from code in render.js. */
'use strict';

var MF = window.MF = window.MF || {};

MF.COLS = 14;
MF.ROWS = 10;
MF.TILE = 58;

/* Terrain keyed by the single character used in mission maps.
   move: cost to enter (99 = impassable for most), evade: hit-chance penalty
   for an attacker shooting into the tile, def: flat damage reduction. */
MF.TERRAIN = {
  '.': { name: 'Moonlit Bank', move: 1, evade: 0,  def: 0,
         blurb: 'Open ground. No cover, no hindrance.' },
  'F': { name: 'Pinewood', move: 2, evade: 20, def: 1,
         blurb: '+20 evasion, +1 DEF. Costs 2 move (Rogues slip through for 1).' },
  'H': { name: 'Lantern Hill', move: 2, evade: 0, def: 1,
         blurb: 'High ground: +1 range, +10 hit, +5 crit for ranged units. +1 DEF. Costs 2 move.' },
  'W': { name: 'Night River', move: 99, evade: -10, def: 0,
         blurb: 'Impassable — except the Tidecaller, who swims for 2 move. Swimmers are easy targets (-10 evasion).' },
  'R': { name: 'Drowned Ruin', move: 1, evade: 15, def: 2,
         blurb: 'Broken court stone: +15 evasion, +2 DEF cover.' },
  'B': { name: 'Plank Bridge', move: 1, evade: 0, def: 0,
         blurb: 'The only dry crossing. A chokepoint — hold it or rush it.' },
  'G': { name: 'Moonferry Dock', move: 1, evade: 0, def: 0,
         blurb: 'The ferry waits here. Reach it to complete the crossing.' },
  'S': { name: 'Soul Shrine', move: 1, evade: 0, def: 1,
         blurb: 'A hero ending their move here mends 6 HP. +1 DEF.' }
};

/* Six hero classes. range is [min, max] in Manhattan tiles.
   ability.kind tells the engine how the ability is targeted:
   self | enemy | ally | tile | summon. */
MF.HEROES = [
  { cls: 'warden', name: 'Bram', title: 'Warden of the Crossing', icon: '\u26E8',
    hp: 34, atk: 10, def: 5, move: 4, range: [1, 1], spd: 5, crit: 5,
    color: '#e8b45a', cloak: '#7a4a16',
    ability: { name: 'Aegis of Embers', kind: 'self', cd: 3,
      desc: 'Bram and adjacent allies gain +3 DEF until the next round.' } },
  { cls: 'archer', name: 'Sella', title: 'Longbow of the Far Bank', icon: '\u27B9',
    hp: 22, atk: 11, def: 2, move: 5, range: [2, 3], spd: 8, crit: 15,
    color: '#7ee787', cloak: '#1f5c3a',
    ability: { name: 'Longshot', kind: 'enemy', cd: 2, range: [2, 5], bonus: 2,
      desc: 'A piercing shot at range 2-5: +2 damage, ignores forest and ruin cover.' } },
  { cls: 'pyre', name: 'Ondine', title: 'Pyre Mage of the Ninth Lantern', icon: '\u2739',
    hp: 20, atk: 13, def: 1, move: 4, range: [1, 2], spd: 6, crit: 10,
    color: '#ff9d5c', cloak: '#7c2d12',
    ability: { name: 'Cinder Nova', kind: 'tile', cd: 3, range: 3, power: 7,
      desc: 'Ignite a tile within 3: every enemy on or beside it takes 7 fire damage.' } },
  { cls: 'tide', name: 'Marisol', title: 'Tidecaller', icon: '\u224B',
    hp: 25, atk: 9, def: 3, move: 5, range: [1, 2], spd: 7, crit: 5,
    color: '#4dd8e6', cloak: '#155e6b', swims: true,
    ability: { name: 'Mending Tide', kind: 'ally', cd: 2, range: 3, power: 11,
      desc: 'Restore 11 HP to an ally within 3 tiles (or herself).' } },
  { cls: 'rogue', name: 'Kit', title: 'Lantern-Thief, Reformed', icon: '\u2020',
    hp: 23, atk: 12, def: 2, move: 6, range: [1, 1], spd: 10, crit: 25,
    color: '#c792ea', cloak: '#3b2563', forestwalker: true,
    ability: { name: 'Shadowstep', kind: 'tile', cd: 3, range: 4,
      desc: 'Vanish and reappear on any free tile within 4, then still attack.' } },
  { cls: 'engineer', name: 'Pell', title: 'Lantern Engineer', icon: '\u2699',
    hp: 24, atk: 9, def: 3, move: 4, range: [1, 2], spd: 4, crit: 5,
    color: '#ffd98a', cloak: '#6b5410',
    ability: { name: 'Deploy Lantern Turret', kind: 'summon', cd: 4,
      desc: 'Bolt a brass lantern turret onto an adjacent tile. It shoots at range 1-3 and you command it.' } }
];

/* Enemy kinds of the Drowned Court. behaviour steers the AI:
   chase = close and strike, snipe = keep range, hunt = flank the weakest,
   boss = advance slowly, periodic area attack. */
MF.ENEMIES = {
  husk:    { title: 'Court Husk', icon: '\u2620', hp: 20, atk: 9,  def: 2, move: 4,
             range: [1, 1], spd: 4, crit: 5,  color: '#9fb4c8', cloak: '#33475e', behaviour: 'chase' },
  wraith:  { title: 'Wraith Archer', icon: '\u2620', hp: 16, atk: 10, def: 1, move: 4,
             range: [2, 3], spd: 7, crit: 10, color: '#a8c8e8', cloak: '#274b73', behaviour: 'snipe' },
  brute:   { title: 'Bell Brute', icon: '\u2620', hp: 36, atk: 13, def: 4, move: 3,
             range: [1, 1], spd: 3, crit: 5,  color: '#c8a878', cloak: '#5c4630', behaviour: 'chase' },
  hexer:   { title: 'Tide Hexer', icon: '\u2620', hp: 17, atk: 12, def: 1, move: 4,
             range: [1, 2], spd: 6, crit: 10, color: '#7fd4c9', cloak: '#14524c', behaviour: 'snipe' },
  skitter: { title: 'Lantern Skitter', icon: '\u2620', hp: 14, atk: 8,  def: 1, move: 6,
             range: [1, 1], spd: 9, crit: 15, color: '#e8d27a', cloak: '#5c5416', behaviour: 'hunt' },
  boss:    { title: 'The Ferryman King', icon: '\u265A', hp: 72, atk: 15, def: 5, move: 3,
             range: [1, 2], spd: 5, crit: 10, color: '#ffb0a4', cloak: '#5e1f16', behaviour: 'boss', big: true }
};

MF.TURRET = { cls: 'turret', name: 'Lantern Turret', title: 'Brass Sentry', icon: '\u25C9',
  hp: 16, atk: 9, def: 2, move: 0, range: [1, 3], spd: 3, crit: 5,
  color: '#ffd98a', cloak: '#6b5410' };

/* Three hand-built missions. Map rows are 14 wide, 10 tall.
   heroes/enemies are spawn tiles; the campaign fields all six heroes. */
MF.MISSIONS = [
  {
    id: 'mission-1', name: 'Mission I — The First Crossing',
    objective: 'Defeat every servant of the Drowned Court.',
    sub: 'Learn the ground: pines hide you, hills lengthen a bow, the river bars all but Marisol.',
    goal: 'rout', parRounds: 6,
    map: [
      '..FF....WW..F.',
      '.F....H.WW....',
      '....R...WW.FF.',
      '..F.....BB....',
      '......F.BB..R.',
      '.H......WW....',
      '...FF...WW..F.',
      '..F..R..WW....',
      '.....H..WW.F..',
      '..F.....WW....'
    ],
    heroes: [[1, 2], [0, 4], [1, 6], [2, 8], [0, 7], [1, 4]],
    enemies: [
      ['husk', 10, 2], ['husk', 11, 6], ['wraith', 12, 3], ['skitter', 9, 4],
      ['hexer', 12, 7], ['husk', 10, 8], ['brute', 11, 4]
    ]
  },
  {
    id: 'mission-2', name: 'Mission II — Run the Lanterns Home',
    objective: 'Bring any hero to the Moonferry Dock (gold tile, far bank).',
    sub: 'The Court holds both bridges. Slip through the pines, swim the narrows, or break the line — but the ferry will not wait forever.',
    goal: 'reach', parRounds: 7,
    map: [
      '.FF...WW...FF.',
      '....F.WW..R...',
      '..R...WW.F....',
      '...F..BB...H..',
      '.H....BB..F...',
      '......WW....F.',
      '..FF..WW.R....',
      '....F.BB......',
      '.R....BB..FF.G',
      '...F..WW....GG'
    ],
    heroes: [[1, 1], [0, 3], [1, 5], [2, 7], [0, 6], [1, 8]],
    enemies: [
      ['husk', 7, 3], ['husk', 7, 7], ['wraith', 10, 2], ['wraith', 11, 8],
      ['brute', 9, 5], ['hexer', 12, 4], ['skitter', 8, 1], ['skitter', 8, 9],
      ['husk', 12, 6]
    ]
  },
  {
    id: 'mission-3', name: 'Mission III — The Ferryman King',
    objective: 'Defeat the Ferryman King on his drowned throne-bank.',
    sub: 'His toll-bell tolls every second round: heroes near him are drained. Spread out, use the ruins, and burn him down.',
    goal: 'boss', parRounds: 8,
    map: [
      '..FF..WW..RR..',
      '.F....WW.R..F.',
      '...H..BB......',
      '..F...BB..FF..',
      '......WW...R..',
      '.R....WW......',
      '....F.BB..H...',
      '..FF..BB......',
      '.H....WW..F.R.',
      '...F..WW...S..'
    ],
    heroes: [[1, 2], [0, 4], [1, 6], [2, 8], [0, 7], [1, 4]],
    enemies: [
      ['boss', 11, 4], ['brute', 10, 3], ['brute', 10, 6], ['hexer', 12, 2],
      ['hexer', 12, 7], ['wraith', 13, 4], ['skitter', 9, 1], ['skitter', 9, 8],
      ['husk', 9, 4]
    ]
  }
];

/* Skirmish generator inputs: a river, two bridges, scattered cover. */
MF.SKIRMISH = {
  names: ['Skirmish — Mist over the Tolling Ford', 'Skirmish — The Ninth Lantern',
          'Skirmish — Court of Reeds', 'Skirmish — Low Water'],
  enemyPool: ['husk', 'husk', 'wraith', 'skitter', 'hexer', 'brute', 'skitter', 'wraith']
};
