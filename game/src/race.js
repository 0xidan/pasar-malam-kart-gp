// Race state and simulation: player physics, AI rivals with rubber-banding,
// items (chili boost, umbrella shield, banana peel, firecracker rocket),
// laps, positions and the finish.
import { SEG_LEN, MAX_SPEED, PLAYER_Z, LAPS, RACERS, ITEM_KEYS, clamp, overlap } from './config.js';
import { buildTrack, findSegment, rnd } from './track.js';
import { input, takeItemPress } from './input.js';
import { sfx } from './audio.js';

export const game = {
  phase: 'grid',            // grid -> count -> race -> finish
  track: null, racers: [], player: null,
  position: 0, speed: 0, playerX: 0, steerVis: 0, drift: 0,
  raceTime: 0, lap: 1, lapStart: 0, lapTimes: [], bestLap: Infinity,
  item: null, itemRoulette: 0, shield: 0, boost: 0, spin: 0,
  countT: 0, countShown: 4, message: '', messageT: 0, shake: 0,
  finishedAt: null, paused: false, skyOffset: 0, hillOffset: 0,
};

export function resetRace() {
  game.track = buildTrack();
  game.phase = 'grid'; game.position = 0; game.speed = 0; game.playerX = 0;
  game.raceTime = 0; game.lap = 1; game.lapStart = 0; game.lapTimes = [];
  game.bestLap = Infinity; game.item = null; game.shield = 0; game.boost = 0;
  game.spin = 0; game.countT = 0; game.countShown = 4; game.finishedAt = null;
  game.message = ''; game.paused = false;
  // grid: two columns behind the line, player starts 8th and earns it
  game.racers = RACERS.map((r, i) => ({
    ...r, idx: i, isPlayer: i === 0,
    z: -Math.floor(i / 2) * SEG_LEN * 2.2 - SEG_LEN,
    offset: (i % 2 === 0 ? -0.42 : 0.42),
    speed: 0, progress: 0, lap: 1, spin: 0, boost: 0, shield: 0,
    wobble: rnd() * 6.28, finishTime: null, itemCd: 4 + rnd() * 8,
  }));
  game.player = game.racers[0];
  game.player.z = 0; game.player.progress = 0;
  placeCars();
}

export function placeCars() {
  for (const seg of game.track.segments) seg.cars.length = 0;
  for (const r of game.racers) {
    if (r.isPlayer) continue;
    const z = ((r.z % game.track.trackLength) + game.track.trackLength) % game.track.trackLength;
    findSegment(game.track, z).cars.push(r);
  }
}

export function startCountdown() {
  if (game.phase !== 'grid') return;
  game.phase = 'count'; game.countT = 0; game.countShown = 4;
}

function say(msg, t = 2.2) { game.message = msg; game.messageT = t; }

function giveItem() {
  game.itemRoulette = 0.7;
  // comeback weighting: trailing racers draw stronger items
  const place = playerPlace();
  const pool = place <= 2 ? ['peel', 'shield', 'chili'] : place <= 5 ? ITEM_KEYS : ['chili', 'rocket', 'chili', 'shield'];
  game.item = pool[Math.floor(Math.random() * pool.length)];
}

function useItem() {
  if (!game.item || game.itemRoulette > 0 || game.phase !== 'race') return;
  const it = game.item; game.item = null;
  if (it === 'chili') { game.boost = 2.4; sfx.boost(); say('CABAI BOOST!'); }
  if (it === 'shield') { game.shield = 8; say('PAYUNG SHIELD UP'); }
  if (it === 'peel') {
    const seg = findSegment(game.track, game.position - SEG_LEN * 2);
    seg.peels.push({ offset: game.playerX, mine: true });
    say('KULIT PISANG DROPPED');
  }
  if (it === 'rocket') {
    sfx.rocket();
    const ahead = game.racers.filter(r => !r.isPlayer && r.progress > game.player.progress)
      .sort((a, b) => a.progress - b.progress)[0];
    if (ahead) { hitRacer(ahead); say(`MERCON HIT ${ahead.name}!`); }
    else { game.boost = 1.4; say('MERCON BOOST!'); }
  }
}

function hitRacer(r) {
  if (r.shield > 0) { r.shield = 0; return; }
  r.spin = 1.6; r.speed *= 0.25;
}

