/* Moonferry Tactics — mouse and keyboard input. Translates clicks and keys
   into engine calls: select, move, forecast, ability, end turn. */
'use strict';
var MF = window.MF;

MF.Input = (function () {
  function tileFromEvent(canvas, ev) {
    var rect = canvas.getBoundingClientRect();
    var x = Math.floor((ev.clientX - rect.left) / rect.width * MF.COLS);
    var y = Math.floor((ev.clientY - rect.top) / rect.height * MF.ROWS);
    return MF.inBounds(x, y) ? { x: x, y: y } : null;
  }

  /* One activation of a tile, shared by mouse click and Enter/Space. */
  function activate(x, y) {
    var st = MF.state;
    if (!st || st.busy || st.phase !== 'player' || st.result) return;
    var clicked = MF.unitAt(x, y);
    var sel = st.selected;

    if (st.abilityMode && sel) {
      if (MF.useAbilityAt(x, y)) return;
      st.abilityMode = false;
      MF.log('Ability cancelled.');
      if (MF.ui) MF.ui.refresh();
      return;
    }
    /* Clicking an enemy in range opens the forecast instead of striking
       blind — the player confirms with Strike or Enter. */
    if (sel && sel.side === 'hero' && !sel.acted && clicked && clicked.side === 'enemy' &&
        MF.canHitFrom(sel, sel.x, sel.y, clicked)) {
      st.forecast = MF.forecast(sel, clicked);
      MF.Audio.play('select');
      if (MF.ui) MF.ui.refresh();
      return;
    }
    if (clicked && clicked.side === 'hero') { MF.selectUnit(clicked); return; }
    if (sel && sel.side === 'hero' && !sel.moved && st.reachable &&
        st.reachable[MF.key(x, y)]) {
      MF.moveSelectedTo(x, y);
      return;
    }
    if (clicked) { MF.selectUnit(clicked); return; }
    st.cursor = { x: x, y: y };
    if (MF.ui) MF.ui.refresh();
  }

  function cycleHero() {
    var st = MF.state;
    var ready = MF.living('hero').filter(function (u) { return !u.acted; });
    if (!ready.length) return;
    var idx = ready.indexOf(st.selected);
    MF.selectUnit(ready[(idx + 1) % ready.length]);
  }

  function attach(canvas) {
    canvas.addEventListener('mousemove', function (ev) {
      var t = tileFromEvent(canvas, ev);
      if (!t) return;
      var st = MF.state;
      if (!st.hover || st.hover.x !== t.x || st.hover.y !== t.y) {
        st.hover = t; st.cursor = t;
        if (MF.ui) MF.ui.refreshPanels();
      }
    });
    canvas.addEventListener('mouseleave', function () {
      MF.state.hover = null;
      if (MF.ui) MF.ui.refreshPanels();
    });
    canvas.addEventListener('click', function (ev) {
      canvas.focus();
      var t = tileFromEvent(canvas, ev);
      if (t) activate(t.x, t.y);
    });

    document.addEventListener('keydown', function (ev) {
      var st = MF.state;
      if (!st) return;
      var k = ev.key;
      var overlayOpen = !document.getElementById('overlay').classList.contains('hidden');
      if (overlayOpen) {
        if (k === 'Escape' && MF.ui) MF.ui.closeOverlayIfSafe();
        return;
      }
      var moves = {
        ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1],
        a: [-1, 0], d: [1, 0], w: [0, -1], s: [0, 1],
        A: [-1, 0], D: [1, 0], W: [0, -1], S: [0, 1]
      };
      if (moves[k]) {
        ev.preventDefault();
        st.cursor = {
          x: Math.max(0, Math.min(MF.COLS - 1, st.cursor.x + moves[k][0])),
          y: Math.max(0, Math.min(MF.ROWS - 1, st.cursor.y + moves[k][1]))
        };
        st.hover = st.cursor;
        if (MF.ui) MF.ui.refreshPanels();
      } else if (k === 'Enter' || k === ' ') {
        ev.preventDefault();
        if (st.forecast) MF.confirmAttack();
        else activate(st.cursor.x, st.cursor.y);
      } else if (k === 'Tab') {
        ev.preventDefault(); cycleHero();
      } else if (k === 'Escape') {
        st.forecast = null; st.abilityMode = false;
        if (MF.ui) MF.ui.refresh();
      } else if (k === 'e' || k === 'E') {
        MF.endTurn();
      } else if (k === '1') {
        if (MF.ui) MF.ui.pressAbility();
      } else if (k === '2') {
        MF.waitSelected();
      } else if (k === '?' || k === 'h' || k === 'H') {
        if (MF.ui) MF.ui.showHelp();
      }
    });
  }

  return { attach: attach, activate: activate, cycleHero: cycleHero };
})();
