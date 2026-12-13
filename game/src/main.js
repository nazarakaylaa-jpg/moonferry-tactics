/* Moonferry Tactics — page wiring: panels, turn-order ribbon, menus,
   campaign progress, the render loop, and deterministic screenshot staging
   (?shot=cover|forecast|boss|victory) using real game state. */
'use strict';
var MF = window.MF;

(function () {
  var $ = function (id) { return document.getElementById(id); };
  var canvas = $('board'), ctx = canvas.getContext('2d');
  var overlayMode = 'menu';
  var forecastLocked = false;

  /* Campaign stars persist locally; the game plays fine without storage. */
  function loadProgress() {
    try { return JSON.parse(localStorage.getItem('moonferry-progress') || '{}'); }
    catch (e) { return {}; }
  }
  function saveStars(missionId, stars) {
    try {
      var p = loadProgress();
      if (!p[missionId] || stars > p[missionId]) p[missionId] = stars;
      localStorage.setItem('moonferry-progress', JSON.stringify(p));
    } catch (e) { /* private mode etc. — progress is optional */ }
  }
  function starString(n) {
    return '\u2605'.repeat(n || 0) + '\u2606'.repeat(3 - (n || 0));
  }

  /* --- Panels -------------------------------------------------------- */
  function refreshRibbon() {
    var st = MF.state, ribbon = $('ribbon');
    ribbon.innerHTML = '';
    MF.turnOrder().forEach(function (u) {
      var chip = document.createElement('div');
      chip.className = 'chip ' + u.side + (u.big ? ' boss' : '') +
        (st.selected === u ? ' current' : '') +
        ((u.side === 'hero' && u.acted && st.phase === 'player') ||
         (u.side === 'enemy' && st.phase === 'player' && u.acted) ? ' done' : '');
      var letter = u.cls === 'boss' ? 'K' :
        (u.side === 'hero' ? u.cls.charAt(0).toUpperCase() : u.title.charAt(0));
      var shortName = u.side === 'hero' ? u.name
        : u.cls === 'boss' ? 'Ferryman King' : u.title.split(' ').pop();
      chip.innerHTML = '<span class="dot">' + letter + '</span>' +
        '<span>' + shortName + '</span>' +
        (u.side === 'hero' || u.big ? '<span class="chip-hp">' + u.hp + '/' + u.maxHp + '</span>' : '');
      chip.title = u.name + ' — ' + u.title + ' (SPD ' + u.spd + ')';
      ribbon.appendChild(chip);
    });
  }

  function refreshUnitCard() {
    var st = MF.state, u = st.selected;
    var badge = $('unit-badge');
    if (!u) {
      badge.textContent = '?'; badge.className = '';
      $('unit-name').textContent = 'No unit selected';
      $('unit-class').textContent = 'Click a lantern-bearer to command them.';
      $('unit-hp').textContent = '';
      $('hp-fill').style.width = '0%';
      $('stat-grid').innerHTML = '';
      $('ability-text').textContent = '';
    } else {
      badge.textContent = u.cls === 'boss' ? 'K' :
        (u.side === 'hero' ? u.cls.charAt(0).toUpperCase() : u.title.charAt(0));
      badge.className = u.side === 'enemy' ? 'enemy' : '';
      $('unit-name').textContent = u.name;
      $('unit-class').textContent = u.title + ' · on ' + MF.terrainAt(u.x, u.y).name +
        (u.shield ? ' · Aegis +3 DEF' : '');
      $('unit-hp').textContent = u.hp + ' / ' + u.maxHp + ' HP';
      var fill = $('hp-fill');
      fill.style.width = Math.max(0, u.hp / u.maxHp * 100) + '%';
      fill.className = u.hp / u.maxHp <= 0.3 ? 'low' : '';
      var range = MF.effectiveRange(u, u.x, u.y);
      var stats = [['ATK', u.atk], ['DEF', u.def + u.shield], ['MOVE', u.move],
                   ['RANGE', range[0] + '-' + range[1]], ['SPD', u.spd]];
      $('stat-grid').innerHTML = stats.map(function (s) {
        return '<div class="stat"><b>' + s[1] + '</b><span>' + s[0] + '</span></div>';
      }).join('');
      $('ability-text').textContent = u.ability
        ? 'Ability — ' + u.ability.name + (u.cd > 0 ? ' (ready in ' + u.cd + ' round' + (u.cd > 1 ? 's' : '') + ')' : ' (ready)') + ': ' + u.ability.desc
        : (u.side === 'enemy' ? 'A servant of the Drowned Court. Watch its range before you end the turn.'
                              : 'Fires a lantern bolt at range 1-3. It cannot move.');
    }
    var canAct = u && u.side === 'hero' && st.phase === 'player' && !u.acted && !st.busy && !st.result;
    $('btn-ability').disabled = !(canAct && u.ability && u.cd === 0);
    $('btn-ability').textContent = u && u.ability
      ? u.ability.name + ' (1)' + (u.cd > 0 ? ' · ' + u.cd : '') : 'Ability (1)';
    $('btn-wait').disabled = !canAct;
    $('btn-undo').disabled = !(st.undo && canAct);
    $('btn-end').disabled = st.phase !== 'player' || st.busy || !!st.result;
  }

  function forecastHtml(fc) {
    var rows = '';
    rows += '<div class="fc-row fc-big"><span>' + fc.att.name + ' &#8594; ' + fc.def.name +
      '</span><b>' + fc.dmg + ' dmg</b></div>';
    rows += '<div class="fc-row"><span>Hit chance</span><b>' + fc.hit + '%</b></div>';
    rows += '<div class="fc-row"><span>Critical (' + fc.critDmg + ' dmg)</span><b>' + fc.crit + '%</b></div>';
    rows += '<div class="fc-row"><span>' + fc.def.name + ' HP ' + fc.def.hp + ' &#8594; ' +
      Math.max(0, fc.def.hp - fc.dmg) + '</span>' +
      (fc.ko ? '<span class="fc-ko">KO!</span>' : '<span>survives</span>') + '</div>';
    if (fc.counter) {
      rows += '<div class="fc-row"><span>Counter-attack</span><b>' + fc.counter.dmg +
        ' dmg · ' + fc.counter.hit + '%</b></div>';
    } else {
      rows += '<div class="fc-row"><span>Counter-attack</span><span class="fc-good">none</span></div>';
    }
    fc.notes.forEach(function (n) {
      rows += '<div class="fc-row"><span>' + n + '</span></div>';
    });
    return rows;
  }

  function refreshForecast() {
    var st = MF.state, card = $('forecast-card');
    if (st.forecast) {
      card.classList.remove('hidden');
      $('forecast-body').innerHTML = forecastHtml(st.forecast);
      $('btn-attack').textContent = st.forecast.opts.ability ? 'Loose Longshot!' : 'Strike!';
    } else {
      card.classList.add('hidden');
    }
  }

  function refreshTerrain() {
    var st = MF.state, t = st.hover || st.cursor;
    if (!t) return;
    var terr = MF.terrainAt(t.x, t.y);
    var occ = MF.unitAt(t.x, t.y);
    $('terrain-text').innerHTML = '<b>' + terr.name + '</b> — ' + terr.blurb +
      (occ ? '<br>Occupied by <b>' + occ.name + '</b> (' + occ.hp + '/' + occ.maxHp + ' HP).' : '');
  }

  function refresh() {
    var st = MF.state;
    if (!st) return;
    $('mission-name').textContent = st.mission.name;
    var phase = $('phase-label');
    phase.textContent = st.result ? (st.result.won ? 'Victory' : 'Defeat')
      : st.phase === 'player' ? 'Player Phase' : 'Enemy Phase';
    phase.className = st.phase === 'enemy' ? 'enemy' : '';
    $('round-label').textContent = 'Round ' + st.round;
    $('objective-text').textContent = st.mission.objective;
    var foes = MF.living('enemy').length;
    $('objective-sub').textContent = st.mission.sub + '  Enemies standing: ' + foes + '.';
    $('log').innerHTML = st.log.slice(0, 9).map(function (entry) {
      return '<li class="' + entry.cls + '">' + entry.text + '</li>';
    }).join('');
    refreshRibbon(); refreshUnitCard(); refreshForecast(); refreshTerrain();
  }

  /* Hovering an enemy in range previews the forecast; clicking locks it. */
  function refreshPanels() {
    var st = MF.state;
    refreshTerrain();
    if (st.phase !== 'player' || st.busy || st.result) return;
    var sel = st.selected, t = st.hover;
    if (!sel || sel.side !== 'hero' || sel.acted || !t) return;
    var target = MF.unitAt(t.x, t.y);
    if (target && target.side === 'enemy' && MF.canHitFrom(sel, sel.x, sel.y, target)) {
      if (!st.forecast || st.forecast.def !== target) {
        st.forecast = MF.forecast(sel, target);
        forecastLocked = false;
        refreshForecast();
      }
    } else if (st.forecast && !forecastLocked) {
      st.forecast = null;
      refreshForecast();
    }
  }

  /* --- Overlays: menu, help, victory, defeat ------------------------- */
  function showOverlay(mode) {
    overlayMode = mode;
    $('overlay').classList.remove('hidden');
  }
  function hideOverlay() { $('overlay').classList.add('hidden'); overlayMode = null; }

  function startMission(index, seed, skirmish) {
    forecastLocked = false;
    MF.newGame(index, seed, skirmish);
    hideOverlay();
    var first = MF.living('hero')[0];
    if (first) MF.selectUnit(first, true);
    refresh();
    canvas.focus();
  }

  function showMenu() {
    var progress = loadProgress();
    $('overlay-title').textContent = 'Moonferry Tactics';
    $('overlay-text').textContent =
      'The Drowned Court has stolen the river of the dead, and the soul-lanterns ' +
      'must cross by moonlight or gutter out. Command six lantern-bearers across ' +
      'three crossings: read the terrain, preview every strike, and mind the toll-bell.';
    $('overlay-stars').textContent = '';
    var list = $('mission-list');
    list.innerHTML = '';
    MF.MISSIONS.forEach(function (m, i) {
      var btn = document.createElement('button');
      btn.className = 'mission-btn';
      btn.innerHTML = '<span>' + m.name + '<small>' + m.objective + '</small></span>' +
        '<span class="stars">' + starString(progress[m.id] || 0) + '</span>';
      btn.addEventListener('click', function () { startMission(i, 20261213 + i * 101, false); });
      list.appendChild(btn);
    });
    var skirmishBtn = document.createElement('button');
    skirmishBtn.className = 'mission-btn';
    skirmishBtn.innerHTML = '<span>Random Skirmish<small>A seeded river, a Court patrol, no script. ' +
      'Same seed, same battle.</small></span><span class="stars">&#9876;</span>';
    skirmishBtn.addEventListener('click', function () {
      startMission(0, Math.floor(Math.random() * 90000) + 1000, true);
    });
    list.appendChild(skirmishBtn);
    $('overlay-actions').innerHTML = '';
    $('overlay-foot').textContent =
      'Mouse: click hero, blue tile, red enemy. Keyboard: arrows/WASD cursor, Enter confirm, ' +
      'Tab next hero, 1 ability, 2 wait, E end turn, ? help. Terrain wins battles: ' +
      'pines and ruins grant cover, hills extend bows, only Marisol swims.';
    showOverlay('menu');
  }

  function showHelp() {
    $('overlay-title').textContent = 'How to Command the Lanterns';
    $('overlay-text').innerHTML =
      '<span class="help-table">' +
      '<b>Select</b> a hero (click or Tab) — blue tiles are movement, red tiles are attack range.<br>' +
      '<b>Move</b> onto blue; a dotted path previews the route. Undo is free until you act.<br>' +
      '<b>Attack</b>: hover or click a red enemy to see the forecast — damage, hit, crit, counter — then Strike.<br>' +
      '<b>Ability (1)</b>: each hero has one signature skill on a cooldown. <b>Wait (2)</b> ends a hero.<br>' +
      '<b>End Turn (E)</b> hands the river to the Court. Their AI hunts, snipes and flanks.<br>' +
      '<b>Terrain</b>: Pinewood +20 evasion · Ruin +15 evasion, +2 DEF · Hill +1 range/+10 hit · ' +
      'River bars all but Marisol · Shrine mends 6 HP · Bridge is the chokepoint.<br>' +
      '<b>Missed?</b> The log always says why — cover, high ground, or plain bad luck.</span>';
    $('overlay-stars').textContent = '';
    $('mission-list').innerHTML = '';
    $('overlay-actions').innerHTML = '';
    var back = document.createElement('button');
    back.className = 'primary'; back.textContent = 'Back to the River';
    back.addEventListener('click', hideOverlay);
    $('overlay-actions').appendChild(back);
    $('overlay-foot').textContent = 'Esc closes this panel.';
    showOverlay('help');
  }

  function showEnd(result, immediate) {
    var st = MF.state;
    if (result.won && !st.skirmish) saveStars(st.mission.id, result.stars);
    $('overlay-title').textContent = result.won ? 'The Lanterns Cross!' : 'The River Keeps Its Toll';
    $('overlay-text').textContent = result.reason +
      '\nRounds: ' + result.rounds + ' · Heroes standing: ' + result.heroesStanding + ' of 6' +
      (result.won ? ' · Par: ' + st.mission.parRounds + ' rounds.' : '');
    $('overlay-stars').textContent = result.won ? starString(result.stars) : '';
    $('mission-list').innerHTML = '';
    var actions = $('overlay-actions');
    actions.innerHTML = '';
    function addBtn(label, primary, fn) {
      var b = document.createElement('button');
      b.textContent = label; if (primary) b.className = 'primary';
      b.addEventListener('click', fn); actions.appendChild(b);
    }
    if (result.won && !st.skirmish && st.missionIndex < MF.MISSIONS.length - 1) {
      addBtn('Next Mission \u25B8', true, function () {
        startMission(st.missionIndex + 1, 20261213 + (st.missionIndex + 1) * 101, false);
      });
    }
    addBtn(result.won ? 'Replay Mission' : 'Try Again', !result.won, function () {
      startMission(st.missionIndex, st.seed, st.skirmish);
    });
    addBtn('Mission Menu', false, showMenu);
    $('overlay-foot').textContent = result.won
      ? 'Stars: finish, finish within par rounds, keep five lanterns lit.'
      : 'Tip: check the forecast before striking, and never end a turn in a brute\u2019s reach.';
    if (immediate) showOverlay('end');
    else setTimeout(function () { showOverlay('end'); }, 1000);
  }

  /* --- Ability button -------------------------------------------------- */
  function pressAbility() {
    var st = MF.state, u = st.selected;
    if (!u || !u.ability || u.cd > 0 || st.phase !== 'player' || st.busy) return;
    if (u.ability.kind === 'self') { MF.useSelfAbility(); return; }
    st.abilityMode = !st.abilityMode;
    st.forecast = null; forecastLocked = false;
    MF.log(st.abilityMode
      ? u.name + ' prepares ' + u.ability.name + ' — choose a highlighted target (Esc to cancel).'
      : 'Ability cancelled.');
    refresh();
  }

  MF.ui = {
    refresh: refresh,
    refreshPanels: refreshPanels,
    pressAbility: pressAbility,
    showHelp: showHelp,
    onGameEnd: function (result) { showEnd(result, false); },
    closeOverlayIfSafe: function () { if (overlayMode === 'help') hideOverlay(); }
  };

  /* --- Buttons --------------------------------------------------------- */
  $('btn-end').addEventListener('click', function () { MF.endTurn(); });
  $('btn-wait').addEventListener('click', function () { MF.waitSelected(); });
  $('btn-undo').addEventListener('click', function () { MF.undoMove(); });
  $('btn-ability').addEventListener('click', pressAbility);
  $('btn-attack').addEventListener('click', function () {
    forecastLocked = false; MF.confirmAttack();
  });
  $('btn-cancel-attack').addEventListener('click', function () {
    MF.state.forecast = null; forecastLocked = false; refresh();
  });
  $('btn-menu').addEventListener('click', showMenu);
  $('btn-help').addEventListener('click', showHelp);
  $('btn-sound').addEventListener('click', function () {
    $('btn-sound').textContent = 'Sound: ' + (MF.Audio.toggle() ? 'On' : 'Off');
  });
  canvas.addEventListener('click', function () { forecastLocked = true; }, true);

  MF.Input.attach(canvas);

  /* --- Deterministic screenshot staging --------------------------------
     Real units moved to real tiles through the same state the game uses;
     nothing is pasted or mocked. */
  function place(unit, x, y, hp) {
    unit.x = x; unit.y = y; unit.px = x; unit.py = y;
    if (hp) unit.hp = hp;
  }
  function stageShot(name) {
    var heroes, enemies;
    if (name === 'cover') {
      MF.newGame(0, 4242, false);
      heroes = MF.living('hero'); enemies = MF.living('enemy');
      place(heroes[0], 6, 3, 30); place(heroes[1], 5, 2, 22); place(heroes[2], 4, 6, 17);
      place(heroes[3], 8, 6, 21); place(heroes[4], 5, 4, 23); place(heroes[5], 4, 3, 24);
      place(enemies[3], 9, 4, 11); place(enemies[6], 10, 4, 29); place(enemies[0], 10, 2, 16);
      MF.state.round = 3;
      MF.log('Kit darts for the bridge — blue tiles show every route the pines allow.', 'gold');
      MF.log('Marisol swims the Night River where no one else can follow.', 'good');
      MF.selectUnit(heroes[4], true);
      MF.state.hover = { x: 8, y: 4 }; MF.state.cursor = { x: 8, y: 4 };
    } else if (name === 'forecast') {
      MF.newGame(0, 777, false);
      heroes = MF.living('hero'); enemies = MF.living('enemy');
      place(heroes[0], 7, 3, 28); place(heroes[1], 9, 3, 22); place(heroes[2], 6, 5, 20);
      place(heroes[3], 8, 6, 19); place(heroes[4], 7, 5, 23); place(heroes[5], 6, 3, 24);
      place(enemies[0], 11, 2, 14); place(enemies[6], 10, 4, 31); place(enemies[2], 12, 3, 16);
      MF.state.round = 4;
      heroes[1].moved = true;
      MF.selectUnit(heroes[1], true);
      MF.state.forecast = MF.forecast(heroes[1], enemies[0]);
      forecastLocked = true;
      MF.state.hover = { x: 11, y: 2 }; MF.state.cursor = { x: 11, y: 2 };
      MF.log('Sella draws on the husk in the pines — forest cover makes it a hard shot.', 'gold');
    } else if (name === 'boss' || name === 'victory') {
      MF.newGame(2, 31337, false);
      heroes = MF.living('hero'); enemies = MF.living('enemy');
      place(heroes[0], 8, 4, 26); place(heroes[1], 8, 2, 18); place(heroes[2], 7, 5, 20);
      place(heroes[3], 7, 7, 22); place(heroes[4], 8, 6, 15); place(heroes[5], 6, 4, 24);
      place(enemies[1], 10, 3, 24); place(enemies[2], 10, 6, 36);
      var boss = enemies.filter(function (e) { return e.behaviour === 'boss'; })[0];
      MF.state.round = 5;
      if (name === 'boss') {
        boss.hp = 48;
        MF.log('The toll-bell tolls next round — heroes near the King will be drained!', 'bad');
        MF.log('Ondine readies Cinder Nova. The ruins will cover the approach.', 'gold');
        MF.selectUnit(heroes[4], true);
        MF.state.hover = { x: 10, y: 5 }; MF.state.cursor = { x: 10, y: 5 };
      } else {
        boss.hp = 0; boss.alive = false;
        enemies.forEach(function (e) { if (e !== boss && e.hp > 18) e.hp = 18; });
        MF.state.round = 6;
        MF.state.result = { won: true, stars: 3, rounds: 6, heroesStanding: 6,
          reason: 'The Ferryman King bows, and pays his own toll at last.' };
        MF.state.phase = 'over';
        MF.log('VICTORY in 6 rounds — 3 star(s).', 'gold');
        MF.selectUnit(heroes[0], true);
        refresh();
        showEnd(MF.state.result, true);
        return;
      }
    }
    refresh();
  }

  /* --- Boot ------------------------------------------------------------ */
  var params = new URLSearchParams(window.location.search);
  var shot = params.get('shot');
  if (shot && ['cover', 'forecast', 'boss', 'victory'].indexOf(shot) >= 0) {
    stageShot(shot);
  } else {
    MF.newGame(0, 20261213, false);
    var first = MF.living('hero')[0];
    if (first) MF.selectUnit(first, true);
    refresh();
    showMenu();
  }

  (function loop(now) {
    MF.Render.draw(ctx, now || performance.now());
    requestAnimationFrame(loop);
  })(performance.now());
})();
