// The circuit: a sunset loop past night-market stalls, palms and string
// lights. Built from segment runs (straight / curve / hill) so the racing
// line, the shortcut verge and the item rows are all deliberate.
import { SEG_LEN, RUMBLE } from './config.js';

const CURVE = { none: 0, easy: 2, med: 4, hard: 6 };
const HILL = { none: 0, low: 20, med: 40, high: 60 };
const LEN = { short: 10, med: 19, long: 36 };

let seed = 20261223;
export const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
export const resetSeed = () => { seed = 20261223; };

function lastY(segs) { return segs.length === 0 ? 0 : segs[segs.length - 1].p2.world.y; }

function addSegment(segs, curve, y) {
  const n = segs.length;
  segs.push({
    index: n,
    curve,
    p1: { world: { y: lastY(segs), z: n * SEG_LEN }, camera: {}, screen: {} },
    p2: { world: { y, z: (n + 1) * SEG_LEN }, camera: {}, screen: {} },
    sprites: [], cars: [], items: [], peels: [],
    color: Math.floor(n / RUMBLE) % 2,
    fog: 0, clip: 0, looped: false,
  });
}

function addRoad(segs, enter, hold, leave, curve, y) {
  const startY = lastY(segs), endY = startY + y * SEG_LEN, total = enter + hold + leave;
  for (let n = 0; n < enter; n++) addSegment(segs, curve * (n / enter), startY + (endY - startY) * (n / total));
  for (let n = 0; n < hold; n++) addSegment(segs, curve, startY + (endY - startY) * ((enter + n) / total));
  for (let n = 0; n < leave; n++) addSegment(segs, curve * (1 - n / leave), startY + (endY - startY) * ((enter + hold + n) / total));
}
const straight = (s, n = LEN.med) => addRoad(s, n, n, n, CURVE.none, HILL.none);
const hill = (s, n, h) => addRoad(s, n, n, n, CURVE.none, h);
const curve = (s, n, c, h = HILL.none) => addRoad(s, n, n, n, c, h);
const sCurves = (s) => {
  addRoad(s, LEN.med, LEN.med, LEN.med, -CURVE.easy, HILL.none);
  addRoad(s, LEN.med, LEN.med, LEN.med, CURVE.med, HILL.med);
  addRoad(s, LEN.med, LEN.med, LEN.med, CURVE.easy, -HILL.low);
  addRoad(s, LEN.med, LEN.med, LEN.med, -CURVE.med, HILL.med);
  addRoad(s, LEN.med, LEN.med, LEN.med, -CURVE.easy, -HILL.med);
};

const SCENERY = ['palm', 'stall', 'lamp', 'tree', 'tent', 'sign', 'palm', 'stall'];

export function buildTrack() {
  resetSeed();
  const segs = [];
  straight(segs, LEN.short);                       // start/finish straight
  curve(segs, LEN.med, CURVE.easy, HILL.low);      // turn 1, market stalls
  sCurves(segs);                                   // the wiggle past the tents
  curve(segs, LEN.long, CURVE.med, HILL.med);      // ferris-wheel sweeper
  straight(segs, LEN.short);
  curve(segs, LEN.med, -CURVE.hard, -HILL.low);    // hairpin, drift or die
  hill(segs, LEN.med, HILL.high);                  // climb to the lantern bridge
  curve(segs, LEN.med, CURVE.med, -HILL.med);      // downhill, shortcut verge inside
  sCurves(segs);
  curve(segs, LEN.long, -CURVE.easy, HILL.low);    // final bend onto the straight
  straight(segs, LEN.short);

  // flatten the loop seam
  const dy = -lastY(segs) / segs.length;
  segs.forEach((s, i) => { s.p1.world.y += dy * i; s.p2.world.y += dy * (i + 1); });

  // scenery + item rows + boost pads
  for (let n = 10; n < segs.length; n += 4) {
    const side = rnd() < 0.5 ? -1 : 1;
    segs[n].sprites.push({ type: SCENERY[Math.floor(rnd() * SCENERY.length)], offset: side * (2.4 + rnd() * 3.5) });
    if (rnd() < 0.55) segs[n].sprites.push({ type: SCENERY[Math.floor(rnd() * SCENERY.length)], offset: -side * (2.6 + rnd() * 4) });
  }
  for (let n = 60; n < segs.length; n += 95) {     // item rows across the road
    for (const off of [-0.55, 0, 0.55]) segs[n].items.push({ offset: off, taken: 0 });
  }
  for (let n = 140; n < segs.length; n += 170) segs[n].boostPad = true;

  const trackLength = segs.length * SEG_LEN;
  return { segments: segs, trackLength };
}

export function findSegment(track, z) {
  const segs = track.segments;
  return segs[Math.floor(z / SEG_LEN) % segs.length];
}
