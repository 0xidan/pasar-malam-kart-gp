// Rendering: sunset sky, pseudo-3D road, night-market scenery, vector
// karts, item boxes, HUD (lap / position / timer / minimap), grid, finish.
import { SEG_LEN, ROAD_W, CAM_H, CAM_DEPTH, PLAYER_Z, DRAW_DIST, MAX_SPEED, LAPS, ITEMS, fmtTime, clamp } from './config.js';
import { game, playerPlace, standings } from './race.js';

const COLORS = {
  skyTop: '#2b1055', skyMid: '#7597de', skyLow: '#ff9a5a', sun: '#ffd76e',
  hillFar: '#4a2a6d', hillNear: '#2e5e4e',
  grass: ['#2f9e5f', '#2a9157'], sand: ['#e8c07a', '#dfb56e'],
  road: ['#4b4f57', '#454952'], rumble: ['#e63b2e', '#f5f0e6'], lane: '#ffe9a8',
  fog: 'rgba(255,154,90,',
};
let W = 0, H = 0;
export function resize(canvas) {
  const dpr = Math.min(2, devicePixelRatio || 1);
  W = innerWidth; H = innerHeight;
  canvas.width = W * dpr; canvas.height = H * dpr;
  canvas.getContext('2d').setTransform(dpr, 0, 0, dpr, 0, 0);
}
const poly = (c, x1, y1, x2, y2, x3, y3, x4, y4, color) => {
  c.fillStyle = color; c.beginPath();
  c.moveTo(x1, y1); c.lineTo(x2, y2); c.lineTo(x3, y3); c.lineTo(x4, y4);
  c.closePath(); c.fill();
};
const rr = (c, x, y, w, h, r, color) => {
  c.fillStyle = color; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill();
};
const text = (c, s, x, y, size, color = '#fff', align = 'center', weight = 800) => {
  c.font = `${weight} ${size}px system-ui, sans-serif`;
  c.textAlign = align; c.textBaseline = 'middle';
  c.lineWidth = Math.max(3, size / 9); c.strokeStyle = 'rgba(20,8,40,.75)';
  c.strokeText(s, x, y); c.fillStyle = color; c.fillText(s, x, y);
};

function project(p, camX, camY, camZ) {
  p.camera.x = (p.world.x || 0) - camX;
  p.camera.y = p.world.y - camY;
  p.camera.z = p.world.z - camZ;
  p.screen.scale = CAM_DEPTH / Math.max(1, p.camera.z);
  p.screen.x = Math.round(W / 2 + p.screen.scale * p.camera.x * W / 2);
  p.screen.y = Math.round(H / 2 - p.screen.scale * p.camera.y * H / 2);
  p.screen.w = Math.round(p.screen.scale * ROAD_W * W / 2);
}

function drawSky(c) {
  const g = c.createLinearGradient(0, 0, 0, H * 0.62);
  g.addColorStop(0, COLORS.skyTop); g.addColorStop(0.55, '#b5538a');
  g.addColorStop(0.85, COLORS.skyLow); g.addColorStop(1, '#ffc46b');
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  // sun + ferris wheel silhouette
  const sunX = W * 0.72 - (game.skyOffset % 1) * W * 0.4, sunY = H * 0.34;
  const sg = c.createRadialGradient(sunX, sunY, 4, sunX, sunY, H * 0.22);
  sg.addColorStop(0, 'rgba(255,230,150,.95)'); sg.addColorStop(0.25, 'rgba(255,190,90,.55)');
  sg.addColorStop(1, 'rgba(255,150,80,0)');
  c.fillStyle = sg; c.fillRect(0, 0, W, H * 0.65);
  c.fillStyle = COLORS.sun; c.beginPath(); c.arc(sunX, sunY, H * 0.055, 0, 7); c.fill();
  const fx = W * 0.16 - (game.skyOffset % 1) * W * 0.25, fy = H * 0.36, fr = H * 0.17;
  c.strokeStyle = 'rgba(30,12,55,.8)'; c.lineWidth = 4;
  c.beginPath(); c.arc(fx, fy, fr, 0, 7); c.stroke();
  const spin = performance.now() / 9000;
  for (let i = 0; i < 8; i++) {
    const a = spin + i * Math.PI / 4;
    c.beginPath(); c.moveTo(fx, fy); c.lineTo(fx + Math.cos(a) * fr, fy + Math.sin(a) * fr); c.stroke();
    c.fillStyle = ['#ffd23f', '#ff5d8f', '#2ec4b6', '#f15bb5'][i % 4];
    c.beginPath(); c.arc(fx + Math.cos(a) * fr, fy + Math.sin(a) * fr, 7, 0, 7); c.fill();
  }
  c.beginPath(); c.moveTo(fx - fr * 0.5, H * 0.58); c.lineTo(fx, fy); c.lineTo(fx + fr * 0.5, H * 0.58); c.stroke();
  // hill layers with parallax
  for (const [base, amp, col, par] of [[0.52, 0.05, COLORS.hillFar, 0.5], [0.57, 0.04, COLORS.hillNear, 1]]) {
    c.fillStyle = col; c.beginPath(); c.moveTo(0, H * 0.62);
    for (let x = 0; x <= W; x += 24) {
      const y = H * base - Math.abs(Math.sin(x * 0.004 + game.hillOffset * 40 * par)) * H * amp
        - Math.sin(x * 0.011 + par * 9) * H * 0.012;
      c.lineTo(x, y);
    }
    c.lineTo(W, H * 0.62); c.closePath(); c.fill();
  }
}