function hitPlayer() {
  if (game.shield > 0) { game.shield = 0; say('SHIELD BLOCKED IT!'); sfx.bump(); return; }
  if (game.spin > 0) return;
  game.spin = 1.5; game.speed *= 0.3; game.shake = 0.5; sfx.spin(); say('SPUN OUT!');
}

export function playerPlace() {
  const sorted = [...game.racers].sort((a, b) => b.progress - a.progress);
  return sorted.indexOf(game.player) + 1;
}
export function standings() {
  return [...game.racers].sort((a, b) =>
    (a.finishTime ?? Infinity) - (b.finishTime ?? Infinity) || b.progress - a.progress);
}

function updateAI(dt) {
  const total = game.track.trackLength;
  for (const r of game.racers) {
    if (r.isPlayer || r.finishTime !== null) continue;
    const seg = findSegment(game.track, ((r.z % total) + total) % total);
    // rubber-band gently so the pack stays a race, never a parade
    const gap = (game.player.progress - r.progress) / SEG_LEN;
    const band = clamp(1 + gap * 0.0016, 0.94, 1.07);
    let target = MAX_SPEED * r.skill * band;
    target *= 1 - Math.min(0.32, Math.abs(seg.curve) * 0.045);
    if (r.boost > 0) { target = MAX_SPEED * 1.18; r.boost -= dt; }
    if (r.shield > 0) r.shield -= dt;
    if (r.spin > 0) { r.spin -= dt; target = MAX_SPEED * 0.12; }
    r.speed += clamp(target - r.speed, -MAX_SPEED * dt * 0.9, MAX_SPEED * dt * 0.32);
    // racing line: lean into curves, wander a little, dodge peels sometimes
    r.wobble += dt * 0.7;
    const line = clamp(-seg.curve * 0.09, -0.62, 0.62) + Math.sin(r.wobble) * 0.18;
    r.offset += clamp(line - r.offset, -dt * 0.55, dt * 0.55);
    r.z += r.speed * dt;
    r.progress += r.speed * dt;
    r.lap = Math.min(LAPS, Math.floor(r.progress / total) + 1);
    // AI items: occasional peel drops and boosts keep comebacks alive
    r.itemCd -= dt;
    if (r.itemCd <= 0 && game.phase === 'race') {
      r.itemCd = 7 + Math.random() * 9;
      const roll = Math.random();
      if (roll < 0.4) findSegment(game.track, ((r.z % total) + total) % total).peels.push({ offset: r.offset });
      else if (roll < 0.7) r.boost = 1.8;
      else if (roll < 0.85) r.shield = 6;
      else if (Math.abs(gap) < 26 && gap > 0) hitPlayer();
    }
    // peel collision
    for (const p of seg.peels) {
      if (overlap(r.offset, 0.55, p.offset, 0.4, 0.8) && r.spin <= 0) { hitRacer(r); p.dead = true; }
    }
    seg.peels = seg.peels.filter(p => !p.dead);
    if (r.progress >= total * LAPS && r.finishTime === null) r.finishTime = game.raceTime;
  }
  placeCars();
}

