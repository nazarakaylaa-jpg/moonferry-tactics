/* Moonferry Tactics — rules engine: movement, combat forecasts, abilities,
   enemy AI and win/lose checks. Rendering and input live elsewhere; this
   file only mutates MF.state and asks MF.ui to repaint. */
'use strict';
var MF = window.MF;

/* Deterministic RNG (mulberry32) so battles — and screenshot staging —
   are reproducible from a seed. */
MF.makeRng = function (seed) {
  var a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    var t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

MF.key = function (x, y) { return x + ',' + y; };
MF.dist = function (ax, ay, bx, by) { return Math.abs(ax - bx) + Math.abs(ay - by); };
MF.inBounds = function (x, y) { return x >= 0 && y >= 0 && x < MF.COLS && y < MF.ROWS; };

var unitSeq = 0;
function makeUnit(template, side, x, y, clsOverride) {
  var u = {
    id: ++unitSeq, side: side, cls: clsOverride || template.cls || 'enemy',
    name: template.name || template.title, title: template.title,
    icon: template.icon, x: x, y: y, px: x, py: y,
    hp: template.hp, maxHp: template.hp, atk: template.atk, def: template.def,
    move: template.move, range: template.range.slice(), spd: template.spd,
    crit: template.crit || 5, color: template.color, cloak: template.cloak,
    swims: !!template.swims, forestwalker: !!template.forestwalker,
    big: !!template.big, behaviour: template.behaviour || null,
    ability: template.ability || null, cd: 0, shield: 0,
    moved: false, acted: false, alive: true, flash: 0, lunge: 0, lungeDir: [0, 0]
  };
  return u;
}

MF.state = null;

MF.newGame = function (missionIndex, seed, skirmish) {
  var mission = skirmish ? MF.buildSkirmish(seed) : MF.MISSIONS[missionIndex];
  var units = [];
  MF.HEROES.forEach(function (h, i) {
    units.push(makeUnit(h, 'hero', mission.heroes[i][0], mission.heroes[i][1]));
  });
  mission.enemies.forEach(function (e) {
    var t = MF.ENEMIES[e[0]];
    var u = makeUnit(t, 'enemy', e[1], e[2], e[0]);
    u.name = t.title;
    units.push(u);
  });
  MF.state = {
    mission: mission, missionIndex: missionIndex, skirmish: !!skirmish,
    map: mission.map.slice(), units: units, round: 1, phase: 'player',
    selected: null, mode: 'idle', hover: null, cursor: { x: 1, y: 4 },
    reachable: null, forecast: null, abilityMode: false,
    log: [], fx: [], floats: [], busy: false, undo: null,
    rng: MF.makeRng(seed || 20261213), seed: seed || 20261213,
    result: null, startedAt: Date.now()
  };
  MF.log('The lanterns are lit. ' + mission.objective, 'gold');
  MF.log('Select a hero: blue tiles are movement, red tiles are attack range.');
  return MF.state;
};

/* A seeded skirmish map: river down the middle, two bridges, cover scattered
   by the same RNG that will roll the battle, so a seed replays exactly. */
MF.buildSkirmish = function (seed) {
  var rng = MF.makeRng(seed * 7919 + 13);
  var riverX = 6 + Math.floor(rng() * 2);
  var bridges = [2 + Math.floor(rng() * 3), 6 + Math.floor(rng() * 3)];
  var rows = [];
  for (var y = 0; y < MF.ROWS; y++) {
    var row = '';
    for (var x = 0; x < MF.COLS; x++) {
      var ch = '.';
      if (x === riverX || x === riverX + 1) ch = bridges.indexOf(y) >= 0 ? 'B' : 'W';
      else if (x > 1 && x < MF.COLS - 2) {
        var r = rng();
        if (r < 0.13) ch = 'F'; else if (r < 0.18) ch = 'H';
        else if (r < 0.23) ch = 'R'; else if (r < 0.25) ch = 'S';
      }
      row += ch;
    }
    rows.push(row);
  }
  var pool = MF.SKIRMISH.enemyPool.slice();
  var enemies = [], used = {};
  for (var i = 0; i < 8; i++) {
    var ex, ey, guard = 0;
    do {
      ex = riverX + 3 + Math.floor(rng() * (MF.COLS - riverX - 3));
      ey = Math.floor(rng() * MF.ROWS);
      guard++;
    } while ((used[MF.key(ex, ey)] || rows[ey][ex] === 'W') && guard < 60);
    used[MF.key(ex, ey)] = true;
    enemies.push([pool[i % pool.length], ex, ey]);
  }
  return {
    id: 'skirmish', name: MF.SKIRMISH.names[seed % MF.SKIRMISH.names.length],
    objective: 'Rout the Court patrol — defeat every enemy.',
    sub: 'Seed ' + seed + '. Same seed, same river, same patrol.',
    goal: 'rout', parRounds: 7, map: rows,
    heroes: [[1, 1], [0, 3], [1, 5], [2, 7], [0, 6], [1, 8]],
    enemies: enemies
  };
};

MF.terrainAt = function (x, y) {
  if (!MF.inBounds(x, y)) return MF.TERRAIN['.'];
  return MF.TERRAIN[MF.state.map[y][x]] || MF.TERRAIN['.'];
};
MF.tileChar = function (x, y) { return MF.state.map[y][x]; };
MF.unitAt = function (x, y) {
  var units = MF.state.units;
  for (var i = 0; i < units.length; i++) {
    if (units[i].alive && units[i].x === x && units[i].y === y) return units[i];
  }
  return null;
};
MF.living = function (side) {
  return MF.state.units.filter(function (u) { return u.alive && (!side || u.side === side); });
};
MF.turnOrder = function () {
  return MF.living().slice().sort(function (a, b) {
    return b.spd - a.spd || a.id - b.id;
  });
};

MF.log = function (text, cls) {
  MF.state.log.unshift({ text: text, cls: cls || '' });
  if (MF.state.log.length > 40) MF.state.log.pop();
};
MF.floatText = function (x, y, text, color, big) {
  MF.state.floats.push({ x: x, y: y, text: text, color: color || '#fff',
    born: performance.now(), big: !!big });
};
MF.burst = function (x, y, color, n) {
  for (var i = 0; i < (n || 14); i++) {
    var a = Math.random() * Math.PI * 2, v = 0.6 + Math.random() * 2.2;
    MF.state.fx.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1.2,
      born: performance.now(), life: 550 + Math.random() * 450,
      color: color, size: 2 + Math.random() * 3.5 });
  }
};
function sfx(name) { if (MF.Audio) MF.Audio.play(name); }
function refresh() { if (MF.ui) MF.ui.refresh(); }