function drawSprite(c, type, x, y, scale) {
  const s = scale * ROAD_W * W / 2 * 0.8;
  if (s < 2) return;
  c.save(); c.translate(x, y);
  if (type === 'palm') {
    c.strokeStyle = '#6e452a'; c.lineWidth = s * 0.05;
    c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(s * 0.08, -s * 0.5, s * 0.2, -s * 0.85); c.stroke();
    c.strokeStyle = '#1e7d46'; c.lineWidth = s * 0.045;
    for (let i = 0; i < 6; i++) {
      const a = -0.3 - i * 0.5;
      c.beginPath(); c.moveTo(s * 0.2, -s * 0.85);
      c.quadraticCurveTo(s * 0.2 + Math.cos(a) * s * 0.4, -s * 0.85 + Math.sin(a) * s * 0.3 - s * 0.12,
        s * 0.2 + Math.cos(a) * s * 0.62, -s * 0.85 + Math.sin(a) * s * 0.42 + s * 0.1);
      c.stroke();
    }
  } else if (type === 'stall' || type === 'tent') {
    const cols = type === 'stall' ? ['#e63b2e', '#f5f0e6'] : ['#7b2ff7', '#ffd23f'];
    rr(c, -s * 0.42, -s * 0.42, s * 0.84, s * 0.42, s * 0.03, '#8a5a3b');
    for (let i = 0; i < 6; i++) poly(c, -s * 0.5 + i * s / 6, -s * 0.42, -s * 0.5 + (i + 1) * s / 6, -s * 0.42,
      -s * 0.34 + (i + 1) * s / 6, -s * 0.72, -s * 0.34 + i * s / 6, -s * 0.72, cols[i % 2]);
    for (let i = 0; i < 5; i++) { // string lights
      c.fillStyle = ['#ffd23f', '#ff5d8f', '#2ec4b6'][i % 3];
      c.beginPath(); c.arc(-s * 0.4 + i * s * 0.2, -s * 0.38 + Math.sin(i * 1.4) * s * 0.03, Math.max(1.5, s * 0.03), 0, 7); c.fill();
    }
    rr(c, -s * 0.3, -s * 0.3, s * 0.6, s * 0.1, s * 0.02, '#ffd76e');
  } else if (type === 'lamp') {
    c.strokeStyle = '#33254d'; c.lineWidth = s * 0.04;
    c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -s * 0.9); c.stroke();
    const lg = c.createRadialGradient(0, -s * 0.95, 1, 0, -s * 0.95, s * 0.3);
    lg.addColorStop(0, 'rgba(255,220,130,.95)'); lg.addColorStop(1, 'rgba(255,200,90,0)');
    c.fillStyle = lg; c.beginPath(); c.arc(0, -s * 0.95, s * 0.3, 0, 7); c.fill();
    c.fillStyle = '#ffe9a8'; c.beginPath(); c.arc(0, -s * 0.95, s * 0.07, 0, 7); c.fill();
  } else if (type === 'sign') {
    c.fillStyle = '#5d3a22'; c.fillRect(-s * 0.03, -s * 0.6, s * 0.06, s * 0.6);
    rr(c, -s * 0.42, -s * 0.95, s * 0.84, s * 0.38, s * 0.05, '#114b5f');
    if (s > 26) text(c, 'PASAR MALAM', 0, -s * 0.76, s * 0.16, '#ffd76e');
  } else { // tree
    c.fillStyle = '#5d3a22'; c.fillRect(-s * 0.04, -s * 0.4, s * 0.08, s * 0.4);
    c.fillStyle = '#1e7d46';
    for (const [dx, dy, r] of [[0, -0.72, 0.34], [-0.24, -0.52, 0.26], [0.24, -0.52, 0.26]]) {
      c.beginPath(); c.arc(dx * s, dy * s, r * s, 0, 7); c.fill();
    }
  }
  c.restore();
}

