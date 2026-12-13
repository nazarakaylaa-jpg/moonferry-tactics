/* Moonferry Tactics — canvas renderer. Every tile, tree, ruin and unit is
   drawn from code at runtime; there are no image assets. Silhouettes differ
   per class so the board reads at a glance, even shrunk to a thumbnail. */
'use strict';
var MF = window.MF;

MF.Render = (function () {
  var T = MF.TILE;
  /* Stable per-tile hash so speckles never crawl between frames. */
  function hash(x, y, n) {
    var h = Math.sin(x * 127.1 + y * 311.7 + n * 74.7) * 43758.5453;
    return h - Math.floor(h);
  }
  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawTile(ctx, x, y, now) {
    var ch = MF.tileChar(x, y), px = x * T, py = y * T;
    var checker = (x + y) % 2 === 0;
    if (ch === 'W') {
      var g = ctx.createLinearGradient(px, py, px, py + T);
      g.addColorStop(0, '#14486e'); g.addColorStop(1, '#0d3358');
      ctx.fillStyle = g; ctx.fillRect(px, py, T, T);
      ctx.strokeStyle = 'rgba(140,220,240,0.5)'; ctx.lineWidth = 2;
      for (var i = 0; i < 3; i++) {
        var wy = py + 12 + i * 17 + Math.sin(now / 700 + x + i * 2) * 2;
        ctx.beginPath();
        ctx.moveTo(px + 6, wy);
        ctx.quadraticCurveTo(px + T / 2, wy - 5, px + T - 6, wy);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(255,233,184,0.20)';
      ctx.beginPath(); ctx.ellipse(px + T * (0.3 + hash(x, y, 1) * 0.4), py + 14, 9, 3, 0, 0, 7); ctx.fill();
    } else if (ch === 'B') {
      ctx.fillStyle = '#0d3358'; ctx.fillRect(px, py, T, T);
      ctx.fillStyle = checker ? '#8a5f30' : '#7d5529'; ctx.fillRect(px, py + 6, T, T - 12);
      ctx.strokeStyle = '#543a08'; ctx.lineWidth = 2;
      for (var p = 0; p < 4; p++) {
        ctx.beginPath(); ctx.moveTo(px + 4 + p * 15, py + 6); ctx.lineTo(px + 4 + p * 15, py + T - 6); ctx.stroke();
      }
      ctx.fillStyle = '#c9973f'; ctx.fillRect(px, py + 3, T, 4); ctx.fillRect(px, py + T - 7, T, 4);
    } else {
      ctx.fillStyle = checker ? '#2c4a7d' : '#27436f';
      if (ch === 'F') ctx.fillStyle = checker ? '#23584c' : '#1f4f45';
      if (ch === 'H') ctx.fillStyle = checker ? '#4a4a68' : '#434362';
      if (ch === 'R') ctx.fillStyle = checker ? '#3d4460' : '#363d57';
      if (ch === 'G') ctx.fillStyle = '#7a5a14';
      if (ch === 'S') ctx.fillStyle = '#2c4a6e';
      ctx.fillRect(px, py, T, T);
      ctx.fillStyle = 'rgba(255,255,255,0.05)';
      for (var s = 0; s < 5; s++) {
        ctx.fillRect(px + hash(x, y, s) * (T - 6), py + hash(y, x, s + 9) * (T - 6), 3, 3);
      }
    }
    if (ch === 'F') {
      [[16, 34, 1], [38, 28, 0.8], [27, 44, 0.65]].forEach(function (tree) {
        var tx = px + tree[0], ty = py + tree[1], sc = tree[2];
        ctx.fillStyle = '#4a3220'; ctx.fillRect(tx - 2, ty, 4, 8 * sc);
        ctx.fillStyle = '#175c46';
        for (var tier = 0; tier < 3; tier++) {
          var w = (22 - tier * 5) * sc, yy = ty - tier * 11 * sc;
          ctx.beginPath();
          ctx.moveTo(tx - w / 2, yy); ctx.lineTo(tx + w / 2, yy); ctx.lineTo(tx, yy - 15 * sc);
          ctx.closePath(); ctx.fill();
        }
        ctx.fillStyle = 'rgba(126,231,135,0.35)';
        ctx.beginPath(); ctx.arc(tx, ty - 30 * sc, 2.2, 0, 7); ctx.fill();
      });
    } else if (ch === 'H') {
      ctx.fillStyle = '#5a5a7d';
      ctx.beginPath(); ctx.ellipse(px + T / 2, py + T - 12, 24, 15, 0, Math.PI, 0); ctx.fill();
      ctx.fillStyle = '#6e6e94';
      ctx.beginPath(); ctx.ellipse(px + T / 2 - 5, py + T - 17, 15, 10, 0, Math.PI, 0); ctx.fill();
      ctx.strokeStyle = '#ffd98a'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(px + T / 2, py + T - 30); ctx.lineTo(px + T / 2, py + 10); ctx.stroke();
      ctx.fillStyle = '#ffb340';
      ctx.beginPath(); ctx.arc(px + T / 2, py + 9, 5, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(255,179,64,0.25)';
      ctx.beginPath(); ctx.arc(px + T / 2, py + 9, 11, 0, 7); ctx.fill();
    } else if (ch === 'R') {
      ctx.fillStyle = '#8b93ad';
      ctx.fillRect(px + 8, py + 16, 8, 30); ctx.fillRect(px + 42, py + 24, 8, 22);
      ctx.fillStyle = '#a7aec4';
      ctx.fillRect(px + 5, py + 11, 14, 6); ctx.fillRect(px + 39, py + 19, 14, 6);
      ctx.fillStyle = '#6e7692';
      ctx.beginPath();
      ctx.moveTo(px + 18, py + 48); ctx.lineTo(px + 30, py + 34); ctx.lineTo(px + 40, py + 48);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(20,26,44,0.6)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(px + 12, py + 22); ctx.lineTo(px + 10, py + 34); ctx.stroke();
    } else if (ch === 'G') {
      ctx.fillStyle = '#8a5f30'; ctx.fillRect(px + 3, py + 8, T - 6, T - 16);
      ctx.strokeStyle = '#543a08'; ctx.lineWidth = 2;
      for (var d = 0; d < 4; d++) {
        ctx.beginPath(); ctx.moveTo(px + 3, py + 16 + d * 11); ctx.lineTo(px + T - 3, py + 16 + d * 11); ctx.stroke();
      }
      var pulse = 0.55 + Math.sin(now / 350) * 0.3;
      ctx.strokeStyle = 'rgba(255,217,138,' + pulse + ')'; ctx.lineWidth = 3;
      rr(ctx, px + 4, py + 4, T - 8, T - 8, 7); ctx.stroke();
      ctx.fillStyle = '#ffe9b8';
      ctx.font = 'bold 15px Georgia, serif'; ctx.textAlign = 'center';
      ctx.fillText('FERRY', px + T / 2, py + T / 2 + 5);
    } else if (ch === 'S') {
      ctx.strokeStyle = 'rgba(77,216,230,0.8)'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(px + T / 2, py + T / 2, 16, 0, 7); ctx.stroke();
      ctx.fillStyle = '#bff3fa';
      ctx.beginPath(); ctx.arc(px + T / 2, py + T / 2 - 6, 6, 0, 7); ctx.fill();
      ctx.fillStyle = '#7d8aa8'; ctx.fillRect(px + T / 2 - 9, py + T / 2 + 2, 18, 12);
      ctx.fillStyle = '#4dd8e6'; ctx.font = 'bold 13px Georgia, serif'; ctx.textAlign = 'center';
      ctx.fillText('+', px + T / 2, py + T / 2 + 12);
    }
    ctx.strokeStyle = 'rgba(8,12,26,0.45)'; ctx.lineWidth = 1;
    ctx.strokeRect(px + 0.5, py + 0.5, T - 1, T - 1);
  }

  function overlayTile(ctx, x, y, fill, stroke) {
    ctx.fillStyle = fill;
    rr(ctx, x * T + 3, y * T + 3, T - 6, T - 6, 8); ctx.fill();
    ctx.strokeStyle = stroke; ctx.lineWidth = 2;
    rr(ctx, x * T + 3, y * T + 3, T - 6, T - 6, 8); ctx.stroke();
  }

  /* One unit, drawn around (cx, cy) = tile centre, s = scale. */
  function drawUnit(ctx, u, now) {
    var st = MF.state;
    var cx = (u.px + 0.5) * T, cy = (u.py + 0.5) * T;
    var s = u.big ? 1.42 : 1;
    var bob = Math.sin(now / 480 + u.id * 1.7) * 1.6;
    var lunge = 0, lx = 0, ly = 0;
    if (u.lunge && now - u.lunge < 260) {
      lunge = Math.sin((now - u.lunge) / 260 * Math.PI) * 13;
      lx = u.lungeDir[0] * lunge; ly = u.lungeDir[1] * lunge;
    }
    /* Ground shadow + side ring: amber for heroes, red for the Court. */
    ctx.fillStyle = 'rgba(0,0,0,0.42)';
    ctx.beginPath(); ctx.ellipse(cx, cy + 21 * s, 19 * s, 6.5 * s, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = u.side === 'hero' ? 'rgba(255,179,64,0.95)' : 'rgba(255,107,94,0.95)';
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.ellipse(cx, cy + 21 * s, 20 * s, 7.5 * s, 0, 0, 7); ctx.stroke();
    if (st.selected === u) {
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5;
      ctx.setLineDash([6, 4]); ctx.lineDashOffset = -now / 40;
      ctx.beginPath(); ctx.ellipse(cx, cy + 21 * s, 25 * s, 10 * s, 0, 0, 7); ctx.stroke();
      ctx.setLineDash([]);
    }
    if (u.shield > 0) {
      ctx.strokeStyle = 'rgba(255,217,138,0.75)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(cx, cy - 4 * s, 27 * s, 0, 7); ctx.stroke();
    }

    ctx.save();
    ctx.translate(cx + lx, cy + bob + ly);
    ctx.scale(s, s);
    if (u.acted && u.side === 'hero' && st.phase === 'player') ctx.globalAlpha = 0.55;
    var flash = u.flash && now - u.flash < 180;
    var cloak = flash ? '#ffffff' : u.cloak;
    var accent = flash ? '#ffffff' : u.color;
    var skin = u.side === 'hero' ? '#f2c99a' : '#c8d4e2';

    function body(w, h, color) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(-w / 2, 20); ctx.quadraticCurveTo(-w / 2 - 2, -h * 0.4, -w * 0.28, -h);
      ctx.lineTo(w * 0.28, -h); ctx.quadraticCurveTo(w / 2 + 2, -h * 0.4, w / 2, 20);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(255,240,200,0.35)'; ctx.lineWidth = 1.6; ctx.stroke();
    }
    function head(r, color) {
      ctx.fillStyle = color || skin;
      ctx.beginPath(); ctx.arc(0, -16, r, 0, 7); ctx.fill();
      ctx.fillStyle = '#141c30';
      ctx.beginPath(); ctx.arc(-r * 0.35, -16, 1.6, 0, 7); ctx.arc(r * 0.35, -16, 1.6, 0, 7); ctx.fill();
    }
    function lantern(x, y, r) {
      ctx.fillStyle = 'rgba(255,179,64,0.30)';
      ctx.beginPath(); ctx.arc(x, y, r * 2.5, 0, 7); ctx.fill();
      ctx.fillStyle = '#ffb340';
      rr(ctx, x - r * 0.7, y - r, r * 1.4, r * 2, 2); ctx.fill();
      ctx.strokeStyle = '#543a08'; ctx.lineWidth = 1.6;
      rr(ctx, x - r * 0.7, y - r, r * 1.4, r * 2, 2); ctx.stroke();
    }

    switch (u.cls) {
      case 'warden':
        body(34, 12, cloak); head(9);
        ctx.fillStyle = accent; ctx.fillRect(-10, -29, 20, 7);
        ctx.fillStyle = '#d84f42'; ctx.beginPath();
        ctx.moveTo(0, -36); ctx.quadraticCurveTo(10, -30, 6, -22); ctx.lineTo(-2, -28); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#c9973f'; rr(ctx, -6, -8, 24, 30, 6); ctx.fill();
        ctx.strokeStyle = '#543a08'; ctx.lineWidth = 2.5; rr(ctx, -6, -8, 24, 30, 6); ctx.stroke();
        ctx.fillStyle = '#ffe9b8'; ctx.beginPath(); ctx.arc(6, 6, 6, 0, 7); ctx.fill();
        lantern(-19, -2, 5);
        break;
      case 'archer':
        body(24, 13, cloak); head(8);
        ctx.fillStyle = cloak; ctx.beginPath(); ctx.arc(0, -18, 10, Math.PI, 0); ctx.fill();
        ctx.strokeStyle = '#8a5f30'; ctx.lineWidth = 3.5;
        ctx.beginPath(); ctx.arc(14, -4, 17, -1.25, 1.25); ctx.stroke();
        ctx.strokeStyle = '#e8e2d2'; ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(14 + Math.cos(-1.25) * 17, -4 + Math.sin(-1.25) * 17);
        ctx.lineTo(14 + Math.cos(1.25) * 17, -4 + Math.sin(1.25) * 17); ctx.stroke();
        ctx.strokeStyle = accent; ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.moveTo(2, -4); ctx.lineTo(26, -4); ctx.stroke();
        break;
      case 'pyre':
        body(26, 13, cloak); head(8);
        ctx.fillStyle = '#3b2563'; ctx.beginPath();
        ctx.moveTo(-12, -22); ctx.lineTo(12, -22); ctx.lineTo(3, -44); ctx.closePath(); ctx.fill();
        ctx.fillStyle = accent; ctx.fillRect(-12, -24, 24, 4);
        ctx.strokeStyle = '#543a08'; ctx.lineWidth = 3.5;
        ctx.beginPath(); ctx.moveTo(16, 18); ctx.lineTo(16, -26); ctx.stroke();
        ctx.fillStyle = 'rgba(255,120,40,0.35)';
        ctx.beginPath(); ctx.arc(16, -32, 12 + Math.sin(now / 120) * 2, 0, 7); ctx.fill();
        ctx.fillStyle = '#ff9d5c'; ctx.beginPath(); ctx.arc(16, -32, 6.5, 0, 7); ctx.fill();
        ctx.fillStyle = '#ffe9b8'; ctx.beginPath(); ctx.arc(16, -34, 3, 0, 7); ctx.fill();
        break;
      case 'tide':
        body(27, 12, cloak); head(8.5);
        ctx.fillStyle = '#155e6b';
        ctx.beginPath(); ctx.arc(0, -20, 9, Math.PI, 0); ctx.fill();
        ctx.strokeStyle = '#bff3fa'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(16, 18); ctx.lineTo(16, -30); ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(9, -24); ctx.lineTo(9, -36); ctx.moveTo(16, -28); ctx.lineTo(16, -40);
        ctx.moveTo(23, -24); ctx.lineTo(23, -36); ctx.stroke();
        ctx.strokeStyle = accent; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(-14, 14);
        ctx.quadraticCurveTo(-7, 7, 0, 14); ctx.quadraticCurveTo(7, 21, 14, 14); ctx.stroke();
        break;
      case 'rogue':
        ctx.save(); ctx.translate(0, 5);
        body(23, 10, cloak); head(7.5);
        ctx.fillStyle = '#241740'; ctx.beginPath(); ctx.arc(0, -17, 9.5, Math.PI, 0); ctx.fill();
        ctx.fillStyle = '#141c30'; ctx.fillRect(-7, -19, 14, 5);
        ctx.strokeStyle = '#e8e2d2'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(-13, 2); ctx.lineTo(-22, 12); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(13, 2); ctx.lineTo(22, 12); ctx.stroke();
        ctx.fillStyle = accent; ctx.beginPath(); ctx.arc(0, 2, 4, 0, 7); ctx.fill();
        ctx.restore();
        break;
      case 'engineer':
        body(27, 12, cloak); head(8.5);
        ctx.fillStyle = '#543a08'; ctx.fillRect(-10, -27, 20, 6);
        ctx.fillStyle = '#4dd8e6';
        ctx.beginPath(); ctx.arc(-4.5, -16, 3.4, 0, 7); ctx.arc(4.5, -16, 3.4, 0, 7); ctx.fill();
        ctx.strokeStyle = '#543a08'; ctx.lineWidth = 3.5;
        ctx.beginPath(); ctx.moveTo(17, 18); ctx.lineTo(17, -24); ctx.stroke();
        lantern(17, -29, 6);
        ctx.fillStyle = '#8a5f30'; rr(ctx, -21, -10, 10, 18, 3); ctx.fill();
        break;
      case 'turret':
        ctx.strokeStyle = '#543a08'; ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(0, 2); ctx.lineTo(-13, 20); ctx.moveTo(0, 2); ctx.lineTo(13, 20);
        ctx.moveTo(0, 2); ctx.lineTo(0, 20); ctx.stroke();
        ctx.fillStyle = '#c9973f'; rr(ctx, -12, -24, 24, 28, 5); ctx.fill();
        ctx.strokeStyle = '#543a08'; ctx.lineWidth = 2.5; rr(ctx, -12, -24, 24, 28, 5); ctx.stroke();
        lantern(0, -10, 7);
        ctx.fillStyle = '#543a08'; ctx.fillRect(10, -14, 13, 5);
        break;
      case 'husk':
        ctx.save(); ctx.rotate(0.08);
        body(27, 10, cloak); head(8);
        ctx.fillStyle = '#5c6e84'; ctx.fillRect(-9, -27, 18, 6);
        ctx.strokeStyle = '#aebdd2'; ctx.lineWidth = 3.5;
        ctx.beginPath(); ctx.moveTo(15, 0); ctx.lineTo(23, 17); ctx.stroke();
        ctx.restore();
        break;
      case 'wraith':
        ctx.globalAlpha *= 0.92;
        body(23, 15, cloak); head(7.5, '#e6f0fa');
        ctx.fillStyle = cloak; ctx.beginPath(); ctx.arc(0, -18, 10, Math.PI, 0); ctx.fill();
        ctx.strokeStyle = '#7d8aa8'; ctx.lineWidth = 3.2;
        ctx.beginPath(); ctx.arc(13, -4, 16, -1.2, 1.2); ctx.stroke();
        ctx.strokeStyle = '#bff3fa'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(1, -4); ctx.lineTo(24, -4); ctx.stroke();
        break;
      case 'brute':
        body(40, 14, cloak); head(9.5);
        ctx.fillStyle = '#8a6a33';
        ctx.beginPath(); ctx.arc(-19, -8, 10, 0, 7); ctx.arc(19, -8, 10, 0, 7); ctx.fill();
        ctx.fillStyle = '#c9973f';
        ctx.beginPath(); ctx.moveTo(-9, 2); ctx.lineTo(9, 2); ctx.lineTo(13, 18); ctx.lineTo(-13, 18);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#543a08'; ctx.beginPath(); ctx.arc(0, 19, 4, 0, 7); ctx.fill();
        break;
      case 'hexer':
        body(25, 13, cloak); head(8);
        ctx.fillStyle = '#0f3d38';
        ctx.beginPath(); ctx.ellipse(0, -23, 17, 5, 0, 0, 7); ctx.fill();
        ctx.beginPath(); ctx.moveTo(-9, -24); ctx.lineTo(9, -24); ctx.lineTo(0, -40); ctx.closePath(); ctx.fill();
        ctx.fillStyle = 'rgba(77,216,230,0.4)';
        ctx.beginPath(); ctx.arc(17, -12, 11, 0, 7); ctx.fill();
        ctx.fillStyle = '#4dd8e6'; ctx.beginPath(); ctx.arc(17, -12, 5.5, 0, 7); ctx.fill();
        break;
      case 'skitter':
        ctx.strokeStyle = '#3d3610'; ctx.lineWidth = 3;
        for (var leg = 0; leg < 3; leg++) {
          ctx.beginPath();
          ctx.moveTo(-8, 2 + leg * 6); ctx.lineTo(-22, -4 + leg * 9); ctx.lineTo(-24, 12 + leg * 5);
          ctx.moveTo(8, 2 + leg * 6); ctx.lineTo(22, -4 + leg * 9); ctx.lineTo(24, 12 + leg * 5);
          ctx.stroke();
        }
        ctx.fillStyle = cloak;
        ctx.beginPath(); ctx.ellipse(0, 8, 15, 12, 0, 0, 7); ctx.fill();
        lantern(0, 6, 6);
        ctx.fillStyle = '#141c30';
        ctx.beginPath(); ctx.arc(-4, -7, 2.4, 0, 7); ctx.arc(4, -7, 2.4, 0, 7); ctx.fill();
        break;
      case 'boss':
        ctx.fillStyle = 'rgba(255,80,60,0.18)';
        ctx.beginPath(); ctx.arc(0, -6, 34 + Math.sin(now / 400) * 3, 0, 7); ctx.fill();
        body(36, 15, cloak); head(9.5, '#e8d8c8');
        ctx.fillStyle = '#e8b45a';
        ctx.beginPath();
        ctx.moveTo(-12, -24); ctx.lineTo(-12, -36); ctx.lineTo(-6, -28); ctx.lineTo(0, -40);
        ctx.lineTo(6, -28); ctx.lineTo(12, -36); ctx.lineTo(12, -24); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = '#8a5f30'; ctx.lineWidth = 4.5;
        ctx.beginPath(); ctx.moveTo(20, 20); ctx.lineTo(26, -30); ctx.stroke();
        ctx.fillStyle = '#a8743a';
        ctx.beginPath(); ctx.ellipse(27, -34, 6, 11, 0.25, 0, 7); ctx.fill();
        lantern(-20, -6, 6);
        ctx.fillStyle = '#d84f42'; ctx.fillRect(-13, -4, 26, 6);
        break;
      default:
        body(26, 12, cloak); head(8.5);
    }
    ctx.restore();

    /* Class badge + HP bar: the two things a thumbnail must show. */
    var bx = cx - 21 * s, by = cy - 34 * s;
    ctx.fillStyle = u.side === 'hero' ? '#ffb340' : '#d84f42';
    ctx.beginPath(); ctx.arc(bx, by, 9.5, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.55)'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.fillStyle = u.side === 'hero' ? '#2a1c05' : '#ffffff';
    ctx.font = 'bold 11px Arial, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    var letter = u.cls === 'boss' ? 'K' : u.cls.charAt(0).toUpperCase();
    if (u.side === 'enemy' && u.cls !== 'boss') letter = u.title.charAt(0);
    ctx.fillText(letter, bx, by + 0.5);
    ctx.textBaseline = 'alphabetic';

    var bw = 44 * s, bh = 6.5, bxx = cx - bw / 2, byy = cy + 25 * s;
    ctx.fillStyle = 'rgba(5,8,18,0.85)'; rr(ctx, bxx - 1, byy - 1, bw + 2, bh + 2, 3); ctx.fill();
    var frac = Math.max(0, u.hp / u.maxHp);
    ctx.fillStyle = frac > 0.5 ? '#37d67a' : frac > 0.25 ? '#ffb340' : '#e5484d';
    if (frac > 0) { rr(ctx, bxx, byy, bw * frac, bh, 3); ctx.fill(); }
    if (u.big) {
      ctx.fillStyle = '#ffffff'; ctx.font = 'bold 12px Arial, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(u.hp + ' / ' + u.maxHp, cx, byy + 19);
    }
  }

  function draw(ctx, now) {
    var st = MF.state;
    if (!st) return;
    var x, y;
    for (y = 0; y < MF.ROWS; y++) for (x = 0; x < MF.COLS; x++) drawTile(ctx, x, y, now);

    var sel = st.selected;
    /* Movement overlay: translucent teal with a bright rim, board visible. */
    if (sel && st.reachable && st.phase === 'player') {
      Object.keys(st.reachable).forEach(function (k) {
        var n = st.reachable[k];
        if (n.x === sel.x && n.y === sel.y) return;
        overlayTile(ctx, n.x, n.y, 'rgba(47,212,196,0.16)', 'rgba(120,240,225,0.95)');
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        ctx.beginPath(); ctx.arc(n.x * T + T / 2, n.y * T + T / 2, 2.4, 0, 7); ctx.fill();
      });
    }
    /* Attack-range overlay once the hero has moved (or for a turret). */
    if (sel && sel.side === 'hero' && st.phase === 'player' && !sel.acted &&
        (st.mode === 'attack' || st.abilityMode)) {
      var rangeOverride = null;
      if (st.abilityMode && sel.ability && sel.ability.kind === 'enemy') {
        rangeOverride = sel.ability.range;
      }
      if (!st.abilityMode || rangeOverride) {
        MF.attackTiles(sel, rangeOverride).forEach(function (t) {
          overlayTile(ctx, t.x, t.y, 'rgba(255,90,70,0.17)', 'rgba(255,140,120,0.9)');
        });
      }
    }
    /* Ability target tiles (nova / shadowstep / turret / mend). */
    if (sel && st.abilityMode && sel.ability && sel.ability.kind !== 'enemy') {
      MF.abilityTargets(sel).forEach(function (t) {
        overlayTile(ctx, t.x, t.y, 'rgba(255,179,64,0.32)', 'rgba(255,217,138,0.98)');
      });
    }
    /* Path preview to the hovered destination. */
    if (sel && st.reachable && st.hover) {
      var node = st.reachable[MF.key(st.hover.x, st.hover.y)];
      if (node && node.path.length) {
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4; ctx.lineJoin = 'round';
        ctx.setLineDash([1, 9]); ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo((sel.x + 0.5) * T, (sel.y + 0.5) * T);
        node.path.forEach(function (p) { ctx.lineTo((p[0] + 0.5) * T, (p[1] + 0.5) * T); });
        ctx.stroke(); ctx.setLineDash([]);
      }
    }
    /* Forecast target marker. */
    if (st.forecast) {
      var d = st.forecast.def;
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3;
      var cx = (d.x + 0.5) * T, cy = (d.y + 0.5) * T, r = 27;
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (c) {
        ctx.beginPath();
        ctx.moveTo(cx + c[0] * r, cy + c[1] * r - c[1] * 12);
        ctx.lineTo(cx + c[0] * r, cy + c[1] * r);
        ctx.lineTo(cx + c[0] * r - c[0] * 12, cy + c[1] * r);
        ctx.stroke();
      });
    }
    /* Keyboard cursor / hover. */
    var cur = st.hover || st.cursor;
    if (cur) {
      ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 2.5;
      rr(ctx, cur.x * T + 2, cur.y * T + 2, T - 4, T - 4, 7); ctx.stroke();
    }

    /* Units back-to-front so southern units overlap northern ones. */
    st.units.filter(function (u) { return u.alive; })
      .sort(function (a, b) { return a.py - b.py; })
      .forEach(function (u) {
        u.px += (u.x - u.px) * 0.22;
        u.py += (u.y - u.py) * 0.22;
        if (Math.abs(u.x - u.px) < 0.01) u.px = u.x;
        if (Math.abs(u.y - u.py) < 0.01) u.py = u.y;
        drawUnit(ctx, u, now);
      });

    /* Particles. */
    st.fx = st.fx.filter(function (p) { return now - p.born < p.life; });
    st.fx.forEach(function (p) {
      var age = (now - p.born) / 1000;
      var px = (p.x + 0.5) * T + p.vx * age * 46;
      var py = (p.y + 0.5) * T - 8 + p.vy * age * 46 + age * age * 60;
      ctx.globalAlpha = 1 - (now - p.born) / p.life;
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(px, py, p.size, 0, 7); ctx.fill();
    });
    ctx.globalAlpha = 1;

    /* Floating combat text. */
    st.floats = st.floats.filter(function (f) { return now - f.born < 1500; });
    st.floats.forEach(function (f) {
      var age = (now - f.born) / 1500;
      var px = (f.x + 0.5) * T, py = (f.y + 0.5) * T - 34 - age * 34;
      ctx.globalAlpha = age < 0.7 ? 1 : 1 - (age - 0.7) / 0.3;
      ctx.font = 'bold ' + (f.big ? 21 : 16) + 'px Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(5,8,18,0.9)';
      ctx.strokeText(f.text, px, py);
      ctx.fillStyle = f.color; ctx.fillText(f.text, px, py);
    });
    ctx.globalAlpha = 1;

    /* Night vignette + moonlight wash. */
    var v = ctx.createRadialGradient(406, 260, 240, 406, 290, 620);
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(4,6,16,0.42)');
    ctx.fillStyle = v; ctx.fillRect(0, 0, MF.COLS * T, MF.ROWS * T);
  }

  return { draw: draw };
})();