/* Cost for a unit to enter a tile; Infinity when barred. Enemies may be
   passed through by nobody: occupied tiles block, allies can be crossed
   but not stopped on (handled in reachableTiles). */
MF.enterCost = function (unit, x, y) {
  var ch = MF.tileChar(x, y), t = MF.TERRAIN[ch];
  if (ch === 'W') return unit.swims ? 2 : Infinity;
  if (ch === 'F' && unit.forestwalker) return 1;
  return t.move;
};

/* Dijkstra over terrain costs. Returns a map key -> {x,y,cost,path}. */
MF.reachableTiles = function (unit) {
  var best = {}, queue = [{ x: unit.x, y: unit.y, cost: 0, path: [] }];
  best[MF.key(unit.x, unit.y)] = queue[0];
  while (queue.length) {
    queue.sort(function (a, b) { return a.cost - b.cost; });
    var cur = queue.shift();
    if (best[MF.key(cur.x, cur.y)].cost < cur.cost) continue;
    var dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    for (var i = 0; i < 4; i++) {
      var nx = cur.x + dirs[i][0], ny = cur.y + dirs[i][1];
      if (!MF.inBounds(nx, ny)) continue;
      var occ = MF.unitAt(nx, ny);
      if (occ && occ.side !== unit.side) continue;
      var step = MF.enterCost(unit, nx, ny);
      if (!isFinite(step)) continue;
      var cost = cur.cost + step;
      if (cost > unit.move) continue;
      var k = MF.key(nx, ny);
      if (!best[k] || cost < best[k].cost) {
        var node = { x: nx, y: ny, cost: cost, path: cur.path.concat([[nx, ny]]) };
        best[k] = node; queue.push(node);
      }
    }
  }
  /* Cannot stop on an ally. */
  Object.keys(best).forEach(function (k) {
    var n = best[k], occ = MF.unitAt(n.x, n.y);
    if (occ && occ !== unit) delete best[k];
  });
  return best;
};