export function drawKart(c, r, x, y, w, steer = 0, t = 0) {
  const h = w * 0.78;
  c.save(); c.translate(x, y); c.rotate(steer * 0.06);
  // shadow
  c.fillStyle = 'rgba(0,0,0,.32)';
  c.beginPath(); c.ellipse(0, 0, w * 0.52, h * 0.1, 0, 0, 7); c.fill();
  if (r.spin > 0) c.rotate(Math.sin(t * 22) * 0.5);
  // wheels
  c.fillStyle = '#191919';
  for (const [dx, dy, ww, hh] of [[-0.46, -0.3, 0.2, 0.3], [0.26, -0.3, 0.2, 0.3], [-0.4, -0.52, 0.15, 0.22], [0.25, -0.52, 0.15, 0.22]]) {
    rr(c, dx * w, dy * h, ww * w, hh * h, w * 0.05, '#191919');
    rr(c, (dx + 0.04) * w, (dy + 0.06) * h, ww * w * 0.55, hh * h * 0.55, w * 0.04, '#cfd4da');
  }
  // body + nose + spoiler
  rr(c, -w * 0.42, -h * 0.52, w * 0.84, h * 0.34, w * 0.1, r.kart);
  rr(c, -w * 0.3, -h * 0.62, w * 0.6, h * 0.2, w * 0.08, r.kart);
  c.fillStyle = 'rgba(255,255,255,.35)'; rr(c, -w * 0.42, -h * 0.52, w * 0.84, h * 0.09, w * 0.05, 'rgba(255,255,255,.35)');
  rr(c, -w * 0.48, -h * 0.86, w * 0.96, h * 0.1, w * 0.04, r.suit);       // spoiler
  c.fillStyle = '#222'; c.fillRect(-w * 0.3, -h * 0.78, w * 0.07, h * 0.2);
  c.fillRect(w * 0.23, -h * 0.78, w * 0.07, h * 0.2);
  // exhaust flames on boost
  if (r.boost > 0 || (r.isPlayer && game.boost > 0)) {
    for (const dx of [-0.18, 0.1]) {
      const fl = h * (0.32 + Math.random() * 0.22);
      const fg = c.createLinearGradient(0, -h * 0.2, 0, -h * 0.2 + fl);
      fg.addColorStop(0, '#fff3b0'); fg.addColorStop(0.4, '#ff8c42'); fg.addColorStop(1, 'rgba(230,59,46,0)');
      c.fillStyle = fg; c.beginPath();
      c.moveTo(dx * w, -h * 0.22); c.lineTo((dx + 0.09) * w, -h * 0.22);
      c.lineTo((dx + 0.045) * w, -h * 0.22 + fl); c.closePath(); c.fill();
    }
  }
  // driver: suit, arms to wheel, helmet with visor
  rr(c, -w * 0.17, -h * 0.88, w * 0.34, h * 0.34, w * 0.09, r.suit);
  c.strokeStyle = r.suit; c.lineWidth = w * 0.09; c.lineCap = 'round';
  c.beginPath(); c.moveTo(-w * 0.15, -h * 0.72); c.lineTo(-w * 0.2 + steer * w * 0.05, -h * 0.58); c.stroke();
  c.beginPath(); c.moveTo(w * 0.15, -h * 0.72); c.lineTo(w * 0.2 + steer * w * 0.05, -h * 0.58); c.stroke();
  c.strokeStyle = '#222'; c.lineWidth = w * 0.045;
  c.beginPath(); c.arc(steer * w * 0.05, -h * 0.58, w * 0.17, 0, 7); c.stroke();
  c.fillStyle = r.kart; c.beginPath(); c.arc(0, -h * 1.0, w * 0.19, 0, 7); c.fill();  // helmet, back view
  c.fillStyle = 'rgba(255,255,255,.45)'; c.beginPath(); c.ellipse(-w * 0.07, -h * 1.1, w * 0.07, h * 0.05, -0.6, 0, 7); c.fill();
  rr(c, -w * 0.035, -h * 1.19, w * 0.07, h * 0.3, w * 0.03, r.suit);        // helmet stripe
  rr(c, -w * 0.19, -h * 0.92, w * 0.38, h * 0.06, w * 0.03, '#222');       // strap
  // shield bubble
  if (r.shield > 0 || (r.isPlayer && game.shield > 0)) {
    c.strokeStyle = 'rgba(120,220,255,.85)'; c.lineWidth = Math.max(2, w * 0.02);
    c.beginPath(); c.ellipse(0, -h * 0.55, w * 0.58, h * 0.68, 0, 0, 7); c.stroke();
    c.fillStyle = 'rgba(120,220,255,.12)'; c.fill();
  }
  c.restore();
}

