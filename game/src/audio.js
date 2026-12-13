/* Moonferry Tactics — synthesized WebAudio sound. No audio files, no
   network. Every failure is swallowed: a blocked AudioContext must never
   break the game. */
'use strict';
var MF = window.MF;

MF.Audio = (function () {
  var ctx = null, enabled = true;
  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    } catch (e) { ctx = null; }
    return ctx;
  }
  /* One soft oscillator note with a quick decay envelope. */
  function tone(freq, dur, type, gain, slideTo, delay) {
    var ac = ensure(); if (!ac || !enabled) return;
    try {
      var t0 = ac.currentTime + (delay || 0);
      var osc = ac.createOscillator(), g = ac.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
      g.gain.setValueAtTime(gain || 0.08, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(g); g.connect(ac.destination);
      osc.start(t0); osc.stop(t0 + dur + 0.02);
    } catch (e) { /* sound is decoration; ignore */ }
  }
  var sounds = {
    select: function () { tone(660, 0.09, 'triangle', 0.05); },
    step:   function () { tone(180, 0.06, 'sine', 0.025, 130); },
    hit:    function () { tone(220, 0.16, 'square', 0.06, 90); tone(880, 0.08, 'triangle', 0.04); },
    crit:   function () { tone(1320, 0.22, 'sawtooth', 0.05, 440); tone(220, 0.2, 'square', 0.07, 80); },
    miss:   function () { tone(900, 0.18, 'sine', 0.045, 1400); },
    heal:   function () { tone(523, 0.25, 'sine', 0.06); tone(784, 0.3, 'sine', 0.05, null, 0.09); },
    nova:   function () { tone(140, 0.45, 'sawtooth', 0.09, 40); tone(1200, 0.3, 'triangle', 0.04, 300); },
    deploy: function () { tone(392, 0.14, 'triangle', 0.06); tone(587, 0.18, 'triangle', 0.06, null, 0.08); },
    bell:   function () { tone(196, 0.9, 'sine', 0.11); tone(294, 0.7, 'sine', 0.05, null, 0.02); },
    fall:   function () { tone(392, 0.5, 'triangle', 0.07, 98); },
    win:    function () {
      [523, 659, 784, 1046].forEach(function (f, i) { tone(f, 0.4, 'triangle', 0.07, null, i * 0.13); });
    },
    lose:   function () {
      [392, 330, 262, 196].forEach(function (f, i) { tone(f, 0.45, 'triangle', 0.07, null, i * 0.16); });
    }
  };
  return {
    play: function (name) { if (enabled && sounds[name]) sounds[name](); },
    toggle: function () { enabled = !enabled; return enabled; },
    isEnabled: function () { return enabled; }
  };
})();