/* Effective range, including the hill bonus for ranged units. */
MF.effectiveRange = function (unit, x, y, override) {
  var r = override || unit.range;
  var bonus = (r[1] >= 2 && MF.tileChar(x, y) === 'H') ? 1 : 0;
  return [r[0], r[1] + bonus];
};
MF.canHitFrom = function (unit, x, y, target, override) {
  var r = MF.effectiveRange(unit, x, y, override);
  var d = MF.dist(x, y, target.x, target.y);
  return d >= r[0] && d <= r[1];
};
/* Tiles a unit could strike from its current position (for the red overlay). */
MF.attackTiles = function (unit, override) {
  var tiles = [], r = MF.effectiveRange(unit, unit.x, unit.y, override);
  for (var y = 0; y < MF.ROWS; y++) for (var x = 0; x < MF.COLS; x++) {
    var d = MF.dist(unit.x, unit.y, x, y);
    if (d >= r[0] && d <= r[1]) tiles.push({ x: x, y: y });
  }
  return tiles;
};

/* The combat forecast shown before committing: damage, hit, crit, counter,
   and exactly which terrain is helping whom. Pure — safe to call on hover. */
MF.forecast = function (att, def, opts) {
  opts = opts || {};
  var dTerr = MF.terrainAt(def.x, def.y), aTerr = MF.terrainAt(att.x, att.y);
  var cover = opts.ignoreCover ? 0 : dTerr.evade;
  var hillHit = (att.range[1] >= 2 && MF.tileChar(att.x, att.y) === 'H') ? 10 : 0;
  var hit = Math.max(50, Math.min(98, 92 - cover + hillHit - (opts.counter ? 10 : 0)));
  var crit = att.crit + (hillHit ? 5 : 0);
  var defTotal = def.def + def.shield + (opts.ignoreCover ? 0 : dTerr.def);
  var dmg = Math.max(1, att.atk + (opts.bonus || 0) - defTotal);
  var notes = [];
  if (cover > 0) notes.push(dTerr.name + ' cover: -' + cover + ' hit');
  if (cover < 0) notes.push('In the river: +' + (-cover) + ' hit');
  if (hillHit) notes.push('High ground: +10 hit, +5 crit, +1 range');
  if (def.shield > 0) notes.push('Aegis shield: +' + def.shield + ' DEF');
  if (opts.ignoreCover) notes.push('Longshot ignores cover');
  var counter = null;
  if (!opts.noCounter && def.hp > dmg && MF.canHitFrom(def, def.x, def.y, att)) {
    counter = MF.forecast(def, att, { counter: true, noCounter: true });
  }
  return { att: att, def: def, dmg: dmg, hit: hit, crit: crit,
    critDmg: Math.ceil(dmg * 1.5), ko: dmg >= def.hp, counter: counter,
    notes: notes, opts: opts, defTerrain: dTerr.name, attTerrain: aTerr.name };
};

function hurt(unit, amount, sourceText) {
  unit.hp -= amount; unit.flash = performance.now();
  MF.floatText(unit.x, unit.y, '-' + amount, '#ff8a7a', amount >= 10);
  MF.burst(unit.x, unit.y, unit.side === 'hero' ? '#ffb340' : '#a8c8e8', 12);
  if (unit.hp <= 0) {
    unit.hp = 0; unit.alive = false;
    MF.burst(unit.x, unit.y, '#ffffff', 26);
    MF.floatText(unit.x, unit.y, unit.big ? 'THE KING FALLS' : 'Fallen', '#ffe9b8', true);
    MF.log(unit.name + ' (' + unit.title + ') is extinguished' +
      (sourceText ? ' by ' + sourceText : '') + '.', unit.side === 'hero' ? 'bad' : 'good');
    sfx('fall');
  }
}