export function update(dt, mouseSteer) {
  const g = game;
  if (g.paused) return;
  if (g.messageT > 0) g.messageT -= dt;
  if (g.shake > 0) g.shake -= dt;
  if (g.itemRoulette > 0) g.itemRoulette -= dt;
  if (g.shield > 0) g.shield -= dt;

  if (g.phase === 'count') {
    g.countT += dt;
    const n = 3 - Math.floor(g.countT);
    if (n !== g.countShown && n >= 0) { g.countShown = n; sfx.count(n === 0); }
    if (g.countT >= 3.4) { g.phase = 'race'; g.lapStart = 0; say('GO! GO! GO!', 1.4); }
    return;
  }
  if (g.phase !== 'race' && g.phase !== 'finish') return;

  g.raceTime += dt;
  const total = g.track.trackLength;
  const playerSeg = findSegment(g.track, g.position + PLAYER_Z);
  const speedPct = g.speed / MAX_SPEED;
  const startPos = g.position;

  // steering + drift: hold SHIFT (or steer hard at speed) to slide and charge
  const steer = (input.left ? -1 : 0) + (input.right ? 1 : 0) + mouseSteer;
  const drifting = input.drift && steer !== 0 && speedPct > 0.45;
  g.drift = drifting ? Math.min(1, g.drift + dt * 0.8) : Math.max(0, g.drift - dt * 2);
  const dx = dt * 2.1 * speedPct * (drifting ? 1.45 : 1);
  g.playerX += dx * steer;
  g.steerVis += ((steer * (drifting ? 1.6 : 1)) - g.steerVis) * Math.min(1, dt * 9);
  g.playerX -= dx * speedPct * playerSeg.curve * 0.31;   // centrifugal pull
  if (!drifting && g.drift > 0.55 && g.boost <= 0) { g.boost = 0.9; sfx.boost(); say('DRIFT BOOST!'); }

  const offroad = Math.abs(g.playerX) > 1.02;
  const shortcut = offroad && g.playerX < -1.02 && playerSeg.curve > 3; // inside verge cuts the bend
  if (g.boost > 0) g.boost -= dt;
  if (g.spin > 0) g.spin -= dt;
  const topSpeed = g.spin > 0 ? MAX_SPEED * 0.15
    : g.boost > 0 ? MAX_SPEED * 1.22
    : offroad && !shortcut ? MAX_SPEED * 0.34 : MAX_SPEED;
  if (input.up || g.phase === 'finish') g.speed += MAX_SPEED * dt * (g.boost > 0 ? 0.75 : 0.42);
  else if (input.down) g.speed -= MAX_SPEED * dt * 1.1;
  else g.speed -= MAX_SPEED * dt * 0.16;
  if (offroad && !shortcut && g.speed > topSpeed) g.speed -= MAX_SPEED * dt * 1.4;
  g.speed = clamp(g.speed, 0, Math.max(topSpeed, g.speed - MAX_SPEED * dt * 0.5));
  if (g.phase === 'finish') g.speed = Math.min(g.speed, MAX_SPEED * 0.5);
  g.playerX = clamp(g.playerX, -2.6, 2.6);

  g.position += g.speed * dt;
  while (g.position >= total) g.position -= total;
  g.player.progress += g.speed * dt;
  g.skyOffset += playerSeg.curve * speedPct * dt * 0.0016;
  g.hillOffset += playerSeg.curve * speedPct * dt * 0.004;

  // lap crossing
  const newLap = Math.floor(g.player.progress / total) + 1;
  if (newLap > g.lap && g.phase === 'race') {
    const lapTime = g.raceTime - g.lapStart;
    g.lapTimes.push(lapTime); g.bestLap = Math.min(g.bestLap, lapTime);
    g.lapStart = g.raceTime; g.lap = newLap;
    if (g.lap > LAPS) {
      g.phase = 'finish'; g.finishedAt = g.raceTime; g.player.finishTime = g.raceTime;
      sfx.fanfare(); say('FINISH!', 4);
    } else { sfx.lap(); say(g.lap === LAPS ? 'FINAL LAP!' : `LAP ${g.lap}`, 2); }
  }

  if (takeItemPress()) useItem();

  // item boxes + boost pads + peels on the player's segment
  for (const box of playerSeg.items) {
    if (box.taken > 0) { box.taken -= dt; continue; }
    if (!g.item && overlap(g.playerX, 0.7, box.offset, 0.5, 0.9) && g.phase === 'race') {
      box.taken = 6; giveItem(); sfx.pickup();
    }
  }
  if (playerSeg.boostPad && overlap(g.playerX, 0.8, 0, 1.1, 0.9) && g.boost <= 0) {
    g.boost = 1.6; sfx.boost(); say('BOOST PAD!');
  }
  for (const p of playerSeg.peels) {
    if (!p.mine && overlap(g.playerX, 0.6, p.offset, 0.4, 0.8)) { hitPlayer(); p.dead = true; }
  }
  playerSeg.peels = playerSeg.peels.filter(p => !p.dead);

  // kart-to-kart bumps
  for (const r of playerSeg.cars) {
    if (g.speed > r.speed && overlap(g.playerX, 0.72, r.offset, 0.72, 0.85)) {
      if (g.boost > 0) { hitRacer(r); say(`BUMPED ${r.name}!`); }
      else { g.speed = r.speed * 0.92; g.shake = 0.25; sfx.bump(); }
      g.playerX += (g.playerX < r.offset ? -1 : 1) * dt * 1.6;
    }
  }

  updateAI(dt);
  void startPos;
}