function drawItemBox(c, x, y, s, t) {
  const bob = Math.sin(t * 3 + x) * s * 0.08;
  c.save(); c.translate(x, y - s * 0.5 + bob); c.rotate(Math.sin(t * 2) * 0.12);
  const g = c.createLinearGradient(-s / 2, -s / 2, s / 2, s / 2);
  g.addColorStop(0, '#7bf1ff'); g.addColorStop(0.5, '#4d96ff'); g.addColorStop(1, '#b983ff');
  rr(c, -s / 2, -s / 2, s, s, s * 0.16, g);
  c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = Math.max(1.5, s * 0.05);
  c.beginPath(); c.roundRect(-s / 2, -s / 2, s, s, s * 0.16); c.stroke();
  text(c, '?', 0, s * 0.03, s * 0.72, '#fff');
  c.restore();
}

function segment3d(c, x1, y1, w1, x2, y2, w2, colorIdx, t) {
  const r1 = w1 * 0.14, r2 = w2 * 0.14;
  c.fillStyle = COLORS.grass[colorIdx]; c.fillRect(0, y2, W, y1 - y2);
  poly(c, x1 - w1 - r1, y1, x1 - w1, y1, x2 - w2, y2, x2 - w2 - r2, y2, COLORS.rumble[colorIdx]);
  poly(c, x1 + w1 + r1, y1, x1 + w1, y1, x2 + w2, y2, x2 + w2 + r2, y2, COLORS.rumble[colorIdx]);
  poly(c, x1 - w1, y1, x1 + w1, y1, x2 + w2, y2, x2 - w2, y2, COLORS.road[colorIdx]);
  if (colorIdx === 0) {
    const l1 = w1 * 0.035, l2 = w2 * 0.035;
    for (const f of [-0.36, 0.36]) {
      poly(c, x1 + w1 * f - l1, y1, x1 + w1 * f + l1, y1, x2 + w2 * f + l2, y2, x2 + w2 * f - l2, y2, COLORS.lane);
    }
  }
  void t;
}