/* Resolve one strike (and its counter). Calls done() when animations settle. */
MF.resolveAttack = function (att, def, opts, done) {
  var st = MF.state, fc = MF.forecast(att, def, opts);
  att.lunge = performance.now();
  att.lungeDir = [Math.sign(def.x - att.x), Math.sign(def.y - att.y)];
  var roll = st.rng() * 100;
  if (roll >= fc.hit) {
    var why = fc.notes.length ? fc.notes[0] : 'the lantern-light bends';
    MF.floatText(def.x, def.y, 'MISS', '#b9c4d6', true);
    MF.log(att.name + ' strikes at ' + def.name + ' — MISS (' + why +
      '; needed ' + fc.hit + '%, rolled ' + Math.floor(roll) + ').',
      att.side === 'hero' ? 'bad' : 'good');
    sfx('miss');
  } else {
    var crit = st.rng() * 100 < fc.crit;
    var dmg = crit ? fc.critDmg : fc.dmg;
    if (crit) MF.floatText(def.x, def.y - 0.4, 'CRITICAL', '#ffd98a', true);
    MF.log(att.name + ' hits ' + def.name + ' for ' + dmg +
      (crit ? ' (critical!)' : '') + '. ' + def.name + ' at ' +
      Math.max(0, def.hp - dmg) + '/' + def.maxHp + ' HP.',
      att.side === 'hero' ? 'good' : 'bad');
    sfx(crit ? 'crit' : 'hit');
    hurt(def, dmg, att.name);
  }
  refresh();
  setTimeout(function () {
    if (def.alive && fc.counter && MF.canHitFrom(def, def.x, def.y, att)) {
      MF.log(def.name + ' counters!');
      MF.resolveAttack(def, att, { counter: true, noCounter: true }, done);
    } else if (done) done();
  }, 480);
};

/* Walk a unit along a path tile by tile; render.js tweens px/py. */
MF.walkPath = function (unit, path, done) {
  if (!path || !path.length) { if (done) done(); return; }
  var i = 0;
  (function step() {
    if (i >= path.length) { if (done) done(); return; }
    unit.x = path[i][0]; unit.y = path[i][1]; i++;
    sfx('step'); refresh();
    setTimeout(step, 105);
  })();
};

function afterHeroAction(unit) {
  var st = MF.state;
  unit.acted = true; st.selected = null; st.mode = 'idle';
  st.reachable = null; st.forecast = null; st.abilityMode = false; st.undo = null;
  if (!MF.checkEnd()) {
    var ready = MF.living('hero').filter(function (u) { return !u.acted; });
    if (!ready.length) { MF.log('All lanterns spent — the Court moves.', 'gold'); MF.endTurn(); }
    else MF.selectUnit(ready[0], true);
  }
  refresh();
}
MF.afterHeroAction = afterHeroAction;

MF.selectUnit = function (unit, quiet) {
  var st = MF.state;
  st.selected = unit; st.forecast = null; st.abilityMode = false;
  st.cursor = { x: unit.x, y: unit.y };
  if (unit.side === 'hero' && st.phase === 'player' && !unit.acted) {
    st.mode = unit.moved ? 'attack' : 'move';
    st.reachable = unit.moved ? null : MF.reachableTiles(unit);
  } else { st.mode = 'idle'; st.reachable = null; }
  if (!quiet) sfx('select');
  refresh();
};

