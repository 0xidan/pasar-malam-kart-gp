// Pasar Malam Kart GP — boot, main loop, screenshot staging (?shot=grid|race|item|finish).
import { SEG_LEN, MAX_SPEED, LAPS } from './config.js';
import { game, resetRace, startCountdown, update, placeCars } from './race.js';
import { render, resize } from './render.js';
import { bindInput } from './input.js';
import { initAudio, engine, setMuted } from './audio.js';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
resize(canvas);
addEventListener('resize', () => resize(canvas));
resetRace();

let muted = false;
const mouse = bindInput(canvas, {
  confirm() {
    initAudio();
    if (game.phase === 'grid') startCountdown();
    else if (game.phase === 'finish') { resetRace(); startCountdown(); }
  },
  restart() { resetRace(); startCountdown(); },
  pause() { if (game.phase === 'race') game.paused = !game.paused; },
  mute() { muted = !muted; setMuted(muted); },
});

// Deterministic staging for the maker's screenshots: real game state,
// posed at the grid, mid-race with an item, an item pickup, and the finish.
const shot = new URLSearchParams(location.search).get('shot');
function stageShot(name) {
  if (name === 'grid') {
    game.phase = 'grid';
    game.racers.slice(1).forEach((r, i) => {
      r.progress = (i + 1) * SEG_LEN * 3.4; r.z = r.progress;
      r.offset = i % 2 === 0 ? -0.42 : 0.42;
    });
    placeCars(); return;
  }
  game.phase = 'race';
  const total = game.track.trackLength;
  const place = (r, prog, off, spd = 0.8) => {
    r.progress = prog; r.z = prog; r.offset = off;
    r.speed = MAX_SPEED * spd; r.lap = Math.min(LAPS, Math.floor(prog / total) + 1);
  };
  if (name === 'race' || name === 'item') {
    const base = total * 1.42;
    game.player.progress = base; game.position = base % total;
    game.lap = 2; game.raceTime = 74.6; game.bestLap = 51.2; game.lapStart = 51.2;
    game.speed = MAX_SPEED * 0.86; game.playerX = -0.25; game.steerVis = -0.5;
    game.item = 'chili'; game.itemRoulette = 0;
    const gaps = [24, 16, 8, -7, -13, -20, -28];
    game.racers.slice(1).forEach((r, i) => place(r, base + gaps[i] * SEG_LEN, [-0.4, 0.35, -0.15, 0.45, -0.5, 0.2, -0.3][i]));
    placeCars();
    if (name === 'item') { game.boost = 2; game.message = 'CABAI BOOST!'; game.messageT = 9; game.speed = MAX_SPEED * 1.15; }
  }
  if (name === 'finish') {
    const totalRace = total * LAPS;
    game.phase = 'finish'; game.finishedAt = 158.4; game.raceTime = 158.4;
    game.bestLap = 50.8; game.lap = LAPS + 1; game.speed = MAX_SPEED * 0.4;
    game.player.progress = totalRace + SEG_LEN * 4;
    game.position = (totalRace + SEG_LEN * 4) % total;
    game.player.finishTime = 158.4;
    const times = [161.2, 163.9, 166.5, null, null, null, null];
    game.racers.slice(1).forEach((r, i) => {
      place(r, totalRace - (i + 2) * SEG_LEN * 9, [-0.4, 0.3, -0.2, 0.45, -0.5, 0.15, -0.35][i], 0.5);
      r.finishTime = times[i];
    });
    placeCars();
  }
}
if (shot) stageShot(shot);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shot) update(dt, mouse.mouseSteer());
  render(canvas, now / 1000);
  engine(game.speed / MAX_SPEED, game.phase === 'race' && !game.paused);
  status.textContent = `Lap ${Math.min(game.lap, LAPS)} of ${LAPS}, speed ${Math.round(game.speed / MAX_SPEED * 168)} km/h`;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