export function render(canvas, t) {
  const c = canvas.getContext('2d');
  const g = game, track = g.track, segs = track.segments, N = segs.length;
  drawSky(c);
  const shakeX = g.shake > 0 ? (Math.random() - 0.5) * 14 * g.shake : 0;
  c.save(); c.translate(shakeX, 0);

  const baseSeg = segs[Math.floor(g.position / SEG_LEN) % N];
  const basePct = (g.position % SEG_LEN) / SEG_LEN;
  const playerSeg = segs[Math.floor((g.position + PLAYER_Z) / SEG_LEN) % N];
  const playerPct = ((g.position + PLAYER_Z) % SEG_LEN) / SEG_LEN;
  const playerY = playerSeg.p1.world.y + (playerSeg.p2.world.y - playerSeg.p1.world.y) * playerPct;
  const maxY = H;
  let x = 0, dx = -(baseSeg.curve * basePct);

  for (let n = 0; n < DRAW_DIST; n++) {
    const seg = segs[(baseSeg.index + n) % N];
    seg.looped = seg.index < baseSeg.index;
    seg.fog = Math.pow(n / DRAW_DIST, 2) * 0.85;
    seg.clip = maxY;
    const camZ = g.position - (seg.looped ? track.trackLength : 0);
    project(seg.p1, g.playerX * ROAD_W - x, playerY + CAM_H, camZ);
    project(seg.p2, g.playerX * ROAD_W - x - dx, playerY + CAM_H, camZ);
    x += dx; dx += seg.curve;
    seg.p1.world.x = 0; seg.p2.world.x = 0;
    if (seg.p1.camera.z <= CAM_DEPTH || seg.p2.screen.y >= seg.p1.screen.y || seg.p2.screen.y >= maxY) continue;
    const startLine = seg.index < 3;
    segment3d(c, seg.p1.screen.x, seg.p1.screen.y, seg.p1.screen.w,
      seg.p2.screen.x, seg.p2.screen.y, seg.p2.screen.w, seg.color, t);
    if (startLine) { // chequered finish line
      for (let i = 0; i < 10; i++) {
        const fx1 = seg.p1.screen.x - seg.p1.screen.w + (2 * seg.p1.screen.w * i) / 10;
        const fx2 = seg.p1.screen.x - seg.p1.screen.w + (2 * seg.p1.screen.w * (i + 1)) / 10;
        poly(c, fx1, seg.p1.screen.y, fx2, seg.p1.screen.y, fx2, seg.p2.screen.y, fx1, seg.p2.screen.y,
          i % 2 ? '#141414' : '#f5f0e6');
      }
    }
    if (seg.boostPad) {
      const { x: px, y: py, w: pw } = seg.p1.screen;
      poly(c, px - pw * 0.4, py, px + pw * 0.4, py, px, seg.p2.screen.y, px, seg.p2.screen.y, '#2ec4b6');
      poly(c, px - pw * 0.22, py, px + pw * 0.22, py, px, seg.p2.screen.y, px, seg.p2.screen.y, '#ffd23f');
    }
    if (seg.fog > 0.02) {
      c.fillStyle = `${COLORS.fog}${seg.fog * 0.55})`;
      c.fillRect(0, seg.p2.screen.y, W, seg.p1.screen.y - seg.p2.screen.y);
    }
  }

  // sprites, items, peels, rival karts — far to near
  for (let n = DRAW_DIST - 1; n >= 0; n--) {
    const seg = segs[(baseSeg.index + n) % N];
    for (const spr of seg.sprites) {
      const scale = seg.p1.screen.scale;
      const sx = seg.p1.screen.x + scale * spr.offset * ROAD_W * W / 2;
      drawSprite(c, spr.type, sx, seg.p1.screen.y, scale);
    }
    for (const box of seg.items) {
      if (box.taken > 0) continue;
      const scale = seg.p1.screen.scale;
      const sx = seg.p1.screen.x + scale * box.offset * ROAD_W * W / 2;
      drawItemBox(c, sx, seg.p1.screen.y, Math.max(3, seg.p1.screen.w * 0.24), t + seg.index);
    }
    for (const p of seg.peels) {
      const scale = seg.p1.screen.scale;
      const sx = seg.p1.screen.x + scale * p.offset * ROAD_W * W / 2;
      const s = Math.max(3, seg.p1.screen.w * 0.16);
      text(c, '🍌', sx, seg.p1.screen.y - s * 0.3, s);
    }
    for (const r of seg.cars) {
      const scale = seg.p1.screen.scale;
      const sx = seg.p1.screen.x + scale * r.offset * ROAD_W * W / 2;
      const w = Math.max(4, seg.p1.screen.w * 0.3);
      drawKart(c, r, sx, seg.p1.screen.y, w, clamp(-seg.curve * 0.12, -1, 1), t);
      if (w > 46) text(c, r.name, sx, seg.p1.screen.y - w * 1.02, Math.min(20, w * 0.22), '#fff');
    }
  }

  // player kart, big at the bottom, leaning with steering and bouncing
  const speedPct = g.speed / MAX_SPEED;
  const bounce = Math.sin(t * 26) * speedPct * 3;
  const px = W / 2 - g.steerVis * W * 0.035;
  const py = H * 0.985 + bounce;
  const pw = Math.min(W * 0.26, 330);
  drawKart(c, { ...g.player, spin: g.spin, boost: g.boost, shield: g.shield }, px, py, pw, g.steerVis, t);
  if (g.drift > 0.15) { // drift smoke
    c.fillStyle = 'rgba(240,240,240,.4)';
    for (let i = 0; i < 6; i++) {
      c.beginPath();
      c.arc(px - g.steerVis * pw * 0.4 + (Math.random() - 0.5) * pw * 0.5,
        py - Math.random() * 14, 8 + Math.random() * 16 * g.drift, 0, 7);
      c.fill();
    }
  }
  c.restore();

  drawHUD(c, t);
  if (g.phase === 'grid') drawGrid(c, t);
  if (g.phase === 'count') drawCount(c);
  if (g.phase === 'finish') drawFinish(c, t);
  if (g.paused) { c.fillStyle = 'rgba(10,4,30,.55)'; c.fillRect(0, 0, W, H); text(c, 'PAUSED — P to resume', W / 2, H / 2, 40); }
  drawTouch(c);
}