MF.moveSelectedTo = function (x, y) {
  var st = MF.state, unit = st.selected;
  if (!unit || st.busy || !st.reachable) return;
  var node = st.reachable[MF.key(x, y)];
  if (!node) return;
  st.undo = { unit: unit, x: unit.x, y: unit.y };
  st.busy = true; st.reachable = null;
  MF.walkPath(unit, node.path, function () {
    unit.moved = true; st.busy = false; st.mode = 'attack';
    if (MF.tileChar(unit.x, unit.y) === 'S' && unit.hp < unit.maxHp) {
      var healed = Math.min(6, unit.maxHp - unit.hp);
      unit.hp += healed;
      MF.floatText(unit.x, unit.y, '+' + healed + ' HP', '#7ee787');
      MF.log(unit.name + ' rests at the Soul Shrine and mends ' + healed + ' HP.', 'good');
      sfx('heal');
    }
    if (MF.checkEnd()) { refresh(); return; }
    var targets = MF.living('enemy').filter(function (e) {
      return MF.canHitFrom(unit, unit.x, unit.y, e);
    });
    MF.log(unit.name + ' moves to ' + MF.terrainAt(unit.x, unit.y).name +
      (targets.length ? ' — ' + targets.length + ' target(s) in range. Click one to see the forecast, or Wait.'
                      : ' — no enemy in range. Wait, or use an ability.'));
    refresh();
  });
};

MF.undoMove = function () {
  var st = MF.state;
  if (!st.undo || st.busy) return;
  var u = st.undo.unit;
  u.x = st.undo.x; u.y = st.undo.y; u.px = u.x; u.py = u.y; u.moved = false;
  st.undo = null; MF.selectUnit(u, true);
  MF.log(u.name + ' steps back. Choose another path.');
};

MF.confirmAttack = function () {
  var st = MF.state;
  if (!st.forecast || st.busy) return;
  var fc = st.forecast, att = fc.att;
  st.busy = true; st.forecast = null;
  MF.resolveAttack(att, fc.def, fc.opts, function () {
    st.busy = false;
    if (att.ability && fc.opts.ability) att.cd = att.ability.cd;
    afterHeroAction(att);
  });
  refresh();
};

MF.waitSelected = function () {
  var st = MF.state;
  if (!st.selected || st.busy || st.phase !== 'player') return;
  MF.log(st.selected.name + ' holds position, lantern raised.');
  afterHeroAction(st.selected);
};

/* --- Abilities ------------------------------------------------------- */
MF.abilityTargets = function (unit) {
  var ab = unit.ability, tiles = [];
  if (!ab) return tiles;
  if (ab.kind === 'enemy') {
    return MF.living('enemy').filter(function (e) {
      return MF.canHitFrom(unit, unit.x, unit.y, e, ab.range);
    }).map(function (e) { return { x: e.x, y: e.y, unit: e }; });
  }
  if (ab.kind === 'ally') {
    return MF.living('hero').filter(function (a) {
      return MF.dist(unit.x, unit.y, a.x, a.y) <= ab.range;
    }).map(function (a) { return { x: a.x, y: a.y, unit: a }; });
  }
  var r = ab.kind === 'summon' ? 1 : ab.range;
  for (var y = 0; y < MF.ROWS; y++) for (var x = 0; x < MF.COLS; x++) {
    if (MF.dist(unit.x, unit.y, x, y) > r || MF.dist(unit.x, unit.y, x, y) === 0) continue;
    if (ab.kind === 'summon' || ab.kind === 'tile') {
      if (MF.unitAt(x, y)) continue;
      if (MF.enterCost(unit, x, y) === Infinity) continue;
    }
    tiles.push({ x: x, y: y });
  }
  return tiles;
};

MF.useAbilityAt = function (x, y) {
  var st = MF.state, unit = st.selected, ab = unit && unit.ability;
  if (!unit || !ab || unit.cd > 0 || st.busy) return false;
  var target = MF.unitAt(x, y);
  if (ab.kind === 'enemy') {
    if (!target || target.side !== 'enemy') return false;
    st.forecast = MF.forecast(unit, target,
      { bonus: ab.bonus, ignoreCover: true, ability: true });
    st.abilityMode = false; sfx('select'); refresh();
    return true;
  }
  st.busy = true; st.abilityMode = false;
  function finish(keepTurn) {
    unit.cd = ab.cd; st.busy = false;
    if (keepTurn) { st.mode = 'attack'; refresh(); }
    else afterHeroAction(unit);
  }
  if (ab.kind === 'ally') {
    if (!target || target.side !== 'hero') { st.busy = false; return false; }
    var healed = Math.min(ab.power, target.maxHp - target.hp);
    target.hp += healed;
    MF.floatText(target.x, target.y, '+' + healed + ' HP', '#7ee787', true);
    MF.burst(target.x, target.y, '#4dd8e6', 18);
    MF.log(unit.name + ' calls the Mending Tide: ' + target.name + ' +' + healed + ' HP.', 'good');
    sfx('heal'); finish(false);
  } else if (ab.kind === 'tile' && unit.cls === 'pyre') {
    MF.burst(x, y, '#ff9d5c', 34); sfx('nova');
    MF.log(unit.name + ' unleashes Cinder Nova!', 'gold');
    MF.living('enemy').forEach(function (e) {
      if (MF.dist(x, y, e.x, e.y) <= 1) hurt(e, ab.power, 'Cinder Nova');
    });
    setTimeout(function () { finish(false); }, 420);
  } else if (ab.kind === 'tile' && unit.cls === 'rogue') {
    MF.burst(unit.x, unit.y, '#c792ea', 18);
    unit.x = x; unit.y = y; unit.px = x; unit.py = y; unit.moved = true;
    MF.burst(x, y, '#c792ea', 18); sfx('step');
    MF.log(unit.name + ' shadowsteps behind the line — strike now!');
    finish(true);
  } else if (ab.kind === 'summon') {
    var turret = makeUnit(MF.TURRET, 'hero', x, y, 'turret');
    turret.acted = true; turret.moved = true;
    st.units.push(turret);
    MF.burst(x, y, '#ffd98a', 20); sfx('deploy');
    MF.log(unit.name + ' deploys a Lantern Turret. It can fire next round.', 'good');
    finish(false);
  } else { st.busy = false; return false; }
  refresh();
  return true;
};

MF.useSelfAbility = function () {
  var st = MF.state, unit = st.selected, ab = unit && unit.ability;
  if (!unit || !ab || ab.kind !== 'self' || unit.cd > 0 || st.busy) return;
  unit.cd = ab.cd;
  MF.living('hero').forEach(function (a) {
    if (MF.dist(unit.x, unit.y, a.x, a.y) <= 1) {
      a.shield = 3; MF.floatText(a.x, a.y, '+3 DEF', '#ffd98a');
      MF.burst(a.x, a.y, '#e8b45a', 10);
    }
  });
  MF.log(unit.name + ' raises the Aegis of Embers: nearby heroes +3 DEF.', 'gold');
  sfx('deploy');
  afterHeroAction(unit);
};

/* --- Enemy phase ----------------------------------------------------- */
MF.endTurn = function () {
  var st = MF.state;
  if (st.phase !== 'player' || st.busy || st.result) return;
  st.phase = 'enemy'; st.selected = null; st.mode = 'idle';
  st.reachable = null; st.forecast = null; st.undo = null;
  MF.log('— The Drowned Court stirs —', 'bad');
  refresh();
  var queue = MF.living('enemy').sort(function (a, b) { return b.spd - a.spd; });
  (function next(i) {
    if (st.result) return;
    if (i >= queue.length) { MF.startRound(); return; }
    var unit = queue[i];
    if (!unit.alive) { next(i + 1); return; }
    st.selected = unit; refresh();
    setTimeout(function () { enemyAct(unit, function () { next(i + 1); }); }, 260);
  })(0);
};