function panel(c, x, y, w, h) { rr(c, x, y, w, h, 14, 'rgba(18,8,42,.62)'); }

function drawHUD(c, t) {
  const g = game;
  if (g.phase === 'grid') return;
  panel(c, 16, 14, 196, 86);
  text(c, `LAP ${Math.min(g.lap, LAPS)}/${LAPS}`, 114, 40, 34, '#ffd76e');
  text(c, `TIME ${fmtTime(g.raceTime)}`, 114, 74, 21);
  panel(c, W - 212, 14, 196, 86);
  const place = playerPlace();
  text(c, `${place}${['st', 'nd', 'rd'][place - 1] || 'th'} / 8`, W - 114, 42, 36, place === 1 ? '#7bd747' : '#fff');
  text(c, `BEST ${fmtTime(g.bestLap)}`, W - 114, 76, 19, '#cfd4da');
  // speedometer
  const kmh = Math.round(g.speed / MAX_SPEED * 168);
  text(c, `${kmh}`, W - 86, H - 64, 52, '#ffd76e');
  text(c, 'km/h', W - 86, H - 28, 18, '#cfd4da');
  // item slot
  panel(c, 16, H - 118, 104, 104);
  if (g.item) {
    const it = ITEMS[g.item];
    const label = g.itemRoulette > 0 ? ['🌶', '☂', '🍌', '🧨'][Math.floor(t * 14) % 4] : it.icon;
    text(c, label, 68, H - 74, 52);
    if (g.itemRoulette <= 0) text(c, it.label, 68, H - 30, 13, '#ffd76e');
  } else text(c, 'ITEM', 68, H - 66, 18, 'rgba(255,255,255,.45)');
  if (g.shield > 0) text(c, '☂ SHIELD', 68, H - 132, 17, '#7bf1ff');
  // progress minimap: dots along the race distance
  const mx = W / 2 - 190, my = 30;
  panel(c, mx - 14, my - 16, 408, 34);
  c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 3;
  c.beginPath(); c.moveTo(mx, my + 2); c.lineTo(mx + 380, my + 2); c.stroke();
  for (let l = 1; l < LAPS; l++) {
    c.fillStyle = '#ffd76e'; c.fillRect(mx + 380 * l / LAPS - 1, my - 6, 3, 16);
  }
  text(c, '🏁', mx + 388, my + 2, 20);
  const total = g.track.trackLength * LAPS;
  for (const r of g.racers) {
    const fx = mx + 380 * clamp(r.progress / total, 0, 1);
    c.fillStyle = r.kart; c.strokeStyle = r.isPlayer ? '#fff' : 'rgba(0,0,0,.4)';
    c.lineWidth = r.isPlayer ? 3 : 1.5;
    c.beginPath(); c.arc(fx, my + 2, r.isPlayer ? 9 : 7, 0, 7); c.fill(); c.stroke();
  }
  if (g.messageT > 0) text(c, g.message, W / 2, H * 0.24, Math.min(54, W * 0.055), '#ffd76e');
}