function enemyAct(unit, done) {
  var st = MF.state;
  /* The Ferryman King's toll-bell: every second round, drain nearby heroes. */
  if (unit.behaviour === 'boss' && st.round % 2 === 0) {
    var drained = MF.living('hero').filter(function (h) {
      return MF.dist(unit.x, unit.y, h.x, h.y) <= 2;
    });
    if (drained.length) {
      MF.log('The toll-bell tolls! Heroes near the King are drained.', 'bad');
      MF.burst(unit.x, unit.y, '#ffb0a4', 36); sfx('bell');
      drained.forEach(function (h) { hurt(h, 5, 'the toll-bell'); });
      if (MF.checkEnd()) { done(); return; }
    }
  }
  var heroes = MF.living('hero');
  if (!heroes.length) { done(); return; }
  var reach = MF.reachableTiles(unit);
  var best = null;
  Object.keys(reach).forEach(function (k) {
    var node = reach[k];
    heroes.forEach(function (h) {
      var canHit = MF.canHitFrom(unit, node.x, node.y, h);
      var d = MF.dist(node.x, node.y, h.x, h.y);
      var score;
      if (canHit) {
        var fc = MF.forecast(unit, h);
        score = 1000 + fc.dmg * 4 + (fc.ko ? 500 : 0) +
          (unit.behaviour === 'hunt' ? (30 - h.hp) : 0) - node.cost;
        if (unit.behaviour === 'snipe' && d <= 1) score -= 300;
      } else {
        score = -d * 10 - node.cost +
          (MF.terrainAt(node.x, node.y).evade / 4);
        if (unit.behaviour === 'boss') score -= Math.abs(d - 2) * 4;
      }
      if (!best || score > best.score) best = { node: node, target: h, canHit: canHit, score: score };
    });
  });
  if (!best) { done(); return; }
  MF.walkPath(unit, best.node.path, function () {
    unit.moved = true; unit.acted = true;
    var target = best.target;
    if (target.alive && MF.canHitFrom(unit, unit.x, unit.y, target)) {
      MF.resolveAttack(unit, target, {}, function () {
        MF.checkEnd(); refresh(); done();
      });
    } else {
      if (best.node.path.length) MF.log(unit.name + ' advances through the ' +
        MF.terrainAt(unit.x, unit.y).name.toLowerCase() + '.');
      refresh(); done();
    }
  });
}

MF.startRound = function () {
  var st = MF.state;
  if (MF.checkEnd()) return;
  st.round++; st.phase = 'player'; st.selected = null; st.mode = 'idle';
  st.units.forEach(function (u) {
    u.moved = false; u.acted = false; u.shield = 0;
    if (u.cd > 0) u.cd--;
  });
  MF.log('Round ' + st.round + ' — your lanterns, your move.', 'gold');
  var ready = MF.living('hero');
  if (ready.length) MF.selectUnit(ready[0], true);
  refresh();
};

/* --- End conditions -------------------------------------------------- */
MF.checkEnd = function () {
  var st = MF.state;
  if (!st || st.result) return !!st && !!st.result;
  var heroes = MF.living('hero').filter(function (u) { return u.cls !== 'turret'; });
  var enemies = MF.living('enemy');
  var won = false, lost = false, reason = '';
  if (!heroes.length) { lost = true; reason = 'Every lantern has gone out.'; }
  else if (st.mission.goal === 'rout' && !enemies.length) {
    won = true; reason = 'The Court patrol dissolves into mist.';
  } else if (st.mission.goal === 'boss' &&
             !enemies.some(function (e) { return e.behaviour === 'boss'; })) {
    won = true; reason = 'The Ferryman King bows, and pays his own toll at last.';
  } else if (st.mission.goal === 'reach' &&
             heroes.some(function (h) { return MF.tileChar(h.x, h.y) === 'G'; })) {
    won = true; reason = 'A lantern reaches the ferry. The crossing is made!';
  }
  if (!won && !lost) return false;
  st.result = { won: won, reason: reason, rounds: st.round,
    heroesStanding: heroes.length };
  if (won) {
    var stars = 1;
    if (st.round <= st.mission.parRounds) stars++;
    if (heroes.length >= 5) stars++;
    st.result.stars = stars;
    MF.log('VICTORY in ' + st.round + ' rounds — ' + stars + ' star(s).', 'gold');
    sfx('win');
    MF.living('hero').forEach(function (h) { MF.burst(h.x, h.y, '#ffd98a', 16); });
  } else {
    st.result.stars = 0;
    MF.log('DEFEAT — ' + reason, 'bad');
    sfx('lose');
  }
  st.phase = 'over';
  if (MF.ui && MF.ui.onGameEnd) MF.ui.onGameEnd(st.result);
  refresh();
  return true;
};