function drawGrid(c, t) {
  // title card over the live grid scene
  const w = Math.min(W * 0.92, 860), x = (W - w) / 2, y = H * 0.06;
  rr(c, x, y, w, H * 0.34, 22, 'rgba(18,8,42,.66)');
  text(c, 'PASAR MALAM', W / 2, y + H * 0.075, Math.min(72, W * 0.085), '#ffd76e');
  text(c, 'KART GP', W / 2, y + H * 0.155, Math.min(84, W * 0.1), '#ff5d8f');
  text(c, '8 karts · 3 laps · items, drift boosts & one very rude hairpin', W / 2, y + H * 0.225, Math.min(23, W * 0.028), '#fff', 'center', 600);
  text(c, '↑ gas · ←→ steer · SHIFT drift · SPACE item · R restart', W / 2, y + H * 0.27, Math.min(21, W * 0.026), '#cfd4da', 'center', 600);
  if (Math.sin(t * 4) > -0.2) text(c, 'PRESS ENTER / TAP TO RACE', W / 2, y + H * 0.315, Math.min(27, W * 0.034), '#7bd747');
}

function drawCount(c) {
  const n = game.countShown;
  text(c, n === 0 ? 'GO!' : String(n), W / 2, H * 0.38, 150, n === 0 ? '#7bd747' : '#ffd76e');
  // start lights
  for (let i = 0; i < 3; i++) {
    c.fillStyle = n === 0 ? '#7bd747' : (3 - n > i ? '#e63b2e' : 'rgba(255,255,255,.25)');
    c.beginPath(); c.arc(W / 2 + (i - 1) * 74, H * 0.16, 27, 0, 7); c.fill();
    c.strokeStyle = 'rgba(0,0,0,.5)'; c.lineWidth = 4; c.stroke();
  }
}

function drawFinish(c, t) {
  const rows = standings();
  const w = Math.min(W * 0.9, 640), x = (W - w) / 2, y = H * 0.1;
  rr(c, x, y, w, H * 0.74, 22, 'rgba(18,8,42,.78)');
  const place = rows.indexOf(game.player) + 1;
  text(c, place === 1 ? '🏆 YOU WIN THE GP!' : `FINISH — ${place}${['st', 'nd', 'rd'][place - 1] || 'th'} PLACE`,
    W / 2, y + 52, Math.min(46, W * 0.06), '#ffd76e');
  text(c, `your time ${fmtTime(game.finishedAt)} · best lap ${fmtTime(game.bestLap)}`, W / 2, y + 96, 22, '#cfd4da', 'center', 600);
  rows.forEach((r, i) => {
    const ry = y + 140 + i * (H * 0.055);
    if (r.isPlayer) rr(c, x + 24, ry - 22, w - 48, 44, 12, 'rgba(255,215,110,.22)');
    c.fillStyle = r.kart; c.beginPath(); c.arc(x + 64, ry, 15, 0, 7); c.fill();
    text(c, `${i + 1}.`, x + 34, ry, 24, '#ffd76e', 'right');
    text(c, r.name, x + 96, ry, 25, '#fff', 'left');
    text(c, r.finishTime !== null ? fmtTime(r.finishTime) : `lap ${r.lap}`, x + w - 40, ry, 22, '#cfd4da', 'right', 600);
  });
  if (Math.sin(t * 4) > -0.2) text(c, 'ENTER / TAP — RACE AGAIN', W / 2, y + H * 0.74 - 34, 25, '#7bd747');
}

function drawTouch(c) {
  if (!('ontouchstart' in window) || game.phase === 'grid') return;
  const btn = (x, y, w, h, label) => {
    rr(c, x, y, w, h, 18, 'rgba(18,8,42,.45)');
    text(c, label, x + w / 2, y + h / 2, 30, 'rgba(255,255,255,.9)');
  };
  btn(14, H * 0.68, W * 0.14, H * 0.26, '◀');
  btn(W * 0.17, H * 0.68, W * 0.14, H * 0.26, '▶');
  btn(W * 0.6, H * 0.68, W * 0.11, H * 0.26, 'ITEM');
  btn(W * 0.73, H * 0.68, W * 0.11, H * 0.26, 'REM');
  btn(W * 0.86, H * 0.62, W * 0.12, H * 0.32, 'GAS');
}
